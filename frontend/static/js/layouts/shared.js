/**
 * Shared boot steps for every layout: demo query overrides, partials,
 * dropdown menus, dialogs, permissions and the demo toolbar.
 */
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as dialog from '../core/dialog.js';
import * as permissions from '../core/permissions.js';
import { loadIncludes } from '../core/include.js';
import { $$, h } from '../core/dom.js';
import { applyScenario } from '../mock/scenarios.js';
import { mountDemo } from '../mock/demo.js';
import { showFlash } from '../core/toast.js';

/** ?role=viewer  ?state=new_org  ?fast=1  ?reset=1  (reviewer and journey shortcuts) */
export function applyQueryOverrides() {
  const q = new URLSearchParams(location.search);
  if (q.get('reset') === '1') { store.reset(); clock.reset(); }
  const role = q.get('role');
  if (role && ['owner', 'manager', 'operator', 'viewer'].includes(role)) {
    const m = store.get('members').find((x) => x.role === role);
    store.update('session', (s) => ({ ...s, role, memberId: m?.id || s.memberId }));
  }
  const ops = q.get('ops');
  if (ops) store.update('session', (s) => ({ ...s, opsRole: ops === 'none' ? 'none' : 'platform_admin' }));
  const state = q.get('state');
  if (state && state !== store.session().scenario) applyScenario(state);
  if (q.get('fast') === '1' && !store.fastTimers()) setFastTimers(true);
  if (q.get('fast') === '0' && store.fastTimers()) setFastTimers(false);
  store.flush();
}

export function setFastTimers(on) {
  store.update('session', (s) => ({ ...s, fastTimers: on }));
  const next = clock.iso(clock.nowMs() + (on ? 10000 : 180000));
  store.update('incidents', (list) => list.map((i) => (i.status === 'new' && i.escalation?.dueAt && i.escalation.count < 3 ? { ...i, escalation: { ...i.escalation, dueAt: next } } : i)));
}

/* ---------- Dropdown menus ---------- */
function menuOf(btn) {
  const id = btn.getAttribute('aria-controls');
  return (id && document.getElementById(id)) || btn.nextElementSibling;
}

export function closeMenus(except) {
  $$('[data-dropdown][aria-expanded="true"]').forEach((btn) => {
    if (btn === except) return;
    btn.setAttribute('aria-expanded', 'false');
    menuOf(btn)?.classList.remove('is-open');
  });
}

export function bindDropdowns(root = document) {
  $$('[data-dropdown]', root).forEach((btn) => {
    if (btn._pcDropdown) return;
    btn._pcDropdown = true;
    btn.addEventListener('click', (event) => {
      if (btn.dataset.sheetOnPhone && window.matchMedia('(max-width: 991.98px)').matches) return;
      event.stopPropagation();
      const menu = menuOf(btn);
      const open = btn.getAttribute('aria-expanded') !== 'true';
      closeMenus(btn);
      btn.setAttribute('aria-expanded', String(open));
      menu?.classList.toggle('is-open', open);
      if (open) btn.dispatchEvent(new CustomEvent('pc:menu-open', { bubbles: true }));
    });
    const menu = menuOf(btn);
    menu?.addEventListener('keydown', (event) => {
      const items = $$('.pc-menu-item, [role="menuitem"], [role="menuitemradio"], .pc-notif-list a', menu).filter((el) => !el.hidden);
      const idx = items.indexOf(document.activeElement);
      if (event.key === 'ArrowDown') { event.preventDefault(); items[(idx + 1) % items.length]?.focus(); }
      if (event.key === 'ArrowUp') { event.preventDefault(); items[(idx - 1 + items.length) % items.length]?.focus(); }
    });
  });
  if (!document._pcMenusBound) {
    document._pcMenusBound = true;
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.pc-menu')) closeMenus();
      else if (event.target.closest('.pc-menu-item, [role="menuitem"], [role="menuitemradio"]')) closeMenus();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const openBtn = document.querySelector('[data-dropdown][aria-expanded="true"]');
      if (openBtn) { closeMenus(); openBtn.focus(); }
    });
  }
}

/** Ensure the skip link and a focusable main exist. */
function ensureSkipLink() {
  const main = document.getElementById('main-content');
  if (!main) return;
  if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
  if (!document.querySelector('.pc-skip-link')) {
    document.body.prepend(h('a', { class: 'pc-skip-link', href: '#main-content', text: 'Skip to main content' }));
  }
}

/** Mirror the per-user "Reduce motion" preference to <html data-motion> and localStorage. */
export function applyMotionPref() {
  const reduce = Boolean(store.get('prefs').reduceMotion);
  if (reduce) document.documentElement.dataset.motion = 'reduce';
  else delete document.documentElement.dataset.motion;
  try {
    if (reduce) localStorage.setItem('perceptra.motion', 'reduce');
    else localStorage.removeItem('perceptra.motion');
  } catch { /* ignore */ }
}

/** Steps every layout runs before its own wiring. */
export async function bootCommon(layout) {
  applyQueryOverrides();
  applyMotionPref();
  store.subscribe('prefs', applyMotionPref);
  await loadIncludes();
  ensureSkipLink();
  bindDropdowns(document);
  dialog.bind(document);
  permissions.apply(document);
  mountDemo(layout);
  showFlash();
  document.documentElement.dataset.ready = 'true';
}

/** Run a page init function safely; a failure shows a friendly message instead of a broken page. */
export async function runPage(init, ctx) {
  try {
    await init(ctx);
    permissions.apply(ctx.main || document);
    dialog.bind(document);
    bindDropdowns(document);
  } catch (err) {
    console.error('[page] init failed', err);
    ctx.main?.prepend(h('div', { class: 'pc-notice mb-3', dataset: { tone: 'danger' }, role: 'alert' },
      h('i', { class: 'bi bi-exclamation-octagon', 'aria-hidden': 'true' }),
      h('span', { text: 'Part of this page failed to load. Reset the demo from the Demo menu and try again.' })));
  }
}
