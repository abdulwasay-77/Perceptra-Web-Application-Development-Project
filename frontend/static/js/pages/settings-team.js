/**
 * Team (FR-AC-08..10; BR-03, BR-05): members, roles, invitations.
 * Managers can't change owners; the last owner can't be removed.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import { can, ROLE_LABEL } from '../core/permissions.js';
import { h, $, fill, icon, wait } from '../core/dom.js';
import { pill, initials, emptyState } from '../core/ui.js';
import { attach, busy } from '../core/validate.js';
import { toast } from '../core/toast.js';
import * as dialog from '../core/dialog.js';

const hooks = { onInviteAdded: null, onRowRemoved: null };
export function setTeamHooks(next) { Object.assign(hooks, next); }
const ROLES = ['owner', 'manager', 'operator', 'viewer'];

function roleOptions(current) {
  return ROLES.filter((r) => can('team.owners') || r !== 'owner' || r === current);
}

function members() {
  const list = store.get('members');
  const owners = list.filter((m) => m.role === 'owner' && m.active).length;
  $('[data-team-summary]').textContent = `${list.filter((m) => m.active).length} active members`;
  fill($('[data-members]'), list.map((m) => {
    const locked = (m.role === 'owner' && !can('team.owners')) || (m.role === 'owner' && owners === 1) || m.id === store.member().id;
    const select = h('select', { class: 'pc-select pc-select-sm', 'aria-label': `Role for ${m.name}`, disabled: locked },
      roleOptions(m.role).map((r) => h('option', { value: r, selected: m.role === r, text: ROLE_LABEL[r] })));
    select.addEventListener('change', () => {
      store.update('members', (l) => l.map((x) => (x.id === m.id ? { ...x, role: select.value } : x)));
      actions.audit('member.role_changed', `${m.email} → ${select.value}`);
      toast({ level: 'success', title: `${m.name} is now ${ROLE_LABEL[select.value]}` });
    });
    const toggle = locked ? null : h('button', { class: m.active ? 'btn-pc-tint pc-btn-sm' : 'btn-pc pc-btn-sm', type: 'button', text: m.active ? 'Deactivate' : 'Reactivate', onclick: () => {
      store.update('members', (l) => l.map((x) => (x.id === m.id ? { ...x, active: !x.active } : x)));
      actions.audit(m.active ? 'member.deactivated' : 'member.reactivated', m.email);
    } });
    return h('tr', { class: m.active ? '' : 'is-muted-row' },
      h('td', { class: 'is-primary' }, h('div', { class: 'd-flex align-items-center gap-2' }, h('span', { class: 'pc-avatar', text: initials(m.name) }), h('div', {}, h('span', { class: 'pc-row-title', text: m.name }), h('span', { class: 'pc-row-sub', text: m.email })))),
      h('td', { 'data-label': 'Role' }, select),
      h('td', { 'data-label': 'Two-factor' }, m.twoFactor ? pill('active', 'On', 'shield-check') : pill('expired', 'Off')),
      h('td', { 'data-label': 'Last seen', class: 'pc-num', text: m.active ? clock.ago(m.lastSeen) : 'Deactivated' }),
      h('td', { 'data-label': '' }, toggle));
  }));
}

function invites() {
  const list = store.get('invites');
  fill($('[data-invites]'), list.length ? list.map((i) => h('li', { dataset: { invite: i.id } },
    h('span', { class: 'pc-icon-square is-tint' }, icon('envelope')),
    h('div', { class: 'flex-grow-1 pc-min-0' }, h('strong', { class: 'd-block pc-clamp-1', text: i.email }), h('span', { class: 'pc-small pc-muted', text: `${ROLE_LABEL[i.role]} · expires ${clock.date(i.expiresAt)}` })),
    h('button', { class: 'btn-pc-tint pc-btn-sm', type: 'button', text: 'Resend', onclick: () => { store.update('invites', (l) => l.map((x) => (x.id === i.id ? { ...x, sentAt: clock.iso(), expiresAt: clock.iso(clock.nowMs() + 7 * 86400000) } : x))); toast({ level: 'success', title: 'Invitation sent again' }); } }),
    h('button', { class: 'btn-pc-danger pc-btn-sm', type: 'button', text: 'Cancel', onclick: (e) => {
      const li = e.currentTarget.closest('li');
      const remove = () => store.update('invites', (l) => l.filter((x) => x.id !== i.id));
      if (hooks.onRowRemoved) hooks.onRowRemoved(li, remove); else remove();
    } })))
    : h('li', {}, emptyState('envelope-open', 'No pending invitations')));
}

boot(() => {
  members();
  invites();
  fill($('[data-invite-roles]'), roleOptions('').filter((r) => r !== 'owner' || can('team.owners')).map((r) => h('option', { value: r, selected: r === 'operator', text: ROLE_LABEL[r] })));
  const form = $('[data-invite-form]');
  attach(form, {
    rules: { email: (f, v) => (store.get('members').some((m) => m.email.toLowerCase() === v.toLowerCase()) ? 'This person is already a member.' : store.get('invites').some((i) => i.email.toLowerCase() === v.toLowerCase()) ? 'An invitation is already pending.' : '') },
    onSubmit: async () => {
      const fd = new FormData(form);
      await busy(form.querySelector('[type="submit"]'), () => wait(500));
      store.update('invites', (l) => [{ id: `inv-${Date.now()}`, email: fd.get('email').trim(), role: fd.get('role'), by: store.member().name, sentAt: clock.iso(), expiresAt: clock.iso(clock.nowMs() + 7 * 86400000) }, ...l]);
      actions.audit('member.invited', fd.get('email'));
      dialog.close($('#invite-dialog'));
      form.reset();
      toast({ level: 'success', title: 'Invitation sent', body: 'The link works for 7 days.' });
      hooks.onInviteAdded?.($('[data-invites]').firstElementChild);
    }
  });
  store.subscribe('members', members);
  store.subscribe('invites', invites);
});
