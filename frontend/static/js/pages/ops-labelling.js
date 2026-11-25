/**
 * Labelling queue (staff; FR-ML, BR-24): clip, label buttons (keys 1–6), note, export.
 */
import { boot } from '../layouts/ops-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import { h, $, fill, icon, wait } from '../core/dom.js';
import { emptyState } from '../core/ui.js';
import { toast } from '../core/toast.js';
import { busy } from '../core/validate.js';
import { ClipPlayer } from '../components/clip-player.js';
import { LABELS } from '../mock/data.js';

let player = null;
const hooks = { onLabel: null, onNext: null };
export function setLabellingHooks(next) { Object.assign(hooks, next); }

const queue = () => store.get('ops').queue;
const current = () => queue().find((c) => !c.label);

function progress() {
  const q = queue();
  const done = q.filter((c) => c.label).length;
  const bar = $('[data-queue-progress]');
  bar.style.setProperty('--pc-value', String(q.length ? done / q.length : 0));
  bar.setAttribute('aria-valuenow', String(done));
  bar.setAttribute('aria-valuemax', String(q.length));
  $('[data-queue-text]').textContent = `${done} of ${q.length} labelled · opted-in organisations only`;
}

function render() {
  progress();
  const c = current();
  $('[data-label-ui]').hidden = !c;
  $('[data-queue-empty]').hidden = Boolean(c);
  if (!c) { fill($('[data-queue-empty]'), emptyState('check2-all', 'Queue is empty', 'Every clip has a label.')); player?.destroy(); return; }
  $('[data-clip-title]').textContent = `${c.org} · ${c.camera}`;
  $('[data-predicted]').textContent = `Model said: ${c.predicted} (${c.confidence}%) · ${clock.dateTime(c.at)}`;
  player?.destroy();
  player = new ClipPlayer($('[data-clip-host]'), { preset: c.scene, start: new Date(Date.parse(c.at) - 5000).toISOString(), duration: 10, markers: [{ t: 5, level: 'medium', label: `Predicted ${c.predicted}` }], caption: c.camera });
  hooks.onNext?.($('[data-clip-host]'));
}

function label(name, btn) {
  const c = current();
  if (!c) return;
  hooks.onLabel?.(btn);
  store.update('ops', (o) => ({ ...o, queue: o.queue.map((x) => (x.id === c.id ? { ...x, label: name, note: $('[data-note]').value } : x)) }));
  $('[data-note]').value = '';
  toast({ level: 'success', title: `Labelled ${name.replace('_', ' ')}`, duration: 2500 });
  render();
}

boot(() => {
  fill($('[data-labels]'), LABELS.map((l, i) => h('button', { class: 'btn-pc-tint pc-label-btn', type: 'button', dataset: { label: l }, onclick: (e) => label(l, e.currentTarget) },
    h('span', { class: 'pc-kbd', text: String(i + 1) }), l.replace('_', ' '))));
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select') || document.querySelector('dialog[open]')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= LABELS.length) { e.preventDefault(); label(LABELS[n - 1], $(`[data-label="${LABELS[n - 1]}"]`)); }
  });
  $('[data-export]').addEventListener('click', async (e) => {
    await busy(e.currentTarget, () => wait(900));
    toast({ level: 'success', title: 'Export started', body: `${queue().filter((c) => c.label).length} labelled clips with a manifest.` });
  });
  render();
});
