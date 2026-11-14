/**
 * Perceptra Phase 1 — Accounts & Authentication Flows Controller (F-22)
 * Handles all 9 auth pages under templates/accounts/:
 * signup, verify_email, login (error + 5-attempt lockout + ?2fa=1 TOTP),
 * password_reset_request, password_reset_sent, password_reset_confirm,
 * password_reset_done, accept_invite, and lockout countdown.
 */

import { boot } from '../app.js';
import { validateField } from '../core/validate.js';

const MAX_LOGIN_ATTEMPTS = 5;
const ATTEMPTS_KEY = 'perceptra_login_attempts';
const LOCK_UNTIL_KEY = 'perceptra_lock_until';
const PENDING_EMAIL_KEY = 'perceptra_pending_email';

/**
 * Evaluate password strength against baseline security rules.
 * @param {string} value
 * @returns {{ minLen: boolean, hasLetter: boolean, hasDigitOrSymbol: boolean, allMet: boolean }}
 */
function evaluatePasswordRules(value) {
  const str = String(value || '');
  const minLen = str.length >= 8;
  const hasLetter = /[A-Za-z]/.test(str);
  const hasDigitOrSymbol = /[\d!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(str);
  return {
    minLen,
    hasLetter,
    hasDigitOrSymbol,
    allMet: minLen && hasLetter && hasDigitOrSymbol
  };
}

/**
 * Attach accessible show/hide toggle behavior to every [data-password-toggle].
 * @param {ParentNode} root
 */
function bindPasswordToggles(root = document) {
  root.querySelectorAll('[data-password-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-password-toggle');
      const input = targetId ? document.getElementById(targetId) : btn.closest('.pc-password-wrap')?.querySelector('input');
      if (!input) return;
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      btn.setAttribute('aria-pressed', reveal ? 'true' : 'false');
      btn.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
      const icon = btn.querySelector('i');
      if (icon) {
        icon.className = reveal ? 'bi bi-eye-slash' : 'bi bi-eye';
      }
    });
  });
}

/**
 * Bind live password checklist feedback positioned above password inputs.
 * Keeps fixed layout height cleanly by toggling .is-met without hiding items.
 * @param {HTMLInputElement|null} inputEl
 * @param {HTMLElement|null} listEl
 */
function bindPasswordRuleHints(inputEl, listEl) {
  if (!inputEl || !listEl) return;

  const update = () => {
    const res = evaluatePasswordRules(inputEl.value);
    const map = {
      minLen: res.minLen,
      hasLetter: res.hasLetter,
      hasDigitOrSymbol: res.hasDigitOrSymbol
    };
    listEl.querySelectorAll('[data-rule]').forEach((item) => {
      const key = item.getAttribute('data-rule');
      const met = Boolean(map[key]);
      item.classList.toggle('is-met', met);
      const icon = item.querySelector('i');
      if (icon) {
        icon.className = met ? 'bi bi-check-circle-fill' : 'bi bi-circle';
      }
    });
  };

  inputEl.addEventListener('input', update);
  update();
}

/**
 * Bind blur/input/submit accessible validation using core validate helpers.
 * @param {HTMLFormElement|null} formEl
 * @param {(formData: FormData, event: SubmitEvent) => void} onValidSubmit
 * @param {(field: HTMLElement) => string|null} [customValidator]
 */
function bindAuthForm(formEl, onValidSubmit, customValidator) {
  if (!formEl) return;
  formEl.setAttribute('novalidate', 'novalidate');

  const controls = () =>
    Array.from(formEl.querySelectorAll('input, select, textarea')).filter(
      (el) => el.type !== 'submit' && el.type !== 'button' && el.type !== 'checkbox' && el.type !== 'hidden'
    );

  controls().forEach((el) => {
    if (!el.hasAttribute('aria-invalid')) {
      el.setAttribute('aria-invalid', 'false');
    }
  });

  formEl.addEventListener(
    'blur',
    (e) => {
      const target = e.target;
      if (target && target.matches && target.matches('input, select, textarea')) {
        validateField(target, customValidator);
      }
    },
    true
  );

  formEl.addEventListener('input', (e) => {
    const target = e.target;
    if (target && target.classList && target.classList.contains('is-invalid')) {
      validateField(target, customValidator);
    }
  });

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstInvalid = null;
    controls().forEach((field) => {
      const ok = validateField(field, customValidator);
      if (!ok && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    onValidSubmit(new FormData(formEl), e);
  });
}

function getKnownEmails(data) {
  const members = Array.isArray(data.MEMBERS) ? data.MEMBERS : [];
  const emails = members.map((m) => String(m.email || '').trim().toLowerCase()).filter(Boolean);
  if (!emails.includes('hina@alnoor.example')) emails.push('hina@alnoor.example');
  return emails;
}

function setBannerError(el, msg) {
  if (!el) return;
  const textEl = el.querySelector('[data-alert-text]') || el;
  if (msg) {
    textEl.textContent = msg;
    el.hidden = false;
  } else {
    el.hidden = true;
  }
}

boot(({ store, data, toast, resolveRootPath }) => {
  const page = document.body?.dataset?.accountPage || '';
  const params = new URLSearchParams(window.location.search);
  bindPasswordToggles(document);

  if (page === 'signup') {
    const form = document.getElementById('su-form');
    const nameInput = document.getElementById('su-name');
    const emailInput = document.getElementById('su-email');
    const pwInput = document.getElementById('su-password');
    const pwRulesList = document.getElementById('su-password-rules');
    const bannerErr = document.getElementById('su-form-alert');
    const planNotice = document.getElementById('su-plan-badge');
    const demoTakenBtn = document.getElementById('su-fill-existing-btn');
    const knownEmails = getKnownEmails(data);

    const selectedPlan = params.get('plan');
    if (planNotice && selectedPlan) {
      planNotice.textContent = `Selected plan: ${selectedPlan.toUpperCase()} (simulated after verification)`;
      planNotice.hidden = false;
    }

    bindPasswordRuleHints(pwInput, pwRulesList);

    if (demoTakenBtn && emailInput) {
      demoTakenBtn.addEventListener('click', () => {
        if (nameInput && !nameInput.value) nameInput.value = 'Tariq Mehmood';
        emailInput.value = 'hina@alnoor.example';
        emailInput.focus();
        validateField(emailInput, customSignupValidator);
      });
    }

    function customSignupValidator(field) {
      if (field.id === 'su-email') {
        const val = String(field.value || '').trim().toLowerCase();
        if (val && knownEmails.includes(val)) {
          return `An account with ${val} already exists. Please log in instead.`;
        }
      }
      if (field.id === 'su-password') {
        const res = evaluatePasswordRules(field.value);
        if (!res.allMet) {
          return 'Password must meet all 3 security rules above before continuing.';
        }
      }
      return null;
    }

    bindAuthForm(
      form,
      (fd) => {
        const email = String(fd.get('email') || '').trim();
        setBannerError(bannerErr, '');
        sessionStorage.setItem(PENDING_EMAIL_KEY, email);
        toast.show('Account created (demo). Check your inbox to verify.', 'success');
        window.location.href = `verify_email.html?email=${encodeURIComponent(email)}`;
      },
      customSignupValidator
    );
    return;
  }

  if (page === 'verify_email') {
    const state = params.get('state') || 'pending';
    const email = params.get('email') || sessionStorage.getItem(PENDING_EMAIL_KEY) || 'owner@newshop.example';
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
        toast.show(`Verification link re-sent to ${email}.`, 'info');
        window.setTimeout(() => {
          resendBtn.disabled = false;
        }, 2500);
      });
    }

    if (requestNewBtn) {
      requestNewBtn.addEventListener('click', () => {
        toast.show(`Fresh verification email dispatched to ${email}.`, 'success');
        showPanel('pending');
      });
    }
    return;
  }

  if (page === 'login') {
    const credentialsPanel = document.getElementById('lg-credentials-panel');
    const totpPanel = document.getElementById('lg-2fa-panel');
    const form = document.getElementById('lg-form');
    const totpForm = document.getElementById('lg-2fa-form');
    const emailInput = document.getElementById('lg-email');
    const pwInput = document.getElementById('lg-password');
    const otpInput = document.getElementById('lg-otp-code');
    const formAlert = document.getElementById('lg-form-alert');
    const otpAlert = document.getElementById('lg-2fa-alert');
    const fillWrongBtn = document.getElementById('lg-sim-fail-btn');
    const backCredBtn = document.getElementById('lg-back-creds-btn');

    const is2faQuery = params.get('2fa') === '1';

    function showStep(step) {
      if (credentialsPanel) credentialsPanel.hidden = step !== 'creds';
      if (totpPanel) totpPanel.hidden = step !== '2fa';
    }

    showStep(is2faQuery ? '2fa' : 'creds');

    function recordFailedAttempt() {
      const prev = Number(sessionStorage.getItem(ATTEMPTS_KEY) || 0);
      const next = prev + 1;
      sessionStorage.setItem(ATTEMPTS_KEY, String(next));
      const remaining = MAX_LOGIN_ATTEMPTS - next;
      if (remaining <= 0) {
        const fastMode = Boolean(store.getState().fastTimers) || params.get('fast') === '1';
        const durationMs = fastMode ? 12000 : 15 * 60 * 1000;
        sessionStorage.setItem(LOCK_UNTIL_KEY, String(Date.now() + durationMs));
        window.location.href = `lockout.html${fastMode ? '?fast=1' : ''}`;
        return;
      }
      setBannerError(
        formAlert,
        `Email or password did not match our Phase 1 demo records. ${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} left before temporary 15-minute lockout.`
      );
      if (pwInput) {
        pwInput.focus();
        pwInput.select();
      }
    }

    if (fillWrongBtn) {
      fillWrongBtn.addEventListener('click', () => {
        if (emailInput && !emailInput.value) emailInput.value = 'hina@alnoor.example';
        if (pwInput) pwInput.value = 'wrongpass';
        recordFailedAttempt();
      });
    }

    if (backCredBtn) {
      backCredBtn.addEventListener('click', () => {
        setBannerError(otpAlert, '');
        showStep('creds');
      });
    }

    bindAuthForm(form, (fd) => {
      const email = String(fd.get('email') || '').trim().toLowerCase();
      const pw = String(fd.get('password') || '');
      const member = (data.MEMBERS || []).find((m) => String(m.email || '').toLowerCase() === email);

      if (!member || pw === 'wrongpass' || pw.length < 6) {
        recordFailedAttempt();
        return;
      }

      sessionStorage.removeItem(ATTEMPTS_KEY);
      setBannerError(formAlert, '');
      sessionStorage.setItem(PENDING_EMAIL_KEY, member.email);

      if (member.twoFactorEnabled) {
        showStep('2fa');
        if (otpInput) otpInput.focus();
        return;
      }

      store.setRole(member.role);
      toast.show(`Signed in as ${member.name} (${member.roleLabel}).`, 'success');
      window.location.href = resolveRootPath('templates/monitoring/dashboard.html');
    });

    bindAuthForm(
      totpForm,
      (fd) => {
        const code = String(fd.get('otp') || '').trim();
        if (!/^\d{6}$/.test(code) || code === '000000') {
          setBannerError(otpAlert, 'Invalid 6-digit verification code. Try demo code 482910.');
          if (otpInput) otpInput.focus();
          return;
        }
        sessionStorage.removeItem(ATTEMPTS_KEY);
        toast.show('Two-factor check passed. Opening Saddar branch dashboard.', 'success');
        window.location.href = resolveRootPath('templates/monitoring/dashboard.html');
      },
      (field) => {
        if (field.id === 'lg-otp-code' && !/^\d{6}$/.test(String(field.value || '').trim())) {
          return 'Enter a valid 6-digit authenticator code (e.g. 482910).';
        }
        return null;
      }
    );
    return;
  }

  if (page === 'password_reset_request') {
    const form = document.getElementById('prr-form');
    bindAuthForm(form, (fd) => {
      const email = String(fd.get('email') || '').trim();
      sessionStorage.setItem(PENDING_EMAIL_KEY, email);
      window.location.href = `password_reset_sent.html?email=${encodeURIComponent(email)}`;
    });
    return;
  }

  if (page === 'password_reset_sent') {
    const email = params.get('email') || sessionStorage.getItem(PENDING_EMAIL_KEY) || 'hina@alnoor.example';
    const emailEl = document.getElementById('prs-email-label');
    const resendBtn = document.getElementById('prs-resend-btn');
    if (emailEl) emailEl.textContent = email;
    if (resendBtn) {
      resendBtn.addEventListener('click', () => {
        toast.show(`Password reset email resent to ${email}.`, 'info');
      });
    }
    return;
  }

  if (page === 'password_reset_confirm') {
    const form = document.getElementById('prc-form');
    const pwInput = document.getElementById('prc-password');
    const confirmInput = document.getElementById('prc-confirm');
    const rulesList = document.getElementById('prc-password-rules');

    bindPasswordRuleHints(pwInput, rulesList);

    bindAuthForm(
      form,
      () => {
        toast.show('Password updated for Al-Noor Mobile & Electronics.', 'success');
        window.location.href = 'password_reset_done.html';
      },
      (field) => {
        if (field.id === 'prc-password' && !evaluatePasswordRules(field.value).allMet) {
          return 'Password must meet all 3 security rules listed above.';
        }
        if (field.id === 'prc-confirm' && pwInput && field.value !== pwInput.value) {
          return 'Passwords do not match.';
        }
        return null;
      }
    );
    return;
  }

  if (page === 'accept_invite') {
    const state = params.get('state') || 'valid';
    const validPanel = document.getElementById('ai-valid-panel');
    const invalidPanel = document.getElementById('ai-invalid-panel');
    const invalidHeading = document.getElementById('ai-invalid-heading');
    const invalidBody = document.getElementById('ai-invalid-body');
    const roleLabel = document.getElementById('ai-role-badge');
    const form = document.getElementById('ai-form');
    const pwInput = document.getElementById('ai-password');
    const rulesList = document.getElementById('ai-password-rules');

    const requestedRole = params.get('role');
    if (roleLabel && requestedRole) {
      roleLabel.textContent = requestedRole;
    }

    if (state === 'expired' || state === 'used') {
      if (validPanel) validPanel.hidden = true;
      if (invalidPanel) invalidPanel.hidden = false;
      if (invalidHeading) {
        invalidHeading.textContent = state === 'used' ? 'This invitation has already been used' : 'This invitation link has expired';
      }
      if (invalidBody) {
        invalidBody.textContent =
          state === 'used'
            ? 'Someone has already accepted this team invite. Sign in with your account email to access the dashboard.'
            : 'Workspace invitations remain valid for 72 hours. Ask Hina Khan or your branch Owner to send a new invite.';
      }
    } else {
      if (validPanel) validPanel.hidden = false;
      if (invalidPanel) invalidPanel.hidden = true;
    }

    bindPasswordRuleHints(pwInput, rulesList);

    bindAuthForm(
      form,
      (fd) => {
        const fullName = String(fd.get('name') || 'New Operator').trim();
        store.setRole('operator');
        toast.show(`Welcome to Al-Noor Mobile & Electronics, ${fullName}!`, 'success');
        window.location.href = resolveRootPath('templates/monitoring/dashboard.html');
      },
      (field) => {
        if (field.id === 'ai-password' && !evaluatePasswordRules(field.value).allMet) {
          return 'Password must meet all 3 security rules listed above.';
        }
        return null;
      }
    );
    return;
  }

  if (page === 'lockout') {
    const countdownEl = document.getElementById('lk-countdown');
    const statusText = document.getElementById('lk-status-text');
    const retryBtn = document.getElementById('lk-retry-login-btn');
    const fastBtn = document.getElementById('lk-fast-btn');

    const fastMode = Boolean(store.getState().fastTimers) || params.get('fast') === '1';
    let remainingSec = fastMode ? 12 : 15 * 60;

    const storedUntil = Number(sessionStorage.getItem(LOCK_UNTIL_KEY) || 0);
    if (storedUntil > Date.now()) {
      remainingSec = Math.max(1, Math.ceil((storedUntil - Date.now()) / 1000));
    }

    function formatMMSS(sec) {
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      return `${m}:${s}`;
    }

    function unlockAccount() {
      sessionStorage.removeItem(ATTEMPTS_KEY);
      sessionStorage.removeItem(LOCK_UNTIL_KEY);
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

    if (fastBtn) {
      fastBtn.addEventListener('click', () => {
        remainingSec = 3;
        if (countdownEl) countdownEl.textContent = formatMMSS(remainingSec);
        toast.show('Demo timer accelerated to 3 seconds.', 'info');
      });
    }

    window.addEventListener('pagehide', () => window.clearInterval(timerId));
  }
});
