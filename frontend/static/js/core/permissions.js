/**
 * Role permissions (Spec 11.4, Table 122 and core/permissions.py).
 * Markup hooks:
 *   data-perm="site.manage"          hide when not allowed
 *   data-perm-disable="site.arm"     disable instead of hiding
 *   data-role-only="viewer"          show only for that role
 */
import { h, icon, $$ } from './dom.js';
import * as store from './store.js';

const VIEWER = ['dashboard.view', 'incident.view', 'analytics.view', 'analytics.export'];
const OPERATOR = ['dashboard.view', 'incident.view', 'incident.handle', 'live.view', 'evidence.view', 'ai.summary', 'analytics.view'];
const MANAGER = ['dashboard.view', 'incident.view', 'incident.handle', 'incident.assign', 'live.view', 'evidence.view', 'evidence.share',
  'ai.summary', 'site.manage', 'site.arm', 'team.manage', 'analytics.view', 'analytics.export'];
const OWNER = [...MANAGER, 'evidence.legal_hold', 'team.owners', 'org.delete', 'billing.manage', 'org.settings', 'audit.view'];

const ROLE_PERMISSIONS = {
  viewer: new Set(VIEWER),
  operator: new Set(OPERATOR),
  manager: new Set(MANAGER),
  owner: new Set(OWNER),
  platform_admin: new Set(['ops.view'])
};

export const ROLE_LABEL = { owner: 'Owner', manager: 'Manager', operator: 'Operator', viewer: 'Viewer', platform_admin: 'Platform admin' };

/** Does the role have every permission in a comma-separated list? */
export function can(perm, role = store.role()) {
  if (!perm) return true;
  const set = ROLE_PERMISSIONS[role] || new Set();
  return perm.split(',').map((p) => p.trim()).every((p) => set.has(p));
}

export function canOps() {
  return store.session().opsRole === 'platform_admin';
}

/** Apply data-perm hooks inside root. */
export function apply(root = document, role = store.role()) {
  $$('[data-perm]', root).forEach((el) => { el.hidden = !can(el.dataset.perm, role); });
  $$('[data-perm-disable]', root).forEach((el) => {
    const ok = can(el.dataset.permDisable, role);
    el.disabled = !ok;
    if (!ok) el.setAttribute('title', 'Your role can’t do this');
    else el.removeAttribute('title');
  });
  $$('[data-role-only]', root).forEach((el) => { el.hidden = el.dataset.roleOnly !== role; });
}

/** Replace the main content with a 403 card. */
export function denied(main, { perm, backHref, backLabel = 'Go to dashboard', onSwitch, switchLabel } = {}) {
  main.replaceChildren(
    h('section', { class: 'pc-card pc-denied', 'aria-labelledby': 'pc-denied-title' },
      h('span', { class: 'pc-icon-square is-tint' }, icon('shield-lock')),
      h('h1', { id: 'pc-denied-title', class: 'pc-section-title', text: 'You don’t have access to this page' }),
      h('p', { class: 'pc-muted', text: `Your role (${ROLE_LABEL[store.role()] || 'Guest'}) doesn’t include ${perm || 'this permission'}.` }),
      h('div', { class: 'd-flex flex-wrap gap-2 justify-content-center' },
        backHref ? h('a', { class: 'btn-pc', href: backHref, text: backLabel }) : null,
        onSwitch ? h('button', { class: 'btn-pc-tint', type: 'button', text: switchLabel || 'Switch role', onclick: onSwitch }) : null))
  );
}
