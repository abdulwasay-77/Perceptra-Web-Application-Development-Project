/**
 * Perceptra — Password Reset Pages Controller (R4)
 * Handles password_reset_request, password_reset_sent, password_reset_confirm, password_reset_done.
 */

import { boot } from '../../app.js';
import {
  bindPasswordToggles,
  bindPasswordRuleHints,
  bindAuthForm,
  evaluatePasswordRules,
  PENDING_EMAIL_KEY
} from './_shared.js';

boot(({ urls, toast, flash }) => {
  bindPasswordToggles(document);

  const page = document.body?.dataset?.accountPage || '';
  const params = urls.currentParams();

  if (page === 'password_reset_request') {
    const form = document.getElementById('prr-form');
    bindAuthForm(form, (fd) => {
      const email = String(fd.get('email') || '').trim();
      sessionStorage.setItem(PENDING_EMAIL_KEY, email);
      urls.go('accounts:password_reset_sent', { email });
    });
    return;
  }

  if (page === 'password_reset_sent') {
    const email =
      params.email || sessionStorage.getItem(PENDING_EMAIL_KEY) || 'hina@alnoor.example';
    const emailEl = document.getElementById('prs-email-label');
    const resendBtn = document.getElementById('prs-resend-btn');
    if (emailEl) emailEl.textContent = email;
    if (resendBtn) {
      resendBtn.addEventListener('click', () => {
        toast.showToast({ level: 'info', title: `Password reset email resent to ${email}.` });
      });
    }
    return;
  }

  if (page === 'password_reset_confirm') {
    const form = document.getElementById('prc-form');
    const pwInput = document.getElementById('prc-password');
    const rulesList = document.getElementById('prc-password-rules');

    bindPasswordRuleHints(pwInput, rulesList);

    bindAuthForm(
      form,
      () => {
        flash('success', 'Password updated for Al-Noor Mobile & Electronics.');
        urls.go('accounts:password_reset_done');
      },
      (field) => {
        if (field.id === 'prc-password' && !evaluatePasswordRules(field.value).allMet) {
          return 'Password must meet all 3 security rules listed above.';
        }
        if (field.id === 'prc-confirm' && pwInput && field.value !== pwInput.value) {
          return 'Passwords do not match.';
        }
        return null;
      }
    );
  }
});
