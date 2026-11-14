/**
 * Perceptra — Verify Email Page Controller (R4)
 */

import { boot } from '../../app.js';
import { PENDING_EMAIL_KEY } from './_shared.js';

boot(({ urls, toast }) => {
  const params = urls.currentParams();
  const state = params.view || 'pending';
  const email =
    params.email || sessionStorage.getItem(PENDING_EMAIL_KEY) || 'owner@newshop.example';

  const pendingPanel = document.getElementById('ve-pending-panel');
  const verifiedPanel = document.getElementById('ve-verified-panel');
  const expiredPanel = document.getElementById('ve-expired-panel');
  const targetEmailEl = document.getElementById('ve-target-email');
  const resendBtn = document.getElementById('ve-resend-btn');
  const requestNewBtn = document.getElementById('ve-request-fresh-btn');

  if (targetEmailEl) targetEmailEl.textContent = email;

  const showPanel = (target) => {
    if (pendingPanel) pendingPanel.hidden = target !== 'pending';
    if (verifiedPanel) verifiedPanel.hidden = target !== 'verified';
    if (expiredPanel) expiredPanel.hidden = target !== 'expired';
  };

  showPanel(state === 'verified' || state === 'expired' ? state : 'pending');

  if (resendBtn) {
    resendBtn.addEventListener('click', () => {
      resendBtn.disabled = true;
      toast.showToast({ level: 'info', title: `Verification link re-sent to ${email}.` });
      window.setTimeout(() => {
        resendBtn.disabled = false;
      }, 2500);
    });
  }

  if (requestNewBtn) {
    requestNewBtn.addEventListener('click', () => {
      toast.showToast({
        level: 'success',
        title: `Fresh verification email dispatched to ${email}.`
      });
      showPanel('pending');
    });
  }
});
