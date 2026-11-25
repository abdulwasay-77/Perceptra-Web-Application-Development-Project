/**
 * One-tap acknowledge from an alert email (Spec 12.7; FR-AL-07): signed link,
 * 24 hours, single use; acknowledges only on POST (the button).
 */
import { boot } from '../layouts/bare-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import { url, param } from '../core/urls.js';
import { $, $$, wait } from '../core/dom.js';
import { busy } from '../core/validate.js';
import { drawScene } from '../components/scene.js';
import { LEVEL_GLYPH, LEVEL_LABEL } from '../core/ui.js';

const hooks = { onDone: null };
export function setAckHooks(next) { Object.assign(hooks, next); }

function show(state) {
  $$('[data-state]').forEach((el) => { el.hidden = el.dataset.state !== state; });
  return $(`[data-state="${state}"]`);
}

boot(() => {
  const id = param('incident') || store.topAlert()?.id || 'INC-0042';
  const inc = store.incident(id);
  if (param('state') === 'expired' || !inc) { show('expired'); return; }
  const cam = store.camera(inc.cameraId);
  const levelEl = $('[data-ack-level]');
  levelEl.dataset.level = inc.level;
  levelEl.replaceChildren(Object.assign(document.createElement('span'), { textContent: LEVEL_GLYPH[inc.level] }), LEVEL_LABEL[inc.level]);
  levelEl.firstChild.setAttribute('aria-hidden', 'true');
  $('[data-ack-title]').textContent = inc.title;
  $('[data-ack-meta]').textContent = `${store.site(inc.siteId)?.name} · ${cam?.name} · ${clock.time(inc.detectedAt)}`;
  drawScene($('[data-ack-snap]'), { preset: inc.scene, zones: cam?.zones || [], phase: 9, caption: `${cam?.name} · ${clock.time(inc.detectedAt)}` });
  $('[data-ack-open]').href = url('incident', { id });
  if (inc.status !== 'new') {
    show('used');
    $('[data-used-text]').textContent = `${inc.id} was already ${inc.status === 'acknowledged' ? `acknowledged${inc.ackBy ? ` by ${inc.ackBy}` : ''}` : inc.status.replace('_', ' ')}.`;
    return;
  }
  show('confirm');
  $('[data-ack-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    await busy(e.submitter, () => wait(500));
    actions.acknowledge(id);
    const panel = show('done');
    hooks.onDone?.(panel);
  });
}, { label: 'Alert' });
