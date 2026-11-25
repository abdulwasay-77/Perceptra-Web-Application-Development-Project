/**
 * User actions. Each one validates, writes the demo data, adds an audit entry
 * and notifies other tabs, exactly where Phase 2 will POST to the server
 * (e.g. POST /app/incidents/<n>/action/, Spec 12.11).
 */
import * as store from './store.js';
import * as clock from './clock.js';
import { allowed } from './incident-state.js';
import { send } from '../mock/realtime.js';
import { toGrid } from '../components/schedule-editor.js';

/** A manual "Arm now" lasts until the schedule's next disarm time. */
function armedUntil(schedule) {
  const g = toGrid(schedule);
  const local = new Date(clock.nowMs() + 5 * 3600 * 1000);
  const day = (local.getUTCDay() + 6) % 7;
  const hour = local.getUTCHours();
  for (let step = 0; step < 168; step += 1) {
    const a = (hour + step) % 24; const da = (day + Math.floor((hour + step) / 24)) % 7;
    const b = (a + 1) % 24; const db = (day + Math.floor((hour + step + 1) / 24)) % 7;
    if (g[da][a] && !g[db][b]) return `${String(b).padStart(2, '0')}:00`;
  }
  return '09:00';
}

export function audit(action, target) {
  const m = store.member();
  store.update('audit', (list) => [{ id: `aud-${Date.now()}`, at: clock.iso(), actor: m.name, action, target, ip: '119.160.98.42' }, ...list].slice(0, 200));
}

function patchIncident(id, fn) {
  let out = null;
  store.update('incidents', (list) => list.map((i) => {
    if (i.id !== id) return i;
    out = fn(i);
    return out;
  }));
  return out;
}

/**
 * Change an incident's status along the state machine.
 * @returns {{ok: boolean, error?: string}}
 */
export function transition(id, to, { reason, note } = {}) {
  const inc = store.incident(id);
  if (!inc) return { ok: false, error: 'Incident not found.' };
  if (!allowed(inc.status, to)) return { ok: false, error: 'This change isn’t allowed from the current status.' };
  if (to === 'false_alarm' && !reason) return { ok: false, error: 'Choose what caused the false alarm.' };
  if (to === 'resolved' && inc.status === 'confirmed' && !note) return { ok: false, error: 'Add a resolution note.' };

  const who = store.member().name;
  const now = clock.iso();
  const labels = { acknowledged: 'Acknowledged', investigating: 'Investigating', confirmed: 'Confirmed as real', false_alarm: 'Marked false alarm', resolved: 'Resolved' };
  patchIncident(id, (i) => {
    const next = { ...i, status: to, escalation: { ...(i.escalation || {}), dueAt: null } };
    if (!i.ackBy && to !== 'resolved') { next.ackBy = who; next.ackAt = now; }
    if (to === 'false_alarm') next.falseAlarmReason = reason;
    if (to === 'resolved' && note) next.resolutionNote = note;
    if (i.status === 'resolved') next.timeline = [...i.timeline, { at: now, text: 'Reopened', by: who }];
    else next.timeline = [...i.timeline, { at: now, text: labels[to] + (reason ? ` (${reason.replace(/_/g, ' ')})` : '') + (note ? `: ${note}` : ''), by: who }];
    return next;
  });
  store.update('notifications', (list) => list.map((n) => (n.incidentId === id ? { ...n, read: true } : n)));
  audit(`incident.${to}`, id);
  send({ type: 'incident.updated', incident: id, status: to, by: who, at: now });
  return { ok: true };
}

export const acknowledge = (id) => transition(id, 'acknowledged');

export function addNote(id, text) {
  const who = store.member().name;
  const now = clock.iso();
  const inc = store.incident(id);
  if (!inc || !text.trim()) return { ok: false, error: 'Write a note first.' };
  patchIncident(id, (i) => ({ ...i, notes: [...i.notes, { by: who, at: now, text: text.trim() }], timeline: [...i.timeline, { at: now, text: 'Note added', by: who }] }));
  if (inc.status === 'acknowledged') transition(id, 'investigating');
  else send({ type: 'incident.updated', incident: id, status: store.incident(id).status, by: who, at: now });
  return { ok: true };
}

export function assign(id, name) {
  const who = store.member().name;
  patchIncident(id, (i) => ({ ...i, assignee: name || null, timeline: [...i.timeline, { at: clock.iso(), text: name ? `Assigned to ${name}` : 'Unassigned', by: who }] }));
  audit('incident.assigned', `${id} → ${name || 'nobody'}`);
}

export function legalHold(id, on) {
  const who = store.member().name;
  patchIncident(id, (i) => ({ ...i, legalHold: on, timeline: [...i.timeline, { at: clock.iso(), text: on ? 'Legal hold placed' : 'Legal hold removed', by: who }] }));
  audit(on ? 'incident.legal_hold' : 'incident.legal_hold_removed', id);
}

export function saveSummary(id, text) {
  patchIncident(id, (i) => ({ ...i, aiSummary: text, timeline: [...i.timeline, { at: clock.iso(), text: 'AI summary generated', by: store.member().name }] }));
  store.update('org', (o) => ({ ...o, aiUsed: (o.aiUsed || 0) + 1 }));
}

export function setArmed(siteId, armed) {
  const site = store.site(siteId);
  if (!site) return;
  store.update('sites', (list) => list.map((s) => (s.id !== siteId ? s : { ...s, armed, armedUntil: armed ? armedUntil(s.schedule) : null })));
  audit(armed ? 'site.armed' : 'site.disarmed', site.name);
}

export function markAllRead() {
  store.update('notifications', (list) => list.map((n) => ({ ...n, read: true })));
}

/** Plan limit checks (BR-07, BR-29). */
export function limits() {
  const plan = store.plan();
  const cams = store.get('cameras');
  return {
    plan,
    sites: { used: store.get('sites').length, max: plan.sites },
    cameras: { used: cams.length, max: plan.cameras },
    webcams: { used: cams.filter((c) => c.source === 'webcam').length, max: plan.webcams },
    streams: { max: plan.streams },
    ai: { used: store.get('org').aiUsed || 0, max: plan.ai }
  };
}

export const atLimit = (k) => {
  const l = limits()[k];
  return typeof l.max === 'number' && l.used >= l.max;
};
