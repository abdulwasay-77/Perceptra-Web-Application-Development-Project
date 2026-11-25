/**
 * Django admin placeholder (staff).
 */
import { boot } from '../layouts/ops-shell.js';
import { h, $, fill, icon } from '../core/dom.js';

const TABLES = [['Plans', 'tags', 'Prices and limits'], ['Organisations', 'buildings', 'Suspend or restore'], ['Failed notifications', 'envelope-exclamation', 'Resend'], ['Model versions', 'diagram-3', 'Read-only history'], ['Audit log', 'journal-check', 'Append-only'], ['Users', 'people', 'Accounts and staff flags']];

boot(() => {
  fill($('[data-admin-links]'), TABLES.map(([t, i, d]) => h('div', { class: 'col-12 col-md-6 col-xl-4' },
    h('div', { class: 'pc-card d-flex align-items-center gap-3' }, h('span', { class: 'pc-icon-square is-tint' }, icon(i)),
      h('div', {}, h('strong', { class: 'd-block', text: t }), h('span', { class: 'pc-small pc-muted', text: d }))))));
});
