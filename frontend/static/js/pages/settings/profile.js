/**
 * Perceptra Phase 1 — Profile & 2FA Settings Controller (F-19)
 * File: static/js/pages/settings-profile.js
 */

import { boot } from '../../app.js';
import { syncSettingsSubnav } from './_common.js';

boot(({ store, data, session, urls, flash, toast }) => {
  const mainEl = document.getElementById('main-content');
  const rolePill = document.getElementById('profile-role-pill');
  const avatarInitials = document.getElementById('profile-avatar-initials');

  const detailsForm = document.getElementById('profile-details-form');
  const nameInput = document.getElementById('prof-name');
  const emailInput = document.getElementById('prof-email');
  const phoneInput = document.getElementById('prof-phone');
  const titleInput = document.getElementById('prof-title');

  const pwdForm = document.getElementById('profile-password-form');
  const pwdCurrent = document.getElementById('pwd-current');
  const pwdNew = document.getElementById('pwd-new');
  const pwdConfirm = document.getElementById('pwd-confirm');

  const twoFaBadge = document.getElementById('profile-2fa-badge');
  const twoFaActiveBox = document.getElementById('profile-2fa-active-box');
  const twoFaSetupBox = document.getElementById('profile-2fa-setup-box');
  const btnRotate2fa = document.getElementById('btn-rotate-2fa');
  const btnDisable2fa = document.getElementById('btn-disable-2fa');
  const twoFaVerifyForm = document.getElementById('profile-2fa-verify-form');
  const totpInput = document.getElementById('totp-code-input');

  const orgListEl = document.getElementById('profile-org-list');
  const sessionsListEl = document.getElementById('profile-sessions-list');

  let showingQrSetup = false;

  function setError(inputEl, errId, msg) {
    const errEl = document.getElementById(errId);
    if (!inputEl || !errEl) return;
    if (msg) {
      inputEl.classList.add('is-invalid');
      errEl.textContent = msg;
      errEl.hidden = false;
    } else {
      inputEl.classList.remove('is-invalid');
      errEl.textContent = '';
      errEl.hidden = true;
    }
  }

  function renderProfile() {
    syncSettingsSubnav('profile');
    if (mainEl?.dataset?.showing403 === 'true') return;

    const state = store.getState();
    const member = store.getCurrentMember();

    if (rolePill) rolePill.textContent = `${member.roleLabel} · ${member.name}`;
    if (avatarInitials) avatarInitials.textContent = member.initials || 'PR';

    if (nameInput && document.activeElement !== nameInput) nameInput.value = member.name || '';
    if (emailInput && document.activeElement !== emailInput) emailInput.value = member.email || '';
    if (phoneInput && document.activeElement !== phoneInput) phoneInput.value = member.phone || '';
    if (titleInput && document.activeElement !== titleInput) titleInput.value = member.title || '';

    // 2FA UI
    const is2faOn = Boolean(member.twoFactorEnabled);
    if (twoFaBadge) {
      twoFaBadge.className = `pc-pill ${is2faOn ? 'pc-pill--success' : 'pc-pill--neutral'}`;
      twoFaBadge.textContent = is2faOn ? 'Enabled' : 'Disabled';
    }
    if (twoFaActiveBox) twoFaActiveBox.hidden = !is2faOn || showingQrSetup;
    if (twoFaSetupBox) twoFaSetupBox.hidden = is2faOn && !showingQrSetup;

    // Organisation switcher list
    if (orgListEl) {
      orgListEl.replaceChildren();
      const memberships = store.getMembershipsForUser(state.currentUserId);
      memberships.forEach((m) => {
        const org = m.organisation;
        if (!org) return;
        const isActive = org.id === state.currentOrgId;
        const row = document.createElement('div');
        row.className = 'p-3 rounded-3 border d-flex align-items-center justify-content-between gap-2';

        const meta = document.createElement('div');
        const nameEl = document.createElement('div');
        nameEl.className = 'fw-semibold';
        nameEl.textContent = org.name;
        const subEl = document.createElement('div');
        subEl.className = 'pc-small pc-text-secondary';
        subEl.textContent = `${org.city || 'Karachi'} · Role: ${data.ROLES[m.role]?.label || m.role}`;
        meta.append(nameEl, subEl);

        if (isActive) {
          const activeBadge = document.createElement('span');
          activeBadge.className = 'pc-pill pc-pill--success';
          activeBadge.textContent = 'Current';
          row.append(meta, activeBadge);
        } else {
          const switchBtn = document.createElement('button');
          switchBtn.type = 'button';
          switchBtn.className = 'btn-pc-tint btn-sm';
          switchBtn.textContent = 'Switch';
          switchBtn.addEventListener('click', () => {
            const res = session.switchOrganisation(org.id);
            if (res.ok) {
              flash('success', `Switched to ${org.name}.`);
              urls.go('monitoring:dashboard');
            }
          });
          row.append(meta, switchBtn);
        }

        orgListEl.appendChild(row);
      });
    }

    // Active sessions list
    if (sessionsListEl) {
      sessionsListEl.replaceChildren();
      (state.sessions || []).forEach((ses) => {
        const row = document.createElement('div');
        row.className = 'p-3 rounded-3 border d-flex flex-wrap align-items-center justify-content-between gap-2';

        const info = document.createElement('div');
        const devEl = document.createElement('div');
        devEl.className = 'fw-semibold pc-small';
        devEl.textContent = ses.device;
        const locEl = document.createElement('div');
        locEl.className = 'pc-small pc-text-secondary pc-tabular';
        locEl.textContent = `${ses.location} · IP ${ses.ip} · ${ses.lastSeen}`;
        info.append(devEl, locEl);

        if (ses.isCurrent) {
          const badge = document.createElement('span');
          badge.className = 'pc-pill pc-pill--success';
          badge.textContent = 'This browser';
          row.append(info, badge);
        } else {
          const revokeBtn = document.createElement('button');
          revokeBtn.type = 'button';
          revokeBtn.className = 'btn-pc-tint btn-sm text-danger';
          revokeBtn.textContent = 'Revoke';
          revokeBtn.addEventListener('click', () => {
            store.revokeSession(ses.id);
            toast.showToast({ level: 'info', title: 'Session revoked', body: ses.device });
          });
          row.append(info, revokeBtn);
        }

        sessionsListEl.appendChild(row);
      });
    }
  }

  // Show/hide password toggles (modern web guidance)
  document.querySelectorAll('[data-toggle-pwd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.togglePwd);
      if (!target) return;
      const show = target.type === 'password';
      target.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(show));
      const icon = btn.querySelector('i');
      if (icon) icon.className = show ? 'bi bi-eye-slash' : 'bi bi-eye';
    });
  });

  // Profile validation & submit
  if (nameInput) {
    nameInput.addEventListener('blur', () => {
      setError(nameInput, 'prof-name-err', nameInput.value.trim() ? '' : 'Full name is required.');
    });
    nameInput.addEventListener('input', () => setError(nameInput, 'prof-name-err', ''));
  }

  if (emailInput) {
    emailInput.addEventListener('blur', () => {
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim());
      setError(emailInput, 'prof-email-err', valid ? '' : 'Enter a valid email address.');
    });
    emailInput.addEventListener('input', () => setError(emailInput, 'prof-email-err', ''));
  }

  if (detailsForm) {
    detailsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameInput?.value.trim() || '';
      const email = emailInput?.value.trim() || '';
      if (!name) {
        setError(nameInput, 'prof-name-err', 'Full name is required.');
        nameInput?.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError(emailInput, 'prof-email-err', 'Enter a valid email address.');
        emailInput?.focus();
        return;
      }

      store.updateCurrentMemberProfile({
        name,
        email,
        phone: phoneInput?.value.trim() || '',
        title: titleInput?.value.trim() || ''
      });
      toast.showToast({ level: 'success', title: 'Profile updated successfully' });
    });
  }

  // Password change validation & submit
  if (pwdNew) {
    pwdNew.addEventListener('input', () => setError(pwdNew, 'pwd-new-err', ''));
  }
  if (pwdConfirm) {
    pwdConfirm.addEventListener('input', () => setError(pwdConfirm, 'pwd-confirm-err', ''));
  }
  if (pwdForm) {
    pwdForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const cur = pwdCurrent?.value || '';
      const nw = pwdNew?.value || '';
      const cf = pwdConfirm?.value || '';

      if (!cur) {
        setError(pwdCurrent, 'pwd-current-err', 'Enter your current password.');
        pwdCurrent?.focus();
        return;
      }
      setError(pwdCurrent, 'pwd-current-err', '');

      if (nw.length < 8) {
        setError(pwdNew, 'pwd-new-err', 'New password must be at least 8 characters.');
        pwdNew?.focus();
        return;
      }
      setError(pwdNew, 'pwd-new-err', '');

      if (nw !== cf) {
        setError(pwdConfirm, 'pwd-confirm-err', 'Confirmation password does not match.');
        pwdConfirm?.focus();
        return;
      }
      setError(pwdConfirm, 'pwd-confirm-err', '');

      pwdForm.reset();
      toast.showToast({
        level: 'success',
        title: 'Password updated',
        body: 'Other active browsers may be asked to verify TOTP on next sign-in.'
      });
    });
  }

  if (btnRotate2fa) {
    btnRotate2fa.addEventListener('click', () => {
      showingQrSetup = true;
      renderProfile();
    });
  }

  if (btnDisable2fa) {
    btnDisable2fa.addEventListener('click', () => {
      showingQrSetup = false;
      store.updateCurrentMemberProfile({ twoFactorEnabled: false });
      toast.showToast({ level: 'medium', title: 'Two-factor authentication disabled' });
    });
  }

  if (totpInput) {
    totpInput.addEventListener('input', () => setError(totpInput, 'totp-code-err', ''));
  }

  if (twoFaVerifyForm) {
    twoFaVerifyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = totpInput?.value.trim() || '';
      if (!/^\d{6}$/.test(code)) {
        setError(totpInput, 'totp-code-err', 'Enter a 6-digit numeric verification code.');
        totpInput?.focus();
        return;
      }
      showingQrSetup = false;
      twoFaVerifyForm.reset();
      store.updateCurrentMemberProfile({ twoFactorEnabled: true });
      toast.showToast({ level: 'success', title: 'TOTP 2FA verified and active' });
    });
  }

  renderProfile();
  store.subscribe(renderProfile);
});
