/**
 * Perceptra — Accept Invitation Page Controller (R4)
 */

import { boot } from '../../app.js';
import {
  bindPasswordToggles,
  bindPasswordRuleHints,
  bindAuthForm,
  evaluatePasswordRules
} from './_shared.js';

boot(({ session, urls, flash }) => {
  bindPasswordToggles(document);

  const params = urls.currentParams();
  const state = params.view || 'valid';
  const validPanel = document.getElementById('ai-valid-panel');
  const invalidPanel = document.getElementById('ai-invalid-panel');
  const invalidHeading = document.getElementById('ai-invalid-heading');
  const invalidBody = document.getElementById('ai-invalid-body');
  const roleLabel = document.getElementById('ai-role-badge');
  const form = document.getElementById('ai-form');
  const pwInput = document.getElementById('ai-password');
  const rulesList = document.getElementById('ai-password-rules');

  const requestedRole = params.role;
  if (roleLabel && requestedRole) {
    roleLabel.textContent = requestedRole;
  }

  if (state === 'expired' || state === 'used') {
    if (validPanel) validPanel.hidden = true;
    if (invalidPanel) invalidPanel.hidden = false;
    if (invalidHeading) {
      invalidHeading.textContent =
        state === 'used'
          ? 'This invitation has already been used'
          : 'This invitation has expired';
    }
    if (invalidBody) {
      invalidBody.textContent =
        state === 'used'
          ? 'Someone has already accepted this team invite. Sign in with your account email to access the dashboard.'
          : 'This invitation has expired. Ask the person who invited you to send a new one.';
    }
  } else {
    if (validPanel) validPanel.hidden = false;
    if (invalidPanel) invalidPanel.hidden = true;
  }

  bindPasswordRuleHints(pwInput, rulesList);

  bindAuthForm(
    form,
    (fd) => {
      const fullName = String(fd.get('name') || 'New Operator').trim();
      session.startSessionForUser('usr-bilal', { orgId: 'org-alnoor', remember: true });
      flash('success', `Welcome to Al-Noor Mobile & Electronics, ${fullName}!`);
      urls.go('monitoring:dashboard');
    },
    (field) => {
      if (field.id === 'ai-password' && !evaluatePasswordRules(field.value).allMet) {
        return 'Password must meet all security rules listed above.';
      }
      return null;
    }
  );
});
