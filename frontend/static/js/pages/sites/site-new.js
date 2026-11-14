/**
 * Perceptra Phase 1 — New Site Controller
 * File: static/js/pages/site-new.js
 *
 * Implements Page #15 (New site):
 * - Unique site name validation
 * - Plan site-limit check (Starter allows 1 site)
 * - Modern web guidance: defer validation feedback until user interaction
 * - On success, generates pairing code and redirects to site_detail.html?id=...&pair=1
 */

import { boot } from '../../app.js';
import * as store from '../../core/store.js';
import { showToast } from '../../core/toast.js';

export function initSiteNew() {
  const form = document.getElementById('new-site-form');
  const nameInput = document.getElementById('site-name');
  const nameError = document.getElementById('site-name-error');
  const nameErrorText = document.getElementById('site-name-error-text');
  const limitCard = document.getElementById('new-site-limit-card');
  const submitBtn = document.getElementById('btn-submit-site');

  if (!form || !nameInput) return;

  const state = store.getState();
  const params = new URLSearchParams(window.location.search);
  const isStarter = (state.organisation && (state.organisation.planId === 'starter' || state.organisation.planName === 'Starter' || state.organisation.plan === 'Starter')) || params.get('plan') === 'starter';
  const forceLimit = params.get('limit') === '1' || (isStarter && state.sites.length >= 1);

  // Enforce plan limit state if reached
  if (forceLimit) {
    if (limitCard) limitCard.classList.remove('d-none');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('disabled');
    }
    // Disable inputs
    form.querySelectorAll('input, select, textarea').forEach((el) => {
      el.disabled = true;
    });
    return;
  }

  // Defer validation feedback until blur or submit
  let nameInteracted = false;

  function validateName() {
    const rawVal = nameInput.value.trim();
    if (!rawVal) {
      if (nameInteracted) {
        nameInput.classList.add('is-invalid');
        nameErrorText.textContent = 'Please enter a site name.';
        nameError.classList.remove('d-none');
      }
      return false;
    }

    // Unique name check against existing sites
    const exists = state.sites.some((s) => s.name.trim().toLowerCase() === rawVal.toLowerCase());
    if (exists) {
      nameInput.classList.add('is-invalid');
      nameErrorText.textContent = `A site named "${rawVal}" already exists in your organisation.`;
      nameError.classList.remove('d-none');
      return false;
    }

    nameInput.classList.remove('is-invalid');
    nameInput.classList.add('is-valid');
    nameError.classList.add('d-none');
    return true;
  }

  nameInput.addEventListener('blur', () => {
    nameInteracted = true;
    validateName();
  });

  nameInput.addEventListener('input', () => {
    if (nameInteracted) {
      validateName();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    nameInteracted = true;

    if (!validateName()) {
      nameInput.focus();
      return;
    }

    const name = nameInput.value.trim();
    const city = document.getElementById('site-city')?.value || 'Karachi';
    const address = document.getElementById('site-address')?.value.trim() || '';
    const timezone = 'Asia/Karachi';
    const escalationMinutes = parseInt(document.getElementById('site-escalation')?.value || '3', 10);

    // Save site to store
    const newSite = store.addSite({
      name,
      city,
      address,
      timezone,
      escalationMinutes
    });

    // Generate initial pairing code
    store.generatePairingCode(newSite.id);

    showToast({
      level: 'success',
      title: `Site "${newSite.name}" registered. Opening pairing setup...`
    });

    // Redirect to site detail with pairing modal trigger
    setTimeout(() => {
      window.location.href = `site_detail.html?id=${encodeURIComponent(newSite.id)}&pair=1`;
    }, 450);
  });
}

// Boot Perceptra shell & page controller
boot(() => {
  initSiteNew();
});

