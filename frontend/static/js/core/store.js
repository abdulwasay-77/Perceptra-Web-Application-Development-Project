/**
 * Demo state store with slice subscriptions.
 * - State lives in localStorage so every page (and every tab) sees the same data.
 * - Pages subscribe to the slices they render: store.subscribe('incidents', fn).
 * - Other tabs are kept in sync with a BroadcastChannel.
 * In Phase 2 this module disappears: the server renders the data and the
 * real-time stream (Spec 12.11) drives updates.
 */
import * as seed from '../mock/data.js';

const KEY = 'perceptra.state.v3';
const SLICES = ['session', 'org', 'prefs', 'members', 'invites', 'sites', 'cameras', 'incidents', 'shareLinks', 'payments', 'audit', 'sessions', 'notifications', 'discovered', 'ops'];

const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

function seedState() {
  return {
    session: { role: 'owner', memberId: 'usr-hina', opsRole: 'platform_admin', scenario: 'normal', siteId: 'site-saddar', fastTimers: false },
    org: clone(seed.ORG),
    prefs: { ...clone(seed.NOTIFICATION_PREFS), reduceMotion: false, onboarded: true },
    members: clone(seed.MEMBERS),
    invites: clone(seed.INVITES),
    sites: clone(seed.SITES),
    cameras: clone(seed.CAMERAS),
    incidents: clone(seed.INCIDENTS),
    shareLinks: clone(seed.SHARE_LINKS),
    payments: clone(seed.PAYMENTS),
    audit: clone(seed.AUDIT),
    sessions: clone(seed.SESSIONS),
    notifications: [
      { id: 'nt-42', incidentId: 'INC-0042', level: 'critical', text: 'Possible robbery · Cash counter', at: seed.at('21:42:07'), read: false },
      { id: 'nt-40', incidentId: 'INC-0040', level: 'medium', text: 'Camera offline · Storeroom', at: seed.at('21:40:12'), read: true }
    ],
    discovered: clone(seed.DISCOVERED),
    ops: { models: clone(seed.MODELS), shadow: clone(seed.SHADOW), queue: clone(seed.LABEL_QUEUE), orgs: clone(seed.PLATFORM_ORGS) }
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return SLICES.every((s) => s in parsed) ? parsed : null;
  } catch {
    return null;
  }
}

let state = load() || seedState();
const subscribers = new Map();
const pending = new Set();
let flushQueued = false;
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('perceptra-store') : null;

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ }
}

function queue(slice) {
  pending.add(slice);
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(flush);
}

/** Notify subscribers of all changed slices now. */
export function flush() {
  flushQueued = false;
  const slices = Array.from(pending);
  pending.clear();
  slices.forEach((slice) => {
    (subscribers.get(slice) || new Set()).forEach((fn) => {
      try { fn(state[slice], slice); } catch (err) { console.error('[store] subscriber failed', err); }
    });
  });
}

/** Read a slice (treat the result as read-only). */
export function get(slice) {
  return state[slice];
}

/** Replace a slice. */
export function set(slice, value, { broadcast = true } = {}) {
  state[slice] = value;
  persist();
  queue(slice);
  if (broadcast && channel) channel.postMessage({ slices: [slice] });
}

/** Update a slice with a function that receives a copy and returns the new value. */
export function update(slice, fn) {
  const next = fn(clone(state[slice]));
  set(slice, next === undefined ? state[slice] : next);
  return state[slice];
}

/**
 * Subscribe to one slice or several. Returns an unsubscribe function.
 * The callback is NOT called immediately; pages render once, then react.
 */
export function subscribe(slices, fn) {
  const list = Array.isArray(slices) ? slices : [slices];
  list.forEach((slice) => {
    if (!subscribers.has(slice)) subscribers.set(slice, new Set());
    subscribers.get(slice).add(fn);
  });
  return () => list.forEach((slice) => subscribers.get(slice)?.delete(fn));
}

/** Reset everything to the seed data (keeps nothing). */
export function reset() {
  state = seedState();
  persist();
  SLICES.forEach(queue);
  if (channel) channel.postMessage({ slices: SLICES });
}

/** Replace data slices with a fresh seed while keeping the session. */
export function reseed(keep = ['session', 'prefs']) {
  const fresh = seedState();
  SLICES.filter((s) => !keep.includes(s)).forEach((s) => { state[s] = fresh[s]; queue(s); });
  persist();
  if (channel) channel.postMessage({ slices: SLICES });
}

export function seedValue(slice) {
  return seedState()[slice];
}

function reloadFromStorage(slices) {
  const fresh = load();
  if (!fresh) return;
  (slices || SLICES).forEach((s) => { state[s] = fresh[s]; queue(s); });
}

if (channel) channel.onmessage = (event) => reloadFromStorage(event.data?.slices);
window.addEventListener('storage', (event) => { if (event.key === KEY) reloadFromStorage(); });

/* ---------- Selectors ---------- */
export const session = () => state.session;
export const role = () => state.session.role;
export const member = () => state.members.find((m) => m.id === state.session.memberId) || state.members.find((m) => m.role === state.session.role) || state.members[0];
export const plan = () => seed.PLANS.find((p) => p.id === state.org.planId) || seed.PLANS[0];
export const plans = () => seed.PLANS;
export const incident = (id) => state.incidents.find((i) => i.id === id);
export const camera = (id) => state.cameras.find((c) => c.id === id);
export const site = (id) => state.sites.find((s) => s.id === id);
export const currentSite = () => site(state.session.siteId) || state.sites[0] || null;
export const camerasOf = (siteId) => state.cameras.filter((c) => c.siteId === siteId);
export const openIncidents = () => state.incidents.filter((i) => ['new', 'acknowledged', 'investigating'].includes(i.status));
export const fastTimers = () => Boolean(state.session.fastTimers);

/** Most serious unacknowledged high/critical incident (drives the alert bar). */
export function topAlert() {
  const rank = { critical: 2, high: 1 };
  return state.incidents
    .filter((i) => i.status === 'new' && rank[i.level])
    .sort((a, b) => (rank[b.level] - rank[a.level]) || (Date.parse(b.detectedAt) - Date.parse(a.detectedAt)))[0] || null;
}

export function nextIncidentId() {
  const max = state.incidents.reduce((m, i) => Math.max(m, Number(i.id.split('-')[1]) || 0), 0);
  return `INC-${String(max + 1).padStart(4, '0')}`;
}
