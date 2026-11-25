/**
 * Ops layout (platform administration, staff only).
 */
import * as store from '../core/store.js';
import * as dialog from '../core/dialog.js';
import { url } from '../core/urls.js';
import { canOps, denied } from '../core/permissions.js';
import { $ } from '../core/dom.js';
import { bootCommon, runPage } from './shared.js';

export async function boot(init) {
  await bootCommon('ops');
  const sheet = $('[data-ops-sheet]');
  const opener = $('[data-ops-menu-open]');
  opener?.addEventListener('click', () => dialog.open(sheet, opener));
  const count = document.querySelector('[data-queue-count]');
  const syncQueue = () => {
    const n = store.get('ops').queue.filter((c) => !c.label).length;
    if (count) { count.textContent = String(n); count.hidden = n === 0; }
  };
  syncQueue();
  store.subscribe('ops', syncQueue);

  const main = $('#main-content');
  if (!canOps()) {
    denied(main, {
      perm: 'staff access',
      backHref: url('dashboard'),
      backLabel: 'Go to the customer app',
      switchLabel: 'View as platform admin',
      onSwitch: () => { store.update('session', (s) => ({ ...s, opsRole: 'platform_admin' })); store.flush(); location.reload(); }
    });
    return;
  }
  await runPage(init, { main });
}
