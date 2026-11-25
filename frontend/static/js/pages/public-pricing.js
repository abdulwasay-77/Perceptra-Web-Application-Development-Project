/**
 * Pricing (Spec 12.4; FR-BL-01): plan cards, comparison, FAQ.
 */
import { boot } from '../layouts/public-shell.js';
import * as store from '../core/store.js';
import { h, $, fill, icon } from '../core/dom.js';
import { pkr } from '../core/ui.js';
import { url } from '../core/urls.js';

boot(() => {
  const plans = store.plans();
  fill($('[data-plans]'), plans.map((p) => h('div', { class: 'col-12 col-md-6 col-xl-3' },
    h('article', { class: ['pc-card', 'pc-plan', 'h-100', p.popular && 'is-selected'], 'aria-labelledby': `plan-${p.id}` },
      h('div', { class: 'd-flex justify-content-between align-items-center' }, h('h2', { id: `plan-${p.id}`, class: 'pc-plan-name', text: p.name }), p.popular ? h('span', { class: 'pc-chip', text: 'Most popular' }) : null),
      h('p', { class: 'pc-plan-price' }, h('span', { class: 'pc-display-num', text: pkr(p.price) }), p.period ? h('span', { class: 'pc-muted', text: ` / ${p.period}` }) : null),
      h('ul', { class: 'pc-plan-list' }, [`${p.sites} site${p.sites === 1 ? '' : 's'}`, `${p.cameras} cameras`, `${p.streams} live streams`, `${p.retention}-day clips`, `${p.ai} AI summaries`].map((t) => h('li', {}, icon('check2'), t))),
      p.price === null
        ? h('a', { class: 'btn-pc-tint pc-btn-block', href: 'mailto:sales@perceptra.pk', text: 'Contact sales' })
        : h('a', { class: p.popular ? 'btn-pc pc-btn-block' : 'btn-pc-tint pc-btn-block', href: url('signup', { plan: p.id }), text: p.id === 'trial' ? 'Start free' : `Choose ${p.name}` })))));

  const rows = [['Sites', 'sites'], ['Cameras', 'cameras'], ['Live streams at once', 'streams'], ['Browser webcams', 'webcams'], ['Clip retention (days)', 'retention'], ['AI summaries / month', 'ai']];
  fill($('[data-compare]'),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Limit' }), plans.map((p) => h('th', { scope: 'col', class: 'is-num', text: p.name })))),
    h('tbody', {}, rows.map(([label, key]) => h('tr', {}, h('th', { scope: 'row', class: 'pc-strong', text: label }), plans.map((p) => h('td', { class: 'is-num', text: String(p[key]) }))))));
});
