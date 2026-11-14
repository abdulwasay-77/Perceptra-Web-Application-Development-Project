/**
 * Perceptra Phase 1 — Role-Based Access Control (RBAC) Matrix & 403 View (F-05, Spec 11.4 Table 115)
 * Roles: owner, manager, operator, viewer, platform_admin
 */

import { url } from './urls.js';

const ROLE_PERMISSIONS = {
  owner: new Set([
    'logged_in',
    'owner',
    'dashboard.view',
    'incident.view',
    'incidents.view',
    'incident.act',
    'incidents.act',
    'live.view',
    'cameras.live',
    'clip.play',
    'incident.assign',
    'incidents.assign',
    'incident.bulk_close',
    'incident.ai_summary',
    'incident.summary',
    'incident.report',
    'incident.share',
    'incidents.share',
    'incident.legal_hold',
    'incidents.legal_hold',
    'site.manage',
    'sites.manage',
    'sites.arm',
    'cameras.manage',
    'team.manage',
    'billing.manage',
    'org.manage',
    'org.settings',
    'audit.view',
    'analytics.view',
    'analytics.export'
  ]),

  manager: new Set([
    'logged_in',
    'manager',
    'dashboard.view',
    'incident.view',
    'incidents.view',
    'incident.act',
    'incidents.act',
    'live.view',
    'cameras.live',
    'clip.play',
    'incident.assign',
    'incidents.assign',
    'incident.bulk_close',
    'incident.ai_summary',
    'incident.summary',
    'incident.report',
    'incident.share',
    'incidents.share',
    'site.manage',
    'sites.manage',
    'sites.arm',
    'cameras.manage',
    'team.manage',
    'analytics.view',
    'analytics.export'
  ]),

  operator: new Set([
    'logged_in',
    'operator',
    'dashboard.view',
    'incident.view',
    'incidents.view',
    'incident.act',
    'incidents.act',
    'live.view',
    'cameras.live',
    'clip.play',
    'incident.ai_summary',
    'incident.report',
    'analytics.view'
  ]),

  viewer: new Set([
    'logged_in',
    'viewer',
    'dashboard.view',
    'incident.view',
    'incidents.view',
    'analytics.view',
    'analytics.export'
  ]),

  platform_admin: new Set([
    'logged_in',
    'platform_admin',
    'platform.admin',
    'ops.view',
    'models.manage',
    'labelling.manage'
  ])
};

export const ROLE_LABELS = {
  owner: 'Owner (Hina Khan)',
  manager: 'Manager (Ali Raza)',
  operator: 'Operator (Bilal Ahmed)',
  viewer: 'Viewer (Sana Iqbal)',
  platform_admin: 'Platform admin (Usman Tariq)'
};

/**
 * Check if a role has a specific permission (or comma-separated list of any allowed permissions).
 * @param {string} role
 * @param {string} permExpr
 * @returns {boolean}
 */
export function can(role, permExpr) {
  if (!permExpr) return true;
  const set = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.viewer;
  const parts = String(permExpr)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return true;
  return parts.some((p) => set.has(p));
}

/**
 * Apply [data-perm], [data-perm-fallback], and [data-role-only] visibility across rootEl,
 * and enforce page-level body[data-perm] access control (rendering 403 state if forbidden).
 * @param {ParentNode} [rootEl=document]
 * @param {string} [role='owner']
 */
export function applyPermissions(rootEl = document, role = 'owner') {
  // 1. Toggle element-level permissions
  rootEl.querySelectorAll('[data-perm]').forEach((el) => {
    if (el === document.body) return;
    const perm = el.getAttribute('data-perm');
    const allowed = can(role, perm);
    el.hidden = !allowed;
  });

  // 2. Toggle fallback elements shown only when a permission is NOT granted (e.g. read-only chips)
  rootEl.querySelectorAll('[data-perm-fallback]').forEach((el) => {
    const perm = el.getAttribute('data-perm-fallback');
    const allowed = can(role, perm);
    el.hidden = allowed;
  });

  // 3. Toggle role-specific elements (e.g. data-role-only="viewer")
  rootEl.querySelectorAll('[data-role-only]').forEach((el) => {
    const roles = el
      .getAttribute('data-role-only')
      .split(',')
      .map((r) => r.trim());
    el.hidden = !roles.includes(role);
  });

  // 4. Enforce page-level permission on body[data-perm]
  const pagePerm = document.body?.dataset?.perm;
  const mainEl = document.getElementById('main-content') || document.querySelector('main');
  if (!pagePerm || !mainEl) return true;

  // Store original page children once
  if (!mainEl._originalNodes) {
    mainEl._originalNodes = Array.from(mainEl.childNodes);
  }

  if (!can(role, pagePerm)) {
    renderAccessDenied(mainEl, role, pagePerm);
    return false;
  }
  if (mainEl.dataset.showing403 === 'true' && mainEl._originalNodes) {
    mainEl.dataset.showing403 = 'false';
    mainEl.replaceChildren(...mainEl._originalNodes);
  }
  return true;
}

const ROLE_SIMPLE_NAMES = {
  owner: 'Owner',
  manager: 'Manager',
  operator: 'Operator',
  viewer: 'Viewer',
  platform_admin: 'Platform admin'
};

function resolvePageDisplayName(requiredPerm) {
  const titleText = document.title.split('—')[0].split('·')[0].trim();
  const map = {
    'billing.manage': 'Billing',
    'org.manage': 'Organisation settings',
    'org.settings': 'Organisation settings',
    'team.manage': 'Team',
    'audit.view': 'Audit log',
    'live.view': 'Live View',
    'cameras.live': 'Live View',
    'site.manage': titleText || 'Site management',
    'sites.manage': titleText || 'Site management',
    'ai.summary': 'Incident Report',
    'incident.report': 'Incident Report',
    'ops.access': 'Platform Administration',
    'ops.view': 'Platform Administration'
  };
  return map[requiredPerm] || titleText || 'this page';
}

/**
 * Render the HTTP 403 Access Denied card inside mainEl (Section 5.9).
 * @param {HTMLElement} mainEl
 * @param {string} role
 * @param {string} requiredPerm
 */
export function renderAccessDenied(mainEl, role, requiredPerm) {
  mainEl.dataset.showing403 = 'true';

  const card = document.createElement('section');
  card.className = 'pc-card pc-access-denied';
  card.setAttribute('aria-labelledby', 'pc-403-title');

  const iconWrap = document.createElement('div');
  iconWrap.className = 'pc-empty-icon mx-auto mb-3';
  iconWrap.setAttribute('aria-hidden', 'true');
  const icon = document.createElement('i');
  icon.className = 'bi bi-shield-lock-fill';
  iconWrap.appendChild(icon);

  const badge = document.createElement('span');
  badge.className = 'pc-badge pc-threat-critical mb-2';
  badge.textContent = '⬣ HTTP 403 · Access Restricted';

  const title = document.createElement('h1');
  title.id = 'pc-403-title';
  title.className = 'pc-page-title mb-2';
  title.textContent = "You don't have access to this page";

  const roleWord = ROLE_SIMPLE_NAMES[role] || role;
  const pageWord = resolvePageDisplayName(requiredPerm);

  const desc = document.createElement('p');
  desc.className = 'pc-text-secondary mb-3 mx-auto';
  desc.textContent = `Your role (${roleWord}) can't open ${pageWord}. Ask an owner if you need it.`;

  const btnGroup = document.createElement('div');
  btnGroup.className = 'd-flex flex-wrap justify-content-center gap-2 mt-4';

  const backLink = document.createElement('a');
  backLink.className = 'btn-pc';
  backLink.href = url(role === 'platform_admin' ? 'ops:platform' : 'monitoring:dashboard');
  backLink.textContent = 'Back to dashboard';

  btnGroup.append(backLink);
  card.append(iconWrap, badge, title, desc, btnGroup);
  mainEl.replaceChildren(card);
}

