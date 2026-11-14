/**
 * Perceptra Phase 1 — Global Application Bootstrapper (F-06, Section 5.1)
 * Every page module calls `boot(pageInitFn)` which:
 * 1. Loads [data-include] partials and resolves [data-href] links
 * 2. Applies RBAC permissions & syncs topbar, sidebar, alert bar, and dev toolbar
 * 3. Starts the escalation countdown & simulated real-time event stream
 * 4. Executes the page-specific initialization callback
 */

import { loadIncludes, resolveRootPath, highlightActiveNav } from './core/include.js';
import * as store from './core/store.js';
import * as data from './mock/data.js';
import * as render from './core/render.js';
import * as format from './core/format.js';
import * as permissions from './core/permissions.js';
import * as incidentState from './core/incident-state.js';
import * as validate from './core/validate.js';
import * as modal from './core/modal.js';
import * as toast from './core/toast.js';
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
      openLink.href = resolveRootPath(`templates/incidents/incident_detail.html?id=${recentlyAckedIncident.id}`);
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
    openLink.href = resolveRootPath(`templates/incidents/incident_detail.html?id=${activeAlert.id}`);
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

  // 2. Open Incidents Badge Count
  const openCount = store.getOpenIncidentsCount();
  document.querySelectorAll('[data-open-incidents-count]').forEach((el) => {
    el.textContent = String(openCount);
    el.hidden = openCount === 0;
  });

  // 3. Selected Branch Site Label & Armed State
  const activeSite =
    state.sites.find((s) => s.id === state.selectedSiteId) || state.sites[0];
  const siteLabel =
    state.selectedSiteId === 'all' ? 'All sites (2)' : activeSite?.name || 'Saddar branch';

  document.querySelectorAll('[data-current-site-label]').forEach((el) => {
    el.textContent = siteLabel;
  });

  const isArmed = Boolean(activeSite?.armed);
  const armedText = isArmed ? `Armed until ${activeSite.armedUntil || '10:30'}` : 'Disarmed';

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
      planStatusEl.className = 'pc-badge pc-device-night-online';
      planStatusEl.textContent = '● 14 days left';
      planUsageTextEl.textContent = '0 / 2 cameras';
      planUsageBarEl.style.width = '0%';
    } else {
      planNameEl.textContent = 'Business Plan';
      planStatusEl.className = 'pc-badge pc-device-night-online';
      planStatusEl.textContent = '● Active';
      planUsageTextEl.textContent = '4 / 12 cameras';
      planUsageBarEl.style.width = '33%';
    }
  }

  // 5. Unread Notifications Dot
  document.querySelectorAll('[data-unread-dot]').forEach((dot) => {
    dot.hidden = state.unreadNotifications <= 0;
  });

  // 6. Dev Toolbar State Sync
  const rolePill = document.querySelector('[data-dev-current-role-pill]');
  if (rolePill) {
    rolePill.textContent = member.roleLabel;
  }

  document.querySelectorAll('[data-dev-role]').forEach((btn) => {
    const active = btn.getAttribute('data-dev-role') === state.role;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-dev-state]').forEach((btn) => {
    const active = btn.getAttribute('data-dev-state') === state.scenarioState;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  const soundBtn = document.getElementById('pc-dev-sound-toggle');
  const soundLabel = document.querySelector('[data-dev-sound-label]');
  if (soundBtn && soundLabel) {
    soundBtn.classList.toggle('active', state.soundEnabled);
    soundBtn.setAttribute('aria-pressed', String(state.soundEnabled));
    soundLabel.textContent = state.soundEnabled ? 'Sound: On' : 'Sound: Off';
  }

  const fastBtn = document.getElementById('pc-dev-fast-toggle');
  const fastLabel = document.querySelector('[data-dev-fast-label]');
  if (fastBtn && fastLabel) {
    fastBtn.classList.toggle('active', state.fastTimers);
    fastBtn.setAttribute('aria-pressed', String(state.fastTimers));
    fastLabel.textContent = state.fastTimers ? 'Fast timers: On' : 'Fast timers: Off';
  }

  // 7. Apply RBAC Permissions & Update Alert Bar
  permissions.applyPermissions(document, state.role);
  syncAlertBar();
}

function bindChromeInteractions() {
  // Branch switcher items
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
      const targetUrl = resolveRootPath(
        `templates/incidents/incident_list.html${query ? `?q=${encodeURIComponent(query)}` : ''}`
      );
      window.location.href = targetUrl;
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
        linkHref: resolveRootPath(`templates/incidents/incident_detail.html?id=${targetAlert.id}`),
        linkText: 'Open incident clip →'
      });
    });
  }

  // Dev Toolbar Panel Open / Close
  const devFab = document.getElementById('pc-dev-fab-btn');
  const devPanel = document.getElementById('pc-dev-panel');
  const devClose = document.getElementById('pc-dev-close-btn');

  if (devFab && devPanel) {
    devFab.addEventListener('click', () => {
      const willOpen = devPanel.hidden;
      devPanel.hidden = !willOpen;
      devFab.setAttribute('aria-expanded', String(willOpen));
    });
  }
  if (devClose && devPanel && devFab) {
    devClose.addEventListener('click', () => {
      devPanel.hidden = true;
      devFab.setAttribute('aria-expanded', 'false');
      devFab.focus();
    });
  }

  // Dev Toolbar: Role Switcher
  document.querySelectorAll('[data-dev-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = btn.getAttribute('data-dev-role');
      store.setRole(role);
      const member = store.getCurrentMember();
      toast.showToast({
        level: 'info',
        title: `Viewing as ${member.name}`,
        body: `Role switched to ${member.roleLabel}. UI permissions updated.`
      });
    });
  });

  // Dev Toolbar: Organisation State Switcher
  document.querySelectorAll('[data-dev-state]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextState = btn.getAttribute('data-dev-state');
      recentlyAckedIncident = null;
      store.setScenarioState(nextState);
      toast.showToast({
        level: 'info',
        title: `Scenario state: ${nextState}`,
        body: 'Organisation state updated across the workspace.'
      });
    });
  });

  // Dev Toolbar: Event Triggers
  document.querySelectorAll('[data-dev-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      recentlyAckedIncident = null;
      const trigger = btn.getAttribute('data-dev-trigger');
      if (trigger === 'critical_robbery') realtime.triggerCriticalRobbery();
      else if (trigger === 'high_weapon') realtime.triggerHighWeapon();
      else if (trigger === 'medium_loitering') realtime.triggerMediumLoitering();
      else if (trigger === 'low_tamper') realtime.triggerLowTamper();
      else if (trigger === 'camera_offline') realtime.triggerCameraOffline();
      else if (trigger === 'agent_offline') realtime.triggerAgentOffline();
      else if (trigger === 'clip_ready') realtime.triggerClipReady();
    });
  });

  // Dev Toolbar: Sound Toggle
  const soundToggle = document.getElementById('pc-dev-sound-toggle');
  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      const next = !store.getState().soundEnabled;
      store.setSoundEnabled(next);
      if (!next) notify.stopCriticalAlertSound();
    });
  }

  // Dev Toolbar: Fast Timers Toggle
  const fastToggle = document.getElementById('pc-dev-fast-toggle');
  if (fastToggle) {
    fastToggle.addEventListener('click', () => {
      const next = !store.getState().fastTimers;
      store.setFastTimers(next);
      startEscalationCountdown();
      toast.showToast({
        level: 'info',
        title: next ? 'Fast timers enabled (?fast=1)' : 'Standard timers restored',
        body: next
          ? '15m live limit → 15s; 3m escalation → 10s; 15m pairing → 30s.'
          : 'Timers running at real specification durations.'
      });
    });
  }

  // Dev Toolbar: Reset Demo
  const resetBtn = document.getElementById('pc-dev-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      recentlyAckedIncident = null;
      notify.stopCriticalAlertSound();
      store.resetDemo();
      toast.showToast({
        level: 'success',
        title: 'Demo state reset',
        body: 'Restored Al-Noor Mobile & Electronics initial dataset and Owner role.'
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

    const detailUrl = resolveRootPath(`templates/incidents/incident_detail.html?id=${inc.id}`);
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
      linkHref: resolveRootPath(`templates/incidents/incident_detail.html?id=${ev.incidentId}`),
      linkText: 'Watch clip →'
    });
  });
}

/**
 * Main page entry point called by all `static/js/pages/*.js` modules.
 * @param {(ctx: object) => void|Promise<void>} [pageCallback]
 */
export async function boot(pageCallback) {
  await loadIncludes();
  highlightActiveNav();
  modal.bindModalTriggers(document);
  bindChromeInteractions();
  bindRealtimeGlobalListeners();
  syncChromeUI();
  startEscalationCountdown();
  realtime.startDefaultRealtimeStream();

  store.subscribe(() => {
    syncChromeUI();
  });

  if (typeof pageCallback === 'function') {
    await pageCallback({
      store,
      data,
      realtime,
      render,
      format,
      permissions,
      incidentState,
      validate,
      modal,
      toast,
      notify,
      resolveRootPath
    });
  }
}
