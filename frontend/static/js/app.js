/**
 * Perceptra Phase 1 — Global Application Bootstrapper (F-06, Section 5.1)
 * Every page module calls `boot(pageInitFn)` which:
 * 1. Loads [data-include] partials and resolves [data-href] links
 * 2. Applies RBAC permissions & syncs topbar, sidebar, alert bar, and dev toolbar
 * 3. Starts the escalation countdown & simulated real-time event stream
 * 4. Executes the page-specific initialization callback
 */

import { loadIncludes, resolveRootPath, highlightActiveNav } from './core/include.js';
import * as urls from './core/urls.js';
import * as session from './core/session.js';
import * as store from './core/store.js';
import * as data from './mock/data.js';
import * as render from './core/render.js';
import * as format from './core/format.js';
import * as permissions from './core/permissions.js';
import * as incidentState from './core/incident-state.js';
import * as validate from './core/validate.js';
import * as modal from './core/modal.js';
import * as toast from './core/toast.js';
import { flash, consumeFlashes } from './core/flash.js';
import * as notify from './core/notify.js';
import * as realtime from './mock/realtime.js';

let escalationIntervalId = null;
let escalationRemainingSec = 178;
let escalationRepeatCount = 0;
let recentlyAckedIncident = null;

function syncAlertBar() {
  const bar = document.getElementById('pc-global-alert-bar');
  if (!bar) return;

  const state = store.getState();
  const pillEl = bar.querySelector('[data-alert-bar-pill]');
  const titleEl = bar.querySelector('[data-alert-bar-title]');
  const metaEl = bar.querySelector('[data-alert-bar-meta]');
  const openLink = bar.querySelector('[data-alert-bar-open]');
  const ackBtn = bar.querySelector('[data-alert-bar-ack]');

  // 1. Show green acknowledged confirmation state right after acknowledging
  if (recentlyAckedIncident) {
    bar.hidden = false;
    bar.classList.remove('is-high');
    bar.classList.add('is-acknowledged');
    bar.setAttribute('aria-live', 'polite');

    if (pillEl) {
      pillEl.textContent = '✓ ACKNOWLEDGED';
    }
    if (titleEl) {
      titleEl.textContent = data.UX_COPY.acknowledgeDone;
    }
    if (metaEl) {
      metaEl.textContent = `${recentlyAckedIncident.id} · ${recentlyAckedIncident.camera} · ${recentlyAckedIncident.site}`;
    }
    if (openLink) {
      openLink.href = urls.url('incidents:detail', { id: recentlyAckedIncident.id });
      openLink.textContent = 'Open the clip';
    }
    if (ackBtn) {
      ackBtn.hidden = true;
    }
    return;
  }

  // 2. Otherwise find the highest-severity unacknowledged critical/high incident
  const activeAlert = store.getMostCriticalUnacknowledgedIncident();
  if (!activeAlert || (activeAlert.level !== 'critical' && activeAlert.level !== 'high')) {
    bar.hidden = true;
    return;
  }

  bar.hidden = false;
  bar.classList.remove('is-acknowledged');
  bar.classList.toggle('is-high', activeAlert.level === 'high');
  bar.setAttribute('aria-live', activeAlert.level === 'critical' ? 'assertive' : 'polite');

  if (pillEl) {
    const glyph = activeAlert.level === 'critical' ? '⬣ CRITICAL' : '▲ HIGH';
    pillEl.textContent = glyph;
  }
  if (titleEl) {
    titleEl.textContent = `${activeAlert.event} · ${activeAlert.camera} · ${activeAlert.time}`;
  }
  if (metaEl) {
    metaEl.textContent = `${activeAlert.id} · ${activeAlert.site} · Escalates in ${format.formatCountdown(escalationRemainingSec)}`;
  }
  if (openLink) {
    openLink.href = urls.url('incidents:detail', { id: activeAlert.id });
    openLink.textContent = 'Open';
  }
  if (ackBtn) {
    ackBtn.dataset.incidentId = activeAlert.id;
    ackBtn.hidden = !permissions.can(state.role, 'incident.act');
  }
}

function startEscalationCountdown() {
  if (escalationIntervalId) window.clearInterval(escalationIntervalId);
  const state = store.getState();
  escalationRemainingSec = state.fastTimers ? 10 : 178;

  escalationIntervalId = window.setInterval(() => {
    const activeAlert = store.getMostCriticalUnacknowledgedIncident();
    if (!activeAlert || recentlyAckedIncident) return;

    escalationRemainingSec -= 1;
    if (escalationRemainingSec <= 0) {
      if (escalationRepeatCount < 3) {
        escalationRepeatCount += 1;
        const timeNow = format.formatTime24(new Date());
        store.updateIncident(activeAlert.id, (inc) => ({
          ...inc,
          timeline: [
            ...(inc.timeline || []),
            {
              time: timeNow,
              text: `Escalated to owners and managers (email #${escalationRepeatCount})`,
              actor: 'Escalation Engine'
            }
          ]
        }));
        toast.showToast({
          level: 'critical',
          title: `Escalated ${activeAlert.id} (${escalationRepeatCount}/3)`,
          body: 'Unacknowledged alert escalated to owners and managers via email.'
        });
      }
      escalationRemainingSec = store.getState().fastTimers ? 10 : 180;
    }

    syncAlertBar();
  }, 1000);
}

export function syncChromeUI() {
  const state = store.getState();
  const member = store.getCurrentMember();

  // 1. User Avatar & Profile Menu
  document.querySelectorAll('[data-user-initials]').forEach((el) => {
    el.textContent = member.initials;
  });
  document.querySelectorAll('[data-user-name]').forEach((el) => {
    el.textContent = member.name;
  });
  document.querySelectorAll('[data-user-email]').forEach((el) => {
    el.textContent = member.email;
  });
  document.querySelectorAll('[data-user-role-label]').forEach((el) => {
    el.textContent = member.roleLabel;
  });
  document.querySelectorAll('[data-field="org.name"]').forEach((el) => {
    el.textContent = state.organisation?.name || 'Al-Noor Mobile & Electronics';
  });

  // 1b. Organisation Switcher Submenu in Avatar Dropdown (NAV-05)
  document.querySelectorAll('[data-org-switcher-list]').forEach((listEl) => {
    listEl.replaceChildren();
    const memberships = store.getMembershipsForUser(state.currentUserId);
    memberships.forEach((m) => {
      const org = m.organisation;
      if (!org) return;
      const isActive = org.id === state.currentOrgId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-dropdown-item w-100 border-0 bg-transparent text-start d-flex align-items-center justify-content-between gap-2';
      if (isActive) {
        btn.setAttribute('aria-current', 'true');
      }

      const left = document.createElement('span');
      left.className = 'text-truncate';
      const nameSpan = document.createElement('span');
      nameSpan.className = isActive ? 'd-block fw-semibold pc-small text-truncate' : 'd-block pc-small text-truncate';
      nameSpan.textContent = org.name;
      const roleSpan = document.createElement('span');
      roleSpan.className = 'd-block pc-small pc-text-muted';
      roleSpan.textContent = m.roleLabel || data.ROLES?.[m.role]?.label || m.role;
      left.append(nameSpan, roleSpan);

      const right = document.createElement('i');
      right.className = isActive ? 'bi bi-check2 text-primary fw-bold' : 'bi bi-arrow-left-right pc-small pc-text-muted';
      right.setAttribute('aria-hidden', 'true');

      btn.append(left, right);
      btn.addEventListener('click', () => {
        if (isActive) return;
        const res = session.switchOrganisation(org.id);
        if (res.ok) {
          flash('success', `Switched to ${org.name}.`);
          urls.go('monitoring:dashboard');
        }
      });
      listEl.appendChild(btn);
    });
  });

  // 2. Open Incidents Badge Count
  const openCount = store.getOpenIncidentsCount();
  document.querySelectorAll('[data-open-incidents-count]').forEach((el) => {
    el.textContent = String(openCount);
    el.hidden = openCount === 0;
  });

  // 3. Selected Branch Site Label & Armed State
  const activeSite =
    state.sites.find((s) => s.id === state.selectedSiteId) || state.sites[0] || null;
  const siteLabel =
    state.sites.length === 0
      ? 'No sites'
      : state.selectedSiteId === 'all'
        ? `All sites (${state.sites.length})`
        : activeSite?.name || state.sites[0]?.name || 'Saddar branch';

  document.querySelectorAll('[data-current-site-label]').forEach((el) => {
    el.textContent = siteLabel;
  });

  // Render branch switcher items dynamically when [data-branch-switcher-list] exists
  document.querySelectorAll('[data-branch-switcher-list]').forEach((listEl) => {
    listEl.replaceChildren();
    if (state.sites.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'px-3 py-2 pc-small text-white-50';
      emptyLi.textContent = 'No sites configured yet';
      listEl.appendChild(emptyLi);
      return;
    }
    state.sites.forEach((site) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dropdown-item d-flex align-items-center justify-content-between py-2';
      const labelSpan = document.createElement('span');
      labelSpan.textContent = site.name;
      const badgeSpan = document.createElement('span');
      const isOnline = site.agentStatus === 'online';
      badgeSpan.className = isOnline
        ? 'pc-badge pc-device-online on-night'
        : 'pc-badge pc-device-offline on-night';
      badgeSpan.textContent = `${isOnline ? '●' : '○'} ${site.camerasOnline}/${site.camerasTotal}`;
      btn.append(labelSpan, badgeSpan);
      btn.addEventListener('click', () => {
        store.setSelectedSite(site.id);
        toast.showToast({
          level: 'info',
          title: 'Switched branch view',
          body: `Showing data for ${site.name}.`
        });
      });
      li.appendChild(btn);
      listEl.appendChild(li);
    });
    if (state.sites.length > 1) {
      const dividerLi = document.createElement('li');
      const hr = document.createElement('hr');
      hr.className = 'dropdown-divider border-secondary';
      dividerLi.appendChild(hr);
      listEl.appendChild(dividerLi);

      const allLi = document.createElement('li');
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'dropdown-item d-flex align-items-center justify-content-between py-2';
      const allLabel = document.createElement('span');
      allLabel.textContent = `All sites (${state.sites.length} branches)`;
      const allBadge = document.createElement('span');
      allBadge.className = 'badge bg-secondary';
      allBadge.textContent = 'Overview';
      allBtn.append(allLabel, allBadge);
      allBtn.addEventListener('click', () => {
        store.setSelectedSite('all');
        toast.showToast({
          level: 'info',
          title: 'Switched branch view',
          body: 'Showing data for All sites.'
        });
      });
      allLi.appendChild(allBtn);
      listEl.appendChild(allLi);
    }
  });

  const isArmed = Boolean(activeSite?.armed);
  const armedText = !activeSite
    ? 'No sites'
    : isArmed
      ? `Armed until ${activeSite.armedUntil || '10:30'}`
      : 'Disarmed';

  document.querySelectorAll('[data-armed-toggle], [data-armed-readonly]').forEach((el) => {
    el.classList.toggle('is-disarmed', !isArmed);
    if (el.hasAttribute('data-armed-toggle')) {
      el.setAttribute('aria-pressed', String(isArmed));
    }
  });
  document.querySelectorAll('[data-armed-label]').forEach((el) => {
    el.textContent = armedText;
  });
  document.querySelectorAll('[data-armed-icon]').forEach((el) => {
    el.className = isArmed ? 'bi bi-shield-lock-fill' : 'bi bi-shield-slash';
  });

  // 4. Plan Usage Card in Sidebar
  const planNameEl = document.querySelector('[data-plan-name]');
  const planStatusEl = document.querySelector('[data-plan-status]');
  const planUsageTextEl = document.querySelector('[data-plan-usage-text]');
  const planUsageBarEl = document.querySelector('[data-plan-usage-bar]');

  if (planNameEl && planStatusEl && planUsageTextEl && planUsageBarEl) {
    if (state.scenarioState === 'trial_ending') {
      planNameEl.textContent = 'Trial Plan';
      planStatusEl.className = 'pc-badge pc-threat-medium';
      planStatusEl.textContent = '◆ 2 days left';
      planUsageTextEl.textContent = '2 / 2 cameras';
      planUsageBarEl.style.width = '100%';
    } else if (state.scenarioState === 'expired') {
      planNameEl.textContent = 'Business Plan';
      planStatusEl.className = 'pc-badge pc-threat-critical';
      planStatusEl.textContent = '⬣ Expired';
      planUsageTextEl.textContent = 'Paused (0 / 12)';
      planUsageBarEl.style.width = '0%';
    } else if (state.scenarioState === 'limit_reached') {
      planNameEl.textContent = 'Starter Plan';
      planStatusEl.className = 'pc-badge pc-threat-high';
      planStatusEl.textContent = '▲ Limit reached';
      planUsageTextEl.textContent = '4 / 4 cameras';
      planUsageBarEl.style.width = '100%';
    } else if (state.scenarioState === 'new_org') {
      planNameEl.textContent = 'Trial Plan';
      planStatusEl.className = 'pc-badge pc-device-online on-night';
      planStatusEl.textContent = '● 14 days left';
      planUsageTextEl.textContent = '0 / 2 cameras';
      planUsageBarEl.style.width = '0%';
    } else {
      planNameEl.textContent = 'Business Plan';
      planStatusEl.className = 'pc-badge pc-device-online on-night';
      planStatusEl.textContent = '● Active';
      planUsageTextEl.textContent = '4 / 12 cameras';
      planUsageBarEl.style.width = '33%';
    }
  }

  // 5. Unread Notifications Dot
  document.querySelectorAll('[data-unread-dot]').forEach((dot) => {
    dot.hidden = state.unreadNotifications <= 0;
  });

  // 6. Apply RBAC Permissions & Update Alert Bar
  const pageAllowed = permissions.applyPermissions(document, state.role);
  syncAlertBar();
  return pageAllowed;
}

function bindChromeInteractions() {
  // Static Branch switcher items fallback
  document.querySelectorAll('[data-site-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const siteId = btn.getAttribute('data-site-select');
      store.setSelectedSite(siteId);
      toast.showToast({
        level: 'info',
        title: 'Switched branch view',
        body: `Showing data for ${siteId === 'all' ? 'All sites' : siteId === 'site-tariq' ? 'Tariq Road kiosk' : 'Saddar branch'}.`
      });
    });
  });

  // Log out actions across topbar, mobile More sheet, and ops sidebar (NAV-05)
  document.querySelectorAll('[data-action="logout"]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      session.logout();
      urls.go('accounts:login');
    });
  });

  // Armed / Disarmed button in Topbar
  document.querySelectorAll('[data-armed-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const updatedSite = store.toggleSiteArmed();
      if (updatedSite) {
        toast.showToast({
          level: updatedSite.armed ? 'success' : 'medium',
          title: updatedSite.armed ? `${updatedSite.name} Armed` : `${updatedSite.name} Disarmed`,
          body: updatedSite.armed
            ? 'Intrusion & after-hours detectors are active until 10:30.'
            : 'Scheduled arming overridden until next window.'
        });
      }
    });
  });

  // Mark notifications read
  document.querySelectorAll('[data-mark-notifications-read]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.markAllNotificationsRead();
      toast.showToast({
        level: 'success',
        title: 'Notifications cleared',
        body: 'All recent alert notifications marked as read.'
      });
    });
  });

  // Global AI Search Form in Topbar
  const searchForm = document.getElementById('pc-global-search-form');
  if (searchForm && !searchForm.dataset.customBound) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = searchForm.querySelector('input[name="q"]');
      const query = (input?.value || '').trim();
      urls.go('incidents:list', query ? { q: query } : {});
    });
  }

  // Mobile "More" Navigation Sheet
  const moreBtn = document.getElementById('pc-mobile-more-btn');
  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      modal.openModal('pc-mobile-more-dialog');
    });
  }

  // Alert Bar Acknowledge Button
  const ackBtn = document.querySelector('[data-alert-bar-ack]');
  if (ackBtn) {
    ackBtn.addEventListener('click', () => {
      const targetAlert = store.getMostCriticalUnacknowledgedIncident();
      if (!targetAlert) return;
      recentlyAckedIncident = incidentState.transitionIncident(targetAlert.id, 'acknowledged');
      notify.stopCriticalAlertSound();
      syncChromeUI();
      toast.showToast({
        level: 'success',
        title: `${targetAlert.id} Acknowledged`,
        body: data.UX_COPY.acknowledgeDone,
        linkHref: urls.url('incidents:detail', { id: targetAlert.id }),
        linkText: 'Open incident clip →'
      });
    });
  }
}

function bindRealtimeGlobalListeners() {
  realtime.on('alert.new', (msg) => {
    const inc = msg.data;
    recentlyAckedIncident = null;
    escalationRemainingSec = store.getState().fastTimers ? 10 : 180;
    syncChromeUI();

    const detailUrl = urls.url('incidents:detail', { id: inc.id });
    toast.showToast({
      level: inc.level,
      title: `${inc.event} · ${inc.camera}`,
      body: `${inc.id} · ${inc.time} PKT · ${inc.site} (${inc.ruleId}, ${inc.confidencePct}%)`,
      linkHref: detailUrl,
      linkText: 'Open incident →'
    });

    notify.playAlertSound(inc.level);
    notify.sendBrowserAlertNotification({
      id: inc.id,
      level: inc.level,
      event: inc.event,
      camera: inc.camera,
      time: inc.time,
      url: detailUrl
    });
  });

  realtime.on('camera.status', (msg) => {
    const info = msg.data;
    toast.showToast({
      level: 'medium',
      title: info.status === 'agent_offline' ? `Agent offline · ${info.site}` : `Camera offline · ${info.camera}`,
      body: info.message
    });
  });

  realtime.on('evidence.ready', (msg) => {
    const ev = msg.data;
    toast.showToast({
      level: 'success',
      title: `Evidence clip ready (${ev.incidentId})`,
      body: `${ev.durationSec}s MP4 · SHA-256 ${ev.sha256Short}`,
      linkHref: urls.url('incidents:detail', { id: ev.incidentId }),
      linkText: 'Watch clip →'
    });
  });
}

function syncPublicAuthNav() {
  const sess = session.getSession();
  if (!sess) return;
  const authActions = document.querySelector('[data-public-auth-actions]');
  if (!authActions) return;
  const user = session.currentUser();
  const targetRoute = session.homeRoute(user);
  authActions.replaceChildren();
  const btn = document.createElement('a');
  btn.className = 'btn-pc';
  btn.href = urls.url(targetRoute);
  btn.textContent = 'Open dashboard';
  authActions.appendChild(btn);
}

/**
 * Main page entry point called by all `static/js/pages/*.js` modules.
 * @param {(ctx: object) => void|Promise<void>} [pageCallback]
 */
export async function boot(pageCallback) {
  const layout = document.body?.dataset?.layout || 'app';

  // Enforce session & staff/member layout guards before loading page content (Section 5.1)
  if (layout === 'app' || layout === 'print') {
    const guard = session.requireSession({ staff: false });
    if (!guard.allowed) return;
  } else if (layout === 'ops') {
    const guard = session.requireSession({ staff: true });
    if (!guard.allowed) return;
  } else {
    // Public / bare pages: if a session exists, ensure store reflects it
    const active = session.getSession();
    if (active) {
      store.setActiveSession({ userId: active.userId, orgId: active.orgId });
    }
  }

  await loadIncludes();
  highlightActiveNav();
  modal.bindModalTriggers(document);

  if (layout === 'public') {
    syncPublicAuthNav();
  }

  bindChromeInteractions();
  const pageAllowed = syncChromeUI();

  if (layout === 'app' && pageAllowed !== false) {
    bindRealtimeGlobalListeners();
    startEscalationCountdown();
    realtime.startDefaultRealtimeStream();
  }

  consumeFlashes();

  store.subscribe(() => {
    syncChromeUI();
  });

  if (pageAllowed !== false && typeof pageCallback === 'function') {
    await pageCallback({
      store,
      data,
      session,
      urls,
      realtime,
      render,
      format,
      permissions,
      incidentState,
      validate,
      modal,
      toast,
      flash,
      notify,
      resolveRootPath
    });
  }
}
