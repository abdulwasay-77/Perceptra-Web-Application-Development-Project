/**
 * Profile (FR-AC-11..14): details, password, two-factor, organisations, devices.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import * as dialog from '../core/dialog.js';
import { h, $, fill, icon, wait } from '../core/dom.js';
import { pill } from '../core/ui.js';
import { ROLE_LABEL } from '../core/permissions.js';
import { attach, busy, setError } from '../core/validate.js';
import { toast } from '../core/toast.js';
import { bindRules, passwordOk } from '../components/password-rules.js';
import { USER_ORGS } from '../mock/data.js';

function qr() {
  // Decorative pseudo-QR (Phase 2 renders a real TOTP QR on the server).
  const cells = Array.from({ length: 21 * 21 }, (_, i) => {
    const x = i % 21; const y = Math.floor(i / 21);
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
    const on = finder ? (x % 6 === 0 || y % 6 === 0 || (x % 21 > 1 && x % 21 < 5 && y > 1 && y < 5) || (x > 15 && x < 19 && y > 1 && y < 5) || (x > 1 && x < 5 && y > 15 && y < 19) || x === 14 || x === 20 || y === 14 || y === 20) : ((x * 7 + y * 13 + x * y) % 3 === 0);
    return h('span', { class: on ? 'is-on' : '' });
  });
  fill($('[data-qr]'), cells);
}

function tfa() {
  const m = store.member();
  fill($('[data-tfa-badge]'), m.twoFactor ? pill('active', 'On', 'shield-check') : pill('expired', 'Off', 'shield'));
  const btn = $('[data-tfa-btn]');
  fill(btn, icon(m.twoFactor ? 'shield-x' : 'shield-plus'), m.twoFactor ? 'Turn off' : 'Set up');
}

function setMember(patch) {
  const id = store.member().id;
  store.update('members', (list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));
}

boot(() => {
  const m = store.member();
  const pf = $('[data-profile-form]');
  pf.name.value = m.name;
  pf.email.value = m.email;
  attach(pf, {
    onSubmit: async () => {
      await busy(pf.querySelector('[type="submit"]'), () => wait(500));
      setMember({ name: pf.name.value.trim(), email: pf.email.value.trim() });
      toast({ level: 'success', title: 'Profile saved' });
    }
  });

  const pw = $('[data-password-form]');
  bindRules(pw.new, $('[data-rules]'));
  attach(pw, {
    rules: { new: (f, v) => (passwordOk(v) ? '' : 'Choose a password that meets every rule.') },
    onSubmit: async () => {
      await busy(pw.querySelector('[type="submit"]'), () => wait(600));
      if (pw.current.value === pw.new.value) { setError(pw.new, 'Use a different password from your current one.'); return; }
      pw.reset();
      $('[data-rules]').querySelectorAll('.pc-rule').forEach((li) => { li.dataset.met = 'false'; li.querySelector('.bi').className = 'bi bi-circle'; });
      actions.audit('user.password_changed', m.email);
      toast({ level: 'success', title: 'Password changed', body: 'Other devices were signed out.' });
    }
  });

  tfa();
  qr();
  $('[data-tfa-btn]').addEventListener('click', async (e) => {
    if (store.member().twoFactor) {
      const ok = await dialog.confirm({ title: 'Turn off two-factor?', text: 'Your account will only be protected by your password.', confirmLabel: 'Turn off', tone: 'btn-pc-danger' });
      if (ok) { setMember({ twoFactor: false }); tfa(); toast({ level: 'success', title: 'Two-factor turned off' }); }
      return;
    }
    dialog.open($('#tfa-dialog'), e.currentTarget);
  });
  $('[data-tfa-form]').addEventListener('submit', (e) => {
    const code = $('#tfa-code');
    if (!/^\d{6}$/.test(code.value)) { e.preventDefault(); setError(code, 'Enter the 6 digits from your app.'); code.focus(); document.dispatchEvent(new CustomEvent('perceptra:wrong-code', { detail: { el: code } })); return; }
    setError(code, '');
    setMember({ twoFactor: true });
    tfa();
    toast({ level: 'success', title: 'Two-factor is on' });
    code.value = '';
  });

  fill($('[data-orgs]'), USER_ORGS.map((o) => h('li', {},
    h('span', { class: 'pc-icon-square is-tint' }, icon('shop')),
    h('div', { class: 'flex-grow-1' }, h('strong', { class: 'd-block', text: o.name }), h('span', { class: 'pc-small pc-muted', text: ROLE_LABEL[o.role] })),
    o.id === store.get('org').id ? pill('active', 'Current') : h('button', { class: 'btn-pc-tint pc-btn-sm', type: 'button', text: 'Switch', onclick: () => toast({ level: 'info', title: 'Demo has one organisation', body: 'In Phase 2 this switches the session.' }) }))));

  const motionSwitch = $('[data-reduce-motion]');
  motionSwitch.checked = Boolean(store.get('prefs').reduceMotion);
  motionSwitch.addEventListener('change', () => {
    store.update('prefs', (p) => ({ ...p, reduceMotion: motionSwitch.checked }));
    store.flush();
    toast({ level: 'success', title: motionSwitch.checked ? 'Motion reduced' : 'Motion on', body: 'Saved for your account.' });
  });

  const renderSessions = () => fill($('[data-sessions]'), store.get('sessions').map((s) => h('li', {},
    h('span', { class: 'pc-icon-square is-tint' }, icon(s.device.includes('Android') ? 'phone' : 'laptop')),
    h('div', { class: 'flex-grow-1' }, h('strong', { class: 'd-block', text: s.device }), h('span', { class: 'pc-small pc-muted', text: `${s.place} · ${s.current ? 'This device' : clock.ago(s.lastSeen)}` })),
    s.current ? pill('active', 'This device') : h('button', { class: 'btn-pc-tint pc-btn-sm', type: 'button', text: 'Sign out', onclick: () => { store.update('sessions', (l) => l.filter((x) => x.id !== s.id)); toast({ level: 'success', title: 'Device signed out' }); } }))));
  renderSessions();
  store.subscribe('sessions', renderSessions);
});
