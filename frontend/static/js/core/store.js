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
  ORGANISATIONS,
  USERS,
  MEMBERSHIPS,
  MEMBERS,
  SITES,
  CAMERAS,
  INCIDENTS,
  PAYMENTS,
  SHARE_LINKS,
  AUDIT_LOGS,
  PENDING_INVITES,
  ACTIVE_SESSIONS,
  USER_ORGANISATIONS
} from '../mock/data.js';

const STORAGE_KEY = 'perceptra.phase1.store.v1';
const listeners = new Set();

function cloneDeep(value) {
  return JSON.parse(JSON.stringify(value));
}

function buildDefaultState() {
  const defaultSites = cloneDeep(SITES).map((s) => ({ orgId: 'org-alnoor', ...s }));
  const defaultCameras = cloneDeep(CAMERAS).map((c) => ({ orgId: 'org-alnoor', ...c }));
  const defaultIncidents = cloneDeep(INCIDENTS).map((i) => ({ orgId: 'org-alnoor', ...i }));
  return {
    currentUserId: 'usr-hina',
    currentOrgId: 'org-alnoor',
    role: 'owner',
    scenarioState: 'normal', // 'normal' | 'new_org' | 'trial_ending' | 'expired' | 'limit_reached'
    selectedSiteId: 'site-saddar',
    soundEnabled: true,
    fastTimers: false,
    onboardingDismissed: false,
    scriptedAlertFired: false,
    nextIncidentCounter: 43,
    unreadNotifications: 3,
    organisation: cloneDeep(ORGANISATION),
    organisations: cloneDeep(ORGANISATIONS),
    users: cloneDeep(USERS),
    memberships: cloneDeep(MEMBERSHIPS),
    members: cloneDeep(MEMBERS),
    allSites: defaultSites,
    allCameras: defaultCameras,
    allIncidents: defaultIncidents,
    sites: cloneDeep(defaultSites),
    cameras: cloneDeep(defaultCameras),
    incidents: cloneDeep(defaultIncidents),
    payments: cloneDeep(PAYMENTS),
    shareLinks: cloneDeep(SHARE_LINKS),
    auditLogs: cloneDeep(AUDIT_LOGS),
    pendingInvites: cloneDeep(PENDING_INVITES),
    sessions: cloneDeep(ACTIVE_SESSIONS),
    userOrganisations: cloneDeep(USER_ORGANISATIONS),
    notificationPrefs: {
      verifiedEmail: true,
      quietHoursEnabled: false,
      quietFrom: '11:00',
      quietTo: '21:00',
      channelEmail: true,
      channelBrowser: true
    }
  };
}

let currentState = loadFromStorage();

function loadFromStorage() {
  const defaults = buildDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const merged = {
      ...defaults,
      ...parsed,
      currentUserId: parsed.currentUserId || 'usr-hina',
      currentOrgId: parsed.currentOrgId || 'org-alnoor',
      scriptedAlertFired: Boolean(parsed.scriptedAlertFired),
      nextIncidentCounter:
        typeof parsed.nextIncidentCounter === 'number' && parsed.nextIncidentCounter >= 43
          ? parsed.nextIncidentCounter
          : 43,
      organisation: { ...defaults.organisation, ...(parsed.organisation || {}) },
      organisations: Array.isArray(parsed.organisations) && parsed.organisations.length > 0 ? parsed.organisations : defaults.organisations,
      users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : defaults.users,
      memberships: Array.isArray(parsed.memberships) && parsed.memberships.length > 0 ? parsed.memberships : defaults.memberships,
      notificationPrefs: { ...defaults.notificationPrefs, ...(parsed.notificationPrefs || {}) },
      allSites: Array.isArray(parsed.allSites) && parsed.allSites.length > 0 ? parsed.allSites : defaults.allSites,
      allCameras: Array.isArray(parsed.allCameras) && parsed.allCameras.length > 0 ? parsed.allCameras : defaults.allCameras,
      allIncidents: Array.isArray(parsed.allIncidents) && parsed.allIncidents.length > 0 ? parsed.allIncidents : defaults.allIncidents,
      incidents: Array.isArray(parsed.incidents) ? parsed.incidents : defaults.incidents,
      sites: Array.isArray(parsed.sites) ? parsed.sites : defaults.sites,
      cameras: Array.isArray(parsed.cameras) ? parsed.cameras : defaults.cameras,
      payments: Array.isArray(parsed.payments) && parsed.payments.length > 0 ? parsed.payments : defaults.payments,
      pendingInvites: Array.isArray(parsed.pendingInvites) ? parsed.pendingInvites : defaults.pendingInvites,
      sessions: Array.isArray(parsed.sessions) && parsed.sessions.length > 0 ? parsed.sessions : defaults.sessions,
      userOrganisations: Array.isArray(parsed.userOrganisations) && parsed.userOrganisations.length > 0 ? parsed.userOrganisations : defaults.userOrganisations
    };
    return merged;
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

export function getState() {
  return currentState;
}

export function allocateIncidentId() {
  const num = typeof currentState.nextIncidentCounter === 'number' ? currentState.nextIncidentCounter : 43;
  currentState.nextIncidentCounter = num + 1;
  saveToStorage();
  return `INC-${String(num).padStart(4, '0')}`;
}

export function markScriptedAlertFired() {
  currentState.scriptedAlertFired = true;
  saveToStorage();
}

export function getCurrentMember() {
  const userId = currentState.currentUserId || 'usr-hina';
  const orgId = currentState.currentOrgId || 'org-alnoor';
  const user =
    (currentState.users || []).find((u) => u.id === userId) ||
    (currentState.members || []).find((m) => m.id === userId) ||
    currentState.members[0];

  if (user && user.isStaff) {
    return {
      ...user,
      role: 'platform_admin',
      roleLabel: 'Platform admin',
      alertEmails: 'Platform Ops',
      alertMinLevel: 'critical',
      status: 'active',
      lastActive: '21:44:00'
    };
  }

  const membership = (currentState.memberships || []).find(
    (m) => m.userId === user?.id && m.orgId === orgId
  );

  const role = membership?.role || currentState.role || user?.role || 'owner';
  const roleLabelMap = {
    owner: 'Owner',
    manager: 'Manager',
    operator: 'Operator',
    viewer: 'Viewer',
    platform_admin: 'Platform admin'
  };
  const roleLabel = membership?.roleLabel || roleLabelMap[role] || 'Member';

  return {
    ...user,
    role,
    roleLabel,
    alertEmails: membership?.alertEmails || user?.alertEmails || 'From High',
    alertMinLevel: membership?.alertMinLevel || user?.alertMinLevel || 'high',
    status: membership?.status || user?.status || 'active',
    lastActive: membership?.lastLogin || user?.lastActive || '21:44:00'
  };
}

export function getMembershipsForUser(userId = currentState.currentUserId) {
  const list = (currentState.memberships || []).filter((m) => m.userId === userId);
  return list.map((m) => {
    const org = (currentState.organisations || []).find((o) => o.id === m.orgId);
    return {
      ...m,
      organisation: org || null,
      orgName: org?.name || m.orgId,
      orgCity: org?.city || 'Karachi',
      active: m.orgId === currentState.currentOrgId
    };
  });
}

export function getOrganisationById(orgId = currentState.currentOrgId) {
  return (
    (currentState.organisations || []).find((o) => o.id === orgId) ||
    currentState.organisation
  );
}

export function setActiveSession({ userId, orgId }) {
  if (userId) currentState.currentUserId = userId;
  const user = (currentState.users || []).find((u) => u.id === currentState.currentUserId);

  if (user?.isStaff) {
    currentState.role = 'platform_admin';
    saveToStorage();
    notifyListeners();
    return;
  }

  if (orgId) {
    currentState.currentOrgId = orgId;
  }

  const activeOrgId = currentState.currentOrgId || 'org-alnoor';
  const membership = (currentState.memberships || []).find(
    (m) => m.userId === currentState.currentUserId && m.orgId === activeOrgId
  );

  if (membership) {
    currentState.role = membership.role;
  }

  const orgObj = (currentState.organisations || []).find((o) => o.id === activeOrgId);
  if (orgObj) {
    currentState.organisation = cloneDeep(orgObj);
  }

  // Scope sites, cameras, and incidents to activeOrgId
  currentState.sites = (currentState.allSites || []).filter(
    (s) => (s.orgId || 'org-alnoor') === activeOrgId
  );
  currentState.cameras = (currentState.allCameras || []).filter(
    (c) => (c.orgId || 'org-alnoor') === activeOrgId
  );
  currentState.incidents = (currentState.allIncidents || []).filter(
    (i) => (i.orgId || 'org-alnoor') === activeOrgId
  );

  if (currentState.sites.length === 0) {
    currentState.scenarioState = 'new_org';
    currentState.selectedSiteId = 'all';
  } else {
    if (currentState.scenarioState === 'new_org') {
      currentState.scenarioState = 'normal';
    }
    if (!currentState.sites.some((s) => s.id === currentState.selectedSiteId)) {
      currentState.selectedSiteId = currentState.sites[0].id;
    }
  }

  // Sync userOrganisations active flags
  currentState.userOrganisations = (currentState.userOrganisations || []).map((uo) => ({
    ...uo,
    active: uo.id === activeOrgId
  }));

  saveToStorage();
  notifyListeners();
}

export function setRole(role) {
  if (!['owner', 'manager', 'operator', 'viewer', 'platform_admin'].includes(role)) return;
  currentState.role = role;
  const matchingUser = (currentState.members || []).find((m) => m.role === role);
  if (matchingUser) {
    currentState.currentUserId = matchingUser.id;
  }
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
    orgId: currentState.currentOrgId || 'org-alnoor',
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
  if (!Array.isArray(currentState.allSites)) currentState.allSites = [];
  currentState.allSites.push(newSite);
  addAuditLogEntry({ action: 'Site created', target: newSite.name });
  saveToStorage();
  notifyListeners();
  return newSite;
}

export function updateSite(siteId, partial) {
  const site = currentState.sites.find((s) => s.id === siteId);
  if (!site) return null;
  Object.assign(site, partial);
  const inAll = (currentState.allSites || []).find((s) => s.id === siteId);
  if (inAll && inAll !== site) Object.assign(inAll, partial);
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
  currentState.allSites = (currentState.allSites || []).filter((s) => s.id !== siteId);
  currentState.allCameras = (currentState.allCameras || []).filter((c) => c.siteId !== siteId);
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

export function updateCurrentMemberProfile(partial) {
  const member = getCurrentMember();
  if (!member) return null;
  Object.assign(member, partial);
  if (partial.name) {
    const parts = String(partial.name).trim().split(/\s+/);
    member.initials = parts.length > 1
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  }
  addAuditLogEntry({ action: 'profile.updated', target: `${member.name} (${member.email})` });
  saveToStorage();
  notifyListeners();
  return member;
}

export function switchUserOrganisation(orgId) {
  const target = (currentState.userOrganisations || []).find((o) => o.id === orgId);
  if (!target) return null;
  currentState.userOrganisations.forEach((o) => {
    o.active = o.id === orgId;
  });
  currentState.organisation.id = target.id;
  currentState.organisation.name = target.name;
  currentState.organisation.location = target.city;
  addAuditLogEntry({ action: 'organisation.switched', target: target.name });
  saveToStorage();
  notifyListeners();
  return target;
}

export function revokeSession(sessionId) {
  const before = currentState.sessions.length;
  const removed = currentState.sessions.find((s) => s.id === sessionId);
  currentState.sessions = currentState.sessions.filter((s) => s.id !== sessionId || s.isCurrent);
  if (currentState.sessions.length !== before && removed) {
    addAuditLogEntry({ action: 'session.revoked', target: `${removed.device} (${removed.ip})` });
    saveToStorage();
    notifyListeners();
    return true;
  }
  return false;
}

export function updateNotificationPrefs(partialMemberPrefs, partialOrgPrefs = {}) {
  const member = getCurrentMember();
  if (member && partialMemberPrefs) {
    Object.assign(member, partialMemberPrefs);
    if (typeof partialMemberPrefs.soundEnabled === 'boolean') {
      currentState.soundEnabled = partialMemberPrefs.soundEnabled;
    }
  }
  if (partialOrgPrefs) {
    Object.assign(currentState.notificationPrefs, partialOrgPrefs);
  }
  addAuditLogEntry({ action: 'notifications.updated', target: member ? member.email : 'Preferences' });
  saveToStorage();
  notifyListeners();
  return { member, notificationPrefs: currentState.notificationPrefs };
}

export function updateOrganisation(partial) {
  Object.assign(currentState.organisation, partial);
  const activeOrgEntry = (currentState.userOrganisations || []).find((o) => o.id === currentState.organisation.id);
  if (activeOrgEntry && partial.name) {
    activeOrgEntry.name = partial.name;
  }
  addAuditLogEntry({ action: 'organisation.updated', target: currentState.organisation.name });
  saveToStorage();
  notifyListeners();
  return currentState.organisation;
}

export function updateMemberRole(memberId, newRole) {
  const member = currentState.members.find((m) => m.id === memberId);
  if (!member) return { ok: false, error: 'Member not found.' };

  const activeOwners = currentState.members.filter((m) => m.role === 'owner' && m.status === 'active');
  if (member.role === 'owner' && newRole !== 'owner' && activeOwners.length <= 1) {
    return {
      ok: false,
      error: "This is the only owner. Transfer ownership to someone else before changing their role."
    };
  }

  const labelMap = { owner: 'Owner', manager: 'Manager', operator: 'Operator', viewer: 'Viewer' };
  member.role = newRole;
  member.roleLabel = labelMap[newRole] || newRole;
  addAuditLogEntry({ action: 'member.role_changed', target: `${member.name} -> ${member.roleLabel}` });
  saveToStorage();
  notifyListeners();
  return { ok: true, member };
}

export function toggleMemberActive(memberId) {
  const member = currentState.members.find((m) => m.id === memberId);
  if (!member) return { ok: false, error: 'Member not found.' };

  const activeOwners = currentState.members.filter((m) => m.role === 'owner' && m.status === 'active');
  if (member.role === 'owner' && member.status === 'active' && activeOwners.length <= 1) {
    return {
      ok: false,
      error: "This is the only owner. Transfer ownership to someone else before removing them."
    };
  }

  member.status = member.status === 'active' ? 'inactive' : 'active';
  addAuditLogEntry({
    action: member.status === 'active' ? 'member.reactivated' : 'member.deactivated',
    target: member.email
  });
  saveToStorage();
  notifyListeners();
  return { ok: true, member };
}

export function addPendingInvite({ email, role }) {
  if (currentState.role === 'manager' && role === 'owner') {
    return { ok: false, error: 'Managers cannot invite Owners.' };
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return { ok: false, error: 'Email address is required.' };
  if (currentState.members.some((m) => m.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: `${cleanEmail} is already a team member.` };
  }
  if (currentState.pendingInvites.some((i) => i.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: `An active invitation was already sent to ${cleanEmail}.` };
  }

  const labelMap = { owner: 'Owner', manager: 'Manager', operator: 'Operator', viewer: 'Viewer' };
  const actor = getCurrentMember();
  const invite = {
    id: `inv-${Date.now().toString(36)}`,
    email: cleanEmail,
    role,
    roleLabel: labelMap[role] || role,
    invitedBy: actor ? actor.name : 'Owner',
    sentAt: '2026-12-04 21:45',
    expiresAt: '2026-12-11 21:45',
    status: 'pending'
  };
  currentState.pendingInvites.unshift(invite);
  addAuditLogEntry({ action: 'member.invited', target: `${cleanEmail} (${invite.roleLabel})` });
  saveToStorage();
  notifyListeners();
  return { ok: true, invite };
}

export function resendPendingInvite(inviteId) {
  const invite = currentState.pendingInvites.find((i) => i.id === inviteId);
  if (!invite) return null;
  invite.sentAt = '2026-12-04 21:46';
  addAuditLogEntry({ action: 'invite.resent', target: invite.email });
  saveToStorage();
  notifyListeners();
  return invite;
}

export function cancelPendingInvite(inviteId) {
  const idx = currentState.pendingInvites.findIndex((i) => i.id === inviteId);
  if (idx === -1) return false;
  const [removed] = currentState.pendingInvites.splice(idx, 1);
  addAuditLogEntry({ action: 'invite.cancelled', target: removed.email });
  saveToStorage();
  notifyListeners();
  return true;
}

export function changeOrganisationPlan(planObj, options = {}) {
  if (!planObj) return null;
  const org = currentState.organisation;
  org.planId = planObj.id;
  org.planName = planObj.name;
  org.planPricePkr = planObj.pricePkr;
  org.retentionDays = planObj.retentionDays;
  org.sitesLimit = typeof planObj.sites === 'number' ? planObj.sites : 25;
  org.camerasLimit = typeof planObj.cameras === 'number' ? planObj.cameras : 50;
  org.liveStreamsLimit = typeof planObj.liveStreams === 'number' ? planObj.liveStreams : 12;
  org.webcamsLimit = typeof planObj.browserWebcams === 'number' ? planObj.browserWebcams : 10;
  org.aiSummariesLimit = typeof planObj.aiSummariesPerMonth === 'number' ? planObj.aiSummariesPerMonth : 9999;
  org.status = planObj.id === 'trial' ? 'trial' : 'active';
  if (currentState.scenarioState === 'expired' || currentState.scenarioState === 'limit_reached') {
    currentState.scenarioState = 'normal';
  }

  const disabledIds = options.disabledCameraIds || [];
  if (disabledIds.length > 0) {
    currentState.cameras.forEach((cam) => {
      if (disabledIds.includes(cam.id)) {
        cam.status = 'offline';
        cam.statusText = 'Disabled (plan downgrade)';
      }
    });
  }

  if (options.paymentMethod && planObj.pricePkr) {
    currentState.payments.unshift({
      id: `INV-2026-${13 + currentState.payments.length}`,
      date: '2026-12-04',
      plan: `${planObj.name} Plan (Monthly)`,
      amountPkr: `Rs ${Number(planObj.pricePkr).toLocaleString('en-PK')}`,
      method: options.paymentMethod,
      status: 'paid'
    });
  }

  addAuditLogEntry({ action: 'billing.plan_changed', target: `${planObj.name} Plan` });
  saveToStorage();
  notifyListeners();
  return org;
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

