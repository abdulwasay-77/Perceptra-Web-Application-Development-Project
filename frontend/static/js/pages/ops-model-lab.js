/**
 * Model Lab (staff; FR-ML-01..10, BR-25, Figure 25): versions per kind,
 * upload with real SHA-256, model card, shadow comparison, activate and roll back.
 */
import { boot } from '../layouts/ops-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as dialog from '../core/dialog.js';
import { h, $, fill, icon, wait } from '../core/dom.js';
import { pill, shortHash } from '../core/ui.js';
import { attach, busy } from '../core/validate.js';
import { toast } from '../core/toast.js';
import { bindTabs } from '../components/controls.js';
import { chart, palette } from '../components/charts.js';
import { hashFile } from '../components/sha256.js';

let kind = 'action';
let uploadHash = null;
const hooks = { onMatrix: null };
export function setLabHooks(next) { Object.assign(hooks, next); }

function setModels(fn) {
  store.update('ops', (o) => ({ ...o, models: { ...o.models, [kind]: fn(o.models[kind]) } }));
}

function versions() {
  const list = store.get('ops').models[kind];
  fill($('[data-versions]'), list.map((m) => h('tr', {},
    h('td', {}, h('button', { class: 'pc-link pc-mono', type: 'button', text: m.version, onclick: (e) => card(m, e.currentTarget) })),
    h('td', { text: m.arch }),
    h('td', {}, pill(m.status, { active: 'Active', shadow: 'Shadow', retired: 'Retired' }[m.status], { active: 'check2-circle', shadow: 'eye', retired: 'archive' }[m.status])),
    h('td', { class: 'is-num', text: m.f1.toFixed(2) }),
    h('td', { class: 'is-num', text: m.fpd.toFixed(2) }),
    h('td', { class: 'is-num', text: String(m.latency) }),
    h('td', { class: 'text-end' }, h('div', { class: 'd-inline-flex gap-2' },
      m.status === 'shadow' ? h('button', { class: 'btn-pc pc-btn-sm', type: 'button', text: 'Activate', onclick: () => activate(m) }) : null,
      m.status === 'retired' ? h('button', { class: 'btn-pc-tint pc-btn-sm', type: 'button', text: 'Roll back', onclick: () => activate(m, true) }) : null,
      m.status === 'retired' ? h('button', { class: 'btn-pc-tint pc-btn-sm', type: 'button', text: 'Shadow', onclick: () => { setModels((l) => l.map((x) => (x.version === m.version ? { ...x, status: 'shadow' } : x))); toast({ level: 'success', title: `${m.version} now in shadow` }); } }) : null)))));
}

async function activate(m, rollback = false) {
  const ok = await dialog.confirm({ title: `${rollback ? 'Roll back to' : 'Activate'} ${m.version}?`, text: 'Agents download it within 20 seconds. The current active version is retired.', confirmLabel: rollback ? 'Roll back' : 'Activate' });
  if (!ok) return;
  setModels((l) => l.map((x) => (x.version === m.version ? { ...x, status: 'active' } : x.status === 'active' ? { ...x, status: 'retired' } : x)));
  toast({ level: 'success', title: `${m.version} is active`, body: 'Change recorded in the audit log.' });
}

function card(m, opener) {
  fill($('[data-card]'), [['Version', m.version], ['Kind', kind], ['Architecture', m.arch], ['Status', m.status], ['Macro F1', m.f1.toFixed(2)], ['Precision · Recall', `${m.precision.toFixed(2)} · ${m.recall.toFixed(2)}`],
    ['False alarms / camera-day', m.fpd.toFixed(2)], ['CPU latency', `${m.latency} ms`], ['Uploaded', clock.dateTime(m.uploaded)], ['SHA-256', m.sha256]].flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { class: k === 'SHA-256' ? 'pc-mono pc-hash' : '', text: v })]));
  $('#card-title').textContent = `Model card · ${m.version}`;
  dialog.open($('#card-dialog'), opener);
}

function shadow() {
  const host = $('[data-shadow]');
  const sh = store.get('ops').shadow;
  const hasShadow = store.get('ops').models[kind].some((m) => m.status === 'shadow');
  if (!hasShadow) { fill(host, h('div', { class: 'pc-card' }, h('p', { class: 'pc-muted mb-0', text: 'No shadow version for this kind.' }))); return; }
  const max = Math.max(...sh.matrix.flat());
  const cams = store.get('cameras');
  fill(host, h('div', { class: 'row g-4' },
    h('div', { class: 'col-12 col-xl-4' }, h('section', { class: 'pc-card h-100', 'aria-labelledby': 'agree-title' },
      h('h2', { class: 'pc-underline mb-3', id: 'agree-title', text: `Shadow ${sh.version}` }),
      h('span', { class: 'pc-display-num', text: `${sh.agreement}%` }), h('p', { class: 'pc-small pc-muted', text: `agreement over ${sh.windows.toLocaleString('en-PK')} windows` }),
      h('div', { class: 'pc-stat-row mt-2' }, h('span', {}, icon('arrow-down'), `${sh.alertDelta.fewer} fewer alerts`), h('span', {}, icon('arrow-up'), `${sh.alertDelta.more} more`)),
      h('fieldset', { class: 'mt-3' }, h('legend', { class: 'pc-label mb-1', text: 'Shadow cameras' }),
        cams.slice(0, 5).map((c) => h('label', { class: 'pc-check' }, h('input', { type: 'checkbox', checked: sh.cameras.includes(c.id), onchange: (e) => store.update('ops', (o) => ({ ...o, shadow: { ...o.shadow, cameras: e.target.checked ? [...o.shadow.cameras, c.id] : o.shadow.cameras.filter((x) => x !== c.id) } })) }), c.name))))),
    h('div', { class: 'col-12 col-xl-4' }, h('section', { class: 'pc-card h-100', 'aria-labelledby': 'cm-title' },
      h('h2', { class: 'pc-underline mb-3', id: 'cm-title', text: 'Confusion (active vs shadow)' }),
      h('div', { class: 'pc-table-wrap' }, h('table', { class: 'pc-matrix', dataset: { matrix: '' } },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span', { class: 'pc-sr-only', text: 'Active ↓ / Shadow →' })), sh.classes.map((c) => h('th', { scope: 'col', text: c })))),
        h('tbody', {}, sh.matrix.map((row, r) => h('tr', {}, h('th', { scope: 'row', text: sh.classes[r] }), row.map((v, c) => {
          const td = h('td', { class: r === c ? 'is-diag' : '', text: v.toLocaleString('en-PK') });
          td.style.setProperty('--pc-heat', String(Math.max(0.06, Math.log10(v + 1) / Math.log10(max + 1))));
          return td;
        })))))))),
    h('div', { class: 'col-12 col-xl-4' }, h('section', { class: 'pc-card h-100', 'aria-labelledby': 'f1-title' },
      h('h2', { class: 'pc-underline mb-3', id: 'f1-title', text: 'F1 by class' }),
      h('div', { class: 'pc-chart' }, h('canvas', { role: 'img', 'aria-label': `F1 by class. Active: ${sh.f1.active.join(', ')}. Shadow: ${sh.f1.shadow.join(', ')}.`, dataset: { f1: '' } })))),
    h('div', { class: 'col-12' }, h('section', { class: 'pc-card is-flush', 'aria-labelledby': 'dis-title' },
      h('div', { class: 'pc-card-head' }, h('h2', { class: 'pc-underline', id: 'dis-title', text: 'Disagreements' })),
      h('ul', { class: 'pc-list pc-list-pad' }, sh.disagreements.map((d) => h('li', {},
        h('span', { class: 'pc-num pc-small pc-muted', text: clock.time(d.at) }), h('span', { class: 'flex-grow-1', text: d.camera }),
        h('span', { class: 'pc-small', text: `Active: ${d.active} · Shadow: ${d.shadow}` }), h('a', { class: 'btn-pc-tint pc-btn-sm', href: './labelling.html', text: 'Label' }))))))));
  const p = palette();
  chart($('[data-f1]'), { type: 'bar', labels: sh.classes, datasets: [{ label: 'Active', data: sh.f1.active, backgroundColor: p[1], borderRadius: 4 }, { label: 'Shadow', data: sh.f1.shadow, backgroundColor: p[0], borderRadius: 4 }], options: { plugins: { legend: { display: true, position: 'bottom' } }, scales: { y: { min: 0.6, max: 1 } } } });
  hooks.onMatrix?.($('[data-matrix]'));
}

boot(() => {
  bindTabs($('[data-kind-tabs]'), { onChange: (k) => { kind = k; versions(); shadow(); } });
  store.subscribe('ops', () => { versions(); });
  const form = $('[data-upload-form]');
  form.file.addEventListener('change', async () => {
    const f = form.file.files[0];
    if (!f) return;
    $('[data-up-hash]').textContent = 'Computing SHA-256…';
    uploadHash = await hashFile(f);
    $('[data-up-hash]').textContent = `SHA-256 ${uploadHash}`;
  });
  attach(form, {
    onSubmit: async () => {
      await busy(form.querySelector('[type="submit"]'), () => wait(800));
      const k = form.kind.value;
      store.update('ops', (o) => ({ ...o, models: { ...o.models, [k]: [{ version: form.version.value, arch: 'Uploaded ONNX', status: 'shadow', f1: 0, precision: 0, recall: 0, fpd: 0, latency: 0, sha256: uploadHash || '—', uploaded: clock.iso() }, ...o.models[k]] } }));
      dialog.close($('#upload-dialog'));
      form.reset();
      $('[data-up-hash]').textContent = '';
      toast({ level: 'success', title: `Version uploaded (${shortHash(uploadHash || '')})`, body: 'It starts in shadow mode.' });
    }
  });
});
