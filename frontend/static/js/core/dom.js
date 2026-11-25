/**
 * Tiny DOM helpers. Data is always inserted as text (never innerHTML).
 *
 *   h('a', { class: 'pc-link', href: url('incident'), text: 'Open' })
 *   h('ul', { class: 'pc-list' }, items.map(renderItem))
 */

const BOOL_ATTRS = new Set(['hidden', 'disabled', 'checked', 'selected', 'required', 'open', 'readonly', 'multiple', 'autofocus']);

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') el.className = Array.isArray(value) ? value.filter(Boolean).join(' ') : value;
    else if (key === 'text') el.textContent = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key === 'vars') Object.entries(value).forEach(([k, v]) => el.style.setProperty(k, v));
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (BOOL_ATTRS.has(key)) { if (value) el.setAttribute(key, ''); }
    else if (key in el && typeof value !== 'string' && key !== 'list') el[key] = value;
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  append(el, children);
  return el;
}

function append(parent, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Bootstrap icon element. */
export function icon(name, extra = '') {
  return h('i', { class: `bi bi-${name}${extra ? ` ${extra}` : ''}`, 'aria-hidden': 'true' });
}

/** Replace all children of el. */
export function fill(el, ...children) {
  if (!el) return el;
  el.replaceChildren();
  append(el, children);
  return el;
}

/** Set textContent of every [data-bind="key"] inside root. */
export function bindText(key, value, root = document) {
  $$(`[data-bind="${key}"]`, root).forEach((el) => { el.textContent = value; });
}

/** Set a CSS custom property on an element. */
export function setVar(el, name, value) {
  if (el) el.style.setProperty(name, String(value));
}

/** Show or hide an element. */
export function show(el, visible = true) {
  if (el) el.hidden = !visible;
}

/** Delegate an event to children matching selector. */
export function on(root, type, selector, handler) {
  root.addEventListener(type, (event) => {
    const target = event.target.closest(selector);
    if (target && root.contains(target)) handler(event, target);
  });
}

/** Download a text file (CSV export etc.). */
export function download(filename, text, type = 'text/csv') {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const link = h('a', { href: URL.createObjectURL(blob), download: filename });
  document.body.append(link);
  link.click();
  setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 0);
}

/** Build CSV text from rows (first row = header). */
export function toCsv(rows) {
  return rows.map((row) => row.map((cell) => {
    const s = String(cell ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\n');
}

/** Copy text to the clipboard; resolves true on success. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = h('textarea', { class: 'pc-sr-only', readonly: true });
    area.value = text;
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    area.remove();
    return ok;
  }
}

/** Short pause (used by fake submits). */
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
