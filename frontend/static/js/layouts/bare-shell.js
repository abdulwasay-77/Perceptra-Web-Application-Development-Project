/**
 * Bare layout (share portal, verify, email acknowledge): no app chrome,
 * no tenant toasts, no real-time stream.
 */
import { $ } from '../core/dom.js';
import { bootCommon, runPage } from './shared.js';

export async function boot(init, { label } = {}) {
  await bootCommon('bare');
  const chip = $('[data-bare-label]');
  if (chip && label) chip.lastChild.textContent = label;
  await runPage(init, { main: $('#main-content') });
}
