/**
 * Perceptra Phase 1 — Organisation Settings Controller (F-19)
 * File: static/js/pages/settings-organisation.js
 */

import { boot } from '../../app.js';
import { bindDialog, syncSettingsSubnav } from './_common.js';

boot(({ store, toast }) => {
  const mainEl = document.getElementById('main-content');
  const form = document.getElementById('org-settings-form');
  const planPill = document.getElementById('org-plan-pill');
  const nameInput = document.getElementById('org-name-input');
  const nameErr = document.getElementById('org-name-err');
  const locationInput = document.getElementById('org-location-input');
  const addressInput = document.getElementById('org-address-input');
  const timezoneSelect = document.getElementById('org-timezone-select');
  const escalationInput = document.getElementById('org-escalation-input');
  const retentionDisplay = document.getElementById('org-retention-display');
  const trainingOptIn = document.getElementById('org-training-optin');

  const openDeleteBtn = document.getElementById('btn-open-delete-org-modal');
  const deleteDialog = document.getElementById('delete-org-dialog');
  const cancelDeleteBtn = document.getElementById('btn-cancel-delete-org');
  const deleteForm = document.getElementById('delete-org-confirm-form');
  const deleteTargetEl = document.getElementById('delete-org-name-target');
  const deleteConfirmInput = document.getElementById('delete-org-confirm-input');
  const deleteErr = document.getElementById('delete-org-err');

  function renderOrg() {
    syncSettingsSubnav('organisation');
    if (mainEl?.dataset?.showing403 === 'true') return;

    const org = store.getState().organisation || {};
    if (planPill) planPill.textContent = `${org.planName || 'Business'} Plan · Owner Only`;
    if (nameInput && document.activeElement !== nameInput) nameInput.value = org.name || '';
    if (locationInput && document.activeElement !== locationInput) locationInput.value = org.location || '';
    if (addressInput && document.activeElement !== addressInput) addressInput.value = org.address || '';
    if (timezoneSelect) timezoneSelect.value = org.timezone || 'Asia/Karachi';
    if (escalationInput && document.activeElement !== escalationInput) escalationInput.value = String(org.escalationWaitMinutes || 3);
    if (retentionDisplay) retentionDisplay.value = `${org.retentionDays || 30} days`;
    if (trainingOptIn) trainingOptIn.checked = Boolean(org.trainingDataOptIn);
    if (deleteTargetEl) deleteTargetEl.textContent = org.name || 'Organisation';
  }

  if (nameInput) {
    nameInput.addEventListener('input', () => {
      nameInput.classList.remove('is-invalid');
      if (nameErr) nameErr.hidden = true;
    });
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const orgName = nameInput?.value.trim() || '';
      if (!orgName) {
        if (nameInput) nameInput.classList.add('is-invalid');
        if (nameErr) {
          nameErr.textContent = 'Organisation name cannot be empty.';
          nameErr.hidden = false;
        }
        nameInput?.focus();
        return;
      }

      store.updateOrganisation({
        name: orgName,
        location: locationInput?.value.trim() || '',
        address: addressInput?.value.trim() || '',
        timezone: timezoneSelect?.value || 'Asia/Karachi',
        escalationWaitMinutes: Math.max(1, parseInt(escalationInput?.value || '3', 10)),
        trainingDataOptIn: Boolean(trainingOptIn?.checked)
      });

      toast.showToast({
        level: 'success',
        title: 'Organisation settings saved'
      });
    });
  }

  if (deleteDialog) {
    bindDialog(deleteDialog);
    if (openDeleteBtn) {
      openDeleteBtn.addEventListener('click', () => {
        if (deleteConfirmInput) {
          deleteConfirmInput.value = '';
          deleteConfirmInput.classList.remove('is-invalid');
        }
        if (deleteErr) deleteErr.hidden = true;
        deleteDialog.showModal();
      });
    }
    if (cancelDeleteBtn) {
      cancelDeleteBtn.addEventListener('click', () => deleteDialog.close('cancel'));
    }
    if (deleteConfirmInput) {
      deleteConfirmInput.addEventListener('input', () => {
        deleteConfirmInput.classList.remove('is-invalid');
        if (deleteErr) deleteErr.hidden = true;
      });
    }
    if (deleteForm) {
      deleteForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const expected = (store.getState().organisation?.name || '').trim();
        const typed = deleteConfirmInput?.value.trim() || '';
        if (typed !== expected) {
          deleteConfirmInput?.classList.add('is-invalid');
          if (deleteErr) {
            deleteErr.textContent = `Please type "${expected}" exactly to confirm deletion.`;
            deleteErr.hidden = false;
          }
          deleteConfirmInput?.focus();
          return;
        }

        deleteDialog.close('confirm');
        store.setScenarioState('new_org');
        toast.showToast({
          level: 'medium',
          title: 'Organisation deletion simulated',
          body: 'Switched workspace to clean "New Organisation" demo state.'
        });
      });
    }
  }

  renderOrg();
  store.subscribe(renderOrg);
});
