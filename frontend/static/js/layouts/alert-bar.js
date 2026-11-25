/**
 * Alert bar controller (Spec 12.13): shows the most serious unacknowledged
 * high/critical alert with the escalation countdown; Acknowledge turns it green.
 */
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import * as notify from '../core/notify.js';
import { url } from '../core/urls.js';
import { can } from '../core/permissions.js';
import { $, h } from '../core/dom.js';
import { toast } from '../core/toast.js';
import { isLeader, tickEscalation } from '../mock/realtime.js';
import { UX_COPY } from '../mock/data.js';

const ACK_SHOW_MS = 8000;
let el = {};
let shownId = null;
let acked = null; // { id, until }
const hooks = { onShow: null, onHide: null, onChange: null, onAck: null };

export function setHooks(next) { Object.assign(hooks, next); }

/** Snapshot for include-cache.js so the next page paints the bar at once. */
function snapshot(visible) {
  try {
    sessionStorage.setItem('perceptra.alertbar', JSON.stringify(visible ? {
      visible: true, level: el.bar.dataset.level, title: el.title.textContent, meta: el.meta.textContent,
      href: el.open.getAttribute('href'), ackHidden: el.ack.hidden
    } : { visible: false }));
  } catch { /* ignore */ }
}

function setVisible(visible) {
  snapshot(visible && el.bar.dataset.state !== 'acknowledged');
  if (el.bar.hidden === !visible) return;
  if (visible) { el.bar.hidden = false; hooks.onShow?.(el.bar); }
  else if (hooks.onHide) hooks.onHide(el.bar);
  else el.bar.hidden = true;
}

function remainingFraction(inc) {
  if (!inc.escalation?.dueAt) return { secs: null, frac: 0 };
  const site = store.site(inc.siteId);
  const total = store.fastTimers() ? 10 : (site?.escalationMinutes || 3) * 60;
  const secs = Math.max(0, (Date.parse(inc.escalation.dueAt) - clock.nowMs()) / 1000);
  return { secs, frac: Math.min(1, secs / total) };
}

function renderAcked() {
  const inc = store.incident(acked.id);
  el.bar.dataset.state = 'acknowledged';
  el.bar.dataset.level = inc?.level || 'critical';
  el.pill.dataset.level = 'ok';
  el.pill.replaceChildren(document.createTextNode('✓ ACKNOWLEDGED'));
  el.title.textContent = UX_COPY.acknowledgeDone;
  el.meta.textContent = inc ? `${inc.id} · ${store.camera(inc.cameraId)?.name || ''}` : '';
  el.meta.classList.remove('is-urgent');
  el.open.href = url('incident', { id: acked.id });
  el.open.lastChild.textContent = 'Open the clip';
  el.ack.hidden = true;
  setVisible(true);
}

function renderAlert(inc) {
  const cam = store.camera(inc.cameraId);
  const changed = shownId !== inc.id;
  el.bar.dataset.state = 'alert';
  el.bar.dataset.level = inc.level;
  el.pill.dataset.level = inc.level;
  const glyph = inc.level === 'critical' ? '⬣' : '▲';
  el.pill.replaceChildren(h('span', { 'aria-hidden': 'true', text: glyph }), inc.level.toUpperCase());
  el.title.textContent = `${inc.title} · ${cam?.name || '—'} · ${clock.time(inc.detectedAt)}`;
  el.open.href = url('incident', { id: inc.id });
  el.open.lastChild.textContent = can('evidence.view') ? 'Watch clip' : 'Open';
  el.ack.hidden = !can('incident.handle');
  el.ack.dataset.incident = inc.id;
  updateCountdown(inc);
  setVisible(true);
  if (changed) {
    const previous = shownId;
    shownId = inc.id;
    hooks.onChange?.(el.bar, inc, previous);
  }
}

function updateCountdown(inc) {
  const { secs, frac } = remainingFraction(inc);
  const count = inc.escalation?.count || 0;
  let text;
  if (secs === null || count >= 3) text = count ? `Escalated ${count}/3 · ${inc.id}` : inc.id;
  else text = `Escalates in ${clock.countdown(secs)}${count ? ` · escalated ${count}/3` : ''}`;
  el.meta.textContent = text;
  el.meta.classList.toggle('is-urgent', secs !== null && secs <= 30 && count < 3);
  el.bar.style.setProperty('--pc-remaining', String(secs === null || count >= 3 ? 0 : frac));
  if (!el.bar.hidden) snapshot(true);
}

/** Re-evaluate what the bar shows. */
export function sync() {
  if (!el.bar) return;
  if (acked && Date.now() < acked.until) { renderAcked(); return; }
  acked = null;
  const top = store.topAlert();
  if (!top) {
    shownId = null;
    setVisible(false);
    notify.stopCriticalLoop();
    return;
  }
  renderAlert(top);
  if (top.level === 'critical') notify.startCriticalLoop(top.id);
  else notify.stopCriticalLoop();
}

/** Show the green confirmation for an incident just acknowledged (from anywhere in this tab). */
export function showAcknowledged(id) {
  if (!el.bar) return;
  notify.stopCriticalLoop();
  acked = { id, until: Date.now() + ACK_SHOW_MS };
  hooks.onAck?.(el.bar, id);
  renderAcked();
  setTimeout(sync, ACK_SHOW_MS + 50);
}

export function mount() {
  const bar = $('[data-alert-bar]');
  if (!bar) return;
  el = {
    bar,
    pill: $('[data-alert-pill]', bar),
    title: $('[data-alert-title]', bar),
    meta: $('[data-alert-meta]', bar),
    open: $('[data-alert-open]', bar),
    ack: $('[data-alert-ack]', bar)
  };
  el.ack.addEventListener('click', () => {
    const id = el.ack.dataset.incident;
    const res = actions.acknowledge(id);
    if (!res.ok) { toast({ level: 'critical', title: 'Couldn’t acknowledge', body: res.error }); return; }
    showAcknowledged(id);
  });
  store.subscribe(['incidents', 'cameras'], () => { if (!acked) sync(); });
  sync();
  setInterval(() => {
    if (isLeader()) tickEscalation();
    if (!acked && shownId) {
      const inc = store.incident(shownId);
      if (inc && inc.status === 'new') updateCountdown(inc);
    }
  }, 1000);
}

export function announce(text, assertive = false) {
  const region = document.querySelector(assertive ? '[data-announce-assertive]' : '[data-announce-polite]');
  if (!region) return;
  region.textContent = '';
  setTimeout(() => { region.textContent = text; }, 50);
}
