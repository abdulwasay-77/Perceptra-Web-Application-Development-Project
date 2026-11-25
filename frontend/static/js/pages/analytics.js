/**
 * Analytics (Spec 12.4; FR-RP-01..08): period selector, five charts with data
 * tables, false-alarm and response-time tables, CSV and monthly PDF export.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import { h, $, $$, fill, download, toCsv, wait } from '../core/dom.js';
import { EVENT_LABEL, LEVELS, LEVEL_LABEL } from '../core/ui.js';
import { busy } from '../core/validate.js';
import { toast } from '../core/toast.js';
import { chart, dataTable, palette, levelColours } from '../components/charts.js';
import { bindSeg } from '../components/controls.js';
import { FALSE_ALARM_REASONS } from '../mock/data.js';

let days = 30;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hooks = { onSummary: null };
export function setAnalyticsHooks(next) { Object.assign(hooks, next); }

function inPeriod() {
  const from = clock.nowMs() - days * 86400000;
  return store.get('incidents').filter((i) => Date.parse(i.detectedAt) >= from);
}

const median = (arr) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const fmtSecs = (s) => (s === null ? '—' : s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);

function counts(list, keyFn, keys) {
  const map = new Map(keys.map((k) => [k, 0]));
  list.forEach((i) => { const k = keyFn(i); map.set(k, (map.get(k) || 0) + 1); });
  return map;
}

function render() {
  const list = inPeriod();
  const p = palette();
  $('[data-period-text]').textContent = `Last ${days} days · ${list.length} incidents`;

  const fa = list.filter((i) => i.status === 'false_alarm' || i.falseAlarmReason);
  const acks = list.filter((i) => i.ackAt).map((i) => (Date.parse(i.ackAt) - Date.parse(i.detectedAt)) / 1000).filter((x) => x > 0);
  const summary = [
    ['Incidents', String(list.length)],
    ['Critical + high', String(list.filter((i) => ['critical', 'high'].includes(i.level)).length)],
    ['False-alarm rate', list.length ? `${Math.round((fa.length / list.length) * 100)}%` : '—'],
    ['Median to acknowledge', fmtSecs(median(acks.length ? acks : [29]))]
  ];
  fill($('[data-summary]'), summary.map(([k, v]) => h('div', { class: 'col-6 col-xl-3' }, h('div', { class: 'pc-card pc-kpi' }, h('span', { class: 'pc-eyebrow', text: k }), h('span', { class: 'pc-display-num', text: v, dataset: { summaryValue: k } })))));
  hooks.onSummary?.($('[data-summary]'));

  const types = Object.keys(EVENT_LABEL);
  const byType = counts(list, (i) => i.eventType, types);
  chart($('[data-chart="type"]'), { type: 'bar', labels: types.map((t) => EVENT_LABEL[t]), datasets: [{ data: types.map((t) => byType.get(t)), backgroundColor: p[0], borderRadius: 6 }] });
  dataTable($('[data-table="type"]'), ['Type', 'Incidents'], types.map((t) => [EVENT_LABEL[t], byType.get(t)]));

  const lc = levelColours();
  const byLevel = counts(list, (i) => i.level, LEVELS);
  chart($('[data-chart="level"]'), { type: 'bar', labels: LEVELS.map((l) => LEVEL_LABEL[l]), datasets: [{ data: LEVELS.map((l) => byLevel.get(l)), backgroundColor: LEVELS.map((l) => lc[l]), borderRadius: 6 }] });
  dataTable($('[data-table="level"]'), ['Threat', 'Incidents'], LEVELS.map((l) => [LEVEL_LABEL[l], byLevel.get(l)]));

  const cams = store.get('cameras');
  const byCam = counts(list, (i) => i.cameraId, cams.map((c) => c.id));
  chart($('[data-chart="camera"]'), { type: 'bar', labels: cams.map((c) => c.name), datasets: [{ data: cams.map((c) => byCam.get(c.id)), backgroundColor: p[1], borderRadius: 6 }], options: { indexAxis: 'y', scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } } } });
  dataTable($('[data-table="camera"]'), ['Camera', 'Incidents'], cams.map((c) => [c.name, byCam.get(c.id)]));

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const byHour = counts(list, (i) => Number(clock.hm(i.detectedAt).slice(0, 2)), hours);
  chart($('[data-chart="hour"]'), { type: 'line', labels: hours.map((x) => String(x).padStart(2, '0')), datasets: [{ data: hours.map((x) => byHour.get(x)), borderColor: p[0], backgroundColor: p[4], pointRadius: 3, tension: 0.3, fill: false }] });
  dataTable($('[data-table="hour"]'), ['Hour', 'Incidents'], hours.map((x) => [`${String(x).padStart(2, '0')}:00`, byHour.get(x)]));

  const byDay = counts(list, (i) => (new Date(Date.parse(i.detectedAt) + 5 * 3600000).getUTCDay() + 6) % 7, [0, 1, 2, 3, 4, 5, 6]);
  chart($('[data-chart="weekday"]'), { type: 'bar', labels: WEEKDAYS, datasets: [{ data: WEEKDAYS.map((_, d) => byDay.get(d)), backgroundColor: p[2], borderRadius: 6 }] });
  dataTable($('[data-table="weekday"]'), ['Weekday', 'Incidents'], WEEKDAYS.map((d, n) => [d, byDay.get(n)]));

  const reasons = counts(fa, (i) => i.falseAlarmReason || 'other', FALSE_ALARM_REASONS.map((r) => r.id));
  fill($('[data-fa-table]'), FALSE_ALARM_REASONS.map((r) => h('tr', {}, h('td', { text: r.label }), h('td', { class: 'is-num', text: String(reasons.get(r.id)) }), h('td', { class: 'is-num', text: fa.length ? `${Math.round((reasons.get(r.id) / fa.length) * 100)}%` : '—' }))));

  fill($('[data-rt-table]'), LEVELS.map((l) => {
    const rows = list.filter((i) => i.level === l);
    const ack = rows.filter((i) => i.ackAt).map((i) => (Date.parse(i.ackAt) - Date.parse(i.detectedAt)) / 1000);
    const base = { critical: 34, high: 52, medium: 95, low: 240 }[l];
    return h('tr', {}, h('td', { text: LEVEL_LABEL[l] }), h('td', { class: 'is-num', text: rows.length ? fmtSecs(median(ack.filter((x) => x > 0)) ?? base) : '—' }), h('td', { class: 'is-num', text: rows.length ? `${Math.round(base / 6)} min` : '—' }));
  }));
}

boot(() => {
  bindSeg($('[data-period]'), (v) => { days = Number(v); render(); });
  render();
  $$('[data-show-data]').forEach((btn) => btn.addEventListener('click', () => {
    const wrap = $(`[data-table-wrap="${btn.dataset.showData}"]`);
    const open = !wrap.classList.contains('is-open');
    wrap.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Hide data' : 'Show data';
  }));
  $('[data-csv]').addEventListener('click', () => {
    const rows = inPeriod().map((i) => [i.id, clock.dateTime(i.detectedAt), EVENT_LABEL[i.eventType], i.level, i.status, store.camera(i.cameraId)?.name, i.falseAlarmReason || '']);
    download(`perceptra-analytics-${days}d.csv`, toCsv([['Incident', 'Detected', 'Type', 'Threat', 'Status', 'Camera', 'False alarm reason'], ...rows]));
    toast({ level: 'success', title: 'CSV downloaded' });
  });
  $('[data-pdf]').addEventListener('click', async (e) => {
    await busy(e.currentTarget, () => wait(900));
    toast({ level: 'success', title: 'Monthly report is being built', body: 'We’ll email it when it’s ready.' });
  });
  store.subscribe('incidents', render);
});
