/**
 * Live view (Spec 12.4, BR-22): simulated stream, overlay toggles,
 * "Still watching?" after 15 minutes (15 s with fast timers).
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as dialog from '../core/dialog.js';
import { url, param } from '../core/urls.js';
import { h, $, $$, fill, icon } from '../core/dom.js';
import { threatBadge, statusBadge, deviceBadge } from '../core/ui.js';
import { LiveCanvas } from '../components/live-canvas.js';

let live = null;
let watchTimer = null;

function startWatchTimer() {
  clearTimeout(watchTimer);
  const ms = store.fastTimers() ? 15000 : 15 * 60000;
  watchTimer = setTimeout(() => {
    live?.pause();
    $('[data-stage]').classList.add('is-paused');
    $('[data-live-top]').append(h('span', { class: 'pc-chip is-night', dataset: { pausedChip: '' } }, icon('pause-fill'), 'Paused'));
    dialog.open($('#still-watching'));
  }, ms);
}

function topChips(cam, alerting) {
  fill($('[data-live-top]'),
    cam.status === 'online' ? h('span', { class: 'pc-chip is-night' }, h('span', { class: 'pc-dot pc-dot-pulse', 'aria-hidden': 'true' }), `LIVE · ${cam.fps} fps`) : deviceBadge('offline', 'No signal', { night: true }),
    alerting ? h('span', { dataset: { alertChip: '' } }, threatBadge(alerting.level, { solid: true })) : null,
    h('span', { class: 'pc-chip is-night pc-chip-right pc-num', 'data-live-clock': '', text: clock.time() }));
}

function recent(cam) {
  const list = store.get('incidents').filter((i) => i.cameraId === cam.id).sort((a, b) => Date.parse(b.detectedAt) - Date.parse(a.detectedAt)).slice(0, 5);
  fill($('[data-recent]'), list.length ? list.map((i) => h('li', {},
    h('div', { class: 'd-flex flex-column gap-1 flex-grow-1 pc-small' },
      h('a', { href: url('incident', { id: i.id }), class: 'pc-strong', text: i.title }),
      h('span', { class: 'pc-muted pc-num', text: `${i.id} · ${clock.isToday(i.detectedAt) ? clock.time(i.detectedAt) : clock.date(i.detectedAt)}` })),
    threatBadge(i.level))) : h('li', { class: 'pc-muted pc-small', text: 'No alerts for this camera.' }));
}

boot(() => {
  const cams = store.get('cameras');
  const cam = store.camera(param('id')) || cams.find((c) => c.status === 'online') || cams[0];
  if (!cam) {
    fill($('.pc-live-layout'), h('div', { class: 'pc-night-card pc-live-empty' }, h('p', { text: 'No cameras yet.' })));
    return;
  }
  document.title = `${cam.name} · Live view · Perceptra`;
  $('[data-crumb]').textContent = cam.name;
  $('[data-cam-title]').textContent = cam.name;
  const select = $('[data-cam-select]');
  fill(select, cams.map((c) => h('option', { value: c.id, selected: c.id === cam.id, text: `${c.name}${c.status === 'online' ? '' : ' (offline)'}` })));
  select.addEventListener('change', () => { location.href = url('live_view', { id: select.value }); });

  const alerting = () => store.get('incidents').find((i) => i.cameraId === cam.id && i.status === 'new' && ['critical', 'high'].includes(i.level));
  const canvas = $('[data-live-canvas]');
  live = new LiveCanvas(canvas, { preset: cam.status === 'online' ? cam.scene : 'offline', zones: cam.zones, fps: 8 }).start();
  topChips(cam, alerting());
  recent(cam);
  $$('[data-layer]').forEach((sw) => sw.addEventListener('change', () => live.setLayer(sw.dataset.layer, sw.checked)));

  $('[data-still-text]').textContent = store.fastTimers() ? 'Live view pauses after 15 seconds in fast-timer mode.' : 'Live view pauses after 15 minutes to save bandwidth.';
  $('[data-keep-watching]').addEventListener('click', () => {
    dialog.close($('#still-watching'));
    $('[data-stage]').classList.remove('is-paused');
    $('[data-paused-chip]')?.remove();
    live.resume();
    startWatchTimer();
  });
  $('[data-stop-watching]').addEventListener('click', () => { location.href = url('camera_wall'); });
  startWatchTimer();

  setInterval(() => { const c = $('[data-live-clock]'); if (c) c.textContent = clock.time(); }, 1000);
  store.subscribe('incidents', () => { topChips(store.camera(cam.id), alerting()); recent(cam); });
  store.subscribe('cameras', () => {
    const now = store.camera(cam.id);
    live.preset = now.status === 'online' ? now.scene : 'offline';
    topChips(now, alerting());
  });
  window.addEventListener('pagehide', () => live.stop());
});
