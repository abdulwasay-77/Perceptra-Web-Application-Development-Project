/**
 * Webcam page (FR-ST-20, Spec 6.11): permission, preview, "Sending · 8 fps", stop.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import { url, param } from '../core/urls.js';
import { h, $, fill } from '../core/dom.js';
import { Webcam } from '../components/webcam.js';
import { cameraStatus } from '../mock/realtime.js';
import { toast } from '../core/toast.js';
import { UX_COPY } from '../mock/data.js';

const hooks = { onStart: null, onStop: null };
export function setWebcamHooks(next) { Object.assign(hooks, next); }

boot(() => {
  const cams = store.get('cameras').filter((c) => c.source === 'webcam');
  const select = $('[data-wc-camera]');
  const start = $('[data-start]');
  const stop = $('[data-stop]');
  const error = (msg) => { $('[data-wc-error]').hidden = !msg; $('[data-wc-error-text]').textContent = msg || ''; };
  if (!cams.length) {
    fill(select, h('option', { text: 'No browser camera yet' }));
    select.disabled = true;
    start.disabled = true;
    error('Add a camera with the source “This device’s webcam” first.');
    $('[data-wc-error]').append(h('a', { class: 'btn-pc pc-btn-sm ms-auto', href: url('camera_new'), text: 'Add camera' }));
    return;
  }
  fill(select, cams.map((c) => h('option', { value: c.id, selected: c.id === param('id'), text: c.name })));
  if (!Webcam.secure()) error(UX_COPY.webcamNeedsHttps);

  const video = $('[data-video]');
  const cam = new Webcam(video, {
    fps: 8,
    onStatus: ({ state, fps }) => {
      const sending = state === 'sending';
      $('[data-send-status]').hidden = !sending;
      $('[data-send-text]').textContent = `Sending · ${Math.max(1, Math.round(fps || 8))} fps`;
      $('[data-idle]').hidden = sending;
      start.hidden = sending;
      stop.hidden = !sending;
    }
  });

  start.addEventListener('click', async () => {
    error('');
    try {
      await cam.start($('[data-facing]').value);
      cameraStatus(select.value, 'online');
      hooks.onStart?.($('[data-stage]'));
      toast({ level: 'success', title: 'Webcam connected', body: 'Keep this tab open.' });
    } catch (err) {
      error(err?.name === 'NotAllowedError' ? UX_COPY.webcamPermissionDenied : !Webcam.supported() ? 'This browser can’t open a camera.' : 'No camera was found on this device.');
    }
  });
  stop.addEventListener('click', () => {
    hooks.onStop?.($('[data-stage]'));
    cam.stop();
    store.update('cameras', (list) => list.map((c) => (c.id === select.value ? { ...c, status: 'offline', fps: 0 } : c)));
  });
  $('[data-facing]').addEventListener('change', () => { if (cam.stream) cam.start($('[data-facing]').value); });
  window.addEventListener('pagehide', () => cam.stop());
});
