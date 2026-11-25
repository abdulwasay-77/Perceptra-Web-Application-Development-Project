/**
 * Add camera (FR-ST-07/08/19/21; BR-07, BR-29): source, brand presets,
 * live stream-address preview, plan limits.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as actions from '../core/actions.js';
import { url, param } from '../core/urls.js';
import { $, $$, wait } from '../core/dom.js';
import { attach, busy } from '../core/validate.js';
import { toast } from '../core/toast.js';
import { UX_COPY } from '../mock/data.js';
import { streamUrl } from '../components/stream-url.js';

boot(() => {
  const siteId = param('site') || store.session().siteId || store.get('sites')[0]?.id;
  const site = store.site(siteId);
  const link = $('[data-site-link]');
  link.textContent = site?.name || 'Site';
  link.href = url('site', { id: siteId });
  $('[data-cancel]').href = url('site', { id: siteId });
  const form = $('[data-camera-form]');
  if (param('host')) form.host.value = param('host');
  if (param('brand')) form.brand.value = param('brand');
  if (param('name')) form.name.value = param('name');

  const source = () => form.source.value;
  const preview = () => { $('[data-rtsp-preview]').textContent = streamUrl(Object.fromEntries(new FormData(form))); };
  const limitCheck = () => {
    const webcam = source() === 'webcam';
    const msg = actions.atLimit('cameras') ? (store.plan().id === 'starter' ? UX_COPY.planLimitReached : `Your ${store.plan().name} plan allows ${store.plan().cameras} cameras. Upgrade to add more, or disable a camera first.`)
      : webcam && actions.atLimit('webcams') ? `Your plan allows ${store.plan().webcams} browser webcam${store.plan().webcams === 1 ? '' : 's'}. Upgrade to add more.` : '';
    $('[data-limit]').hidden = !msg;
    $('[data-limit-text]').textContent = msg;
    form.querySelector('[type="submit"]').disabled = Boolean(msg);
  };
  const toggle = () => {
    const webcam = source() === 'webcam';
    $('[data-cctv-fields]').hidden = webcam;
    $('[data-webcam-note]').hidden = !webcam;
    $$('[data-cctv-fields] input, [data-cctv-fields] select').forEach((el) => { el.disabled = webcam; });
    limitCheck();
  };
  form.addEventListener('input', preview);
  form.addEventListener('change', () => { preview(); toggle(); });
  if (!site) toast({ level: 'info', title: 'Create a site first' });
  toggle();
  preview();

  attach(form, {
    onSubmit: async () => {
      const fd = Object.fromEntries(new FormData(form));
      await busy(form.querySelector('[type="submit"]'), () => wait(600));
      const id = `cam-${Date.now()}`;
      const webcam = fd.source === 'webcam';
      store.update('cameras', (list) => [...list, {
        id, name: fd.name.trim(), siteId, source: webcam ? 'webcam' : (fd.type || 'rtsp'), brand: webcam ? 'webcam' : fd.brand, host: fd.host || '', port: Number(fd.port) || null,
        channel: Number(fd.channel) || null, stream: fd.stream || null, status: webcam ? 'offline' : 'online', fps: webcam ? 0 : 10, resolution: '1280×720',
        scene: webcam ? 'webcam' : 'entrance', lastFrame: null, uptime: 100, zones: [], detectors: store.get('cameras')[0]?.detectors || {}
      }]);
      store.update('discovered', (list) => list.map((d) => (d.ip === fd.host ? { ...d, added: true } : d)));
      actions.audit('camera.created', fd.name);
      toast({ level: 'success', title: 'Camera saved', body: webcam ? 'Open the webcam page to start sending.' : 'Next: draw zones.' });
      store.flush();
      location.href = webcam ? url('webcam', { id }) : url('camera', { id, tab: 'zones' });
    }
  });
});
