/**
 * Incident detail (Spec 12.4, Figure 22): clip with markers, snapshots,
 * facts, state-machine actions, notes, assignment, timeline, AI summary,
 * report and evidence sharing.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import * as dialog from '../core/dialog.js';
import { url, param } from '../core/urls.js';
import { can } from '../core/permissions.js';
import { h, $, fill, icon, copyText, wait } from '../core/dom.js';
import { threatBadge, statusBadge, shortHash, EVENT_LABEL, pill, emptyState } from '../core/ui.js';
import { actionsFor } from '../core/incident-state.js';
import { busy, attach, setError } from '../core/validate.js';
import { toast } from '../core/toast.js';
import { ClipPlayer } from '../components/clip-player.js';
import { drawScene } from '../components/scene.js';
import { showAcknowledged } from '../layouts/alert-bar.js';
import { FALSE_ALARM_REASONS, UX_COPY } from '../mock/data.js';

let id = null;
let player = null;
const hooks = { onStatusChange: null, onTimelineAdd: null, onSummaryReady: null, onShareCreated: null, onSnapOpen: null };
export function setDetailHooks(next) { Object.assign(hooks, next); }

const inc = () => store.incident(id);

function header() {
  const i = inc();
  const cam = store.camera(i.cameraId);
  const site = store.site(i.siteId);
  document.title = `${i.id} ${i.title} · Perceptra`;
  $('[data-crumb]').textContent = i.id;
  $('[data-title]').textContent = i.title;
  fill($('[data-meta]'), threatBadge(i.level), h('span', { dataset: { statusBadge: '' } }, statusBadge(i.status, i.ackBy)),
    i.legalHold ? pill('pending', 'Legal hold', 'lock') : null,
    h('span', { class: 'pc-muted pc-small pc-num', text: `${i.id} · ${cam?.name || '—'} · ${site?.name || '—'} · ${clock.dateTime(i.detectedAt)}` }));
  $('[data-report]').href = url('incident_report', { id: i.id });
}

function clip() {
  const i = inc();
  const host = $('[data-clip]');
  $('[data-clip-hash]').textContent = i.clip?.ready ? `SHA-256 ${shortHash(i.clip.sha256)}` : 'Uploading';
  if (!can('evidence.view')) {
    player?.destroy(); player = null;
    const c = h('canvas', { class: 'pc-clip-canvas', width: 960, height: 540, role: 'img', 'aria-label': 'Detection snapshot' });
    drawScene(c, { preset: i.scene, zones: store.camera(i.cameraId)?.zones || [], phase: 9, caption: `${store.camera(i.cameraId)?.name || ''} · ${clock.time(i.detectedAt)}` });
    fill(host, h('div', { class: 'pc-clip-stage' }, c), h('p', { class: 'pc-small mt-2', text: 'Your role can see snapshots only.' }));
    return;
  }
  if (!i.clip?.ready) {
    player?.destroy(); player = null;
    fill(host, h('div', { class: 'pc-clip-wait', dataset: { clipWaiting: '' } }, h('span', { class: 'pc-skeleton pc-skeleton-dark' }), h('span', { class: 'pc-small', text: 'The clip is uploading from the agent…' })));
    return;
  }
  if (player) return;
  const start = new Date(Date.parse(i.detectedAt) - 5000).toISOString();
  const markers = [{ t: 5, level: i.level, label: `${EVENT_LABEL[i.eventType] || i.title} (${i.rule}, ${i.confidence}%)` }];
  if (i.secondary) markers.push({ t: 7, level: 'medium', label: `${i.secondary.label} (${i.secondary.rule}, ${i.secondary.confidence}%)` });
  player = new ClipPlayer(host, { preset: i.scene, zones: store.camera(i.cameraId)?.zones || [], start, duration: i.clip.duration || 10, markers, caption: store.camera(i.cameraId)?.name || '' });
}

function snapshots() {
  const i = inc();
  const card = $('[data-snaps-card]');
  const snaps = i.snapshots?.length ? i.snapshots : (i.clip?.ready ? [{ at: i.detectedAt, label: 'Detection', sha256: i.clip.sha256 }] : []);
  card.hidden = !snaps.length;
  fill($('[data-snaps]'), snaps.map((s, n) => {
    const c = h('canvas', { width: 320, height: 180, 'aria-hidden': 'true' });
    drawScene(c, { preset: i.scene, zones: store.camera(i.cameraId)?.zones || [], phase: 6 + n * 3.6 });
    return h('button', { class: ['pc-snap', s.label === 'Detection' && 'is-key'], type: 'button', 'aria-label': `Open snapshot ${s.label} at ${clock.time(s.at)}`, onclick: (e) => openSnap(s, n, e.currentTarget) },
      c, h('span', { class: 'pc-snap-meta' }, h('strong', { text: s.label }), h('span', { class: 'pc-num', text: clock.time(s.at) })));
  }));
}

function openSnap(s, n, btn) {
  const dlg = $('#snap-dialog');
  const i = inc();
  drawScene($('[data-snap-large]'), { preset: i.scene, zones: store.camera(i.cameraId)?.zones || [], phase: 6 + n * 3.6, caption: `${store.camera(i.cameraId)?.name} · ${clock.time(s.at)}` });
  $('#snap-title').textContent = `${s.label} · ${clock.time(s.at)}`;
  $('[data-snap-hash]').textContent = `SHA-256 ${s.sha256}`;
  if (hooks.onSnapOpen) hooks.onSnapOpen(btn, dlg, () => dialog.open(dlg, btn));
  else dialog.open(dlg, btn);
}

function actionButtons() {
  const i = inc();
  const box = $('[data-actions]');
  const list = actionsFor(i, can);
  const card = $('[data-actions-card]');
  $('[data-handling]').hidden = !can('incident.assign') && !can('evidence.legal_hold');
  if (!can('incident.handle')) { card.hidden = true; return; }
  fill(box, list.length ? list.map((t) => h('button', { class: t.tone, type: 'button', dataset: { to: t.to } }, icon(t.icon), t.label)) : h('p', { class: 'pc-muted pc-small', text: 'No actions for this status.' }));
}

function facts() {
  const i = inc();
  const cam = store.camera(i.cameraId);
  const rows = [
    ['Rule', `${i.rule} · ${i.confidence}%`],
    i.secondary ? ['Also', `${i.secondary.label} · ${i.secondary.rule} · ${i.secondary.confidence}%`] : null,
    ['Zone', i.zone || '—'],
    ['People in view', String(i.people ?? '—')],
    i.weapon ? ['Object', i.weapon] : null,
    ['Camera', `${cam?.name || '—'} · ${store.site(i.siteId)?.name || '—'}`],
    i.falseAlarmReason ? ['False alarm', FALSE_ALARM_REASONS.find((r) => r.id === i.falseAlarmReason)?.label || i.falseAlarmReason] : null,
    i.resolutionNote ? ['Resolution', i.resolutionNote] : null
  ].filter(Boolean);
  fill($('[data-facts]'), rows.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })]));
}

function timeline() {
  const host = $('[data-timeline]');
  const before = host.children.length;
  const items = [...inc().timeline].reverse();
  fill(host, items.map((t) => h('li', {}, h('time', { datetime: t.at, text: clock.time(t.at) }), h('span', { class: 'pc-tl-text' }, t.text, h('span', { class: 'pc-tl-actor', text: t.by })))));
  if (before && items.length > before) hooks.onTimelineAdd?.(host.firstElementChild);
}

function notes() {
  const list = inc().notes;
  fill($('[data-notes]'), list.length ? list.map((n) => h('li', {}, h('span', { class: 'pc-avatar' }, n.by.split(' ').map((p) => p[0]).join('')),
    h('div', {}, h('strong', { class: 'pc-small', text: n.by }), h('span', { class: 'pc-small pc-muted pc-num', text: ` · ${clock.time(n.at)}` }), h('p', { text: n.text }))))
    : h('li', { class: 'pc-muted pc-small', text: 'No notes yet.' }));
}

function assignSelect() {
  const sel = $('[data-assign]');
  const i = inc();
  const people = store.get('members').filter((m) => m.role !== 'viewer' && m.active);
  fill(sel, h('option', { value: '', text: 'Nobody' }), people.map((m) => h('option', { value: m.name, selected: i.assignee === m.name, text: m.name })));
  $('[data-hold]').checked = Boolean(i.legalHold);
}

function aiSummary() {
  const i = inc();
  const lim = actions.limits().ai;
  $('[data-ai-allowance]').textContent = `${lim.used} of ${lim.max} this month`;
  const body = $('[data-ai-body]');
  if (i.aiSummary) {
    fill(body, h('p', { class: 'pc-ai-text', text: i.aiSummary }), h('p', { class: 'pc-ai-label' }, icon('info-circle'), UX_COPY.aiSummaryLabel));
    return;
  }
  const btn = can('ai.summary') ? h('button', { class: 'btn-pc', type: 'button', dataset: { generate: '' } }, icon('stars'), 'Generate summary') : null;
  fill(body, btn || h('p', { class: 'pc-muted pc-small', text: 'No summary yet.' }));
}

function shareLinks() {
  const links = store.get('shareLinks').filter((l) => l.incidentId === id);
  fill($('[data-share-links]'), links.length ? links.map((l) => h('li', { dataset: { link: l.id } },
    h('div', { class: 'flex-grow-1 pc-small' }, h('strong', { class: 'd-block', text: l.recipient }),
      h('span', { class: 'pc-muted pc-num', text: `${l.views} view${l.views === 1 ? '' : 's'} · ${l.status === 'active' ? `expires ${clock.date(l.expiresAt)}` : l.status}${l.pin ? ' · PIN' : ''}` })),
    pill(l.status, l.status[0].toUpperCase() + l.status.slice(1)),
    l.status === 'active' ? h('button', { class: 'btn-pc-danger pc-btn-sm', type: 'button', dataset: { revoke: l.id }, text: 'Revoke' }) : null))
    : h('li', { class: 'pc-muted pc-small', text: 'No links yet.' }));
}

function renderAll() {
  if (!inc()) return;
  header();
  clip();
  snapshots();
  actionButtons();
  facts();
  timeline();
  notes();
  assignSelect();
  aiSummary();
  shareLinks();
}

async function runTransition(to, btn, extra = {}) {
  const prev = inc().status;
  const res = await busy(btn, async () => { await wait(300); return actions.transition(id, to, extra); });
  if (!res.ok) { toast({ level: 'critical', title: 'Not allowed', body: res.error }); return; }
  if (to === 'acknowledged' && prev === 'new') showAcknowledged(id);
  else toast({ level: 'success', title: `${id} · ${to.replace('_', ' ')}` });
  hooks.onStatusChange?.(id, to);
}

function bind() {
  $('[data-actions]').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-to]');
    if (!btn) return;
    const to = btn.dataset.to;
    const needs = actionsFor(inc(), can).find((t) => t.to === to)?.needs;
    if (needs === 'reason') { dialog.open($('#fa-dialog'), btn); return; }
    if (needs === 'note') { dialog.open($('#resolve-dialog'), btn); return; }
    runTransition(to, btn);
  });

  fill($('[data-fa-reasons]'), FALSE_ALARM_REASONS.map((r, n) => h('label', { class: 'pc-check' }, h('input', { type: 'radio', name: 'reason', value: r.id, checked: n === 0 }), r.label)));
  $('[data-fa-prompt]').textContent = UX_COPY.falseAlarmPrompt;
  $('[data-fa-form]').addEventListener('submit', (event) => {
    const fd = new FormData(event.target);
    const res = actions.transition(id, 'false_alarm', { reason: fd.get('reason'), note: fd.get('note') || undefined });
    if (!res.ok) { event.preventDefault(); toast({ level: 'critical', title: 'Not allowed', body: res.error }); return; }
    toast({ level: 'success', title: `${id} marked false alarm`, body: 'Thanks — this helps reduce mistakes.' });
    event.target.reset();
  });
  $('[data-resolve-form]').addEventListener('submit', (event) => {
    const note = new FormData(event.target).get('note')?.toString().trim();
    if (!note) { event.preventDefault(); setError($('#resolve-note'), 'Add a resolution note.'); $('#resolve-note').focus(); return; }
    setError($('#resolve-note'), '');
    const res = actions.transition(id, 'resolved', { note });
    if (!res.ok) { event.preventDefault(); toast({ level: 'critical', title: 'Not allowed', body: res.error }); return; }
    toast({ level: 'success', title: `${id} resolved` });
    event.target.reset();
  });

  $('[data-note-form]').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $('#note-text');
    const res = actions.addNote(id, input.value);
    if (!res.ok) { setError(input, res.error); input.focus(); return; }
    setError(input, '');
    input.value = '';
  });

  $('[data-assign]').addEventListener('change', (e) => { actions.assign(id, e.target.value); toast({ level: 'success', title: e.target.value ? `Assigned to ${e.target.value}` : 'Unassigned' }); });
  $('[data-hold]').addEventListener('change', (e) => { actions.legalHold(id, e.target.checked); toast({ level: 'success', title: e.target.checked ? 'Legal hold placed' : 'Legal hold removed' }); });

  $('[data-ai-body]').addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-generate]');
    if (!btn) return;
    const lim = actions.limits().ai;
    if (typeof lim.max === 'number' && lim.used >= lim.max) { toast({ level: 'info', title: 'Monthly AI allowance used', body: 'Upgrade for more summaries.' }); return; }
    fill($('[data-ai-body]'), h('div', { dataset: { aiLoading: '' } }, h('span', { class: 'pc-skeleton' }), h('span', { class: 'pc-skeleton' }), h('span', { class: 'pc-skeleton is-short' })));
    await wait(1000);
    const i = inc();
    const cam = store.camera(i.cameraId);
    const text = `At ${clock.time(i.detectedAt)} Perceptra detected ${(EVENT_LABEL[i.eventType] || i.title).toLowerCase()} on ${cam?.name || 'a camera'}${i.zone && i.zone !== '—' ? ` in the ${i.zone} zone` : ''}, with ${i.people ?? 0} ${i.people === 1 ? 'person' : 'people'} in view (${i.level}, ${i.confidence}%).${i.secondary ? ` It also detected a ${i.secondary.label.toLowerCase()} (${i.secondary.confidence}%).` : ''}${i.clip?.ready ? ` A ${i.clip.duration}-second clip is available.` : ''}`;
    actions.saveSummary(id, text);
    hooks.onSummaryReady?.($('[data-ai-body]'));
  });

  // Share dialog
  const form = $('[data-share-form]');
  attach(form, {
    rules: { pin: (f, v) => (v && !/^\d{4,6}$/.test(v) ? 'Use 4 to 6 digits.' : '') },
    onSubmit: async () => {
      const fd = new FormData(form);
      const btn = form.querySelector('[type="submit"]');
      await busy(btn, () => wait(500));
      const token = `ev_${Math.random().toString(16).slice(2, 14)}`;
      const days = Number(fd.get('days'));
      const pin = fd.get('pin')?.toString() || null;
      store.update('shareLinks', (list) => [{ id: `sh-${Date.now()}`, incidentId: id, recipient: fd.get('recipient').toString(), token, pin, createdBy: store.member().name, createdAt: clock.iso(), expiresAt: clock.iso(clock.nowMs() + days * 86400000), views: 0, status: 'active' }, ...list]);
      actions.audit('share_link.created', id);
      $('[data-share-url]').textContent = new URL(url('share_portal', { t: token }), location.href).href;
      $('[data-share-pin]').textContent = pin ? `PIN ${pin}` : '';
      $('[data-share-pin-row]').hidden = !pin;
      $('[data-share-copy-text]').textContent = UX_COPY.shareLinkCreated;
      $('[data-share-result]').classList.add('is-open');
      form.reset();
      hooks.onShareCreated?.($('[data-share-result]'));
    }
  });
  $('#share-dialog').addEventListener('click', async (event) => {
    const copy = event.target.closest('[data-copy]');
    if (copy) {
      const text = copy.dataset.copy === 'url' ? $('[data-share-url]').textContent : $('[data-share-pin]').textContent.replace('PIN ', '');
      const ok = await copyText(text);
      const label = copy.querySelector('span');
      copy.querySelector('.bi').className = `bi ${ok ? 'bi-check2' : 'bi-x'}`;
      label.textContent = ok ? 'Copied' : 'Copy failed';
      copy.dataset.copied = 'true';
      setTimeout(() => { copy.querySelector('.bi').className = 'bi bi-clipboard'; label.textContent = 'Copy'; delete copy.dataset.copied; }, 1600);
    }
    const revoke = event.target.closest('[data-revoke]');
    if (revoke) {
      store.update('shareLinks', (list) => list.map((l) => (l.id === revoke.dataset.revoke ? { ...l, status: 'revoked' } : l)));
      actions.audit('share_link.revoked', id);
      toast({ level: 'success', title: 'Link revoked', body: 'It stops working immediately.' });
    }
  });
  $('#share-dialog').addEventListener('close', () => $('[data-share-result]').classList.remove('is-open'));
}

boot(({ main }) => {
  const all = store.get('incidents');
  id = param('id') || all[0]?.id;
  if (!inc()) {
    fill(main, h('section', { class: 'pc-card' }, emptyState('search', 'Incident not found', 'It may have been deleted or belongs to another organisation.', h('a', { class: 'btn-pc', href: url('incident_list'), text: 'All incidents' }))));
    return;
  }
  renderAll();
  bind();
  let last = JSON.stringify(inc());
  store.subscribe('incidents', () => {
    const now = JSON.stringify(inc());
    if (now === last) return;
    const prevStatus = JSON.parse(last).status;
    last = now;
    header(); clip(); snapshots(); actionButtons(); facts(); timeline(); notes(); assignSelect(); aiSummary();
    if (prevStatus !== inc().status) hooks.onStatusChange?.(id, inc().status);
  });
  store.subscribe('shareLinks', shareLinks);
  store.subscribe('org', aiSummary);
});
