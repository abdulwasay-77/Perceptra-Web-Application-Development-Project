/**
 * Perceptra — Session & Demo Authentication Controller (Section 5.2)
 * Stores session under `perceptra.session` in `sessionStorage`, or `localStorage`
 * when "Keep me signed in on this device" is ticked.
 */

import * as store from './store.js';
import { flash } from './flash.js';
import { go, currentRouteInfo } from './urls.js';

export const SESSION_KEY = 'perceptra.session';
export const PENDING_2FA_KEY = 'perceptra.pending2fa';
export const FAILURES_KEY = 'perceptra.loginFailures';

export const DEMO_PASSWORD = 'Perceptra#2026';
export const DEMO_2FA_CODE = '482910';

const MAX_ATTEMPTS = 5;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;

/**
 * Return the active session object or null if logged out.
 * @returns {{ userId: string, orgId: string|null, remember: boolean, startedAt: number } | null}
 */
export function getSession() {
  try {
    const rawSession = window.sessionStorage.getItem(SESSION_KEY);
    if (rawSession) {
      const parsed = JSON.parse(rawSession);
      if (parsed && parsed.userId) return parsed;
    }
    const rawLocal = window.localStorage.getItem(SESSION_KEY);
    if (rawLocal) {
      const parsed = JSON.parse(rawLocal);
      if (parsed && parsed.userId) return parsed;
    }
  } catch (err) {
    console.warn('[Perceptra session.js] Failed to read session:', err);
  }
  return null;
}

/**
 * Persist a session and synchronize store state.
 * @param {{ userId: string, orgId: string|null, remember?: boolean, startedAt?: number }} sess
 */
export function setSession(sess) {
  const payload = {
    userId: sess.userId,
    orgId: sess.orgId ?? null,
    remember: Boolean(sess.remember),
    startedAt: sess.startedAt || Date.now()
  };
  try {
    if (payload.remember) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
      window.sessionStorage.removeItem(SESSION_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch (err) {
    console.warn('[Perceptra session.js] Failed to save session:', err);
  }

  store.setActiveSession({
    userId: payload.userId,
    orgId: payload.orgId
  });
  return payload;
}

/**
 * Start a session directly for a user object (used after login, 2FA, sign-up, or invite acceptance).
 * @param {object} user
 * @param {{ orgId?: string|null, remember?: boolean }} [opts={}]
 */
export function startSessionForUser(user, { orgId, remember = false } = {}) {
  if (!user) return null;
  let targetOrgId = null;
  if (!user.isStaff) {
    const memberships = store.getMembershipsForUser(user.id);
    targetOrgId = orgId || memberships[0]?.orgId || 'org-alnoor';
  }
  return setSession({
    userId: user.id,
    orgId: targetOrgId,
    remember: Boolean(remember),
    startedAt: Date.now()
  });
}

function readFailureMap() {
  try {
    const raw = window.sessionStorage.getItem(FAILURES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeFailureMap(map) {
  try {
    window.sessionStorage.setItem(FAILURES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function recordFailedLogin(email) {
  const key = email || '_anonymous';
  const map = readFailureMap();
  const now = Date.now();
  const existing = map[key];

  let count = 1;
  let firstAt = now;
  if (existing && now - (existing.firstAt || 0) <= FAILURE_WINDOW_MS) {
    count = (existing.count || 0) + 1;
    firstAt = existing.firstAt;
  }

  const fastTimers = Boolean(store.getState().fastTimers);
  const lockDurationMs = fastTimers ? 30 * 1000 : 15 * 60 * 1000;
  const lockedUntil = count >= MAX_ATTEMPTS ? now + lockDurationMs : null;

  map[key] = { count, firstAt, lockedUntil };
  map._lastLockedUntil = lockedUntil || map._lastLockedUntil || null;
  map._lastEmail = key;
  writeFailureMap(map);

  return { count, locked: count >= MAX_ATTEMPTS, lockedUntil };
}

function clearFailuresForEmail(email) {
  const map = readFailureMap();
  if (email && map[email]) {
    delete map[email];
  }
  delete map._lastLockedUntil;
  writeFailureMap(map);
}

export function getLockoutState() {
  const map = readFailureMap();
  const fastTimers = Boolean(store.getState().fastTimers);
  const defaultSec = fastTimers ? 30 : 15 * 60;
  const until = Number(map._lastLockedUntil || 0);
  if (until > Date.now()) {
    return {
      locked: true,
      remainingSec: Math.max(1, Math.ceil((until - Date.now()) / 1000))
    };
  }
  return { locked: false, remainingSec: defaultSec };
}

export function clearLockout() {
  try {
    window.sessionStorage.removeItem(FAILURES_KEY);
  } catch {
    // ignore
  }
}

function findUserByEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  const state = store.getState();
  const users = state.users || [];
  let found = users.find((u) => String(u.email || '').toLowerCase() === clean);
  if (!found && clean === 'usman@perceptra.pk') {
    found = users.find((u) => u.id === 'usr-usman');
  }
  return found || null;
}

/**
 * Validate email + password against demo accounts.
 * @param {string} email
 * @param {string} password
 * @param {{ remember?: boolean }} [opts={}]
 * @returns {{ ok: boolean, needs2fa?: boolean, locked?: boolean, user?: object, error?: string }}
 */
export function login(email, password, { remember = false } = {}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const user = findUserByEmail(cleanEmail);
  const validPassword =
    password === DEMO_PASSWORD ||
    Boolean(user && user.password && password === user.password);

  if (!user || !validPassword) {
    const failure = recordFailedLogin(cleanEmail);
    return {
      ok: false,
      locked: failure.locked,
      error: 'Email or password is incorrect.'
    };
  }

  clearFailuresForEmail(cleanEmail);

  if (user.twoFactorEnabled) {
    try {
      window.sessionStorage.setItem(
        PENDING_2FA_KEY,
        JSON.stringify({
          userId: user.id,
          remember: Boolean(remember),
          startedAt: Date.now()
        })
      );
    } catch {
      // ignore
    }
    return {
      ok: true,
      needs2fa: true,
      user
    };
  }

  startSessionForUser(user, { remember });
  return {
    ok: true,
    needs2fa: false,
    user
  };
}

/**
 * Verify the 6-digit authenticator code for a pending 2FA log-in.
 * @param {string} code
 * @returns {{ ok: boolean, user?: object, error?: string }}
 */
export function verifyTwoFactor(code) {
  const trimmed = String(code || '').trim();
  if (trimmed !== DEMO_2FA_CODE) {
    return {
      ok: false,
      error: 'Invalid 6-digit authenticator code.'
    };
  }

  let pending = null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_2FA_KEY);
    if (raw) pending = JSON.parse(raw);
    window.sessionStorage.removeItem(PENDING_2FA_KEY);
  } catch {
    // ignore
  }

  const state = store.getState();
  const user =
    (state.users || []).find((u) => u.id === pending?.userId) ||
    (state.users || [])[0];

  if (!user) {
    return { ok: false, error: 'Session expired. Please log in again.' };
  }

  startSessionForUser(user, { remember: Boolean(pending?.remember) });
  return { ok: true, user };
}

/**
 * Switch the active organisation for the current user.
 * @param {string} orgId
 * @returns {{ ok: boolean, org?: object, membership?: object }}
 */
export function switchOrganisation(orgId) {
  const sess = getSession();
  if (!sess) return { ok: false };

  const memberships = store.getMembershipsForUser(sess.userId);
  const membership = memberships.find((m) => m.orgId === orgId);
  if (!membership) return { ok: false };

  setSession({
    ...sess,
    orgId
  });

  const org = store.getOrganisationById(orgId);
  return { ok: true, org, membership };
}

/**
 * Clear the session and queue the logout flash message.
 */
export function logout() {
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
    window.sessionStorage.removeItem(PENDING_2FA_KEY);
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
  flash('info', "You've been logged out.");
}

/**
 * Return the logged-in user object, or null if no session exists.
 */
export function currentUser() {
  const sess = getSession();
  if (!sess) return null;
  const state = store.getState();
  return (state.users || []).find((u) => u.id === sess.userId) || null;
}

/**
 * Return the current user's membership in the active organisation, or null.
 */
export function currentMembership() {
  const sess = getSession();
  if (!sess || !sess.orgId) return null;
  const state = store.getState();
  return (
    (state.memberships || []).find(
      (m) => m.userId === sess.userId && m.orgId === sess.orgId
    ) || null
  );
}

/**
 * Return the current user's effective role ('owner' | 'manager' | 'operator' | 'viewer' | 'platform_admin' | null).
 */
export function currentRole() {
  const user = currentUser();
  if (!user) return null;
  if (user.isStaff) return 'platform_admin';
  const membership = currentMembership();
  return membership?.role || 'viewer';
}

/**
 * Return the home route name for the current user ('ops:platform' for staff, 'monitoring:dashboard' for members).
 */
export function homeRoute(user = currentUser()) {
  if (user && user.isStaff) return 'ops:platform';
  return 'monitoring:dashboard';
}

/**
 * Enforce session and staff/member shell boundaries (Section 5.1).
 * Redirects and returns `{ allowed: false }` when a guard triggers.
 * @param {{ staff?: boolean }} [opts={}]
 * @returns {{ allowed: boolean, user?: object, role?: string }}
 */
export function requireSession({ staff = false } = {}) {
  const sess = getSession();
  const user = currentUser();

  if (!sess || !user) {
    const { nextParam } = currentRouteInfo();
    go('accounts:login', { next: nextParam }, { replace: true });
    return { allowed: false };
  }

  // Sync session into store so getCurrentMember() and permissions reflect the logged-in user
  store.setActiveSession({
    userId: sess.userId,
    orgId: sess.orgId
  });

  if (staff && !user.isStaff) {
    flash('warning', 'That page is for Perceptra staff.');
    go('monitoring:dashboard', {}, { replace: true });
    return { allowed: false };
  }

  if (!staff && user.isStaff) {
    flash('info', 'Signed in as Perceptra platform staff.');
    go('ops:platform', {}, { replace: true });
    return { allowed: false };
  }

  return {
    allowed: true,
    user,
    role: currentRole()
  };
}
