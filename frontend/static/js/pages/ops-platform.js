/**
 * Platform dashboard (staff; FR-AD-01, FR-AD-06).
 */
import { boot } from '../layouts/ops-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import { h, $, $$, fill, icon, wait } from '../core/dom.js';
import { pill } from '../core/ui.js';
import { busy } from '../core/validate.js';
import { toast } from '../core/toast.js';
import { chart, dataTable, palette } from '../components/charts.js';
import { FAILED_JOBS } from '../mock/data.js';

boot(() => {
  const orgs = store.get('ops').orgs;
  $('[data-ops-time]').textContent = `${clock.longDay()} · ${clock.hm()} PKT`;
  const kpis = [['Organisations', String(orgs.length), 'buildings'], ['Agents online', `${orgs.filter((o) => o.camerasOnline > 0).length} of ${orgs.length}`, 'pc-display'],
    ['Cameras online', `${orgs.reduce((s, o) => s + o.camerasOnline, 0)} of ${orgs.reduce((s, o) => s + o.cameras, 0)}`, 'camera-video'], ['Failed jobs', String(FAILED_JOBS.length), 'exclamation-triangle']];
  fill($('[data-ops-kpis]'), kpis.map(([k, v, i]) => h('div', { class: 'col-6 col-xl-3' }, h('article', { class: 'pc-card pc-kpi' },
    h('div', { class: 'pc-kpi-top' }, h('span', { class: 'pc-eyebrow', text: k }), h('span', { class: 'pc-kpi-icon' }, icon(i))), h('span', { class: 'pc-display-num', text: v })))));

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const values = hours.map((x) => Math.round(3 + 4 * Math.sin((x - 4) / 3.8) ** 2 + (x > 18 ? 5 : 0) + ((x * 7) % 3)));
  chart($('[data-chart="aph"]'), { type: 'bar', labels: hours.map((x) => String(x).padStart(2, '0')), datasets: [{ data: values, backgroundColor: palette()[0], borderRadius: 4 }] });
  dataTable($('[data-table="aph"]'), ['Hour', 'Alerts'], hours.map((x, i) => [`${String(x).padStart(2, '0')}:00`, values[i]]));
  $$('[data-show-data]').forEach((btn) => btn.addEventListener('click', () => {
    const wrap = $(`[data-table-wrap="${btn.dataset.showData}"]`);
    const open = !wrap.classList.contains('is-open');
    wrap.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Hide data' : 'Show data';
  }));

  const health = [['Web app', 'online', '/healthz OK'], ['Database', 'online', '12 ms'], ['Redis', 'online', '1 ms'], ['Celery workers', 'online', '3 running'], ['Email (SMTP)', 'reconnecting', '1 retry queued']];
  fill($('[data-health]'), health.map(([n, s, t]) => h('li', {}, h('span', { class: 'flex-grow-1 pc-strong pc-small', text: n }), h('span', { class: 'pc-small pc-muted', text: t }), h('span', { class: 'pc-device', dataset: { state: s } }, icon(s === 'online' ? 'check2' : 'arrow-repeat'), s === 'online' ? 'OK' : 'Degraded'))));

  fill($('[data-failed]'), FAILED_JOBS.map((j) => h('tr', {},
    h('td', { class: 'is-primary' }, h('code', { class: 'pc-mono', text: j.task })),
    h('td', { 'data-label': 'Organisation', text: j.org }),
    h('td', { 'data-label': 'Error', text: j.error }),
    h('td', { 'data-label': 'Time', class: 'pc-num', text: clock.time(j.at) }),
    h('td', { 'data-label': '' }, h('button', { class: 'btn-pc-tint pc-btn-sm', type: 'button', text: 'Retry', onclick: async (e) => { await busy(e.currentTarget, () => wait(700)); e.currentTarget.closest('tr').remove(); toast({ level: 'success', title: 'Job re-queued' }); } })))));

  fill($('[data-orgs]'), orgs.map((o) => h('tr', {},
    h('td', { class: 'is-primary' }, h('span', { class: 'pc-row-title', text: o.name }), h('span', { class: 'pc-row-sub', text: o.city })),
    h('td', { 'data-label': 'Plan', text: o.plan }),
    h('td', { 'data-label': 'Cameras online', class: 'is-num', text: `${o.camerasOnline} / ${o.cameras}` }),
    h('td', { 'data-label': 'Alerts (7 days)', class: 'is-num', text: String(o.alerts7d) }),
    h('td', { 'data-label': 'Status' }, pill(o.status === 'active' ? 'active' : o.status === 'trial' ? 'pending' : 'failed', o.status[0].toUpperCase() + o.status.slice(1))))));
});
