/**
 * Billing (owner; FR-BL-01..09, BR-07): plan, usage meters, change plan with
 * downgrade check, simulated checkout, history.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import * as dialog from '../core/dialog.js';
import { h, $, fill, icon, wait } from '../core/dom.js';
import { pkr, pill } from '../core/ui.js';
import { attach, busy } from '../core/validate.js';
import { toast } from '../core/toast.js';

let target = null;
const hooks = { onMeters: null, onPlanChanged: null };
export function setBillingHooks(next) { Object.assign(hooks, next); }

function current() {
  const plan = store.plan();
  const org = store.get('org');
  $('[data-cur-plan]').textContent = plan.name;
  $('[data-cur-meta]').textContent = org.status === 'expired' ? 'Expired · detection paused' : org.status === 'trial' ? `Trial · ends ${clock.date(org.trialEnds)}` : `${pkr(plan.price)} / ${plan.period} · renews ${org.renewsOn}`;
}

function meters() {
  const lim = actions.limits();
  const rows = [['Sites', lim.sites], ['Cameras', lim.cameras], ['Browser webcams', lim.webcams], ['AI summaries this month', lim.ai]];
  fill($('[data-meters]'), rows.map(([label, l]) => {
    const frac = typeof l.max === 'number' ? Math.min(1, l.used / l.max) : 0.1;
    const bar = h('div', { class: ['pc-progress', frac >= 1 && 'is-warn'], role: 'progressbar', 'aria-label': label, 'aria-valuenow': l.used, 'aria-valuemin': 0, 'aria-valuemax': typeof l.max === 'number' ? l.max : 0 }, h('span', { class: 'pc-progress-bar' }));
    bar.style.setProperty('--pc-value', String(frac));
    return h('div', { class: 'pc-meter' }, h('div', { class: 'd-flex justify-content-between pc-small' }, h('span', { text: label }), h('span', { class: 'pc-num pc-strong', text: `${l.used} of ${l.max}` })), bar);
  }));
  hooks.onMeters?.($('[data-meters]'));
}

function plans() {
  const cur = store.plan();
  fill($('[data-plans]'), store.plans().map((p) => h('div', { class: 'col-12 col-md-6 col-xl-3' },
    h('article', { class: ['pc-card', 'pc-plan', 'h-100', p.id === cur.id && 'is-selected'], dataset: { plan: p.id } },
      h('div', { class: 'd-flex justify-content-between align-items-center' }, h('h3', { text: p.name }), p.id === cur.id ? pill('active', 'Current', 'check2') : p.popular ? h('span', { class: 'pc-chip', text: 'Popular' }) : null),
      h('p', { class: 'pc-plan-price' }, h('span', { class: 'pc-display-num', text: pkr(p.price) }), p.period ? h('span', { class: 'pc-muted', text: ` / ${p.period}` }) : null),
      h('ul', { class: 'pc-plan-list' }, [`${p.sites} site${p.sites === 1 ? '' : 's'}`, `${p.cameras} cameras`, `${p.streams} live streams`, `${p.retention}-day clips`].map((t) => h('li', {}, icon('check2'), t))),
      p.id === cur.id ? null : p.price === null
        ? h('a', { class: 'btn-pc-tint pc-btn-block', href: 'mailto:sales@perceptra.pk', text: 'Contact sales' })
        : h('button', { class: p.price > cur.price ? 'btn-pc pc-btn-block' : 'btn-pc-tint pc-btn-block', type: 'button', dataset: { choose: p.id }, text: p.price > (cur.price ?? 0) ? 'Upgrade' : 'Switch' })))));
}

function history() {
  fill($('[data-history]'), store.get('payments').map((p) => h('tr', {},
    h('td', { class: 'is-primary pc-mono', text: p.id }),
    h('td', { 'data-label': 'Date', class: 'pc-num', text: clock.date(p.date) }),
    h('td', { 'data-label': 'Plan', text: p.plan }),
    h('td', { 'data-label': 'Amount', class: 'is-num', text: pkr(p.amount) }),
    h('td', { 'data-label': 'Status' }, pill(p.status === 'paid' ? 'active' : 'failed', p.status === 'paid' ? 'Paid' : 'Failed')))));
}

function render() { current(); meters(); plans(); history(); }

boot(({ main }) => {
  render();
  main.addEventListener('click', (e) => {
    const b = e.target.closest('[data-choose]');
    if (!b) return;
    const p = store.plans().find((x) => x.id === b.dataset.choose);
    const lim = actions.limits();
    const tooMany = [['cameras', lim.cameras.used, p.cameras], ['sites', lim.sites.used, p.sites], ['browser webcams', lim.webcams.used, p.webcams]].filter(([, used, max]) => typeof max === 'number' && used > max);
    if (tooMany.length) {
      toast({ level: 'high', title: `Too much in use for ${p.name}`, body: `Remove ${tooMany.map(([k, used, max]) => `${used - max} ${k}`).join(' and ')} first.`, duration: 8000 });
      return;
    }
    target = p;
    $('[data-co-plan]').textContent = `${p.name} plan`;
    $('[data-co-price]').textContent = `${pkr(p.price)} / ${p.period}`;
    dialog.open($('#checkout-dialog'), b);
  });
  const form = $('[data-checkout-form]');
  form.addEventListener('change', () => { const card = form.method.value === 'card'; $('[data-card-field]').hidden = !card; form.card.disabled = !card; });
  attach(form, {
    onSubmit: async () => {
      await busy(form.querySelector('[type="submit"]'), () => wait(900));
      const p = target;
      store.update('org', (o) => ({ ...o, planId: p.id, status: 'active', trialEnds: null }));
      store.update('payments', (l) => [{ id: `INV-${Date.now().toString().slice(-6)}`, date: clock.iso(), plan: p.name, amount: p.price, method: form.method.value, status: 'paid' }, ...l]);
      actions.audit('plan.changed', p.name);
      dialog.close($('#checkout-dialog'));
      form.reset();
      toast({ level: 'success', title: `You’re on ${p.name}`, body: 'Payment confirmed (simulated).' });
      hooks.onPlanChanged?.(p.id);
    }
  });
  store.subscribe(['org', 'payments', 'cameras', 'sites'], render);
});
