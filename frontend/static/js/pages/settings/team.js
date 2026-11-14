/**
 * Perceptra Phase 1 — Team & Invitations Controller (F-20)
 * File: static/js/pages/settings-team.js
 */

import { boot } from '../../app.js';
import { bindDialog, syncSettingsSubnav } from './_common.js';

boot(({ store, toast }) => {
  const mainEl = document.getElementById('main-content');
  const countBadge = document.getElementById('team-count-badge');
  const policyEl = document.getElementById('team-actor-policy');
  const guardAlert = document.getElementById('team-guard-alert');
  const guardMsg = document.getElementById('team-guard-message');
  const dismissGuardBtn = document.getElementById('btn-dismiss-team-guard');

  const membersTbody = document.getElementById('team-members-tbody');
  const invitesTbody = document.getElementById('team-invites-tbody');

  const openInviteBtn = document.getElementById('btn-open-invite-modal');
  const inviteDialog = document.getElementById('invite-member-dialog');
  const cancelInviteBtn = document.getElementById('btn-cancel-invite');
  const inviteForm = document.getElementById('invite-member-form');
  const inviteEmail = document.getElementById('invite-email');
  const inviteEmailErr = document.getElementById('invite-email-err');
  const inviteRole = document.getElementById('invite-role');
  const inviteOwnerOpt = document.getElementById('invite-role-owner-opt');
  const inviteManagerNote = document.getElementById('invite-manager-note');

  function showGuardWarning(msg) {
    if (guardAlert && guardMsg) {
      guardMsg.textContent = msg;
      guardAlert.hidden = false;
    }
    toast.showToast({ level: 'critical', title: 'Action blocked', body: msg });
  }

  function renderTeam() {
    syncSettingsSubnav('team');
    if (mainEl?.dataset?.showing403 === 'true') return;

    const state = store.getState();
    const actorRole = state.role;
    const isManager = actorRole === 'manager';

    const orgMembers = (state.members || []).filter((m) => m.role !== 'platform_admin');
    const activeCount = orgMembers.filter((m) => m.status === 'active').length;
    const pendingList = state.pendingInvites || [];

    if (countBadge) {
      countBadge.textContent = `${activeCount} active · ${pendingList.length} pending`;
    }
    if (policyEl) {
      policyEl.textContent = isManager
        ? 'Viewing as Manager: cannot invite or edit Owners'
        : 'Viewing as Owner: full team & role controls enabled';
    }

    if (inviteOwnerOpt) {
      inviteOwnerOpt.disabled = isManager;
      inviteOwnerOpt.hidden = isManager;
    }
    if (inviteManagerNote) {
      inviteManagerNote.hidden = !isManager;
    }

    // Render Members Table
    if (membersTbody) {
      membersTbody.replaceChildren();
      orgMembers.forEach((m) => {
        const tr = document.createElement('tr');

        // Member cell
        const tdMember = document.createElement('td');
        tdMember.setAttribute('data-label', 'Member');
        const wrap = document.createElement('div');
        wrap.className = 'd-flex align-items-center gap-2';
        const avatar = document.createElement('span');
        avatar.className = 'pc-avatar bg-primary bg-opacity-10 text-primary fw-bold';
        avatar.style.width = '34px';
        avatar.style.height = '34px';
        avatar.textContent = m.initials || m.name.slice(0, 2).toUpperCase();
        const nameCol = document.createElement('div');
        const nameEl = document.createElement('div');
        nameEl.className = 'fw-semibold';
        nameEl.textContent = m.name;
        const titleEl = document.createElement('div');
        titleEl.className = 'pc-small pc-text-secondary';
        titleEl.textContent = m.title || m.roleLabel;
        nameCol.append(nameEl, titleEl);
        wrap.append(avatar, nameCol);
        tdMember.appendChild(wrap);

        // Email cell
        const tdEmail = document.createElement('td');
        tdEmail.setAttribute('data-label', 'Email');
        tdEmail.className = 'pc-small';
        tdEmail.textContent = m.email;

        // Role selector cell
        const tdRole = document.createElement('td');
        tdRole.setAttribute('data-label', 'Role');
        const sel = document.createElement('select');
        sel.className = 'form-select form-select-sm pc-input';
        sel.style.minWidth = '126px';
        sel.setAttribute('aria-label', `Role for ${m.name}`);

        const roles = [
          { value: 'owner', label: 'Owner' },
          { value: 'manager', label: 'Manager' },
          { value: 'operator', label: 'Operator' },
          { value: 'viewer', label: 'Viewer' }
        ];
        roles.forEach((r) => {
          const opt = document.createElement('option');
          opt.value = r.value;
          opt.textContent = r.label;
          if (isManager && r.value === 'owner') {
            opt.disabled = true;
          }
          if (m.role === r.value) opt.selected = true;
          sel.appendChild(opt);
        });

        if (isManager && m.role === 'owner') {
          sel.disabled = true;
          sel.title = 'Managers cannot change an Owner role.';
        }

        sel.addEventListener('change', () => {
          if (isManager && sel.value === 'owner') {
            sel.value = m.role;
            showGuardWarning('Managers cannot promote users to Owner.');
            return;
          }
          const res = store.updateMemberRole(m.id, sel.value);
          if (!res.ok) {
            sel.value = m.role;
            showGuardWarning(res.error);
          } else {
            if (guardAlert) guardAlert.hidden = true;
            toast.showToast({
              level: 'success',
              title: 'Member role updated',
              body: `${m.name} is now ${res.member.roleLabel}.`
            });
          }
        });
        tdRole.appendChild(sel);

        // 2FA cell
        const td2fa = document.createElement('td');
        td2fa.setAttribute('data-label', '2FA');
        const b2fa = document.createElement('span');
        b2fa.className = `pc-pill ${m.twoFactorEnabled ? 'pc-pill--success' : 'pc-pill--neutral'}`;
        b2fa.textContent = m.twoFactorEnabled ? 'Enabled' : 'Off';
        td2fa.appendChild(b2fa);

        // Alert emails cell
        const tdAlerts = document.createElement('td');
        tdAlerts.setAttribute('data-label', 'Alert Emails');
        tdAlerts.className = 'pc-small pc-text-secondary';
        tdAlerts.textContent = m.alertEmails || '—';

        // Status cell
        const tdStatus = document.createElement('td');
        tdStatus.setAttribute('data-label', 'Status');
        const bStatus = document.createElement('span');
        bStatus.className = `pc-pill ${m.status === 'active' ? 'pc-pill--success' : 'pc-pill--danger'}`;
        bStatus.textContent = m.status === 'active' ? 'Active' : 'Deactivated';
        tdStatus.appendChild(bStatus);

        // Action cell
        const tdAction = document.createElement('td');
        tdAction.setAttribute('data-label', 'Action');
        tdAction.className = 'text-end';
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = `btn-pc-tint btn-sm ${m.status === 'active' ? 'text-danger' : ''}`;
        toggleBtn.textContent = m.status === 'active' ? 'Deactivate' : 'Reactivate';
        if (isManager && m.role === 'owner') {
          toggleBtn.disabled = true;
          toggleBtn.title = 'Managers cannot deactivate Owners.';
        }
        toggleBtn.addEventListener('click', () => {
          const res = store.toggleMemberActive(m.id);
          if (!res.ok) {
            showGuardWarning(res.error);
          } else {
            if (guardAlert) guardAlert.hidden = true;
            toast.showToast({
              level: res.member.status === 'active' ? 'success' : 'medium',
              title: res.member.status === 'active' ? `${m.name} reactivated` : `${m.name} deactivated`
            });
          }
        });
        tdAction.appendChild(toggleBtn);

        tr.append(tdMember, tdEmail, tdRole, td2fa, tdAlerts, tdStatus, tdAction);
        membersTbody.appendChild(tr);
      });
    }

    // Render Pending Invites Table
    if (invitesTbody) {
      invitesTbody.replaceChildren();
      if (pendingList.length === 0) {
        const emptyTr = document.createElement('tr');
        const emptyTd = document.createElement('td');
        emptyTd.colSpan = 6;
        emptyTd.className = 'text-center py-4 pc-text-secondary';
        emptyTd.textContent = 'No pending invitations. Click "Invite Member" to add staff.';
        emptyTr.appendChild(emptyTd);
        invitesTbody.appendChild(emptyTr);
        return;
      }

      pendingList.forEach((inv) => {
        const tr = document.createElement('tr');

        const tdEmail = document.createElement('td');
        tdEmail.setAttribute('data-label', 'Invitee Email');
        tdEmail.className = 'fw-semibold';
        tdEmail.textContent = inv.email;

        const tdRole = document.createElement('td');
        tdRole.setAttribute('data-label', 'Assigned Role');
        const badge = document.createElement('span');
        badge.className = 'pc-badge pc-badge-neutral';
        badge.textContent = inv.roleLabel;
        tdRole.appendChild(badge);

        const tdBy = document.createElement('td');
        tdBy.setAttribute('data-label', 'Invited By');
        tdBy.className = 'pc-small pc-text-secondary';
        tdBy.textContent = inv.invitedBy;

        const tdSent = document.createElement('td');
        tdSent.setAttribute('data-label', 'Sent (PKT)');
        tdSent.className = 'pc-tabular pc-small';
        tdSent.textContent = inv.sentAt;

        const tdExp = document.createElement('td');
        tdExp.setAttribute('data-label', 'Expires');
        tdExp.className = 'pc-tabular pc-small pc-text-secondary';
        tdExp.textContent = inv.expiresAt;

        const tdAct = document.createElement('td');
        tdAct.setAttribute('data-label', 'Actions');
        tdAct.className = 'text-end';
        const btnWrap = document.createElement('div');
        btnWrap.className = 'd-inline-flex gap-2';

        const resendBtn = document.createElement('button');
        resendBtn.type = 'button';
        resendBtn.className = 'btn-pc-tint btn-sm';
        resendBtn.textContent = 'Resend';
        resendBtn.addEventListener('click', () => {
          store.resendPendingInvite(inv.id);
          toast.showToast({
            level: 'info',
            title: 'Invitation resent',
            body: `Fresh 7-day link sent to ${inv.email}.`
          });
        });

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-pc-tint btn-sm text-danger';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.addEventListener('click', () => {
          store.cancelPendingInvite(inv.id);
          toast.showToast({
            level: 'info',
            title: 'Invitation cancelled',
            body: `Revoked invite for ${inv.email}.`
          });
        });

        btnWrap.append(resendBtn, cancelBtn);
        tdAct.appendChild(btnWrap);

        tr.append(tdEmail, tdRole, tdBy, tdSent, tdExp, tdAct);
        invitesTbody.appendChild(tr);
      });
    }
  }

  if (dismissGuardBtn && guardAlert) {
    dismissGuardBtn.addEventListener('click', () => {
      guardAlert.hidden = true;
    });
  }

  if (inviteDialog) {
    bindDialog(inviteDialog);
    if (openInviteBtn) {
      openInviteBtn.addEventListener('click', () => {
        if (inviteForm) inviteForm.reset();
        if (inviteEmail) inviteEmail.classList.remove('is-invalid');
        if (inviteEmailErr) inviteEmailErr.hidden = true;
        if (store.getState().role === 'manager' && inviteRole?.value === 'owner') {
          inviteRole.value = 'operator';
        }
        inviteDialog.showModal();
      });
    }
    if (cancelInviteBtn) {
      cancelInviteBtn.addEventListener('click', () => inviteDialog.close('cancel'));
    }
    if (inviteEmail) {
      inviteEmail.addEventListener('input', () => {
        inviteEmail.classList.remove('is-invalid');
        if (inviteEmailErr) inviteEmailErr.hidden = true;
      });
    }
    if (inviteForm) {
      inviteForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailVal = inviteEmail?.value.trim() || '';
        const roleVal = inviteRole?.value || 'operator';

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
          inviteEmail?.classList.add('is-invalid');
          if (inviteEmailErr) {
            inviteEmailErr.textContent = 'Enter a valid work email address.';
            inviteEmailErr.hidden = false;
          }
          inviteEmail?.focus();
          return;
        }

        const res = store.addPendingInvite({ email: emailVal, role: roleVal });
        if (!res.ok) {
          inviteEmail?.classList.add('is-invalid');
          if (inviteEmailErr) {
            inviteEmailErr.textContent = res.error;
            inviteEmailErr.hidden = false;
          }
          inviteEmail?.focus();
          return;
        }

        inviteDialog.close('confirm');
        toast.showToast({
          level: 'success',
          title: 'Invitation sent',
          body: `${res.invite.email} invited as ${res.invite.roleLabel}.`
        });
      });
    }
  }

  renderTeam();
  store.subscribe(renderTeam);
});
