/**
 * Demo toolbar (Phase 1 only; removed in Phase 2).
 * Floating "Demo" button → dialog with role, events, organisation state,
 * sound, fast timers and reset. Also exposes window.perceptraDemo.
 */
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as dialog from '../core/dialog.js';
import { h, icon } from '../core/dom.js';
import { toast } from '../core/toast.js';
import { trigger, TRIGGERS } from './realtime.js';
import { SCENARIOS, applyScenario } from './scenarios.js';

const TRIGGER_LABEL = {
  critical_robbery: ['⬣ Critical robbery', 'btn-pc-danger'],
  high_weapon: ['▲ High weapon', 'btn-pc-tint'],
  medium_loitering: ['◆ Medium loitering', 'btn-pc-tint'],
  low_tamper: ['● Low tamper', 'btn-pc-tint'],
  camera_offline: ['Camera offline', 'btn-pc-tint'],
  camera_online: ['Camera online', 'btn-pc-tint'],
  agent_offline: ['Agent offline', 'btn-pc-tint'],
  agent_online: ['Agent online', 'btn-pc-tint'],
  clip_ready: ['Clip ready', 'btn-pc-tint']
};

function fire(name) {
  const res = trigger(name);
  if (res && res.ok === false) toast({ level: 'info', title: 'Nothing sent', body: res.reason });
  return res;
}

function setRole(role) {
  const m = store.get('members').find((x) => x.role === role);
  store.update('session', (s) => ({ ...s, role, memberId: m?.id || s.memberId }));
}

function resetAll() {
  store.reset();
  clock.reset();
  try { sessionStorage.clear(); } catch { /* ignore */ }
}

function reload() {
  store.flush();
  location.reload();
}

export function mountDemo(layout) {
  window.perceptraDemo = {
    trigger: fire,
    triggers: TRIGGERS,
    reset: () => { resetAll(); reload(); },
    role: (r) => { setRole(r); reload(); },
    state: (s) => { applyScenario(s); reload(); },
    store
  };
  if (layout === 'print' || document.querySelector('.pc-demo-btn')) return;

  const sess = store.session();
  const sections = [];

  if (layout === 'app') {
    const roleSelect = h('select', { class: 'pc-select', id: 'pc-demo-role' },
      ['owner', 'manager', 'operator', 'viewer'].map((r) => {
        const m = store.get('members').find((x) => x.role === r);
        return h('option', { value: r, selected: sess.role === r, text: `${r[0].toUpperCase()}${r.slice(1)}${m ? ` · ${m.name}` : ''}` });
      }));
    roleSelect.addEventListener('change', () => { setRole(roleSelect.value); reload(); });
    sections.push(h('div', { class: 'pc-field' }, h('label', { class: 'pc-label', for: 'pc-demo-role', text: 'View as' }), roleSelect));

    sections.push(h('div', { class: 'pc-field' }, h('span', { class: 'pc-label', text: 'Send event' }),
      h('div', { class: 'pc-demo-grid' }, TRIGGERS.map((t) => h('button', {
        class: [TRIGGER_LABEL[t][1], 'pc-btn-sm'], type: 'button', text: TRIGGER_LABEL[t][0], dataset: { demoTrigger: t },
        onclick: () => { fire(t); dialog.close(dlg); }
      })))));
  }

  if (layout === 'ops') {
    const opsSelect = h('select', { class: 'pc-select', id: 'pc-demo-ops' },
      h('option', { value: 'platform_admin', selected: sess.opsRole !== 'none', text: 'Platform admin · Usman Tariq' }),
      h('option', { value: 'none', selected: sess.opsRole === 'none', text: 'Customer owner (no access)' }));
    opsSelect.addEventListener('change', () => { store.update('session', (s) => ({ ...s, opsRole: opsSelect.value })); reload(); });
    sections.push(h('div', { class: 'pc-field' }, h('label', { class: 'pc-label', for: 'pc-demo-ops', text: 'View as' }), opsSelect));
  }

  if (layout === 'app' || layout === 'public' || layout === 'auth') {
    const stateSelect = h('select', { class: 'pc-select', id: 'pc-demo-state' },
      Object.entries(SCENARIOS).map(([k, v]) => h('option', { value: k, selected: sess.scenario === k, text: v })));
    stateSelect.addEventListener('change', () => { applyScenario(stateSelect.value); reload(); });
    sections.push(h('div', { class: 'pc-field' }, h('label', { class: 'pc-label', for: 'pc-demo-state', text: 'Organisation state' }), stateSelect));
  }

  const sound = h('input', { type: 'checkbox', class: 'pc-switch', role: 'switch', id: 'pc-demo-sound', checked: store.get('prefs').sound !== false });
  sound.addEventListener('change', () => store.update('prefs', (p) => ({ ...p, sound: sound.checked })));
  const fast = h('input', { type: 'checkbox', class: 'pc-switch', role: 'switch', id: 'pc-demo-fast', checked: store.fastTimers() });
  fast.addEventListener('change', async () => {
    const { setFastTimers } = await import('../layouts/shared.js');
    setFastTimers(fast.checked);
  });
  sections.push(h('div', { class: 'pc-switch-row' }, h('label', { for: 'pc-demo-sound', text: 'Alert sounds' }), sound));
  sections.push(h('div', { class: 'pc-switch-row' }, h('label', { for: 'pc-demo-fast', text: 'Fast timers (10 s escalation)' }), fast));

  const resetBtn = h('button', { class: 'btn-pc-tint', type: 'button' }, icon('arrow-counterclockwise'), 'Reset demo');
  resetBtn.addEventListener('click', () => { resetAll(); reload(); });

  const dlg = dialog.create({ id: 'pc-demo', title: 'Demo controls', body: sections, foot: [resetBtn] });
  const btn = h('button', { class: 'pc-demo-btn pc-no-print', type: 'button', 'aria-haspopup': 'dialog' }, icon('sliders'), 'Demo');
  btn.addEventListener('click', () => dialog.open(dlg, btn));
  document.body.append(btn);
}
