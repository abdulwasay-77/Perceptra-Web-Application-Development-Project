/**
 * Mock real-time server. Stands in for the /ws/alerts/ WebSocket (Spec 12.11):
 * it writes the demo "database" (store) and then sends spec-shaped messages:
 *   {type: "alert.new", alert: {...}}
 *   {type: "incident.updated", incident, status, by, at}
 *   {type: "evidence.ready", incident, kind, url}
 *   {type: "camera.status", camera_id, status, since}
 * Extensions used by the demo: "agent.status", "incident.escalated".
 * Messages reach every open tab through a BroadcastChannel.
 */
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import { EVENT_LABEL } from '../core/ui.js';

const handlers = new Set();
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('perceptra-ws') : null;
const TAB_ID = Math.random().toString(36).slice(2);

function deliver(msg) {
  handlers.forEach((fn) => {
    try { fn(msg); } catch (err) { console.error('[realtime] handler failed', err); }
  });
}

if (channel) channel.onmessage = (event) => deliver(event.data);

/** Subscribe to messages. Returns an unsubscribe function. */
export function connect(fn) {
  handlers.add(fn);
  return () => handlers.delete(fn);
}

/** Send a message to this tab (next task, like a network hop) and to other tabs. */
export function send(msg) {
  const stamped = { ...msg, _tab: TAB_ID };
  setTimeout(() => deliver(stamped), 0);
  channel?.postMessage(stamped);
}

/** True when a message was caused by another tab. */
export const isRemote = (msg) => Boolean(msg._tab) && msg._tab !== TAB_ID;

/** Only one tab runs timers that write data (escalation), like a single server. */
export function isLeader() {
  try {
    const raw = JSON.parse(localStorage.getItem('perceptra.leader') || 'null');
    const now = Date.now();
    if (!raw || raw.id === TAB_ID || now - raw.ts > 2500) {
      localStorage.setItem('perceptra.leader', JSON.stringify({ id: TAB_ID, ts: now }));
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

const SCENARIOS = {
  critical_robbery: { eventType: 'robbery', level: 'critical', cameraId: 'cam-5', rule: 'R-ROB-2', confidence: 83, people: 2, zone: 'Counter', scene: 'cash_counter_robbery', weapon: 'pistol' },
  high_weapon: { eventType: 'weapon', level: 'high', cameraId: 'cam-1', rule: 'R-WPN-1', confidence: 78, people: 1, zone: 'Entrance', scene: 'entrance_weapon', weapon: 'knife', title: 'Weapon detected (knife)' },
  medium_loitering: { eventType: 'loitering', level: 'medium', cameraId: 'cam-1', rule: 'R-LOI-1', confidence: 74, people: 1, zone: 'Front aisle', scene: 'entrance', title: 'Loitering in front aisle' },
  low_tamper: { eventType: 'tamper', level: 'low', cameraId: 'cam-3', rule: 'R-TMP-1', confidence: 90, people: 0, zone: 'Storeroom', scene: 'storeroom', title: 'Camera view blocked' }
};

const escalationMs = (site) => (store.fastTimers() ? 10000 : (site?.escalationMinutes || 3) * 60000);
const evidenceUrl = (id) => `/app/evidence/${id}/`;

function toAlertPayload(incident, alertId) {
  const cam = store.camera(incident.cameraId);
  const site = store.site(incident.siteId);
  return {
    id: alertId,
    incident: incident.id,
    event_type: incident.eventType,
    threat_level: incident.level,
    camera: cam?.name || '—',
    site: site?.name || '—',
    detected_at: incident.detectedAt,
    confidence: incident.confidence / 100,
    snapshot_url: evidenceUrl(alertId),
    rule: incident.rule
  };
}

/**
 * Raise an alert: joins an open incident for the same camera and type within
 * 5 minutes (BR-14); suppressed entirely within 60 seconds.
 * @returns {{ok: boolean, reason?: string, incidentId?: string}}
 */
export function raise(spec) {
  const nowIso = clock.iso();
  const nowMs = clock.nowMs();
  const cam = store.camera(spec.cameraId);
  if (!cam) return { ok: false, reason: 'No camera for this demo event in the current organisation.' };
  const site = store.site(cam.siteId);
  const recent = store.get('incidents').find((i) => i.cameraId === cam.id && i.eventType === spec.eventType
    && ['new', 'acknowledged', 'investigating', 'confirmed'].includes(i.status)
    && nowMs - Date.parse(i.lastAlertAt || i.detectedAt) < 5 * 60000);

  if (recent && nowMs - Date.parse(recent.lastAlertAt || recent.detectedAt) < 60000) {
    return { ok: false, reason: 'Same camera and event within 60 s, so no new alert (BR-14).' };
  }

  let incident;
  const alertId = 9800 + Math.floor(Math.random() * 900);
  if (recent) {
    store.update('incidents', (list) => list.map((i) => {
      if (i.id !== recent.id) return i;
      const higher = { critical: 4, high: 3, medium: 2, low: 1 };
      incident = {
        ...i,
        level: higher[spec.level] > higher[i.level] ? spec.level : i.level,
        lastAlertAt: nowIso,
        timeline: [...i.timeline, { at: nowIso, text: `Alert joined (${spec.rule}, ${spec.confidence}%)`, by: 'System' }]
      };
      return incident;
    }));
  } else {
    const id = store.nextIncidentId();
    const urgent = spec.level === 'critical' || spec.level === 'high';
    incident = {
      id,
      title: spec.title || EVENT_LABEL[spec.eventType],
      eventType: spec.eventType,
      level: spec.level,
      status: 'new',
      cameraId: cam.id,
      siteId: cam.siteId,
      detectedAt: nowIso,
      lastAlertAt: nowIso,
      rule: spec.rule,
      confidence: spec.confidence,
      people: spec.people ?? 1,
      zone: spec.zone || '—',
      weapon: spec.weapon,
      assignee: null,
      ackBy: null,
      legalHold: false,
      scene: spec.scene || cam.scene,
      clip: { ready: false, duration: 10, sha256: null },
      snapshots: [],
      aiSummary: null,
      escalation: { dueAt: urgent ? clock.iso(nowMs + escalationMs(site)) : null, count: 0 },
      notes: [],
      timeline: [{ at: nowIso, text: `Opened by detection (${spec.level}, ${spec.rule}, ${spec.confidence}%)`, by: 'System' }]
    };
    store.update('incidents', (list) => [incident, ...list]);
    if (urgent) setTimeout(() => clipReady(id), store.fastTimers() ? 3000 : 6000);
  }

  store.update('notifications', (list) => [
    { id: `nt-${Date.now()}`, incidentId: incident.id, level: incident.level, text: `${incident.title} · ${cam.name}`, at: nowIso, read: false },
    ...list
  ].slice(0, 20));
  send({ type: 'alert.new', alert: toAlertPayload(incident, alertId) });
  return { ok: true, incidentId: incident.id };
}

/** Clip finished uploading (evidence.ready). */
export function clipReady(incidentId) {
  const target = incidentId ? store.incident(incidentId) : store.get('incidents').find((i) => !i.clip?.ready);
  if (!target) return { ok: false, reason: 'No incident is waiting for a clip.' };
  const sha = Array.from({ length: 64 }, (_, i) => '0123456789abcdef'[(i * 7 + target.id.length * 13 + Number(target.id.slice(-2))) % 16]).join('');
  store.update('incidents', (list) => list.map((i) => (i.id !== target.id ? i : {
    ...i,
    clip: { ready: true, duration: 10, sha256: sha },
    timeline: [...i.timeline, { at: clock.iso(), text: `Clip ready · SHA-256 ${sha.slice(0, 4)}…${sha.slice(-4)}`, by: 'Agent 1.0.0' }]
  })));
  send({ type: 'evidence.ready', incident: target.id, kind: 'clip', url: evidenceUrl(Number(target.id.slice(-4))) });
  return { ok: true, incidentId: target.id };
}

/** Camera status change (camera.status). */
export function cameraStatus(cameraId, status) {
  const cam = store.camera(cameraId);
  if (!cam) return { ok: false, reason: 'Unknown camera.' };
  const since = clock.iso();
  store.update('cameras', (list) => list.map((c) => (c.id !== cameraId ? c : {
    ...c, status, fps: status === 'online' ? (c.source === 'webcam' ? 8 : 15) : 0, offlineSince: status === 'offline' ? since : null, lastFrame: status === 'online' ? since : c.lastFrame
  })));
  send({ type: 'camera.status', camera_id: cameraId, status, since });
  if (status === 'offline') {
    const site = store.site(cam.siteId);
    raise({ eventType: 'camera_offline', level: site?.armed ? 'high' : 'medium', cameraId, rule: 'R-OFF-1', confidence: 100, people: 0, zone: '—', scene: 'offline', title: 'Camera offline' });
  }
  return { ok: true };
}

/** Agent heartbeat lost / restored (agent.status). */
export function agentStatus(siteId, status) {
  const site = store.site(siteId);
  if (!site) return { ok: false, reason: 'Unknown site.' };
  const since = clock.iso();
  store.update('sites', (list) => list.map((s) => (s.id !== siteId ? s : { ...s, agent: { ...s.agent, status, lastHeartbeat: status === 'online' ? since : s.agent.lastHeartbeat, cpu: status === 'online' ? 31 : 0 } })));
  send({ type: 'agent.status', site_id: siteId, status, since });
  if (status === 'offline' && site.armed) {
    const cam = store.camerasOf(siteId).find((c) => c.source !== 'webcam');
    if (cam) raise({ eventType: 'agent_offline', level: 'high', cameraId: cam.id, rule: 'R-AGT-1', confidence: 100, people: 0, zone: '—', scene: 'offline', title: 'Agent offline' });
  }
  return { ok: true };
}

/** Demo triggers by name (used by the demo toolbar and perceptraDemo.trigger). */
export function trigger(name) {
  if (SCENARIOS[name]) return raise(SCENARIOS[name]);
  const sid = store.session().siteId || 'site-saddar';
  switch (name) {
    case 'camera_offline': return cameraStatus('cam-1', 'offline');
    case 'camera_online': return cameraStatus('cam-1', 'online');
    case 'agent_offline': return agentStatus(sid, 'offline');
    case 'agent_online': return agentStatus(sid, 'online');
    case 'clip_ready': return clipReady();
    default: return { ok: false, reason: `Unknown trigger "${name}".` };
  }
}

export const TRIGGERS = ['critical_robbery', 'high_weapon', 'medium_loitering', 'low_tamper', 'camera_offline', 'camera_online', 'agent_offline', 'agent_online', 'clip_ready'];

/** Escalation engine (BR-16): run once a second by the leader tab. */
export function tickEscalation() {
  const nowMs = clock.nowMs();
  const due = store.get('incidents').filter((i) => i.status === 'new' && i.escalation?.dueAt && i.escalation.count < 3 && Date.parse(i.escalation.dueAt) <= nowMs);
  if (!due.length) return;
  due.forEach((inc) => {
    const count = inc.escalation.count + 1;
    const site = store.site(inc.siteId);
    const next = count < 3 ? clock.iso(nowMs + escalationMs(site)) : null;
    store.update('incidents', (list) => list.map((i) => (i.id !== inc.id ? i : {
      ...i,
      escalation: { dueAt: next, count },
      timeline: [...i.timeline, { at: clock.iso(), text: `Escalated to owners and managers (${count}/3)`, by: 'Scheduler' }]
    })));
    send({ type: 'incident.escalated', incident: inc.id, count, at: clock.iso() });
  });
}
