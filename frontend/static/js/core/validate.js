/**
 * Form validation: visible messages linked with aria-describedby (Spec 12.8).
 */
import { h, icon, $$ } from './dom.js';

export function setError(field, message) {
  const wrap = field.closest('.pc-field') || field.parentElement;
  let err = wrap.querySelector('.pc-error');
  const id = `${field.id || field.name}-error`;
  if (!message) {
    field.removeAttribute('aria-invalid');
    if (err) err.remove();
    const described = (field.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== id).join(' ');
    if (described) field.setAttribute('aria-describedby', described); else field.removeAttribute('aria-describedby');
    return;
  }
  field.setAttribute('aria-invalid', 'true');
  if (!err) {
    err = h('span', { class: 'pc-error', id }, icon('exclamation-circle'), h('span'));
    wrap.append(err);
    document.dispatchEvent(new CustomEvent('perceptra:field-error', { detail: { el: err } }));
  }
  err.lastElementChild.textContent = message;
  const ids = new Set((field.getAttribute('aria-describedby') || '').split(' ').filter(Boolean));
  ids.add(id);
  field.setAttribute('aria-describedby', Array.from(ids).join(' '));
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function check(field, custom) {
  const v = field.value.trim();
  if (field.required && !v && field.type !== 'checkbox') return field.dataset.requiredMessage || 'This field is required.';
  if (field.type === 'checkbox' && field.required && !field.checked) return field.dataset.requiredMessage || 'Please tick this box.';
  if (v && field.type === 'email' && !EMAIL.test(v)) return 'Enter a valid email address.';
  if (v && field.minLength > 0 && v.length < field.minLength) return `Use at least ${field.minLength} characters.`;
  if (v && field.pattern && !new RegExp(`^(?:${field.pattern})$`).test(v)) return field.dataset.patternMessage || 'Check the format.';
  if (custom) return custom(field, v) || '';
  return '';
}

/**
 * Attach validation to a form.
 * @param {HTMLFormElement} form
 * @param {{ rules?: Record<string, (field, value) => string>, onSubmit: (form) => any }} opts
 */
export function attach(form, { rules = {}, onSubmit }) {
  form.noValidate = true;
  const fields = () => $$('input, select, textarea', form).filter((f) => f.name && !f.disabled && f.type !== 'hidden');
  fields().forEach((f) => {
    f.addEventListener('blur', () => { if (f.value || f.getAttribute('aria-invalid')) setError(f, check(f, rules[f.name])); });
    f.addEventListener('input', () => { if (f.getAttribute('aria-invalid')) setError(f, check(f, rules[f.name])); });
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    let firstBad = null;
    fields().forEach((f) => {
      const msg = check(f, rules[f.name]);
      setError(f, msg);
      if (msg && !firstBad) firstBad = f;
    });
    if (firstBad) { firstBad.focus(); return; }
    await onSubmit(form);
  });
}

/** Put a button into its loading state while fn runs (Spec: loading, then success or error). */
export async function busy(button, fn, label) {
  if (!button) return fn();
  const original = button.textContent;
  const width = button.getBoundingClientRect().width;
  button.style.setProperty('min-width', `${Math.ceil(width)}px`);
  button.classList.add('is-loading');
  button.setAttribute('aria-busy', 'true');
  if (label) button.lastChild.textContent = label;
  try {
    return await fn();
  } finally {
    button.classList.remove('is-loading');
    button.removeAttribute('aria-busy');
    button.style.removeProperty('min-width');
    if (label && button.isConnected && button.lastChild) button.lastChild.textContent = original.trim();
  }
}
