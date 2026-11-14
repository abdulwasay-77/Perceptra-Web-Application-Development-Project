/**
 * Perceptra Phase 1 — Public One-Tap Email Acknowledge Landing Controller (F-23, FR-AL-07)
 * Supports ?state=confirm|done|used|expired and transitions INC-0042 to acknowledged.
 */

import { boot } from '../../app.js';

boot(({ store, data, incidentState, toast, resolveRootPath }) => {
  const params = new URLSearchParams(window.location.search);
  const explicitState = params.get('state');
  const incidentId = params.get('id') || 'INC-0042';

  const incidents = store.getState().incidents || data.INCIDENTS || [];
  const inc = incidents.find((i) => i.id === incidentId) || incidents[0];
  if (!inc) return;

  const confirmPanel = document.getElementById('ea-confirm-panel');
  const donePanel = document.getElementById('ea-done-panel');
  const usedPanel = document.getElementById('ea-used-panel');
  const expiredPanel = document.getElementById('ea-expired-panel');
  const confirmBtn = document.getElementById('ea-confirm-btn');
  const doneCopyEl = document.getElementById('ea-done-copy');
  const usedActorEl = document.getElementById('ea-used-actor');

  document.querySelectorAll('[data-ea-inc-summary]').forEach((el) => {
    el.textContent = `${inc.id} · ${inc.event} · ${inc.site} (${inc.camera}) · ${inc.time} PKT`;
  });

  document.querySelectorAll('[data-ea-detail-link]').forEach((link) => {
    link.href = `${resolveRootPath('templates/incidents/incident_detail.html')}?id=${encodeURIComponent(inc.id)}`;
  });

  function showPanel(state) {
    if (confirmPanel) confirmPanel.hidden = state !== 'confirm';
    if (donePanel) donePanel.hidden = state !== 'done';
    if (usedPanel) usedPanel.hidden = state !== 'used';
    if (expiredPanel) expiredPanel.hidden = state !== 'expired';
  }

  let initialState = explicitState;
  if (!initialState) {
    initialState = inc.status !== 'new' ? 'used' : 'confirm';
  }

  if (doneCopyEl) {
    doneCopyEl.textContent = data.UX_COPY?.acknowledgeDone || 'Acknowledged. Escalation stopped.';
  }
  if (usedActorEl) {
    usedActorEl.textContent = inc.acknowledgedBy || 'Ali Raza (Manager)';
  }

  showPanel(['confirm', 'done', 'used', 'expired'].includes(initialState) ? initialState : 'confirm');

  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      incidentState.transitionIncident(inc.id, 'acknowledged', {
        note: 'Acknowledged via one-tap email token link.'
      });
      toast.show(`${inc.id} acknowledged. Escalation countdown halted.`, 'success');
      showPanel('done');
    });
  }
});
