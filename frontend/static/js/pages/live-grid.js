/**
 * Live grid (FR-LV-08): 2×2 or 3×3 live views within the plan's stream limit.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as actions from '../core/actions.js';
import { url } from '../core/urls.js';
import { h, $, $$, fill, icon } from '../core/dom.js';
import { deviceBadge } from '../core/ui.js';
import { LiveCanvas } from '../components/live-canvas.js';
import { bindSeg } from '../components/controls.js';

const players = new Map();
let selected = [];

function limit() { return actions.limits().streams.max; }

function renderPicker() {
  const cams = store.get('cameras');
  const max = limit();
  fill($('[data-picker]'), cams.map((c) => {
    const input = h('input', { type: 'checkbox', value: c.id, checked: selected.includes(c.id), disabled: c.status !== 'online' && !selected.includes(c.id) });
    input.addEventListener('change', () => {
      if (input.checked) selected.push(c.id); else selected = selected.filter((x) => x !== c.id);
      renderGrid();
    });
    return h('label', { class: 'pc-pick' }, input, c.name, c.status === 'online' ? null : h('span', { class: 'pc-muted', text: '(offline)' }));
  }));
  $('[data-grid-limit]').textContent = `Your plan allows ${max} live streams at a time.`;
}

function renderGrid() {
  const host = $('[data-live-grid]');
  const max = limit();
  players.forEach((p) => p.stop());
  players.clear();
  const tiles = selected.map((id, i) => {
    const cam = store.camera(id);
    if (!cam) return null;
    if (i >= max) {
      return h('div', { class: 'pc-tile' }, h('div', { class: 'pc-limit-tile' }, icon('exclamation-diamond'),
        h('strong', { text: cam.name }),
        h('span', { class: 'pc-small', text: `Your plan allows ${max} live streams at a time. Close another stream or upgrade.` })));
    }
    const canvas = h('canvas', { width: 640, height: 360, role: 'img', 'aria-label': `${cam.name} live stream (simulated)` });
    const player = new LiveCanvas(canvas, { preset: cam.scene, zones: cam.zones, fps: 6 }).start();
    players.set(id, player);
    return h('div', { class: 'pc-tile', dataset: { id } },
      h('div', { class: 'pc-tile-media' }, canvas, h('div', { class: 'pc-tile-chips' }, deviceBadge('online', `LIVE · ${cam.fps} fps`, { night: true }))),
      h('div', { class: 'pc-tile-body d-flex flex-row justify-content-between align-items-center' },
        h('span', { class: 'pc-tile-name', text: cam.name }),
        h('a', { class: 'pc-link pc-link-night', href: url('live_view', { id }), text: 'Open' })));
  });
  fill(host, tiles.length ? tiles : h('p', { class: 'pc-muted', text: 'Choose cameras above.' }));
  $$('[data-picker] input').forEach((inp) => {
    const cam = store.camera(inp.value);
    inp.disabled = cam.status !== 'online' && !inp.checked;
  });
}

boot(() => {
  const grid = $('[data-live-grid]');
  bindSeg($('[data-grid-size]'), (cols) => grid.style.setProperty('--cols', cols));
  grid.style.setProperty('--cols', '2');
  selected = store.get('cameras').filter((c) => c.status === 'online').slice(0, Math.min(4, limit())).map((c) => c.id);
  renderPicker();
  renderGrid();
  window.addEventListener('pagehide', () => players.forEach((p) => p.stop()));
});
