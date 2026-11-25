/**
 * Public layout (landing, pricing): sticky nav with a phone menu.
 */
import { $ } from '../core/dom.js';
import { bootCommon, runPage } from './shared.js';

function bindMobileMenu() {
  const toggle = $('[data-public-toggle]');
  const menu = $('[data-public-menu]');
  if (!toggle || !menu) return;
  const iconEl = $('[data-toggle-icon]', toggle);
  const set = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    iconEl.className = `bi ${open ? 'bi-x-lg' : 'bi-list'}`;
  };
  set(false);
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { set(false); toggle.focus(); } });
}

export async function boot(init) {
  await bootCommon('public');
  bindMobileMenu();
  await runPage(init, { main: $('#main-content') });
}
