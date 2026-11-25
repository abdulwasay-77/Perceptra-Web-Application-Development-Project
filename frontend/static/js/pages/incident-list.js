/**
 * Incident list (Spec 12.4; FR-IN-01, FR-IN-18): filters, natural-language
 * search → editable filter chips, table/cards, bulk close (managers+), CSV.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import { url, param } from '../core/urls.js';
import { can } from '../core/permissions.js';
import { h, $, $$, fill, icon, download, toCsv, wait } from '../core/dom.js';
import { threatBadge, statusBadge, EVENT_LABEL, emptyState, LEVEL_LABEL } from '../core/ui.js';
import { busy } from '../core/validate.js';
import { toast } from '../core/toast.js';
import { FALSE_ALARM_REASONS } from '../mock/data.js';

const PAGE = 20;
let filters = {};
let shown = PAGE;
let sortDesc = true;
const selected = new Set();
const hooks = { onRowsRendered: null, onChipsRendered: null, onBulkToggle: null };
export function setListHooks(next) { Object.assign(hooks, next); }

const STATUS_LABEL = { open: 'Open', new: 'New', acknowledged: 'Acknowledged', investigating: 'Investigating', confirmed: 'Confirmed', false_alarm: 'False alarm', resolved: 'Resolved' };
const dayKey = (iso) => iso.slice(0, 10);

function apply(list) {
  return list.filter((i) => {
    if (filters.status === 'open' && !['new', 'acknowledged', 'investigating'].includes(i.status)) return false;
    if (filters.status && filters.status !== 'open' && i.status !== filters.status) return false;
    if (filters.level && i.level !== filters.level) return false;
    if (filters.type && i.eventType !== filters.type) return false;
    if (filters.site && i.siteId !== filters.site) return false;
    if (filters.camera && i.cameraId !== filters.camera) return false;
    if (filters.from && dayKey(i.detectedAt) < filters.from) return false;
    if (filters.to && dayKey(i.detectedAt) > filters.to) return false;
    if (filters.after && clock.hm(i.detectedAt) < filters.after) return false;
    return true;
  }).sort((a, b) => (sortDesc ? 1 : -1) * (Date.parse(b.detectedAt) - Date.parse(a.detectedAt)));
}

function chipLabel(key, value) {
  switch (key) {
    case 'status': return `Status: ${STATUS_LABEL[value]}`;
    case 'level': return `Threat: ${LEVEL_LABEL[value]}`;
    case 'type': return `Type: ${EVENT_LABEL[value]}`;
    case 'site': return `Site: ${store.site(value)?.name || value}`;
    case 'camera': return `Camera: ${store.camera(value)?.name || value}`;
    case 'from': return `From ${value}`;
    case 'to': return `To ${value}`;
    case 'after': return `After ${value}`;
    default: return `${key}: ${value}`;
  }
}

function syncControls() {
  $$('[data-filter]').forEach((el) => { el.value = filters[el.dataset.filter] || ''; });
}

function renderChips() {
  const box = $('[data-chips]');
  const entries = Object.entries(filters).filter(([, v]) => v);
  box.hidden = !entries.length;
  fill(box, entries.map(([k, v]) => h('span', { class: 'pc-filter-chip', dataset: { chip: k } }, chipLabel(k, v),
    h('button', { type: 'button', 'aria-label': `Remove ${chipLabel(k, v)}`, onclick: () => { delete filters[k]; refresh(); } }, icon('x')))),
  entries.length > 1 ? h('button', { class: 'pc-link', type: 'button', text: 'Clear all', onclick: () => { filters = {}; refresh(); } }) : null);
  hooks.onChipsRendered?.(box);
}

function row(inc) {
  const cam = store.camera(inc.cameraId);
  const check = can('incident.assign')
    ? h('td', { class: 'is-check' }, h('input', { type: 'checkbox', 'aria-label': `Select ${inc.id}`, checked: selected.has(inc.id), dataset: { select: inc.id }, disabled: !['new', 'acknowledged', 'investigating'].includes(inc.status) }))
    : null;
  return h('tr', { dataset: { id: inc.id }, class: selected.has(inc.id) ? 'is-selected' : '' },
    check,
    h('td', { class: 'is-primary' }, h('a', { class: 'pc-row-title', href: url('incident', { id: inc.id }), text: inc.title }), h('span', { class: 'pc-row-sub pc-mono', text: inc.id })),
    h('td', { 'data-label': 'Camera', text: cam?.name || '—' }),
    h('td', { 'data-label': 'Detected', class: 'pc-num is-nowrap', text: clock.isToday(inc.detectedAt) ? `Today ${clock.time(inc.detectedAt)}` : clock.dateTime(inc.detectedAt) }),
    h('td', { 'data-label': 'Threat' }, threatBadge(inc.level)),
    h('td', { 'data-label': 'Status' }, statusBadge(inc.status, inc.ackBy)));
}

function renderRows() {
  const all = apply(store.get('incidents'));
  const visible = all.slice(0, shown);
  const body = $('[data-rows]');
  const before = new Set(Array.from(body.children).map((tr) => tr.dataset.id));
  fill(body, visible.map(row));
  $('[data-table]').hidden = !all.length;
  const empty = $('[data-empty]');
  empty.hidden = Boolean(all.length);
  if (!all.length) fill(empty, emptyState('search', 'No incidents match', 'Try removing a filter.', Object.keys(filters).length ? h('button', { class: 'btn-pc-tint', type: 'button', text: 'Clear filters', onclick: () => { filters = {}; refresh(); } }) : null));
  $('[data-more-wrap]').hidden = all.length <= shown;
  const open = all.filter((i) => ['new', 'acknowledged', 'investigating'].includes(i.status)).length;
  $('[data-list-summary]').textContent = `${all.length} incident${all.length === 1 ? '' : 's'} · ${open} open`;
  const inserted = Array.from(body.children).filter((tr) => before.size && !before.has(tr.dataset.id));
  hooks.onRowsRendered?.(body, inserted);
}

function renderBulk() {
  const bar = $('[data-bulk]');
  const n = selected.size;
  const wasHidden = bar.hidden;
  bar.hidden = n === 0;
  $('[data-bulk-count]').textContent = String(n);
  if (n && wasHidden) hooks.onBulkToggle?.(bar, true);
  const all = $('[data-select-all]');
  if (all) {
    const boxes = $$('[data-select]').filter((b) => !b.disabled);
    all.checked = boxes.length > 0 && boxes.every((b) => b.checked);
    all.indeterminate = !all.checked && boxes.some((b) => b.checked);
  }
}

function refresh() {
  shown = PAGE;
  syncControls();
  renderChips();
  renderRows();
  renderBulk();
}

/** Very small rule-based parser standing in for the AI search (FR-RP-07, BR-28). */
export function parseQuery(q) {
  const s = q.toLowerCase();
  const out = {};
  const types = { weapon: 'weapon', gun: 'weapon', pistol: 'weapon', knife: 'weapon', robbery: 'robbery', 'hands up': 'robbery', fight: 'fight', fighting: 'fight', intrusion: 'intrusion', 'after-hours': 'intrusion', loiter: 'loitering', tamper: 'tamper', blocked: 'tamper', offline: 'camera_offline' };
  Object.entries(types).some(([k, v]) => (s.includes(k) ? (out.type = v, true) : false));
  ['critical', 'high', 'medium', 'low'].some((l) => (s.includes(l) ? (out.level = l, true) : false));
  if (/false alarm/.test(s)) out.status = 'false_alarm';
  else if (/\bopen\b|unhandled|not handled/.test(s)) out.status = 'open';
  else if (/resolved/.test(s)) out.status = 'resolved';
  store.get('cameras').some((c) => (s.includes(c.name.toLowerCase()) ? (out.camera = c.id, true) : false));
  store.get('sites').some((x) => (s.includes(x.name.toLowerCase().split(' ')[0]) ? (out.site = x.id, true) : false));
  const after = s.match(/after\s+(\d{1,2})(?::(\d{2}))?/);
  if (after) out.after = `${after[1].padStart(2, '0')}:${after[2] || '00'}`;
  const today = clock.iso().slice(0, 10);
  if (/today|tonight/.test(s)) { out.from = today; out.to = today; }
  if (/yesterday/.test(s)) { const y = clock.iso(clock.nowMs() - 86400000).slice(0, 10); out.from = y; out.to = y; }
  if (/this week|last 7 days/.test(s)) out.from = clock.iso(clock.nowMs() - 6 * 86400000).slice(0, 10);
  return out;
}

function fillSelects() {
  const typeSel = $('[data-filter="type"]');
  Object.entries(EVENT_LABEL).forEach(([k, v]) => typeSel.append(h('option', { value: k, text: v })));
  store.get('sites').forEach((s) => $('[data-filter="site"]').append(h('option', { value: s.id, text: s.name })));
  store.get('cameras').forEach((c) => $('[data-filter="camera"]').append(h('option', { value: c.id, text: c.name })));
  fill($('[data-bulk-reason]'), FALSE_ALARM_REASONS.map((r) => h('option', { value: r.id, text: r.label })));
}

function bind() {
  $$('[data-filter]').forEach((el) => el.addEventListener('change', () => {
    if (el.value) filters[el.dataset.filter] = el.value; else delete filters[el.dataset.filter];
    refresh();
  }));

  $('[data-nl-form]').addEventListener('submit', async (event) => {
    event.preventDefault();
    const q = $('#nl-q').value.trim();
    if (!q) { $('#nl-q').focus(); return; }
    const btn = $('[data-nl-submit]');
    await busy(btn, () => wait(600));
    const parsed = parseQuery(q);
    if (!Object.keys(parsed).length) { toast({ level: 'info', title: 'No filters found', body: 'Try words like “weapon”, “critical”, a camera name or “after 21:00”.' }); return; }
    filters = parsed;
    store.update('org', (o) => ({ ...o, aiUsed: (o.aiUsed || 0) + 1 }));
    refresh();
    toast({ level: 'success', title: 'Filters applied', body: 'Edit or remove any chip.' });
  });

  $('[data-sort]').addEventListener('click', () => {
    sortDesc = !sortDesc;
    $('[data-sort-icon]').className = `bi ${sortDesc ? 'bi-arrow-down' : 'bi-arrow-up'}`;
    $('[data-sort]').setAttribute('aria-label', `Sort by time, ${sortDesc ? 'newest' : 'oldest'} first`);
    renderRows();
  });

  $('[data-more]').addEventListener('click', () => { shown += PAGE; renderRows(); });

  $('[data-rows]').addEventListener('change', (event) => {
    const box = event.target.closest('[data-select]');
    if (!box) return;
    if (box.checked) selected.add(box.dataset.select); else selected.delete(box.dataset.select);
    box.closest('tr').classList.toggle('is-selected', box.checked);
    renderBulk();
  });
  $('[data-select-all]')?.addEventListener('change', (event) => {
    $$('[data-select]').filter((b) => !b.disabled).forEach((b) => {
      b.checked = event.target.checked;
      if (b.checked) selected.add(b.dataset.select); else selected.delete(b.dataset.select);
      b.closest('tr').classList.toggle('is-selected', b.checked);
    });
    renderBulk();
  });
  $('[data-bulk-clear]').addEventListener('click', () => { selected.clear(); renderRows(); renderBulk(); });
  $('[data-bulk-close]').addEventListener('click', async (event) => {
    const reason = $('[data-bulk-reason]').value;
    const ids = Array.from(selected);
    await busy(event.currentTarget, () => wait(500));
    const ok = ids.filter((id) => actions.transition(id, 'false_alarm', { reason }).ok).length;
    selected.clear();
    renderRows();
    renderBulk();
    toast({ level: 'success', title: `${ok} incident${ok === 1 ? '' : 's'} closed`, body: 'Marked as false alarm.' });
  });

  $('[data-export]').addEventListener('click', () => {
    const rows = apply(store.get('incidents')).map((i) => [i.id, i.title, store.camera(i.cameraId)?.name, store.site(i.siteId)?.name, clock.dateTime(i.detectedAt), i.level, i.status, i.confidence]);
    download('incidents.csv', toCsv([['Incident', 'Event', 'Camera', 'Site', 'Detected', 'Threat', 'Status', 'Confidence %'], ...rows]));
    toast({ level: 'success', title: 'CSV downloaded', body: `${rows.length} incidents` });
  });
}

boot(() => {
  fillSelects();
  bind();
  const status = param('status');
  if (status) filters.status = status;
  const q = param('q');
  if (q) {
    $('#nl-q').value = q;
    Object.assign(filters, parseQuery(q));
  }
  refresh();
  store.subscribe('incidents', () => { renderRows(); renderBulk(); });
});
