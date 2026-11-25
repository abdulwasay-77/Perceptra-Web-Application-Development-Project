/**
 * 404 / 500 pages.
 */
import { boot } from '../layouts/auth-shell.js';
import { $ } from '../core/dom.js';

boot(() => {
  $('[data-retry]')?.addEventListener('click', () => location.reload());
});
