/**
 * Camera detail (Spec 12.4, Figure 24): connection + Test connection, zones,
 * detectors, 24-hour health.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import { url, param } from '../core/urls.js';
import { can } from '../core/permissions.js';
import { h, $, fill, icon, wait } from '../core/dom.js';
import { deviceBadge, emptyState } from '../core/ui.js';
import { busy } from '../core/validate.js';
import { toast } from '../core/toast.js';
import { drawScene } from '../components/scene.js';
import { bindTabs } from '../components/controls.js';
import { ZoneEditor } from '../components/zone-editor.js';
import { streamUrl } from '../components/stream-url.js';
import { UX_COPY } from '../mock/data.js';

let camId = null;
const cam = () => store.camera(camId);
const DETECTORS = { weapon: 'Weapon', fight: 'Fight', hands_up: 'Hands up', robbery: 'Robbery', intrusion: 'Intrusion', loitering: 'Loitering', tamper: 'Tamper', person_down: 'Person down' };
const hooks = { onTestResult: null, zoneHooks: {} };
export function setCameraHooks(next) { Object.assign(hooks, next); }

function head() {
  const c = cam();
  const site = store.site(c.siteId);
  document.title = `${c.name} · Perceptra`;
  $('[data-crumb]').textContent = c.name;
  $('[data-cam-name]').textContent = c.name;
  const link = $('[data-site-link]');
  link.textContent = site?.name || 'Site';
  link.href = url('site', { id: c.siteId });
  fill($('[data-cam-meta]'), deviceBadge(c.status, c.status === 'online' ? `Online · ${c.fps} fps` : null), h('span', { class: 'pc-muted pc-small', text: c.source === 'webcam' ? 'Browser webcam' : `${c.resolution} · ${c.brand}` }));
  const live = $('[data-live]');
  live.href = url('live_view', { id: c.id });
  live.hidden = !can('live.view');
}

function connection() {
  const c = cam();
  const box = $('[data-conn-fields]');
  if (c.source === 'webcam') {
    fill(box, h('p', { class: 'pc-secondary mb-3', text: 'This camera is a browser webcam. Open the webcam page on the device to send video.' }),
      h('a', { class: 'btn-pc', href: url('webcam', { id: c.id }) }, icon('webcam'), 'Open webcam page'));
    $('[data-conn-actions]').hidden = true;
  } else {
    const field = (id, label, input) => h('div', { class: 'pc-field' }, h('label', { class: 'pc-label', for: id, text: label }), input);
    fill(box,
      field('c-name', 'Name', h('input', { class: 'pc-input', id: 'c-name', name: 'name', value: c.name, required: true })),
      field('c-host', 'Camera IP', h('input', { class: 'pc-input', id: 'c-host', name: 'host', value: c.host, required: true })),
      field('c-user', 'Username', h('input', { class: 'pc-input', id: 'c-user', name: 'user', value: 'admin', autocomplete: 'off' })),
      h('div', { class: 'pc-field' }, h('span', { class: 'pc-label', text: 'Password' }),
        h('div', { class: 'pc-input-group' }, h('input', { class: 'pc-input', id: 'c-pass', name: 'password', type: 'password', disabled: true, placeholder: 'Password saved (hidden)', 'aria-label': 'Password' }),
          h('button', { class: 'btn-pc-tint', type: 'button', text: 'Change', onclick: (e) => { const p = $('#c-pass'); p.disabled = false; p.placeholder = 'New password'; p.focus(); e.currentTarget.hidden = true; } }))),
      h('p', { class: 'pc-label mb-1', text: 'Stream address' }),
      h('div', { class: 'pc-code-box' }, h('code', { text: streamUrl({ type: c.source, brand: c.brand, host: c.host, port: c.port, channel: c.channel, stream: c.stream, user: 'admin' }) })));
  }
  drawScene($('[data-test-canvas]'), { preset: c.status === 'online' ? c.scene : 'offline', zones: c.zones, phase: 3 });
}

function testResult(kind) {
  const box = $('[data-test-result]');
  const c = cam();
  let node;
  if (kind === 'ok') {
    drawScene($('[data-test-canvas]'), { preset: c.scene === 'offline' ? 'entrance' : c.scene, zones: c.zones, phase: Math.random() * 10 });
    node = h('div', { class: 'pc-notice', dataset: { tone: 'success' } }, icon('check-circle'), h('span', { text: `Connected · ${c.resolution} · ${c.fps || 15} fps` }));
  } else {
    node = h('div', { class: 'pc-notice', dataset: { tone: 'danger' } }, icon(kind === 'auth' ? 'key' : 'wifi-off'), h('span', { text: kind === 'auth' ? UX_COPY.cameraAuthFailed : UX_COPY.cameraUnreachable.replace('192.168.1.64', $('#c-host')?.value || c.host) }));
  }
  fill(box, node);
  hooks.onTestResult?.(node, kind);
}

function detectors() {
  const c = cam();
  fill($('[data-detectors]'), Object.entries(DETECTORS).map(([k, label]) => {
    const d = c.detectors?.[k] || { on: false, when: 'always', sensitivity: 0.6 };
    const out = h('output', { class: 'pc-num pc-small', for: `det-${k}-s`, text: d.sensitivity.toFixed(2) });
    const range = h('input', { class: 'pc-range', type: 'range', id: `det-${k}-s`, name: `${k}.sensitivity`, min: 0.3, max: 0.9, step: 0.05, value: d.sensitivity, 'aria-label': `${label} sensitivity` });
    range.addEventListener('input', () => { out.textContent = Number(range.value).toFixed(2); });
    return h('tr', {},
      h('td', { class: 'is-primary' }, h('strong', { text: label })),
      h('td', { 'data-label': 'On' }, h('input', { class: 'pc-switch', type: 'checkbox', role: 'switch', name: `${k}.on`, checked: d.on, 'aria-label': `${label} on` })),
      h('td', { 'data-label': 'Runs' }, h('select', { class: 'pc-select pc-select-sm', name: `${k}.when`, 'aria-label': `${label} runs` },
        [['always', 'Always'], ['armed', 'When armed'], ['disarmed', 'When disarmed']].map(([v, t]) => h('option', { value: v, selected: d.when === v, text: t })))),
      h('td', { 'data-label': 'Sensitivity' }, h('div', { class: 'pc-range-row' }, range, out)));
  }));
}

function health() {
  const c = cam();
  const segs = Array.from({ length: 48 }, (_, i) => {
    if (c.status === 'offline' && c.offlineSince && i >= 48 - Math.ceil((clock.nowMs() - Date.parse(c.offlineSince)) / 1800000)) return 'offline';
    if (c.id === 'cam-3' && (i === 46 || i === 31)) return 'reconnecting';
    if (c.id === 'cam-1' && i === 20) return 'reconnecting';
    return 'online';
  });
  fill($('[data-health-bar]'), segs.map((s) => h('span', { class: 'pc-health-seg', dataset: { state: s } })));
  const up = Math.round((segs.filter((s) => s === 'online').length / segs.length) * 1000) / 10;
  $('[data-uptime]').textContent = `${up}% online`;
  const events = [
    c.status === 'offline' ? { at: c.offlineSince, state: 'offline', text: 'No frames for 15 s' } : null,
    c.id === 'cam-3' ? { at: '2026-12-04T21:40:12+05:00', state: 'reconnecting', text: 'Stream dropped for 18 s' } : null,
    { at: '2026-12-04T09:00:00+05:00', state: 'online', text: 'Frames arriving' }
  ].filter(Boolean);
  fill($('[data-health-events]'), events.map((e) => h('li', {}, deviceBadge(e.state), h('span', { class: 'flex-grow-1 pc-small', text: e.text }), h('time', { class: 'pc-small pc-muted pc-num', text: clock.time(e.at) }))));
}

boot(({ main }) => {
  camId = param('id') || store.get('cameras')[0]?.id;
  if (!cam()) { fill(main, h('section', { class: 'pc-card' }, emptyState('camera-video', 'Camera not found', '', h('a', { class: 'btn-pc', href: url('site_list'), text: 'Sites' })))); return; }
  head(); connection(); detectors(); health();
  let zonesBuilt = false;
  bindTabs($('[data-cam-tabs]'), {
    initial: param('tab') || 'connection',
    onChange: (tab) => {
      if (tab === 'zones' && !zonesBuilt) {
        zonesBuilt = true;
        // eslint-disable-next-line no-new
        new ZoneEditor($('[data-zone-editor]'), {
          camera: cam(),
          hooks: hooks.zoneHooks,
          onSave: async (zones, btn) => {
            await busy(btn, () => wait(500));
            store.update('cameras', (list) => list.map((c) => (c.id === camId ? { ...c, zones } : c)));
            actions.audit('camera.zones_updated', cam().name);
            toast({ level: 'success', title: 'Zones saved', body: `${zones.length} zone${zones.length === 1 ? '' : 's'} sent to the agent.` });
            hooks.zoneHooks.onSaved?.($('.pc-zone-canvas'));
          }
        });
      }
    }
  });

  $('[data-test]')?.addEventListener('click', async (e) => {
    fill($('[data-test-result]'), h('p', { class: 'pc-small', text: 'Asking the agent for a snapshot…' }));
    await busy(e.currentTarget, () => wait(1200));
    const host = $('#c-host')?.value || '';
    const user = $('#c-user')?.value || '';
    testResult(host.endsWith('.64') || cam().status === 'offline' ? 'unreachable' : user && user !== 'admin' ? 'auth' : 'ok');
  });
  $('[data-conn-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#c-name')?.value.trim();
    if (!name) return;
    await busy(e.submitter, () => wait(500));
    store.update('cameras', (list) => list.map((c) => (c.id === camId ? { ...c, name, host: $('#c-host').value.trim() } : c)));
    actions.audit('camera.updated', name);
    toast({ level: 'success', title: 'Camera saved' });
    head();
  });
  $('[data-det-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const next = {};
    Object.keys(DETECTORS).forEach((k) => { next[k] = { on: fd.get(`${k}.on`) === 'on', when: fd.get(`${k}.when`), sensitivity: Number(fd.get(`${k}.sensitivity`)) }; });
    await busy(e.submitter, () => wait(500));
    store.update('cameras', (list) => list.map((c) => (c.id === camId ? { ...c, detectors: next } : c)));
    actions.audit('camera.detectors_updated', cam().name);
    toast({ level: 'success', title: 'Detectors saved' });
  });
});
