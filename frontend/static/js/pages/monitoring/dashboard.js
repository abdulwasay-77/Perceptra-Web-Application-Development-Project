/**
 * Perceptra Phase 1 — Operations Dashboard Controller (F-07, Spec 12.4 & Fig. 21)
 * Renders:
 * - Role-aware welcome banner ("Good evening, Hina", armed state, Viewer snapshot notice)
 * - State banners (trial_ending, expired, limit_reached) & New Organisation Onboarding checklist
 * - 4 KPI tiles with tabular counters
 * - Dark camera grid preview with `scene.js` canvas snapshots & 30s refresh simulation
 * - Live alert feed with scene thumbnails & real-time WebSocket highlight
 * - Open incidents table with inline Acknowledge & real CSV export
 * - Sites & Arming card with Owner/Manager Arm/Disarm toggle
 */

import { boot } from '../../app.js';
import { drawSceneToCanvas } from '../../components/scene.js';

boot(({ store, data, render, permissions, incidentState, toast }) => {
  const trialBanner = document.getElementById('dash-banner-trial');
  const expiredBanner = document.getElementById('dash-banner-expired');
  const limitBanner = document.getElementById('dash-banner-limit');
  const onboardingSection = document.getElementById('dash-onboarding-section');
  const activeWorkspace = document.getElementById('dash-active-workspace');
  const greetingEl = document.querySelector('[data-dash-greeting]');
  const subtitleEl = document.getElementById('dash-welcome-subtitle');

  const camGridEl = document.getElementById('dash-camera-grid');
  const camTileTpl = document.getElementById('dash-camera-tile-tpl');
  const feedListEl = document.getElementById('dash-live-feed-list');
  const feedItemTpl = document.getElementById('dash-feed-item-tpl');
  const incTbodyEl = document.getElementById('dash-incidents-tbody');
  const incRowTpl = document.getElementById('dash-inc-row-tpl');
  const sitesListEl = document.getElementById('dash-sites-list');
  const siteItemTpl = document.getElementById('dash-site-item-tpl');

  function getFilteredIncidents(state) {
    if (state.selectedSiteId === 'all') return state.incidents;
    return state.incidents.filter((inc) => inc.siteId === state.selectedSiteId);
  }

  function renderDashboard() {
    const state = store.getState();
    const member = store.getCurrentMember();
    const firstName = member.name.split(' ')[0];

    // 1. Greeting & Scenario Banners
    if (greetingEl) {
      greetingEl.textContent = `Good evening, ${firstName}`;
    }

    if (trialBanner) trialBanner.hidden = state.scenarioState !== 'trial_ending';
    if (expiredBanner) expiredBanner.hidden = state.scenarioState !== 'expired';
    if (limitBanner) limitBanner.hidden = state.scenarioState !== 'limit_reached';

    const isNewOrg = state.scenarioState === 'new_org';
    if (onboardingSection) onboardingSection.hidden = !isNewOrg;
    if (activeWorkspace) activeWorkspace.hidden = isNewOrg;

    const activeSite =
      state.sites.find((s) => s.id === state.selectedSiteId) || state.sites[0];
    const armedPhrase = activeSite?.armed
      ? `armed until ${activeSite.armedUntil || '10:30'}`
      : 'currently disarmed';

    const openList = getFilteredIncidents(state).filter(
      (i) => i.date === '2026-12-04' && i.status !== 'resolved' && i.status !== 'false_alarm'
    );

    if (subtitleEl) {
      if (isNewOrg) {
        subtitleEl.textContent = data.UX_COPY.emptyDashboard;
      } else if (state.scenarioState === 'expired') {
        subtitleEl.textContent = data.UX_COPY.subscriptionExpired;
      } else {
        subtitleEl.textContent = `${activeSite.name} is ${armedPhrase} · 4 of 5 cameras online · ${openList.length} open incidents today.`;
      }
    }

    if (isNewOrg) return;

    // 2. KPI Tiles
    const kpiOpenEl = document.getElementById('dash-kpi-open');
    const kpiBreakdownEl = document.getElementById('dash-kpi-open-breakdown');
    if (kpiOpenEl) kpiOpenEl.textContent = String(openList.length);
    if (kpiBreakdownEl) {
      const crit = openList.filter((i) => i.level === 'critical').length;
      const high = openList.filter((i) => i.level === 'high').length;
      const med = openList.filter((i) => i.level === 'medium').length;
      kpiBreakdownEl.replaceChildren();

      const b1 = document.createElement('span');
      b1.className = 'pc-badge pc-threat-critical';
      b1.textContent = `⬣ ${crit} Crit`;

      const b2 = document.createElement('span');
      b2.className = 'pc-badge pc-threat-high';
      b2.textContent = `▲ ${high} High`;

      const b3 = document.createElement('span');
      b3.className = 'pc-badge pc-threat-medium';
      b3.textContent = `◆ ${med} Med`;

      kpiBreakdownEl.append(b1, b2, b3);
    }

    // 3. Dark Camera Grid Preview (top 4 cameras)
    const previewCams = state.cameras.slice(0, 4);
    const canLive = permissions.can(state.role, 'live.view');

    render.renderList(camGridEl, camTileTpl, previewCams, (frag, cam) => {
      const tileEl = frag.querySelector('[data-cam-tile]');
      const canvas = frag.querySelector('[data-cam-canvas]');
      const statusBadge = frag.querySelector('[data-cam-status-badge]');
      const alertSlot = frag.querySelector('[data-cam-alert-slot]');
      const actionLink = frag.querySelector('[data-cam-action-link]');

      if (tileEl) {
        tileEl.classList.toggle('is-alerting', Boolean(cam.alerting));
      }
      if (statusBadge) {
        if (cam.status === 'offline') {
          statusBadge.className = 'pc-badge pc-device-night-offline';
          statusBadge.textContent = '○ Offline';
        } else {
          statusBadge.className = 'pc-badge pc-device-night-online';
          statusBadge.textContent = `● ${cam.statusText}`;
        }
      }
      if (alertSlot && cam.alerting) {
        const badge = document.createElement('span');
        badge.className = 'pc-badge pc-threat-critical';
        badge.textContent = '⬣ CRITICAL · R-ROB-2 81%';
        alertSlot.appendChild(badge);
      }
      if (actionLink) {
        if (canLive) {
          actionLink.href = `live_view.html?id=${cam.id}`;
          actionLink.textContent = 'Live view →';
        } else {
          actionLink.href = `camera_wall.html?id=${cam.id}`;
          actionLink.textContent = 'Snapshot →';
        }
      }
      if (canvas) {
        canvas.setAttribute('aria-label', `${cam.name} camera scene (${cam.statusText})`);
        drawSceneToCanvas(canvas, {
          preset: cam.scenePreset,
          zones: cam.zones,
          showCaption: false
        });
      }
    });

    // 4. Live Alert Feed (Top 4 alerts)
    const recentFeed = getFilteredIncidents(state).slice(0, 4);
    render.renderList(feedListEl, feedItemTpl, recentFeed, (frag, item) => {
      const canvas = frag.querySelector('[data-feed-canvas]');
      const threatSlot = frag.querySelector('[data-slot="threat-badge"]');
      const statusSlot = frag.querySelector('[data-slot="status-badge"]');
      const actionsSlot = frag.querySelector('[data-slot="feed-actions"]');

      if (canvas) {
        canvas.setAttribute('aria-label', `${item.event} thumbnail on ${item.camera}`);
        drawSceneToCanvas(canvas, {
          preset: item.scenePreset || 'cash_counter_robbery',
          showCaption: false
        });
      }
      if (threatSlot) {
        threatSlot.appendChild(render.createThreatBadge(item.level));
      }
      if (statusSlot) {
        statusSlot.appendChild(render.createStatusBadge(item.status, item.acknowledgedBy || item.assignee));
      }
      if (actionsSlot) {
        if (item.status === 'new' && permissions.can(state.role, 'incident.act')) {
          const ackBtn = document.createElement('button');
          ackBtn.type = 'button';
          ackBtn.className = 'btn-pc py-1 px-2 pc-small';
          ackBtn.textContent = 'Acknowledge';
          ackBtn.addEventListener('click', () => {
            incidentState.transitionIncident(item.id, 'acknowledged');
            toast.showToast({
              level: 'success',
              title: `${item.id} Acknowledged`,
              body: data.UX_COPY.acknowledgeDone
            });
          });
          actionsSlot.appendChild(ackBtn);
        }

        const openLink = document.createElement('a');
        openLink.href = `../incidents/incident_detail.html?id=${item.id}`;
        openLink.className = 'btn-pc-tint py-1 px-2 pc-small';
        openLink.textContent = 'Open';
        actionsSlot.appendChild(openLink);
      }
    });

    // 5. Open & Today's Incidents Table (Top 5)
    const tableIncidents = getFilteredIncidents(state).slice(0, 5);
    render.renderList(incTbodyEl, incRowTpl, tableIncidents, (frag, item) => {
      const incLink = frag.querySelector('[data-inc-link]');
      const threatSlot = frag.querySelector('[data-slot="threat-badge"]');
      const statusSlot = frag.querySelector('[data-slot="status-badge"]');
      const actionsSlot = frag.querySelector('[data-slot="row-actions"]');

      if (incLink) {
        incLink.href = `../incidents/incident_detail.html?id=${item.id}`;
      }
      if (threatSlot) {
        threatSlot.appendChild(render.createThreatBadge(item.level));
      }
      if (statusSlot) {
        statusSlot.appendChild(render.createStatusBadge(item.status, item.acknowledgedBy || item.assignee));
      }
      if (actionsSlot) {
        const group = document.createElement('div');
        group.className = 'd-inline-flex gap-1';

        if (item.status === 'new' && permissions.can(state.role, 'incident.act')) {
          const ackBtn = document.createElement('button');
          ackBtn.type = 'button';
          ackBtn.className = 'btn-pc py-1 px-3 pc-small';
          ackBtn.textContent = 'Acknowledge';
          ackBtn.addEventListener('click', () => {
            incidentState.transitionIncident(item.id, 'acknowledged');
            toast.showToast({
              level: 'success',
              title: `${item.id} Acknowledged`,
              body: data.UX_COPY.acknowledgeDone
            });
          });
          group.appendChild(ackBtn);
        }

        const viewLink = document.createElement('a');
        viewLink.href = `../incidents/incident_detail.html?id=${item.id}`;
        viewLink.className = 'btn-pc-tint py-1 px-3 pc-small';
        viewLink.textContent = 'Details';
        group.appendChild(viewLink);
        actionsSlot.appendChild(group);
      }
    });

    // 6. Sites & Arming Card
    render.renderList(sitesListEl, siteItemTpl, state.sites, (frag, site) => {
      const siteLink = frag.querySelector('[data-site-link]');
      const agentBadgeSlot = frag.querySelector('[data-slot="agent-badge"]');
      const armSlot = frag.querySelector('[data-slot="site-arm-action"]');
      const offlineWarn = frag.querySelector('[data-site-offline-warning]');
      const offlineText = frag.querySelector('[data-site-offline-text]');

      if (siteLink) {
        siteLink.href = `../sites/site_detail.html?id=${site.id}`;
      }
      if (agentBadgeSlot) {
        agentBadgeSlot.appendChild(
          render.createDeviceBadge(
            site.agentStatus,
            false,
            site.agentStatus === 'online' ? `Online · ${site.camerasOnline}/${site.camerasTotal} cams` : 'Agent offline'
          )
        );
      }
      if (offlineWarn && offlineText && site.agentStatus === 'offline') {
        offlineWarn.hidden = false;
        offlineText.textContent =
          site.id === 'site-tariq' ? data.UX_COPY.agentOfflineTariq : data.UX_COPY.agentOffline;
      }
      if (armSlot) {
        if (permissions.can(state.role, 'sites.arm')) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = site.armed ? 'btn-pc-confirm py-1 px-3 pc-small' : 'btn-pc-tint py-1 px-3 pc-small';
          btn.textContent = site.armed ? `Armed (${site.armedUntil})` : 'Arm site';
          btn.addEventListener('click', () => {
            store.toggleSiteArmed(site.id);
          });
          armSlot.appendChild(btn);
        } else {
          const chip = document.createElement('span');
          chip.className = site.armed ? 'pc-badge pc-device-online' : 'pc-badge pc-device-disabled';
          chip.textContent = site.armed ? `● Armed until ${site.armedUntil}` : '— Disarmed';
          armSlot.appendChild(chip);
        }
      }
    });
  }

  // Load sample data button from New Org onboarding checklist
  const loadDemoBtn = document.getElementById('dash-load-demo-data-btn');
  if (loadDemoBtn) {
    loadDemoBtn.addEventListener('click', () => {
      store.setScenarioState('normal');
      toast.showToast({
        level: 'success',
        title: 'Sample data loaded',
        body: 'Restored Al-Noor Mobile & Electronics active workspace.'
      });
    });
  }

  // Refresh snapshots button + 30s simulated snapshot refresh
  const refreshBtn = document.getElementById('dash-refresh-cams-btn');
  const refreshLabel = document.getElementById('dash-refresh-cams-label');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      renderDashboard();
      if (refreshLabel) refreshLabel.textContent = 'Refreshed just now';
      toast.showToast({
        level: 'info',
        title: 'Camera snapshots updated',
        body: 'Fetched latest keyframes from Saddar branch Agent v1.0.0.'
      });
    });
  }

  // Export CSV button
  const exportCsvBtn = document.getElementById('dash-export-csv-btn');
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      const rows = getFilteredIncidents(store.getState()).slice(0, 15);
      const headers = ['Incident ID', 'Event', 'Camera', 'Site', 'Date', 'Time (PKT)', 'Level', 'Status', 'Rule ID', 'Confidence %'];
      const csvLines = [
        headers.join(','),
        ...rows.map((r) =>
          [r.id, `"${r.event}"`, `"${r.camera}"`, `"${r.site}"`, r.date, r.time, r.level, r.status, r.ruleId, r.confidencePct].join(',')
        )
      ];
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'perceptra-incidents-2026-12-04.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.showToast({
        level: 'success',
        title: 'CSV exported',
        body: `Downloaded ${rows.length} incidents to perceptra-incidents-2026-12-04.csv.`
      });
    });
  }

  renderDashboard();
  store.subscribe(renderDashboard);
});
