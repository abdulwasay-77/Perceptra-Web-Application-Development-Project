/**
 * Perceptra Phase 1 — Simulated Real-Time Event Stream (F-06, Spec 12.11 & Section 5.3)
 * Emits JSON payloads identical to Phase 2 WebSocket messages (/ws/alerts/):
 * - alert.new
 * - incident.updated
 * - evidence.ready
 * - camera.status
 * Default behaviour: 20 seconds after load, emits one medium "Loitering" alert.
 */

import { getState, prependIncident, updateIncident } from '../core/store.js';
import { formatTime24 } from '../core/format.js';

const handlers = new Map();
let defaultTimerId = null;
let dynamicCounter = 43;

function nextIncidentId() {
  const id = `INC-${String(dynamicCounter).padStart(4, '0')}`;
  dynamicCounter += 1;
  return id;
}

/**
 * Subscribe to a simulated real-time event type.
 * @param {'alert.new'|'incident.updated'|'evidence.ready'|'camera.status'|'*'} type
 * @param {(payload: object) => void} handler
 * @returns {() => void} unsubscribe function
 */
export function on(type, handler) {
  if (!handlers.has(type)) {
    handlers.set(type, new Set());
  }
  handlers.get(type).add(handler);
  return () => off(type, handler);
}

/**
 * Unsubscribe from an event type.
 */
export function off(type, handler) {
  const set = handlers.get(type);
  if (set) set.delete(handler);
}

/**
 * Emit a simulated real-time event with Spec 12.11 JSON shape.
 * @param {string} type
 * @param {object} data
 */
export function emit(type, data) {
  const message = {
    type,
    timestamp: new Date().toISOString(),
    data
  };

  const specific = handlers.get(type);
  if (specific) {
    specific.forEach((fn) => {
      try {
        fn(message);
      } catch (err) {
        console.error(`[Perceptra realtime.js] Handler error on ${type}:`, err);
      }
    });
  }

  const wildcard = handlers.get('*');
  if (wildcard) {
    wildcard.forEach((fn) => {
      try {
        fn(message);
      } catch (err) {
        console.error('[Perceptra realtime.js] Wildcard handler error:', err);
      }
    });
  }
}

/**
 * Build and store a new simulated incident and emit `alert.new`.
 */
export function emitSimulatedAlert({
  level = 'medium',
  event = 'Loitering in front aisle',
  eventType = 'loitering',
  cameraId = 'cam-1',
  camera = 'Entrance',
  siteId = 'site-saddar',
  site = 'Saddar branch',
  ruleId = 'R-LOI-1',
  confidencePct = 82,
  scenePreset = 'entrance'
} = {}) {
  const timeStr = formatTime24(new Date());
  const id = nextIncidentId();
  const newIncident = {
    id,
    event,
    eventType,
    cameraId,
    camera,
    siteId,
    site,
    date: '2026-12-04',
    time: timeStr,
    isoTime: new Date().toISOString(),
    escalationRemainingSec: getState().fastTimers ? 10 : 180,
    level,
    status: 'new',
    statusLabel: 'New',
    ruleId,
    confidencePct,
    peopleCount: level === 'critical' ? 2 : 1,
    zoneName: camera === 'Cash counter' ? 'Counter (cash_counter)' : 'Front aisle (loiter, 120 s)',
    assignee: 'Unassigned',
    acknowledgedBy: null,
    falseAlarmReason: null,
    resolutionNote: null,
    legalHold: false,
    clipDurationSec: 10,
    sha256: '9c0e8f4a2d7b1e6c5a3f0987d6e5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a09841b2',
    sha256Short: '9c0e…41b2',
    scenePreset,
    aiSummary: `At ${timeStr} Perceptra detected "${event}" on ${camera} (${level}, ${ruleId}, ${confidencePct}%).`,
    notes: [],
    timeline: [
      { time: timeStr, text: `Opened by detection (${level}, ${ruleId}, ${confidencePct}%)`, actor: 'System' }
    ]
  };

  prependIncident(newIncident);
  emit('alert.new', newIncident);
  return newIncident;
}

export function triggerCriticalRobbery() {
  return emitSimulatedAlert({
    level: 'critical',
    event: 'Possible robbery',
    eventType: 'robbery',
    cameraId: 'cam-2',
    camera: 'Cash counter',
    siteId: 'site-saddar',
    site: 'Saddar branch',
    ruleId: 'R-ROB-2',
    confidencePct: 89,
    scenePreset: 'cash_counter_robbery'
  });
}

export function triggerHighWeapon() {
  return emitSimulatedAlert({
    level: 'high',
    event: 'Weapon detected (pistol)',
    eventType: 'weapon',
    cameraId: 'cam-1',
    camera: 'Entrance',
    siteId: 'site-saddar',
    site: 'Saddar branch',
    ruleId: 'R-WPN-1',
    confidencePct: 84,
    scenePreset: 'entrance_weapon'
  });
}

export function triggerMediumLoitering() {
  return emitSimulatedAlert({
    level: 'medium',
    event: 'Loitering in front aisle',
    eventType: 'loitering',
    cameraId: 'cam-1',
    camera: 'Entrance',
    siteId: 'site-saddar',
    site: 'Saddar branch',
    ruleId: 'R-LOI-1',
    confidencePct: 78,
    scenePreset: 'entrance'
  });
}

export function triggerLowTamper() {
  return emitSimulatedAlert({
    level: 'low',
    event: 'Camera view blocked 4 s',
    eventType: 'tamper',
    cameraId: 'cam-3',
    camera: 'Storeroom',
    siteId: 'site-saddar',
    site: 'Saddar branch',
    ruleId: 'R-TMP-1',
    confidencePct: 91,
    scenePreset: 'storeroom'
  });
}

export function triggerCameraOffline() {
  emit('camera.status', {
    cameraId: 'cam-3',
    camera: 'Storeroom',
    site: 'Saddar branch',
    status: 'offline',
    time: formatTime24(new Date()),
    message: 'Storeroom camera stream interrupted — attempting RTSP reconnect.'
  });
}

export function triggerAgentOffline() {
  emit('camera.status', {
    siteId: 'site-saddar',
    site: 'Saddar branch',
    status: 'agent_offline',
    time: formatTime24(new Date()),
    message: 'The agent at Saddar branch has been offline since 21:40. Check that the shop PC is on and connected to the internet.'
  });
}

export function triggerClipReady() {
  const target = getState().incidents[0];
  const incId = target ? target.id : 'INC-0042';
  updateIncident(incId, (inc) => ({
    ...inc,
    timeline: [
      ...(inc.timeline || []),
      {
        time: formatTime24(new Date()),
        text: 'Evidence ready: 10-second MP4 clip verified (SHA-256 9c0e…41b2)',
        actor: 'Agent v1.0.0'
      }
    ]
  }));
  emit('evidence.ready', {
    incidentId: incId,
    camera: target ? target.camera : 'Cash counter',
    sha256Short: '9c0e…41b2',
    durationSec: 10,
    time: formatTime24(new Date())
  });
}

/**
 * Start the default 20-second background timer that emits one medium Loitering alert (Section 5.3).
 */
export function startDefaultRealtimeStream() {
  if (defaultTimerId) window.clearTimeout(defaultTimerId);
  const state = getState();
  if (state.scenarioState === 'new_org' || state.scenarioState === 'expired') return;

  const delayMs = state.fastTimers ? 8000 : 20000;
  defaultTimerId = window.setTimeout(() => {
    const latestState = getState();
    if (latestState.scenarioState === 'new_org' || latestState.scenarioState === 'expired') return;
    triggerMediumLoitering();
  }, delayMs);
}
