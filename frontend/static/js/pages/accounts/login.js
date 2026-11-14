/**
 * Perceptra — Log In Page Controller (Section 5.2, R4)
 * Generic error "Email or password is incorrect.", 2FA step, 5-attempt lockout,
 * remember-me, ?next= handling, role-based landing, flash "Welcome back, <FirstName>."
 */

import { boot } from '../../app.js';
import {
  bindPasswordToggles,
  bindAuthForm,
  setBannerError,
  PENDING_EMAIL_KEY
} from './_shared.js';

boot(({ session, urls, flash }) => {
  bindPasswordToggles(document);

  const credentialsPanel = document.getElementById('lg-credentials-panel');
  const totpPanel = document.getElementById('lg-2fa-panel');
  const form = document.getElementById('lg-form');
  const totpForm = document.getElementById('lg-2fa-form');
  const pwInput = document.getElementById('lg-password');
  const rememberCheck = document.getElementById('lg-remember');
  const otpInput = document.getElementById('lg-otp-code');
  const formAlert = document.getElementById('lg-form-alert');
  const otpAlert = document.getElementById('lg-2fa-alert');
  const backCredBtn = document.getElementById('lg-back-creds-btn');

  const params = urls.currentParams();
  const is2faQuery = params.view === '2fa';

  function showStep(step) {
    if (credentialsPanel) credentialsPanel.hidden = step !== 'creds';
    if (totpPanel) totpPanel.hidden = step !== '2fa';
  }

  showStep(is2faQuery ? '2fa' : 'creds');

  if (backCredBtn) {
    backCredBtn.addEventListener('click', () => {
      setBannerError(otpAlert, '');
      showStep('creds');
    });
  }

  function completeLoginAndRedirect(user) {
    const firstName = (user?.name || 'Hina').split(' ')[0];
    flash('success', `Welcome back, ${firstName}.`);
    const safeNext = urls.resolveNextUrl(params.next, { isStaff: Boolean(user?.isStaff) });
    if (safeNext) {
      window.location.href = safeNext;
      return;
    }
    urls.go(session.homeRoute(user));
  }

  bindAuthForm(form, (fd) => {
    const email = String(fd.get('email') || '').trim().toLowerCase();
    const pw = String(fd.get('password') || '');
    const remember = rememberCheck ? Boolean(rememberCheck.checked) : true;

    const res = session.login(email, pw, { remember });

    if (!res.ok) {
      if (res.locked) {
        urls.go('accounts:lockout');
        return;
      }
      setBannerError(formAlert, res.error || 'Email or password is incorrect.');
      if (pwInput) {
        pwInput.focus();
        pwInput.select();
      }
      return;
    }

    setBannerError(formAlert, '');
    sessionStorage.setItem(PENDING_EMAIL_KEY, email);

    if (res.needs2fa) {
      showStep('2fa');
      if (otpInput) otpInput.focus();
      return;
    }

    completeLoginAndRedirect(res.user);
  });

  bindAuthForm(
    totpForm,
    (fd) => {
      const code = String(fd.get('otp') || '').trim();
      const res = session.verifyTwoFactor(code);
      if (!res.ok) {
        setBannerError(otpAlert, res.error || 'Invalid 6-digit verification code.');
        if (otpInput) otpInput.focus();
        return;
      }
      setBannerError(otpAlert, '');
      completeLoginAndRedirect(res.user);
    },
    (field) => {
      if (field.id === 'lg-otp-code' && !/^\d{6}$/.test(String(field.value || '').trim())) {
        return 'Enter a valid 6-digit authenticator code.';
      }
      return null;
    }
  );
});
