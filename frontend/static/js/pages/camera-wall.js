/**
 * Camera wall (Spec 12.4, Figure 23): dark grid, snapshot every 30 s,
 * red border on alerting cameras, click opens live view.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import { url } from '../core/urls.js';
import { can } from '../core/permissions.js';
import { h, $, fill } from '../core/dom.js';
import { threatBadge, deviceBadge, emptyState, LEVEL_RANK } from '../core/ui.js';
import { drawScene } from '../components/scene.js';
import { bindSeg } from '../components/controls.js';

let phase = 0;
let refreshedAt = clock.now();

function lastAlert(camId) {
  return store.get('incidents').filter((i) => i.cameraId === camId).sort((a, b) => Date.parse(b.detectedAt) - Date.parse(a.detectedAt))[0];
}

function alertingLevel(camId) {
  const open = store.get('incidents').filter((i) => i.cameraId === camId && i.status === 'new' && ['critical', 'high'].includes(i.level));
  return open.sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level])[0]?.level || null;
}

function tile(cam) {
  const online = cam.status === 'online';
  const level = alertingLevel(cam.id);
  const last = lastAlert(cam.id);
  const site = store.site(cam.siteId);
  const canvas = h('canvas', { width: 640, height: 360, 'aria-hidden': 'true', dataset: { cam: cam.id } });
  drawScene(canvas, { preset: online ? cam.scene : 'offline', zones: cam.zones, phase, offlineText: '' });
  const media = h('div', { class: 'pc-tile-media' }, canvas,
    h('div', { class: 'pc-tile-chips' },
      deviceBadge(cam.status, online ? (cam.source === 'webcam' ? `Webcam · ${cam.fps} fps` : `${cam.fps} fps`) : 'Offline', { night: true }),
      level ? threatBadge(level, { solid: true }) : null),
    online ? null : h('div', { class: 'pc-tile-offline', text: 'No signal' }));
  const body = h('div', { class: 'pc-tile-body' },
    h('span', { class: 'pc-tile-name', text: cam.name }),
    h('span', { class: 'pc-tile-meta', text: `${site?.name || ''}${last ? ` · Last alert ${clock.isToday(last.detectedAt) ? clock.hm(last.detectedAt) : clock.date(last.detectedAt)}` : ''}` }));
  const cls = ['pc-tile', level && 'is-alerting', !online && 'is-offline'];
  const label = `${cam.name}, ${online ? 'online' : 'offline'}${level ? `, ${level} alert` : ''}`;
  return can('live.view')
    ? h('a', { class: cls, href: url('live_view', { id: cam.id }), 'aria-label': label, dataset: { id: cam.id } }, media, body)
    : h('div', { class: cls, 'aria-label': label, dataset: { id: cam.id } }, media, body);
}

function render() {
  const cams = store.get('cameras');
  const host = $('[data-wall]');
  if (!cams.length) {
    fill(host, emptyState('camera-video', 'No cameras yet', 'Add a camera to see it here.', can('site.manage') ? h('a', { class: 'btn-pc', href: url('site_list'), text: 'Add a camera' }) : null));
    return;
  }
  fill(host, cams.map(tile));
  const online = cams.filter((c) => c.status === 'online').length;
  $('[data-wall-summary]').textContent = `${online} of ${cams.length} online · updated ${clock.time(refreshedAt)}`;
}

/** Snapshot refresh every 30 s (Spec 12.4). */
function refreshSnapshots() {
  phase += 2.4;
  refreshedAt = clock.now();
  render();
}

boot(() => {
  const wall = $('[data-wall]');
  const seg = bindSeg($('[data-grid-size]'), (cols) => wall.style.setProperty('--cols', cols));
  seg.set('3');
  wall.style.setProperty('--cols', '3');
  render();
  store.subscribe(['cameras', 'incidents', 'sites'], render);
  setInterval(refreshSnapshots, 30000);
});
