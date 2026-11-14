/**
 * Perceptra Phase 1 — Bare Error Page Bootstrapper (F-26, 404 & 500)
 * Loads the shared bare header partial and binds optional retry action.
 */

import { boot } from '../../app.js';

boot(({ session, urls }) => {
  const retryBtn = document.getElementById('err-retry-btn');
  retryBtn?.addEventListener('click', () => {
    window.location.reload();
  });

  // J12: 404 page links to the landing page when logged out, or dashboard when logged in
  const activeSession = session.getSession();
  const primaryBtn = document.getElementById('err-primary-cta');
  const secondaryBtn = document.getElementById('err-secondary-cta');

  if (primaryBtn) {
    if (activeSession) {
      const user = session.currentUser();
      primaryBtn.href = urls.url(session.homeRoute(user));
      primaryBtn.innerHTML = '<i class="bi bi-grid-1x2 me-1" aria-hidden="true"></i><span>Back to dashboard</span>';
      if (secondaryBtn) {
        secondaryBtn.href = urls.url('public:landing');
        secondaryBtn.hidden = false;
      }
    } else {
      primaryBtn.href = urls.url('public:landing');
      primaryBtn.innerHTML = '<i class="bi bi-house me-1" aria-hidden="true"></i><span>Back to Perceptra</span>';
      if (secondaryBtn) {
        secondaryBtn.href = urls.url('accounts:login');
        secondaryBtn.innerHTML = '<i class="bi bi-box-arrow-in-right me-1" aria-hidden="true"></i><span>Log in</span>';
      }
    }
  }
});
