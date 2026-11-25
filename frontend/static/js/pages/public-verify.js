/**
 * Verify (Spec 12.4; FR-IN-13): hash a file in the browser and look it up.
 */
import { boot } from '../layouts/bare-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import { h, $, fill, icon } from '../core/dom.js';
import { hashFile } from '../components/sha256.js';
import { SAMPLE_FILE, UX_COPY } from '../mock/data.js';

const hooks = { onResult: null, onDragState: null };
export function setVerifyHooks(next) { Object.assign(hooks, next); }

function match(hex) {
  if (hex === SAMPLE_FILE.sha256) return { incident: store.incident(SAMPLE_FILE.incidentId) || store.get('incidents')[0], file: 'Snapshot' };
  const inc = store.get('incidents').find((i) => i.clip?.sha256 === hex || i.snapshots?.some((s) => s.sha256 === hex));
  return inc ? { incident: inc, file: inc.clip?.sha256 === hex ? 'Clip' : 'Snapshot' } : null;
}

async function check(file) {
  const bar = $('[data-hash-progress]');
  const result = $('[data-verify-result]');
  fill(result);
  bar.hidden = false;
  const set = (f) => { bar.style.setProperty('--pc-value', String(f)); bar.setAttribute('aria-valuenow', String(Math.round(f * 100))); };
  set(0);
  let hex;
  try { hex = await hashFile(file, set); } catch (err) {
    fill(result, h('div', { class: 'pc-notice', dataset: { tone: 'danger' } }, icon('exclamation-octagon'), h('span', { text: err.message })));
    return;
  }
  bar.hidden = true;
  const m = match(hex);
  const card = m
    ? h('div', { class: 'pc-card pc-verify-card', dataset: { result: 'match' } },
      h('div', { class: 'pc-verify-head' }, h('span', { class: 'pc-verify-icon is-ok', dataset: { checkIcon: '' } }, icon('check-lg')), h('div', {}, h('h2', { class: 'pc-section-title', text: 'Match' }), h('p', { class: 'pc-small pc-secondary', text: 'This file is original Perceptra evidence.' }))),
      h('dl', { class: 'pc-kv mt-3' }, h('dt', { text: 'File' }), h('dd', { text: `${file.name} (${m.file})` }), h('dt', { text: 'Incident' }), h('dd', { text: `${m.incident.id} · ${m.incident.title}` }), h('dt', { text: 'Captured' }), h('dd', { text: clock.dateTime(m.incident.detectedAt) }), h('dt', { text: 'SHA-256' }), h('dd', { class: 'pc-mono pc-hash', text: hex })))
    : h('div', { class: 'pc-card pc-verify-card', dataset: { result: 'nomatch' } },
      h('div', { class: 'pc-verify-head' }, h('span', { class: 'pc-verify-icon is-bad' }, icon('x-lg')), h('div', {}, h('h2', { class: 'pc-section-title', text: 'No match' }), h('p', { class: 'pc-small pc-secondary', text: UX_COPY.verificationFailed }))),
      h('dl', { class: 'pc-kv mt-3' }, h('dt', { text: 'SHA-256' }), h('dd', { class: 'pc-mono pc-hash', text: hex })));
  fill(result, card);
  hooks.onResult?.(card, Boolean(m));
}

boot(() => {
  const drop = $('[data-drop]');
  const input = $('[data-file]');
  input.addEventListener('change', () => { if (input.files[0]) check(input.files[0]); });
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); hooks.onDragState?.(drop, true); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('is-over'); hooks.onDragState?.(drop, false); }));
  drop.addEventListener('drop', (e) => { const f = e.dataTransfer?.files?.[0]; if (f) check(f); });
}, { label: 'Verify evidence' });
