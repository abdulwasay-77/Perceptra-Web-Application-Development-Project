/**
 * AI usage (staff; FR-AD-05): calls, tokens and estimated cost per organisation and month.
 */
import { boot } from '../layouts/ops-shell.js';
import * as store from '../core/store.js';
import { h, $, fill } from '../core/dom.js';
import { pkr } from '../core/ui.js';
import { chart, palette } from '../components/charts.js';

const PKR_PER_1K_TOKENS = 0.23;

function render(monthsBack) {
  const factor = [1, 0.86, 0.71][monthsBack];
  const rows = store.get('ops').orgs.map((o) => ({ ...o, calls: Math.round(o.aiCalls * factor), tokens: Math.round(o.tokens * factor) }));
  const total = rows.reduce((s, r) => ({ calls: s.calls + r.calls, tokens: s.tokens + r.tokens }), { calls: 0, tokens: 0 });
  const cost = (t) => Math.round((t / 1000) * PKR_PER_1K_TOKENS);
  fill($('[data-usage-kpis]'), [['Calls', total.calls.toLocaleString('en-PK')], ['Tokens', total.tokens.toLocaleString('en-PK')], ['Estimated cost', pkr(cost(total.tokens))], ['Per call', `${Math.round(total.tokens / Math.max(1, total.calls))} tokens`]]
    .map(([k, v]) => h('div', { class: 'col-6 col-xl-3' }, h('div', { class: 'pc-card pc-kpi' }, h('span', { class: 'pc-eyebrow', text: k }), h('span', { class: 'pc-display-num', text: v })))));
  chart($('[data-chart="calls"]'), { type: 'bar', labels: rows.map((r) => r.name.split(' ')[0]), datasets: [{ data: rows.map((r) => r.calls), backgroundColor: palette()[1], borderRadius: 6 }], options: { indexAxis: 'y', scales: { x: { beginAtZero: true }, y: { grid: { display: false } } } } });
  fill($('[data-usage]'), rows.map((r) => h('tr', {},
    h('td', { class: 'is-primary' }, h('span', { class: 'pc-row-title', text: r.name }), h('span', { class: 'pc-row-sub', text: r.plan })),
    h('td', { 'data-label': 'Calls', class: 'is-num', text: r.calls.toLocaleString('en-PK') }),
    h('td', { 'data-label': 'Tokens', class: 'is-num', text: r.tokens.toLocaleString('en-PK') }),
    h('td', { 'data-label': 'Cost (PKR)', class: 'is-num', text: pkr(cost(r.tokens)) }))));
}

boot(() => {
  const month = $('[data-month]');
  render(0);
  month.addEventListener('change', () => render(Number(month.value)));
});
