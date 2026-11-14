/**
 * Perceptra — Account Lockout Page Controller (Section 5.2, R4)
 * Counts down 15 minutes of demo time (30 seconds with fast timers).
 */

import { boot } from '../../app.js';

boot(({ store, session }) => {
  const countdownEl = document.getElementById('lk-countdown');
  const statusText = document.getElementById('lk-status-text');
  const retryBtn = document.getElementById('lk-retry-login-btn');

  const fastMode = Boolean(store.getState().fastTimers);
  const lockoutState = session.getLockoutState();
  let remainingSec = fastMode ? 30 : 15 * 60;

  if (lockoutState.remainingSec > 0) {
    remainingSec = lockoutState.remainingSec;
  }

  function formatMMSS(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function unlockAccount() {
    session.clearLockout();
    if (countdownEl) countdownEl.textContent = '00:00';
    if (statusText) {
      statusText.textContent = 'Lockout window elapsed. You may now sign in again safely.';
    }
    if (retryBtn) {
      retryBtn.classList.remove('disabled');
      retryBtn.removeAttribute('aria-disabled');
    }
  }

  if (countdownEl) countdownEl.textContent = formatMMSS(remainingSec);

  const timerId = window.setInterval(() => {
    remainingSec -= 1;
    if (remainingSec <= 0) {
      window.clearInterval(timerId);
      unlockAccount();
      return;
    }
    if (countdownEl) countdownEl.textContent = formatMMSS(remainingSec);
  }, 1000);

  window.addEventListener('pagehide', () => window.clearInterval(timerId));
});
