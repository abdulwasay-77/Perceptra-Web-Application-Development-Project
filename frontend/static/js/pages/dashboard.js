/**
 * Operations dashboard (Spec 12.4, 12.13; Figure 21).
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import { url } from '../core/urls.js';
import { can } from '../core/permissions.js';
import { h, $, fill, icon, download, toCsv } from '../core/dom.js';
import { threatBadge, statusBadge, deviceBadge, LEVELS, LEVEL_GLYPH, byNewest, bySeverityThenTime, emptyState } from '../core/ui.js';
import { toast } from '../core/toast.js';
import { drawScene } from '../components/scene.js';
import { applyScenario } from '../mock/scenarios.js';

const FEED_SIZE = 6;

function banner() {
  const m = store.member();
  const site = store.currentSite();
  $('[data-dash-date]').textContent = `${clock.longDay()} · ${clock.hm()}`;
  $('[data-dash-greeting]').textContent = `${clock.greeting()}, ${m.name.split(' ')[0]}`;
  const live = $('[data-dash-live]');
  if (!site) {
    $('[data-dash-summary]').textContent = 'Add your first site to start watching.';
    live.hidden = true;
    return;
  }
  const cams = store.camerasOf(site.id);
  const online = cams.filter((c) => c.status === 'online').length;
  const paused = store.get('org').status === 'expired';
  const state = paused ? 'detection is paused' : site.armed ? `armed until ${site.armedUntil}` : 'disarmed';
  $('[data-dash-summary]').textContent = `${site.name} is ${state} · ${online} of ${cams.length} cameras online`;
  const alerting = store.topAlert();
  live.href = url('live_view', { id: alerting?.cameraId || cams.find((c) => c.status === 'online')?.id || cams[0]?.id || '' });
  live.hidden = !can('live.view') || !cams.length;
}

function kpis() {
  const open = store.openIncidents();
  $('[data-kpi="open"]').textContent = String(open.length);
  fill($('[data-kpi-levels]'), LEVELS.map((lvl) => {
    const n = open.filter((i) => i.level === lvl).length;
    return n ? h('span', {}, h('span', { 'aria-hidden': 'true', text: LEVEL_GLYPH[lvl] }), `${n} ${lvl}`) : null;
  }));
  const today = store.get('incidents').filter((i) => clock.isToday(i.detectedAt));
  const fa = today.filter((i) => i.status === 'false_alarm').length;
  $('[data-kpi="today"]').textContent = String(today.length);
  $('[data-kpi-today-meta]').textContent = today.length ? `${fa} false alarm${fa === 1 ? '' : 's'}` : 'All quiet';
  const cams = store.get('cameras');
  const online = cams.filter((c) => c.status === 'online').length;
  $('[data-kpi="online"]').textContent = String(online);
  $('[data-kpi-total]').textContent = ` / ${cams.length}`;
  const off = cams.length - online;
  $('[data-kpi-cams-meta]').textContent = cams.length ? (off ? `${off} offline` : 'All online') : 'No cameras yet';
}

function feedItem(inc) {
  const cam = store.camera(inc.cameraId);
  const canvas = h('canvas', { class: 'pc-feed-thumb', width: 160, height: 90, 'aria-hidden': 'true' });
  drawScene(canvas, { preset: inc.scene, zones: [] });
  const ackBtn = inc.status === 'new' && can('incident.handle')
    ? h('button', { class: 'btn-pc pc-btn-sm', type: 'button', dataset: { ack: inc.id } }, icon('check2-circle'), 'Acknowledge')
    : null;
  return h('li', { class: 'pc-feed-item', dataset: { id: inc.id, level: inc.level } },
    canvas,
    h('div', { class: 'pc-feed-body' },
      h('div', { class: 'pc-feed-top' }, threatBadge(inc.level), h('time', { class: 'pc-num pc-muted pc-small', datetime: inc.detectedAt, text: clock.time(inc.detectedAt) })),
      h('a', { class: 'pc-feed-title', href: url('incident', { id: inc.id }), text: inc.title }),
      h('span', { class: 'pc-small pc-muted', text: `${cam?.name || '—'} · ${inc.confidence}%` })),
    h('div', { class: 'pc-feed-actions' }, statusBadge(inc.status, inc.ackBy), ackBtn));
}

function renderFeed() {
  const list = $('[data-feed]');
  const items = [...store.get('incidents')].sort(byNewest).slice(0, FEED_SIZE);
  if (!items.length) {
    fill(list, h('li', {}, emptyState('bell', 'No alerts yet', 'New alerts appear here the moment they happen.')));
    return;
  }
  const existing = new Map(Array.from(list.children).map((li) => [li.dataset.id, li]));
  const fresh = items.map((inc) => {
    const old = existing.get(inc.id);
    const next = feedItem(inc);
    if (old && old.dataset.sig === sig(inc)) return old;
    next.dataset.sig = sig(inc);
    if (!old && list.children.length) next.dataset.inserted = 'true';
    return next;
  });
  fill(list, fresh);
}

const sig = (inc) => `${inc.status}|${inc.level}|${inc.ackBy || ''}`;

function renderWall() {
  const site = store.currentSite();
  const host = $('[data-mini-wall]');
  if (!site) { fill(host, h('p', { class: 'pc-small', text: 'No cameras yet.' })); return; }
  const alerting = new Set(store.get('incidents').filter((i) => i.status === 'new' && ['critical', 'high'].includes(i.level)).map((i) => i.cameraId));
  const cams = store.camerasOf(site.id).slice(0, 4);
  fill(host, cams.length ? cams.map((cam) => {
    const canvas = h('canvas', { width: 320, height: 180, 'aria-hidden': 'true' });
    drawScene(canvas, { preset: cam.status === 'online' ? cam.scene : 'offline', zones: cam.zones });
    return h('a', {
      class: ['pc-mini-tile', alerting.has(cam.id) && 'is-alerting', cam.status !== 'online' && 'is-offline'],
      href: can('live.view') ? url('live_view', { id: cam.id }) : url('camera_wall'),
      'aria-label': `${cam.name}, ${cam.status}${alerting.has(cam.id) ? ', alerting' : ''}`
    }, canvas, h('span', { class: 'pc-mini-label' }, h('span', { class: 'pc-clamp-1', text: cam.name }), deviceBadge(cam.status, null, { night: true })));
  }) : h('p', { class: 'pc-small', text: 'No cameras yet.' }));
}

function renderOpen() {
  const rows = store.openIncidents().sort(bySeverityThenTime);
  const body = $('[data-open-table]');
  const empty = $('[data-open-empty]');
  body.closest('table').hidden = !rows.length;
  empty.hidden = Boolean(rows.length);
  if (!rows.length) fill(empty, emptyState('shield-check', 'Nothing open', 'Every incident has been handled.'));
  fill(body, rows.map((inc) => h('tr', { dataset: { id: inc.id } },
    h('td', { class: 'is-primary' }, h('a', { class: 'pc-row-title', href: url('incident', { id: inc.id }), text: inc.title }), h('span', { class: 'pc-row-sub pc-mono', text: inc.id })),
    h('td', { 'data-label': 'Camera', text: store.camera(inc.cameraId)?.name || '—' }),
    h('td', { 'data-label': 'Time', class: 'pc-num is-nowrap', text: clock.isToday(inc.detectedAt) ? clock.time(inc.detectedAt) : clock.date(inc.detectedAt) }),
    h('td', { 'data-label': 'Threat' }, threatBadge(inc.level)),
    h('td', { 'data-label': 'Status' }, statusBadge(inc.status, inc.ackBy)))));
}

const STEPS = [
  { key: 'site', title: 'Create a site', done: () => store.get('sites').length > 0, href: () => url('site_new') },
  { key: 'camera', title: 'Connect a camera', done: () => store.get('cameras').length > 0, href: () => (store.get('sites')[0] ? url('camera_new', { site: store.get('sites')[0].id }) : url('site_new')) },
  { key: 'zones', title: 'Draw zones', done: () => store.get('cameras').some((c) => c.zones?.length), href: () => (store.get('cameras')[0] ? url('camera', { id: store.get('cameras')[0].id, tab: 'zones' }) : url('site_list')) },
  { key: 'email', title: 'Check your alert email', done: () => Boolean(store.get('prefs').testEmailSent), href: () => url('notifications') }
];

function renderOnboarding() {
  const card = $('[data-onboarding]');
  const show = store.get('prefs').onboarded === false;
  card.hidden = !show;
  if (!show) return;
  const done = STEPS.filter((s) => s.done()).length;
  $('[data-onboard-progress-text]').textContent = `${done} of ${STEPS.length} done`;
  const meter = $('[data-onboard-meter]');
  meter.style.setProperty('--pc-value', String(done / STEPS.length));
  meter.setAttribute('aria-valuenow', String(done));
  fill($('[data-onboard-steps]'), STEPS.map((s, i) => {
    const ok = s.done();
    return h('li', { class: ['pc-step', ok && 'is-done'] },
      h('span', { class: 'pc-step-mark', 'aria-hidden': 'true' }, ok ? icon('check-lg') : String(i + 1)),
      h('span', { class: 'pc-step-title' }, s.title, ok ? h('span', { class: 'pc-sr-only', text: ' (done)' }) : null),
      ok ? null : h('a', { class: 'pc-link', href: s.href(), text: 'Start' }));
  }));
  if (done === STEPS.length) store.update('prefs', (p) => ({ ...p, onboarded: true }));
}

function bind(main) {
  main.addEventListener('click', (event) => {
    const ack = event.target.closest('[data-ack]');
    if (ack) {
      const res = actions.acknowledge(ack.dataset.ack);
      if (!res.ok) toast({ level: 'critical', title: 'Couldn’t acknowledge', body: res.error });
      else import('../layouts/alert-bar.js').then((m) => m.showAcknowledged(ack.dataset.ack));
    }
  });
  $('[data-export]').addEventListener('click', () => {
    const rows = store.openIncidents().sort(bySeverityThenTime).map((i) => [i.id, i.title, store.camera(i.cameraId)?.name, clock.dateTime(i.detectedAt), i.level, i.status]);
    download('open-incidents.csv', toCsv([['Incident', 'Event', 'Camera', 'Detected', 'Threat', 'Status'], ...rows]));
    toast({ level: 'success', title: 'CSV downloaded', body: `${rows.length} open incidents` });
  });
  $('[data-load-sample]').addEventListener('click', () => {
    applyScenario('normal');
    store.flush();
    location.reload();
  });
}

boot(({ main }) => {
  banner();
  renderOnboarding();
  kpis();
  renderFeed();
  renderWall();
  renderOpen();
  bind(main);
  store.subscribe(['incidents'], () => { kpis(); renderFeed(); renderWall(); renderOpen(); banner(); });
  store.subscribe(['cameras', 'sites', 'session', 'org'], () => { banner(); kpis(); renderWall(); renderOnboarding(); });
  store.subscribe('prefs', renderOnboarding);
  setInterval(() => { $('[data-dash-date]').textContent = `${clock.longDay()} · ${clock.hm()}`; }, 15000);
}, { perm: 'dashboard.view' });
