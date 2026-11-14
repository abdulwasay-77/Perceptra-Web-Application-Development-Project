/**
 * Perceptra — Shared Account & Authentication Form Helpers (_shared.js)
 */

import { validateField } from '../../core/validate.js';

export const PENDING_EMAIL_KEY = 'perceptra_pending_email';

/**
 * Evaluate password strength against baseline security rules.
 * @param {string} value
 * @returns {{ minLen: boolean, hasLetter: boolean, hasDigitOrSymbol: boolean, allMet: boolean }}
 */
export function evaluatePasswordRules(value) {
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
export function bindPasswordToggles(root = document) {
  root.querySelectorAll('[data-password-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-password-toggle');
      const input = targetId
        ? document.getElementById(targetId)
        : btn.closest('.pc-password-wrap')?.querySelector('input');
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
export function bindPasswordRuleHints(inputEl, listEl) {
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
export function bindAuthForm(formEl, onValidSubmit, customValidator) {
  if (!formEl) return;
  formEl.setAttribute('novalidate', 'novalidate');

  const controls = () =>
    Array.from(formEl.querySelectorAll('input, select, textarea')).filter(
      (el) =>
        el.type !== 'submit' &&
        el.type !== 'button' &&
        el.type !== 'checkbox' &&
        el.type !== 'hidden'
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

export function getKnownEmails(data) {
  const users = Array.isArray(data.USERS) ? data.USERS : Array.isArray(data.MEMBERS) ? data.MEMBERS : [];
  const emails = users.map((m) => String(m.email || '').trim().toLowerCase()).filter(Boolean);
  if (!emails.includes('hina@alnoor.example')) emails.push('hina@alnoor.example');
  return emails;
}

export function setBannerError(el, msg) {
  if (!el) return;
  const textEl = el.querySelector('[data-alert-text]') || el;
  if (msg) {
    textEl.textContent = msg;
    el.hidden = false;
  } else {
    el.hidden = true;
  }
}
