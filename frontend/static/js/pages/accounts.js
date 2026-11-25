/**
 * Account pages (FR-AC-01..06, 08, 13, 14; BR-01, BR-04): sign up, log in with
 * optional two-factor step and lockout, password reset, invitations, email verification.
 */
import { boot } from '../layouts/auth-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import { url, param } from '../core/urls.js';
import { $, $$, wait } from '../core/dom.js';
import { attach, busy, setError } from '../core/validate.js';
import { toast, flash } from '../core/toast.js';
import { bindRules, passwordOk } from '../components/password-rules.js';
import { applyScenario } from '../mock/scenarios.js';

const FAILS = 'perceptra.login.fails';
const DEMO_OTP = '246810';
const hooks = { onStep: null, onWrongCode: null };
export function setAccountHooks(next) { Object.assign(hooks, next); }

const fails = () => Number(sessionStorage.getItem(FAILS) || 0);
const setFails = (n) => sessionStorage.setItem(FAILS, String(n));
const passwordRule = (f, v) => (passwordOk(v) ? '' : 'Choose a password that meets every rule.');

function showStep(name) {
  $$('[data-step]').forEach((el) => { el.hidden = el.dataset.step !== name; });
  const panel = $(`[data-step="${name}"]`);
  hooks.onStep?.(panel, name);
  panel.querySelector('input')?.focus();
}

function login() {
  const form = $('[data-login-form]');
  if (!form) return;
  let user = null;
  if (param('2fa') === '1') { user = store.get('members')[0]; showStep('2fa'); }
  attach(form, {
    onSubmit: async () => {
      const email = form.email.value.trim().toLowerCase();
      await busy(form.querySelector('[type="submit"]'), () => wait(600));
      user = store.get('members').find((m) => m.email.toLowerCase() === email && m.active);
      if (!user || form.password.value.length < 6) {
        const n = fails() + 1;
        setFails(n);
        if (n >= 5) { sessionStorage.setItem('perceptra.lockUntil', String(Date.now() + 15 * 60000)); location.href = url('lockout'); return; }
        $('[data-login-error]').hidden = false;
        $('[data-login-error-text]').textContent = `Email or password is wrong.${n >= 3 ? ` ${5 - n} tries left.` : ''}`;
        form.password.value = '';
        form.password.focus();
        return;
      }
      setFails(0);
      if (user.twoFactor) { showStep('2fa'); return; }
      finish(user);
    }
  });
  const otp = $('[data-otp-form]');
  let otpFails = 0;
  attach(otp, {
    onSubmit: async () => {
      await busy(otp.querySelector('[type="submit"]'), () => wait(500));
      if (otp.code.value !== DEMO_OTP) {
        otpFails += 1;
        setError(otp.code, `That code didn’t work.${otpFails >= 2 ? ` ${Math.max(0, 5 - otpFails)} tries left.` : ''}`);
        hooks.onWrongCode?.(otp.code);
        document.dispatchEvent(new CustomEvent('perceptra:wrong-code', { detail: { el: otp.code } }));
        otp.code.select();
        return;
      }
      finish(user || store.get('members')[0]);
    }
  });
  $('[data-back]').addEventListener('click', () => showStep('credentials'));
}

function finish(user) {
  store.update('session', (s) => ({ ...s, role: user.role, memberId: user.id }));
  store.flush();
  flash({ level: 'success', title: `Welcome back, ${user.name.split(' ')[0]}` });
  location.href = param('next') || url('dashboard');
}

function signup() {
  const form = $('[data-signup-form]');
  if (!form) return;
  bindRules(form.password, $('[data-rules]'));
  attach(form, {
    rules: {
      email: (f, v) => (store.seedValue('members').some((m) => m.email.toLowerCase() === v.toLowerCase()) ? 'An account with this email already exists. Log in instead.' : ''),
      password: passwordRule
    },
    onSubmit: async () => {
      await busy(form.querySelector('[type="submit"]'), () => wait(800));
      applyScenario('new_org');
      const owner = store.get('members')[0];
      store.set('members', [{ ...owner, name: form.name.value.trim(), email: form.email.value.trim(), twoFactor: false }]);
      store.update('org', (o) => ({ ...o, name: form.org.value.trim(), businessType: form.type.value }));
      store.update('prefs', (p) => ({ ...p, alertEmail: form.email.value.trim(), emailVerified: false }));
      store.flush();
      flash({ level: 'success', title: 'Your 14-day trial has started', body: 'We sent a link to verify your email.' });
      location.href = url('dashboard');
    }
  });
}

function stateSwitch() {
  const state = param('state', 'verified');
  const blocks = $$('[data-state]');
  if (!blocks.length) return;
  const target = blocks.some((b) => b.dataset.state === state) ? state : blocks[0].dataset.state;
  blocks.forEach((b) => { b.hidden = b.dataset.state !== target; });
  $('[data-resend]')?.addEventListener('click', async (e) => { await busy(e.currentTarget, () => wait(600)); toast({ level: 'success', title: 'New link sent', body: 'It works for 24 hours.' }); });
}

function lockout() {
  const left = $('[data-lock-left]');
  if (!left) return;
  const until = Number(sessionStorage.getItem('perceptra.lockUntil')) || Date.now() + 15 * 60000;
  const ring = $('[data-lock-ring]');
  const tick = () => {
    const s = Math.max(0, Math.round((until - Date.now()) / 1000));
    left.textContent = clock.countdown(s);
    ring.style.setProperty('--pc-value', String(s / 900));
    if (!s) { sessionStorage.removeItem('perceptra.lockUntil'); setFails(0); left.textContent = 'now'; }
  };
  tick();
  setInterval(tick, 1000);
}

function reset() {
  const req = $('[data-reset-request-form]');
  if (req) attach(req, { onSubmit: async () => { await busy(req.querySelector('[type="submit"]'), () => wait(600)); location.href = url('password_reset_sent'); } });
  const conf = $('[data-reset-confirm-form]');
  if (conf) {
    bindRules(conf.password, $('[data-rules]'));
    attach(conf, {
      rules: { password: passwordRule, confirm: (f, v) => (v !== conf.password.value ? 'The passwords don’t match.' : '') },
      onSubmit: async () => { await busy(conf.querySelector('[type="submit"]'), () => wait(600)); location.href = url('password_reset_done'); }
    });
  }
}

function invite() {
  const form = $('[data-invite-accept-form]');
  if (!form) return;
  bindRules(form.password, $('[data-rules]'));
  attach(form, {
    rules: { password: passwordRule },
    onSubmit: async () => {
      await busy(form.querySelector('[type="submit"]'), () => wait(700));
      const m = { id: `usr-${Date.now()}`, name: form.name.value.trim(), email: form.email.value, role: 'operator', active: true, twoFactor: false, lastSeen: clock.iso() };
      store.update('members', (l) => [...l.filter((x) => x.email !== m.email), m]);
      store.update('invites', (l) => l.filter((x) => x.email !== m.email));
      store.update('session', (s) => ({ ...s, role: 'operator', memberId: m.id }));
      store.flush();
      flash({ level: 'success', title: 'You joined Al-Noor Mobile & Electronics' });
      location.href = url('dashboard');
    }
  });
}

boot(() => {
  login();
  signup();
  stateSwitch();
  lockout();
  reset();
  invite();
});
