/**
 * Perceptra Phase 1 — Persistent Demo State Store (F-05, Section 5.4)
 * Wraps localStorage with try/catch safety and synchronises changes across pages:
 * - Current role (owner, manager, operator, viewer, platform_admin)
 * - Demo scenario state (normal, new_org, trial_ending, expired, limit_reached)
 * - Selected branch site (site-saddar, site-tariq, all)
 * - Armed state & schedule per site
 * - Incidents (acknowledgements, status transitions, notes, assignee, legal hold)
 * - Sound toggle, fast timers (?fast=1), onboarding dismissed flag
 */

import {
  ORGANISATION,
  MEMBERS,
  SITES,
  CAMERAS,
  INCIDENTS,
  SHARE_LINKS,
  AUDIT_LOGS
} from '../mock/data.js';

const STORAGE_KEY = 'perceptra.phase1.store.v1';
const listeners = new Set();

function cloneDeep(value) {
  return JSON.parse(JSON.stringify(value));
}

function buildDefaultState() {
  return {
    role: 'owner',
    scenarioState: 'normal', // 'normal' | 'new_org' | 'trial_ending' | 'expired' | 'limit_reached'
    selectedSiteId: 'site-saddar',
    soundEnabled: true,
    fastTimers: false,
    onboardingDismissed: false,
    unreadNotifications: 3,
    organisation: cloneDeep(ORGANISATION),
    members: cloneDeep(MEMBERS),
    sites: cloneDeep(SITES),
    cameras: cloneDeep(CAMERAS),
    incidents: cloneDeep(INCIDENTS),
    shareLinks: cloneDeep(SHARE_LINKS),
    auditLogs: cloneDeep(AUDIT_LOGS)
  };
}

let currentState = loadFromStorage();
applyUrlQueryOverrides();

function loadFromStorage() {
  const defaults = buildDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      organisation: { ...defaults.organisation, ...(parsed.organisation || {}) },
      incidents: Array.isArray(parsed.incidents) && parsed.incidents.length > 0 ? parsed.incidents : defaults.incidents,
      sites: Array.isArray(parsed.sites) && parsed.sites.length > 0 ? parsed.sites : defaults.sites,
      cameras: Array.isArray(parsed.cameras) && parsed.cameras.length > 0 ? parsed.cameras : defaults.cameras
    };
  } catch (err) {
    console.warn('[Perceptra store.js] Failed to read localStorage, using defaults:', err);
    return defaults;
  }
}

function saveToStorage() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
  } catch (err) {
    console.warn('[Perceptra store.js] Failed to write localStorage:', err);
  }
}

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn(currentState);
    } catch (err) {
      console.error('[Perceptra store.js] Subscriber error:', err);
    }
  });
}

/**
 * Honour URL query parameters (?role=viewer, ?state=new_org, ?fast=1, ?site=site-tariq).
 */
export function applyUrlQueryOverrides() {
  try {
    const params = new URLSearchParams(window.location.search);
    let changed = false;

    const roleParam = params.get('role');
    if (roleParam && ['owner', 'manager', 'operator', 'viewer', 'platform_admin'].includes(roleParam)) {
      currentState.role = roleParam;
      changed = true;
    }

    const stateParam = params.get('state');
    if (stateParam && ['normal', 'new_org', 'trial_ending', 'expired', 'limit_reached'].includes(stateParam)) {
      currentState.scenarioState = stateParam;
      changed = true;
    }

    const fastParam = params.get('fast');
    if (fastParam === '1' || fastParam === 'true') {
      currentState.fastTimers = true;
      changed = true;
    } else if (fastParam === '0' || fastParam === 'false') {
      currentState.fastTimers = false;
      changed = true;
    }

    const siteParam = params.get('site');
    if (siteParam) {
      currentState.selectedSiteId = siteParam;
      changed = true;
    }

    if (changed) {
      saveToStorage();
    }
  } catch {
    // Ignore URL parsing issues
  }
}

export function getState() {
  return currentState;
}

export function getCurrentMember() {
  return (
    currentState.members.find((m) => m.role === currentState.role) ||
    currentState.members[0]
  );
}

export function setRole(role) {
  if (!['owner', 'manager', 'operator', 'viewer', 'platform_admin'].includes(role)) return;
  currentState.role = role;
  saveToStorage();
  notifyListeners();
}

export function setScenarioState(scenarioState) {
  currentState.scenarioState = scenarioState;
  saveToStorage();
  notifyListeners();
}

export function setSelectedSite(siteId) {
  currentState.selectedSiteId = siteId;
  saveToStorage();
  notifyListeners();
}

export function toggleSiteArmed(siteId = currentState.selectedSiteId) {
  const targetId = siteId === 'all' ? 'site-saddar' : siteId;
  const site = currentState.sites.find((s) => s.id === targetId);
  if (!site) return null;
  site.armed = !site.armed;
  site.armedUntil = site.armed ? '10:30' : '—';
  saveToStorage();
  notifyListeners();
  return site;
}

export function setSoundEnabled(enabled) {
  currentState.soundEnabled = Boolean(enabled);
  saveToStorage();
  notifyListeners();
}

export function setFastTimers(enabled) {
  currentState.fastTimers = Boolean(enabled);
  saveToStorage();
  notifyListeners();
}

export function markAllNotificationsRead() {
  currentState.unreadNotifications = 0;
  saveToStorage();
  notifyListeners();
}

export function getIncidentById(incidentId) {
  return currentState.incidents.find((inc) => inc.id === incidentId) || null;
}

export function getSiteById(siteId) {
  return currentState.sites.find((s) => s.id === siteId) || null;
}

export function addSite(siteData) {
  const slug = (siteData.name || 'new-site').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const newSite = {
    id: `site-${slug}-${Date.now().toString(36).slice(-4)}`,
    name: siteData.name,
    city: siteData.city || 'Karachi',
    address: siteData.address || '',
    timezone: siteData.timezone || 'Asia/Karachi',
    agentStatus: 'unlinked',
    agentStatusLabel: 'Agent not linked',
    agentVersion: '—',
    agentCpuPct: 0,
    agentRamPct: 0,
    agentDiskFreeGb: 0,
    agentIp: '—',
    agentHostname: '—',
    lastHeartbeat: '—',
    camerasOnline: 0,
    camerasTotal: 0,
    armed: false,
    armedUntil: '—',
    scheduleSummary: 'Every day 22:30 to 10:30; escalation 3 min',
    escalationMinutes: Number(siteData.escalationMinutes) || 3,
    ...siteData
  };
  currentState.sites.push(newSite);
  addAuditLogEntry({ action: 'Site created', target: newSite.name });
  saveToStorage();
  notifyListeners();
  return newSite;
}

export function updateSite(siteId, partial) {
  const site = currentState.sites.find((s) => s.id === siteId);
  if (!site) return null;
  Object.assign(site, partial);
  addAuditLogEntry({ action: 'Site updated', target: site.name });
  saveToStorage();
  notifyListeners();
  return site;
}

export function deleteSite(siteId) {
  const idx = currentState.sites.findIndex((s) => s.id === siteId);
  if (idx === -1) return false;
  const siteName = currentState.sites[idx].name;
  currentState.sites.splice(idx, 1);
  currentState.cameras = currentState.cameras.filter((c) => c.siteId !== siteId);
  addAuditLogEntry({ action: 'Site deleted', target: siteName });
  saveToStorage();
  notifyListeners();
  return true;
}

export function generatePairingCode(siteId) {
  const code = 'K7Q4-M2XD';
  const site = currentState.sites.find((s) => s.id === siteId);
  if (site) {
    site.pairingCode = code;
    site.pairingCodeExpires = Date.now() + 15 * 60 * 1000;
  }
  addAuditLogEntry({ action: 'Agent pairing code generated', target: site ? site.name : siteId });
  saveToStorage();
  notifyListeners();
  return { code, expiresSeconds: 900 };
}

export function revokeAgent(siteId) {
  const site = currentState.sites.find((s) => s.id === siteId);
  if (!site) return null;
  site.agentStatus = 'unlinked';
  site.agentStatusLabel = 'Agent unlinked';
  site.agentVersion = '—';
  site.agentCpuPct = 0;
  site.agentRamPct = 0;
  site.lastHeartbeat = '—';
  addAuditLogEntry({ action: 'Agent revoked', target: site.name });
  saveToStorage();
  notifyListeners();
  return site;
}

export function getCameraById(cameraId) {
  return currentState.cameras.find((c) => c.id === cameraId) || null;
}

export function getCamerasForSite(siteId) {
  return currentState.cameras.filter((c) => c.siteId === siteId);
}

export function addCamera(cameraData) {
  const newNum = currentState.cameras.length + 1;
  const newId = `cam-${newNum}`;
  const newCamera = {
    id: newId,
    number: newNum,
    name: cameraData.name || `Camera ${newNum}`,
    siteId: cameraData.siteId || 'site-saddar',
    siteName: cameraData.siteName || 'Saddar branch',
    sourceType: cameraData.sourceType || 'rtsp',
    brand: cameraData.brand || 'Generic',
    channel: cameraData.channel || 1,
    ip: cameraData.ip || '192.168.1.65',
    port: cameraData.port || 554,
    rtspUrl: cameraData.rtspUrl || '',
    resolution: cameraData.resolution || '1920×1080',
    fps: 15,
    latencyMs: 120,
    uptime24hPct: 100.0,
    status: 'online',
    statusText: 'Online · 15 fps',
    alerting: false,
    scenePreset: cameraData.scenePreset || 'entrance',
    zones: cameraData.zones || [],
    detectors: cameraData.detectors || {
      weapon: { enabled: true, mode: 'always', sensitivity: 80 },
      robbery: { enabled: true, mode: 'always', sensitivity: 85 },
      fighting: { enabled: true, mode: 'always', sensitivity: 75 },
      intrusion: { enabled: true, mode: 'when_armed', sensitivity: 70 },
      loitering: { enabled: true, mode: 'when_armed', sensitivity: 65, dwellSeconds: 120 },
      tamper: { enabled: true, mode: 'always', sensitivity: 90 },
      falldown: { enabled: false, mode: 'when_armed', sensitivity: 60 },
      crowd: { enabled: false, mode: 'always', sensitivity: 50 }
    },
    ...cameraData
  };
  currentState.cameras.push(newCamera);
  const site = currentState.sites.find((s) => s.id === newCamera.siteId);
  if (site) {
    site.camerasTotal = (site.camerasTotal || 0) + 1;
    site.camerasOnline = (site.camerasOnline || 0) + 1;
  }
  addAuditLogEntry({ action: 'Camera added', target: newCamera.name });
  saveToStorage();
  notifyListeners();
  return newCamera;
}

export function updateCamera(cameraId, partial) {
  const camera = currentState.cameras.find((c) => c.id === cameraId);
  if (!camera) return null;
  Object.assign(camera, partial);
  addAuditLogEntry({ action: 'Camera updated', target: camera.name });
  saveToStorage();
  notifyListeners();
  return camera;
}

export function deleteCamera(cameraId) {
  const idx = currentState.cameras.findIndex((c) => c.id === cameraId);
  if (idx === -1) return false;
  const camera = currentState.cameras[idx];
  currentState.cameras.splice(idx, 1);
  const site = currentState.sites.find((s) => s.id === camera.siteId);
  if (site) {
    site.camerasTotal = Math.max(0, (site.camerasTotal || 1) - 1);
    if (camera.status === 'online') {
      site.camerasOnline = Math.max(0, (site.camerasOnline || 1) - 1);
    }
  }
  addAuditLogEntry({ action: 'Camera removed', target: camera.name });
  saveToStorage();
  notifyListeners();
  return true;
}

export function updateCameraZones(cameraId, zones) {
  const camera = currentState.cameras.find((c) => c.id === cameraId);
  if (!camera) return null;
  camera.zones = zones;
  addAuditLogEntry({ action: 'Camera zones updated', target: camera.name });
  saveToStorage();
  notifyListeners();
  return camera;
}

export function updateCameraDetectors(cameraId, detectors) {
  const camera = currentState.cameras.find((c) => c.id === cameraId);
  if (!camera) return null;
  camera.detectors = detectors;
  addAuditLogEntry({ action: 'Camera detectors updated', target: camera.name });
  saveToStorage();
  notifyListeners();
  return camera;
}

export function getOpenIncidentsCount() {
  if (currentState.scenarioState === 'new_org') return 0;
  return currentState.incidents.filter((inc) =>
    ['new', 'acknowledged', 'investigating', 'confirmed'].includes(inc.status) &&
    inc.date === '2026-12-04'
  ).length;
}

export function getMostCriticalUnacknowledgedIncident() {
  if (currentState.scenarioState === 'new_org' || currentState.scenarioState === 'expired') {
    return null;
  }
  const rank = { critical: 4, high: 3, medium: 2, low: 1 };
  const candidates = currentState.incidents.filter((inc) => inc.status === 'new');
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => (rank[b.level] || 0) - (rank[a.level] || 0));
  return candidates[0];
}

export function prependIncident(newIncident) {
  currentState.incidents.unshift(newIncident);
  currentState.unreadNotifications += 1;
  saveToStorage();
  notifyListeners();
}

export function updateIncident(incidentId, updaterFn) {
  const idx = currentState.incidents.findIndex((inc) => inc.id === incidentId);
  if (idx === -1) return null;
  const updated = updaterFn(currentState.incidents[idx]);
  if (updated) {
    currentState.incidents[idx] = updated;
  }
  saveToStorage();
  notifyListeners();
  return currentState.incidents[idx];
}

export function addShareLink(linkObj) {
  currentState.shareLinks.unshift(linkObj);
  saveToStorage();
  notifyListeners();
  return linkObj;
}

export function revokeShareLink(linkId) {
  const link = currentState.shareLinks.find((l) => l.id === linkId);
  if (!link) return null;
  link.status = 'revoked';
  saveToStorage();
  notifyListeners();
  return link;
}

export function addAuditLogEntry({ action, target }) {
  const actor = getCurrentMember();
  currentState.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    time: '2026-12-04 21:44:15',
    actor: actor.name,
    role: actor.roleLabel,
    action,
    target,
    ip: '119.160.98.42'
  });
  saveToStorage();
}

export function resetDemo() {
  currentState = buildDefaultState();
  saveToStorage();
  notifyListeners();
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Listen for cross-tab storage updates
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) {
      currentState = loadFromStorage();
      notifyListeners();
    }
  });
}

