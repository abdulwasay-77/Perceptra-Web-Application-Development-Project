/**
 * Toasts. One polite live region; critical toasts never steal focus.
 * Timers pause on hover and keyboard focus (WCAG 2.2.1).
 */
import { h, icon } from './dom.js';

const ICONS = { critical: 'exclamation-octagon-fill', high: 'exclamation-triangle-fill', medium: 'exclamation-diamond-fill', low: 'info-circle-fill', success: 'check-circle-fill', info: 'info-circle-fill' };
const MAX = 4;

function region() {
  let el = document.querySelector('.pc-toasts');
  if (!el) {
    el = h('div', { class: 'pc-toasts', role: 'region', 'aria-label': 'Notifications', 'aria-live': 'polite' });
    document.body.append(el);
  }
  return el;
}

/**
 * @param {{level?: string, title: string, body?: string, href?: string, linkText?: string, duration?: number}} opts
 */
export function toast({ level = 'info', title, body = '', href, linkText = 'Open', duration } = {}) {
  const ms = duration ?? (level === 'critical' ? 9000 : 5000);
  const close = h('button', { class: 'pc-close', type: 'button', 'aria-label': 'Dismiss' }, icon('x-lg'));
  const timerBar = h('span', { class: 'pc-toast-timer', 'aria-hidden': 'true' });
  const el = h('div', { class: 'pc-toast', dataset: { level } },
    h('span', { class: 'pc-toast-icon' }, icon(ICONS[level] || ICONS.info)),
    h('div', { class: 'pc-toast-body' },
      h('strong', { text: title }),
      body ? h('span', { text: body }) : null,
      href ? h('a', { href, text: ` ${linkText} →` }) : null),
    close, timerBar);

  const host = region();
  host.append(el);
  while (host.children.length > MAX) host.firstElementChild.remove();

  let remaining = ms;
  let started = Date.now();
  let timer = null;
  const dismiss = () => { clearTimeout(timer); dismissToast(el); };
  const start = () => { started = Date.now(); timer = setTimeout(dismiss, remaining); el.dataset.paused = 'false'; };
  const pause = () => { clearTimeout(timer); remaining -= Date.now() - started; el.dataset.paused = 'true'; };

  close.addEventListener('click', dismiss);
  el.addEventListener('mouseenter', pause);
  el.addEventListener('mouseleave', start);
  el.addEventListener('focusin', pause);
  el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget)) start(); });
  el.dataset.duration = String(ms);
  start();
  document.dispatchEvent(new CustomEvent('perceptra:toast', { detail: { el, duration: ms } }));
  return { el, dismiss };
}

/** Remove a toast (hook point for exit motion). */
export function dismissToast(el) {
  const handler = dismissToast.exit;
  if (typeof handler === 'function') handler(el);
  else el.remove();
}
dismissToast.exit = null;

/** Show a toast on the next page (after a redirect). */
export function flash(opts) {
  try { sessionStorage.setItem('perceptra.flash', JSON.stringify(opts)); } catch { /* ignore */ }
}

/** Show a pending flash toast, if any. */
export function showFlash() {
  try {
    const raw = sessionStorage.getItem('perceptra.flash');
    if (!raw) return;
    sessionStorage.removeItem('perceptra.flash');
    toast(JSON.parse(raw));
  } catch { /* ignore */ }
}
