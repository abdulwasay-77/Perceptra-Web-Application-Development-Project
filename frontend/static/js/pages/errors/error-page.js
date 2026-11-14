/**
 * Perceptra Phase 1 — Bare Error Page Bootstrapper (F-26, 404 & 500)
 * Loads the shared bare header partial and binds optional retry action.
 */

import { boot } from '../../app.js';

boot(() => {
  const retryBtn = document.getElementById('err-retry-btn');
  retryBtn?.addEventListener('click', () => {
    window.location.reload();
  });
});
