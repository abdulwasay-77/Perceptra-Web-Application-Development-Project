/**
 * Shared UI fragments: threat/status/device badges and labels.
 * Never colour alone: every badge = icon + word + colour (Spec 12.1, NFR-23).
 */
import { h, icon } from './dom.js';

export const LEVELS = ['critical', 'high', 'medium', 'low'];
export const LEVEL_RANK = { critical: 4, high: 3, medium: 2, low: 1 };
export const LEVEL_GLYPH = { critical: '⬣', high: '▲', medium: '◆', low: '●' };
export const LEVEL_LABEL = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };

export const STATUS = {
  new: { label: 'New', icon: 'bell' },
  acknowledged: { label: 'Acknowledged', icon: 'check2' },
  investigating: { label: 'Investigating', icon: 'search' },
  confirmed: { label: 'Confirmed', icon: 'shield-check' },
  false_alarm: { label: 'False alarm', icon: 'bell-slash' },
  resolved: { label: 'Resolved', icon: 'check2-all' }
};

export const EVENT_LABEL = {
  robbery: 'Possible robbery',
  weapon: 'Weapon detected',
  fight: 'Fight',
  intrusion: 'Intrusion',
  loitering: 'Loitering',
  tamper: 'Camera tampered',
  camera_offline: 'Camera offline',
  agent_offline: 'Agent offline'
};

export const DEVICE = {
  online: { label: 'Online', icon: 'circle-fill' },
  offline: { label: 'Offline', icon: 'circle' },
  reconnecting: { label: 'Reconnecting', icon: 'arrow-repeat' },
  tampered: { label: 'Tampered', icon: 'exclamation-triangle' },
  disabled: { label: 'Disabled', icon: 'slash-circle' },
  pending: { label: 'Waiting to pair', icon: 'hourglass-split' },
  revoked: { label: 'Revoked', icon: 'x-octagon' }
};

/** ⬣ Critical */
export function threatBadge(level, { solid = false, upper = false } = {}) {
  const label = upper ? LEVEL_LABEL[level].toUpperCase() : LEVEL_LABEL[level];
  return h('span', { class: ['pc-threat', solid && 'is-solid'], dataset: { level } },
    h('span', { 'aria-hidden': 'true', text: LEVEL_GLYPH[level] }), label);
}

/** "Acknowledged · Bilal" etc. */
export function statusBadge(status, by) {
  const meta = STATUS[status] || { label: status, icon: 'circle' };
  const first = by ? String(by).split(' ')[0] : '';
  const text = first && (status === 'acknowledged' || status === 'investigating') ? `${meta.label} · ${first}` : meta.label;
  return h('span', { class: 'pc-status', dataset: { status } }, icon(meta.icon), text);
}

/** Generic pill using the status palette ("Active", "Expired", "Shadow" ...). */
export function pill(state, label, iconName) {
  return h('span', { class: 'pc-status', dataset: { status: state } }, iconName ? icon(iconName) : null, label);
}

export function deviceBadge(state, label, { night = false } = {}) {
  const meta = DEVICE[state] || DEVICE.offline;
  return h('span', { class: ['pc-device', night && 'is-night'], dataset: { state } },
    state === 'online' ? h('span', { class: 'pc-dot' }) : icon(meta.icon), label || meta.label);
}

export function eventLabel(incident) {
  return incident.title || EVENT_LABEL[incident.eventType] || 'Event';
}

/** Highest level first, then newest first. */
export function bySeverityThenTime(a, b) {
  return (LEVEL_RANK[b.level] - LEVEL_RANK[a.level]) || (Date.parse(b.detectedAt) - Date.parse(a.detectedAt));
}

export const byNewest = (a, b) => Date.parse(b.detectedAt) - Date.parse(a.detectedAt);

/** Empty state block. */
export function emptyState(iconName, title, text, action) {
  return h('div', { class: 'pc-empty' }, icon(iconName), h('strong', { text: title }), text ? h('span', { text }) : null, action || null);
}

/** "Rs 7,500" */
export function pkr(amount) {
  if (amount === null || amount === undefined) return 'Custom';
  return `Rs ${Number(amount).toLocaleString('en-PK')}`;
}

/** "9c0e…41b2" */
export function shortHash(hash) {
  const s = String(hash || '');
  return s.length > 12 ? `${s.slice(0, 4)}…${s.slice(-4)}` : s;
}

export function initials(name) {
  return String(name || '').split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

export function plural(n, word, pluralWord) {
  return `${n} ${n === 1 ? word : (pluralWord || `${word}s`)}`;
}
