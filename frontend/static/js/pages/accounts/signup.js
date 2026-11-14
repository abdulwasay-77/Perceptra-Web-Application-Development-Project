/**
 * Perceptra — Sign Up Page Controller (R4)
 */

import { boot } from '../../app.js';
import {
  bindPasswordToggles,
  bindPasswordRuleHints,
  bindAuthForm,
  evaluatePasswordRules,
  getKnownEmails,
  setBannerError,
  PENDING_EMAIL_KEY
} from './_shared.js';

boot(({ data, urls, flash }) => {
  bindPasswordToggles(document);

  const form = document.getElementById('su-form');
  const pwInput = document.getElementById('su-password');
  const pwRulesList = document.getElementById('su-password-rules');
  const bannerErr = document.getElementById('su-form-alert');
  const planNotice = document.getElementById('su-plan-badge');
  const knownEmails = getKnownEmails(data);

  const params = urls.currentParams();
  const selectedPlan = params.plan;
  if (planNotice && selectedPlan) {
    planNotice.textContent = `Selected plan: ${selectedPlan.toUpperCase()}`;
    planNotice.hidden = false;
  }

  bindPasswordRuleHints(pwInput, pwRulesList);

  function customSignupValidator(field) {
    if (field.id === 'su-email') {
      const val = String(field.value || '').trim().toLowerCase();
      if (val && knownEmails.includes(val)) {
        return 'An account with this email already exists. Log in or reset your password.';
      }
    }
    if (field.id === 'su-password') {
      const res = evaluatePasswordRules(field.value);
      if (!res.allMet) {
        return 'Password must meet all security rules above before continuing.';
      }
    }
    return null;
  }

  bindAuthForm(
    form,
    (fd) => {
      const email = String(fd.get('email') || '').trim();
      setBannerError(bannerErr, '');
      sessionStorage.setItem(PENDING_EMAIL_KEY, email);
      flash('success', 'Account created. Check your inbox to verify.');
      urls.go('accounts:verify_email', { email });
    },
    customSignupValidator
  );
});
