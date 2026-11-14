/**
 * Perceptra Phase 1 — Developer & Reviewer Hub Page Controller (F-06)
 * Boots the full Night Scan app shell, renders the live incident store feed via
 * <template> + render.js, and wires the M2 simulation testbed buttons.
 */

import { boot } from '../app.js';

boot(({ store, render, realtime, incidentState, permissions, toast }) => {
  const tbody = document.getElementById('hub-live-incidents-tbody');
  const rowTpl = document.getElementById('hub-incident-row-tpl');
  const roleTextEl = document.getElementById('hub-active-role-text');
  const summaryEl = document.getElementById('hub-incident-summary');

  function renderHubFeed() {
    const state = store.getState();
    const member = store.getCurrentMember();

    if (roleTextEl) {
      roleTextEl.textContent = `${member.roleLabel} (${member.name})`;
    }

    document.querySelectorAll('[data-hub-role]').forEach((btn) => {
      const isCurrent = btn.getAttribute('data-hub-role') === state.role;
      btn.className = isCurrent ? 'btn-pc py-1 px-3' : 'btn-pc-tint py-1 px-3';
      btn.setAttribute('aria-pressed', String(isCurrent));
    });

    const topIncidents = state.incidents.slice(0, 4);
    if (summaryEl) {
      summaryEl.textContent = `Showing latest 4 of ${state.incidents.length} incidents`;
    }

    render.renderList(tbody, rowTpl, topIncidents, (frag, item) => {
      const threatSlot = frag.querySelector('[data-slot="threat-badge"]');
      if (threatSlot) {
        threatSlot.appendChild(render.createThreatBadge(item.level));
      }

      const statusSlot = frag.querySelector('[data-slot="status-badge"]');
      if (statusSlot) {
        statusSlot.appendChild(render.createStatusBadge(item.status, item.acknowledgedBy || item.assignee));
      }

      const actionSlot = frag.querySelector('[data-slot="row-action"]');
      if (actionSlot) {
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
              body: `Status updated by ${member.name} in store.js.`
            });
          });
          actionSlot.appendChild(ackBtn);
        } else {
          const openLink = document.createElement('a');
          openLink.href = `templates/incidents/incident_detail.html?id=${item.id}`;
          openLink.className = 'btn-pc-tint py-1 px-3 pc-small';
          openLink.textContent = 'View';
          actionSlot.appendChild(openLink);
        }
      }
    });
  }

  // Role buttons in Hub Testbed
  document.querySelectorAll('[data-hub-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = btn.getAttribute('data-hub-role');
      store.setRole(role);
    });
  });

  // Trigger buttons in Hub Testbed
  document.querySelectorAll('[data-hub-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const trigger = btn.getAttribute('data-hub-trigger');
      if (trigger === 'critical_robbery') realtime.triggerCriticalRobbery();
      else if (trigger === 'high_weapon') realtime.triggerHighWeapon();
      else if (trigger === 'medium_loitering') realtime.triggerMediumLoitering();
      else if (trigger === 'low_tamper') realtime.triggerLowTamper();
      else if (trigger === 'clip_ready') realtime.triggerClipReady();
    });
  });

  // Toggle Mockup Panel button
  const openDevBtn = document.getElementById('hub-open-dev-panel-btn');
  const devFabBtn = document.getElementById('pc-dev-fab-btn');
  if (openDevBtn && devFabBtn) {
    openDevBtn.addEventListener('click', () => {
      devFabBtn.click();
    });
  }

  renderHubFeed();
  store.subscribe(renderHubFeed);
});
