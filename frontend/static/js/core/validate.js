/**
 * Perceptra Phase 1 — Accessible Form Validation Helper (F-05)
 * Implements modern-web-guidance "forms" event timing:
 * - blur / focusout: validate single field and show contextual error
 * - input: clear existing error state immediately when user types a correction
 * - submit: validate all fields, block invalid payload, and route focus to first invalid field
 */

/**
 * Show or clear an inline error message for a form control.
 * @param {HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement} field
 * @param {string} message
 */
export function setFieldError(field, message) {
  if (!field) return;
  const group = field.closest('.pc-field-group') || field.parentElement;
  let errEl = group ? group.querySelector('.pc-field-error') : null;

  if (message) {
    field.classList.add('is-invalid');
    field.classList.remove('is-valid');
    field.setAttribute('aria-invalid', 'true');

    if (!errEl && group) {
      errEl = document.createElement('div');
      errEl.className = 'pc-field-error';
      if (field.id) {
        errEl.id = `${field.id}-error`;
        const existingDesc = field.getAttribute('aria-describedby') || '';
        if (!existingDesc.includes(errEl.id)) {
          field.setAttribute('aria-describedby', `${existingDesc} ${errEl.id}`.trim());
        }
      }
      group.appendChild(errEl);
    }

    if (errEl) {
      errEl.hidden = false;
      const icon = document.createElement('i');
      icon.className = 'bi bi-exclamation-octagon-fill';
      icon.setAttribute('aria-hidden', 'true');
      const span = document.createElement('span');
      span.textContent = message;
      errEl.replaceChildren(icon, span);
    }
  } else {
    field.classList.remove('is-invalid');
    field.removeAttribute('aria-invalid');
    if (errEl) {
      errEl.hidden = true;
    }
  }
}

/**
 * Validate a single field using Constraint Validation API + optional custom validator.
 * @param {HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement} field
 * @param {(field: HTMLElement) => string|null} [customValidator]
 * @returns {boolean}
 */
export function validateField(field, customValidator) {
  if (!field || field.disabled || field.type === 'hidden') return true;

  if (typeof customValidator === 'function') {
    const customMsg = customValidator(field);
    if (customMsg) {
      setFieldError(field, customMsg);
      return false;
    }
  }

  if (!field.checkValidity()) {
    const msg = field.dataset.errorMessage || field.validationMessage || 'Please enter a valid value.';
    setFieldError(field, msg);
    return false;
  }

  setFieldError(field, '');
  if (String(field.value || '').trim().length > 0) {
    field.classList.add('is-valid');
  }
  return true;
}

/**
 * Attach blur/input/submit validation lifecycle to a <form>.
 * @param {HTMLFormElement} formEl
 * @param {{ onValidSubmit?: (formData: FormData, event: SubmitEvent) => void, customValidator?: (field: HTMLElement) => string|null }} [options]
 */
export function attachFormValidation(formEl, options = {}) {
  if (!formEl) return;
  formEl.setAttribute('novalidate', 'novalidate');

  const controls = () =>
    Array.from(formEl.querySelectorAll('input, select, textarea')).filter(
      (el) => el.type !== 'submit' && el.type !== 'button' && el.type !== 'reset'
    );

  formEl.addEventListener(
    'blur',
    (e) => {
      const target = e.target;
      if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) {
        validateField(target, options.customValidator);
      }
    },
    true
  );

  formEl.addEventListener('input', (e) => {
    const target = e.target;
    if (target && target.classList?.contains('is-invalid')) {
      setFieldError(target, '');
    }
  });

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstInvalid = null;

    controls().forEach((field) => {
      const valid = validateField(field, options.customValidator);
      if (!valid && !firstInvalid) {
        firstInvalid = field;
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    if (typeof options.onValidSubmit === 'function') {
      options.onValidSubmit(new FormData(formEl), e);
    }
  });
}
