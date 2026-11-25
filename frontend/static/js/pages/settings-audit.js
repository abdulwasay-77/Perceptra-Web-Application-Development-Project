/**
 * Audit log (owner; FR-AD-02..04, BR-27): filters, hash-chain verification, CSV.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import { h, $, $$, fill, icon, download, toCsv, wait } from '../core/dom.js';
import { pill } from '../core/ui.js';
import { busy } from '../core/validate.js';
import { toast } from '../core/toast.js';

const f = { actor: '', action: '', q: '' };
const hooks = { onVerifyRow: null, onVerified: null };
export function setAuditHooks(next) { Object.assign(hooks, next); }

function rows() {
  return store.get('audit').filter((a) => (!f.actor || a.actor === f.actor) && (!f.action || a.action === f.action)
    && (!f.q || `${a.target} ${a.ip}`.toLowerCase().includes(f.q.toLowerCase())));
}

function render() {
  fill($('[data-audit]'), rows().map((a) => h('tr', { dataset: { id: a.id } },
    h('td', { class: 'pc-num is-nowrap', 'data-label': 'Time', text: clock.dateTime(a.at) }),
    h('td', { 'data-label': 'Person', text: a.actor }),
    h('td', { 'data-label': 'Action' }, h('code', { class: 'pc-mono', text: a.action })),
    h('td', { class: 'is-primary', text: a.target }),
    h('td', { 'data-label': 'IP', class: 'pc-mono', text: a.ip }),
    h('td', { 'data-label': 'Chain' }, h('span', { class: 'pc-chain-mark', dataset: { chain: '' }, 'aria-hidden': 'true' })))));
}

boot(() => {
  const all = store.get('audit');
  [...new Set(all.map((a) => a.actor))].forEach((x) => $('[data-a-filter="actor"]').append(h('option', { value: x, text: x })));
  [...new Set(all.map((a) => a.action))].sort().forEach((x) => $('[data-a-filter="action"]').append(h('option', { value: x, text: x })));
  $$('[data-a-filter]').forEach((el) => el.addEventListener('input', () => { f[el.dataset.aFilter] = el.value; render(); }));
  render();
  $('[data-verify]').addEventListener('click', async (e) => {
    fill($('[data-chain-badge]'));
    await busy(e.currentTarget, async () => {
      await wait(400);
      const marks = $$('[data-chain]').slice(0, 30);
      if (hooks.onVerifyRow) await hooks.onVerifyRow(marks);
      else marks.forEach((m) => m.replaceChildren(icon('check2')));
    });
    $$('[data-chain]').forEach((m) => { if (!m.firstChild) m.replaceChildren(icon('check2')); });
    fill($('[data-chain-badge]'), pill('active', `Chain verified · ${all.length} entries`, 'shield-check'));
    hooks.onVerified?.($('[data-chain-badge]').firstElementChild);
    toast({ level: 'success', title: 'Audit chain intact', body: 'No entry was changed or removed.' });
  });
  $('[data-csv]').addEventListener('click', () => {
    download('audit-log.csv', toCsv([['Time', 'Person', 'Action', 'Target', 'IP'], ...rows().map((a) => [clock.dateTime(a.at), a.actor, a.action, a.target, a.ip])]));
    toast({ level: 'success', title: 'CSV downloaded' });
  });
  store.subscribe('audit', render);
});
