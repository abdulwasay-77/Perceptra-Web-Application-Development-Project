/**
 * Perceptra Phase 1 — Evidence Portal PIN Gate Component (F-23, Spec 12.5 Fig. 26)
 * Enforces 4-6 digit PIN validation (default demo PIN: 4826 or 482910)
 * with a 5-attempt lockout guard before revealing evidence payloads.
 */

/**
 * Initialize a reusable numeric PIN unlock controller.
 * @param {object} config
 * @param {HTMLFormElement|null} config.formEl
 * @param {HTMLInputElement|null} config.inputEl
 * @param {HTMLElement|null} config.errorEl
 * @param {HTMLElement|null} config.attemptsBadgeEl
 * @param {number} [config.maxAttempts=5]
 * @param {string[]} [config.validPins=['4826', '482910']]
 * @param {(pin: string) => void} [config.onUnlock]
 * @param {() => void} [config.onLockout]
 */
export function initPinGate({
  formEl,
  inputEl,
  errorEl,
  attemptsBadgeEl,
  maxAttempts = 5,
  validPins = ['4826', '482910'],
  onUnlock,
  onLockout
}) {
  let attemptsUsed = 0;
  let lockedOut = false;

  const setError = (msg) => {
    if (!errorEl) return;
    const textNode = errorEl.querySelector('[data-alert-text]') || errorEl;
    if (msg) {
      textNode.textContent = msg;
      errorEl.hidden = false;
      if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
    } else {
      errorEl.hidden = true;
      if (inputEl) inputEl.setAttribute('aria-invalid', 'false');
    }
  };

  const syncBadge = () => {
    if (!attemptsBadgeEl) return;
    const left = Math.max(0, maxAttempts - attemptsUsed);
    attemptsBadgeEl.textContent = `${left} of ${maxAttempts} attempts remaining`;
  };

  syncBadge();

  if (inputEl) {
    inputEl.addEventListener('input', () => {
      inputEl.value = inputEl.value.replace(/\D/g, '').slice(0, 6);
      if (errorEl && !errorEl.hidden) setError('');
    });
  }

  if (formEl) {
    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      if (lockedOut) return;

      const entered = String(inputEl ? inputEl.value : '').trim();
      if (!/^\d{4,6}$/.test(entered)) {
        setError('Enter the 4-to-6 digit PIN shared separately (demo PIN: 4826).');
        if (inputEl) inputEl.focus();
        return;
      }

      if (validPins.includes(entered)) {
        setError('');
        if (typeof onUnlock === 'function') onUnlock(entered);
        return;
      }

      attemptsUsed += 1;
      syncBadge();
      const left = maxAttempts - attemptsUsed;
      if (left <= 0) {
        lockedOut = true;
        setError('Maximum PIN attempts exceeded. Access is temporarily locked for 15 minutes.');
        if (inputEl) inputEl.disabled = true;
        const submitBtn = formEl.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;
        if (typeof onLockout === 'function') onLockout();
        return;
      }

      setError(`Incorrect PIN. ${left} ${left === 1 ? 'attempt' : 'attempts'} left before temporary lock.`);
      if (inputEl) {
        inputEl.focus();
        inputEl.select();
      }
    });
  }

  return {
    reset() {
      attemptsUsed = 0;
      lockedOut = false;
      if (inputEl) {
        inputEl.disabled = false;
        inputEl.value = '';
      }
      const submitBtn = formEl?.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = false;
      setError('');
      syncBadge();
    },
    getAttemptsLeft() {
      return Math.max(0, maxAttempts - attemptsUsed);
    }
  };
}
