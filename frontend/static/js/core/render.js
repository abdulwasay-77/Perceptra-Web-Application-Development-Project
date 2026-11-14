/**
 * Perceptra Phase 1 — Safe DOM Template Cloner, Field Binder & Badge Builders (F-05)
 * Zero innerHTML for user/mock strings: uses <template> cloning and textContent.
 */

import { url } from './urls.js';

const THREAT_META = {
  critical: { glyph: '⬣', label: 'Critical', cls: 'pc-threat-critical' },
  high: { glyph: '▲', label: 'High', cls: 'pc-threat-high' },
  medium: { glyph: '◆', label: 'Medium', cls: 'pc-threat-medium' },
  low: { glyph: '●', label: 'Low', cls: 'pc-threat-low' }
};

const STATUS_META = {
  new: { icon: 'bi-bell-fill', label: 'New', cls: 'pc-status-new' },
  acknowledged: { icon: 'bi-check-lg', label: 'Acknowledged', cls: 'pc-status-acknowledged' },
  investigating: { icon: 'bi-search', label: 'Investigating', cls: 'pc-status-investigating' },
  confirmed: { icon: 'bi-shield-fill-exclamation', label: 'Confirmed', cls: 'pc-status-confirmed' },
  false_alarm: { icon: 'bi-bell-slash', label: 'False alarm', cls: 'pc-status-false-alarm' },
  resolved: { icon: 'bi-check2-all', label: 'Resolved', cls: 'pc-status-resolved' }
};

/**
 * Resolve a dot-separated path (e.g., "org.name") on an object.
 * @param {object} obj
 * @param {string} path
 * @returns {*}
 */
export function getByPath(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, key) => (acc != null ? acc[key] : undefined), obj);
}

/**
 * Populate [data-field="..."] elements inside rootEl with textContent.
 * @param {ParentNode} rootEl
 * @param {object} data
 */
export function bindFields(rootEl, data) {
  if (!rootEl || !data) return;
  rootEl.querySelectorAll('[data-field]').forEach((el) => {
    const key = el.getAttribute('data-field');
    const val = getByPath(data, key);
    if (val !== undefined && val !== null) {
      el.textContent = String(val);
    }
  });
}

/**
 * Clone a <template> for each item in items, bind [data-field], and run customizeFn(fragment, item, index).
 * @param {Element} containerEl
 * @param {HTMLTemplateElement} templateEl
 * @param {Array<any>} items
 * @param {(frag: DocumentFragment, item: any, idx: number) => void} [customizeFn]
 */
export function renderList(containerEl, templateEl, items, customizeFn) {
  if (!containerEl || !templateEl) return;
  const fragment = document.createDocumentFragment();

  (items || []).forEach((item, index) => {
    const clone = templateEl.content.cloneNode(true);
    bindFields(clone, item);
    if (typeof customizeFn === 'function') {
      customizeFn(clone, item, index);
    }
    fragment.appendChild(clone);
  });

  containerEl.replaceChildren(fragment);
}

/**
 * Build a flat semantic Threat Level badge (<span class="pc-badge ...">) with glyph + text.
 * @param {'critical'|'high'|'medium'|'low'} level
 * @returns {HTMLSpanElement}
 */
export function createThreatBadge(level) {
  const key = String(level || 'low').toLowerCase();
  const meta = THREAT_META[key] || THREAT_META.low;

  const badge = document.createElement('span');
  badge.className = `pc-badge ${meta.cls}`;

  const glyph = document.createElement('span');
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = meta.glyph;

  const text = document.createElement('span');
  text.textContent = meta.label;

  badge.append(glyph, ' ', text);
  return badge;
}

/**
 * Build an Incident Lifecycle Status badge (<span class="pc-badge ...">) with icon + text.
 * @param {string} status
 * @param {string} [actor]
 * @returns {HTMLSpanElement}
 */
export function createStatusBadge(status, actor) {
  const key = String(status || 'new').toLowerCase();
  const meta = STATUS_META[key] || STATUS_META.new;

  const badge = document.createElement('span');
  badge.className = `pc-badge ${meta.cls}`;

  const icon = document.createElement('i');
  icon.className = `bi ${meta.icon}`;
  icon.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  if (key === 'acknowledged' && actor) {
    const firstName = String(actor).split(' ')[0];
    text.textContent = `Acknowledged by ${firstName}`;
  } else {
    text.textContent = meta.label;
  }

  badge.append(icon, ' ', text);
  return badge;
}

/**
 * Build an Online / Offline / Reconnecting device badge.
 * @param {'online'|'offline'|'reconnecting'|'tampered'|'disabled'} status
 * @param {boolean} [nightSurface=false]
 * @param {string} [customLabel]
 * @returns {HTMLSpanElement}
 */
export function createDeviceBadge(status, nightSurface = false, customLabel = '') {
  const key = String(status || 'online').toLowerCase();
  const badge = document.createElement('span');
  const nightMod = nightSurface ? ' on-night' : '';

  let glyphChar = '●';
  let label = customLabel || 'Online';
  let cls = `pc-device-online${nightMod}`;

  if (key === 'offline') {
    glyphChar = '○';
    label = customLabel || 'Offline';
    cls = `pc-device-offline${nightMod}`;
  } else if (key === 'reconnecting' || key === 'tampered') {
    glyphChar = '◐';
    label = customLabel || (key === 'tampered' ? 'Tampered' : 'Reconnecting');
    cls = `${key === 'tampered' ? 'pc-device-tampered' : 'pc-device-reconnecting'}${nightMod}`;
  } else if (key === 'disabled') {
    glyphChar = '—';
    label = customLabel || 'Disabled';
    cls = 'pc-device-disabled';
  }

  badge.className = `pc-badge ${cls}`;

  const glyph = document.createElement('span');
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = glyphChar;

  const text = document.createElement('span');
  text.textContent = label;

  badge.append(glyph, ' ', text);
  return badge;
}

/**
 * Render an in-shell Not-Found state card (.pc-not-found) when an object ID is missing or unknown.
 * @param {HTMLElement|null} [targetEl]
 * @param {{ title?: string, message?: string, backRoute?: string, backParams?: object, backLabel?: string }} [opts={}]
 */
export function renderNotFound(
  targetEl = document.getElementById('main-content') || document.querySelector('main'),
  {
    title = "We couldn't find that item.",
    message = 'It may have been removed or belongs to another organisation.',
    backRoute = 'monitoring:dashboard',
    backParams = {},
    backLabel = 'Back to dashboard'
  } = {}
) {
  if (!targetEl) return;

  const card = document.createElement('section');
  card.className = 'pc-card pc-not-found';
  card.setAttribute('aria-labelledby', 'pc-not-found-title');

  const iconWrap = document.createElement('div');
  iconWrap.className = 'pc-empty-icon mx-auto mb-3';
  iconWrap.setAttribute('aria-hidden', 'true');
  const icon = document.createElement('i');
  icon.className = 'bi bi-search';
  iconWrap.appendChild(icon);

  const h1 = document.createElement('h1');
  h1.id = 'pc-not-found-title';
  h1.className = 'pc-page-title mb-2';
  h1.textContent = title;

  const p = document.createElement('p');
  p.className = 'pc-text-secondary mb-4 mx-auto';
  p.textContent = message;

  const btnWrap = document.createElement('div');
  btnWrap.className = 'd-flex justify-content-center';
  const backLink = document.createElement('a');
  backLink.className = 'btn-pc';
  backLink.href = url(backRoute, backParams);
  backLink.textContent = backLabel;
  btnWrap.appendChild(backLink);

  card.append(iconWrap, h1, p, btnWrap);
  targetEl.replaceChildren(card);
}

