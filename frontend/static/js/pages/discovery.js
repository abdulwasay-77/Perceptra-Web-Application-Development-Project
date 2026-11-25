/**
 * ONVIF discovery (FR-ST-06): scan, then Add pre-fills the camera form.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import { url, param } from '../core/urls.js';
import { h, $, fill, icon, wait } from '../core/dom.js';
import { busy } from '../core/validate.js';

const hooks = { onScanStart: null, onScanEnd: null, onFound: null };
export function setDiscoveryHooks(next) { Object.assign(hooks, next); }

boot(() => {
  const siteId = param('site') || store.session().siteId || store.get('sites')[0]?.id;
  const site = store.site(siteId);
  const link = $('[data-site-link]');
  link.textContent = site?.name || 'Site';
  link.href = url('site', { id: siteId });

  $('[data-scan]').addEventListener('click', async (e) => {
    const radar = $('[data-radar]');
    const status = $('[data-scan-status]');
    const list = store.get('discovered');
    radar.classList.add('is-scanning');
    hooks.onScanStart?.(radar);
    $('[data-found-card]').hidden = true;
    status.textContent = 'Scanning…';
    await busy(e.currentTarget, async () => {
      for (let i = 1; i <= list.length; i += 1) {
        await wait(800);
        status.textContent = `Scanning… ${i} of ${list.length} found`;
      }
    });
    radar.classList.remove('is-scanning');
    hooks.onScanEnd?.(radar);
    status.textContent = `${list.length} cameras found.`;
    $('[data-found-card]').hidden = false;
    const items = list.map((d) => h('li', {},
      h('span', { class: 'pc-icon-square is-tint' }, icon('camera-video')),
      h('div', { class: 'flex-grow-1' }, h('strong', { class: 'd-block', text: `${d.manufacturer} ${d.model}` }), h('span', { class: 'pc-small pc-muted pc-mono', text: d.ip })),
      d.added ? h('span', { class: 'pc-status', dataset: { status: 'resolved' } }, icon('check2'), 'Added')
        : h('a', { class: 'btn-pc pc-btn-sm', href: url('camera_new', { site: siteId, host: d.ip, brand: d.brand, name: `${d.manufacturer} ${d.ip.split('.').pop()}` }) }, icon('plus-lg'), 'Add')));
    fill($('[data-found]'), items);
    hooks.onFound?.(items);
  });
});
