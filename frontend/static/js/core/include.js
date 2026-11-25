/**
 * Phase 1 partial loader. <div data-include="partials/sidebar.html"></div> is
 * replaced with the partial's markup. In Phase 2 it becomes {% include %}.
 * Partial links use data-route="name" (core/urls.js) and data-src="static/...".
 */
import { url, asset, hasRoute } from './urls.js';
import { $$ } from './dom.js';

/** Resolve data-route / data-src / data-href inside root. */
export function resolveLinks(root = document) {
  $$('[data-route]', root).forEach((el) => {
    const name = el.dataset.route;
    if (hasRoute(name)) el.setAttribute('href', url(name));
  });
  $$('[data-src]', root).forEach((el) => el.setAttribute('src', asset(el.dataset.src)));
  $$('[data-href]', root).forEach((el) => el.setAttribute('href', asset(el.dataset.href)));
}

/** Mark the menu items that match body[data-nav]. */
export function highlightNav(root = document) {
  const current = [document.body.dataset.nav, document.body.dataset.subnav].filter(Boolean);
  $$('[data-nav-item]', root).forEach((el) => {
    const keys = [el.dataset.navItem, ...(el.dataset.navAlso || '').split(' ')].filter(Boolean);
    const active = keys.some((k) => current.includes(k));
    el.classList.toggle('active', active);
    if (active && el.tagName === 'A') el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}

async function fetchPartial(path) {
  const res = await fetch(asset(`templates/${path}`), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
  return res.text();
}

const VERSION = 'v1';
const cacheKey = (path) => `perceptra.partial.${VERSION}:${document.body.getAttribute('data-root') || '.'}:${path}`;

/** Save resolved partial markup for include-cache.js (next page view paints the frame at once). */
function remember(path, frag) {
  try {
    const box = document.createElement('div');
    box.append(frag.cloneNode(true));
    sessionStorage.setItem(cacheKey(path), box.innerHTML);
  } catch { /* storage full or unavailable */ }
}

/** Refresh partials that were served from the cache, when the browser is idle. */
function refreshCached() {
  const paths = window.__perceptraCachedPartials || [];
  if (!paths.length) return;
  const run = () => paths.forEach(async (path) => {
    try {
      const frag = toNodes(await fetchPartial(path));
      resolveLinks(frag);
      remember(path, frag);
    } catch { /* keep the old copy */ }
  });
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 3000 }); else setTimeout(run, 1500);
}

function toNodes(html) {
  const tpl = document.createElement('template');
  // Same-origin static template markup only (never data): allowed exception to the innerHTML rule.
  tpl.innerHTML = html;
  return tpl.content;
}

/** Load every [data-include] placeholder (two passes for nested partials). */
export async function loadIncludes() {
  for (let pass = 0; pass < 2; pass += 1) {
    const holders = $$('[data-include]');
    if (!holders.length) break;
    await Promise.all(holders.map(async (holder) => {
      const path = holder.dataset.include;
      try {
        const frag = toNodes(await fetchPartial(path));
        resolveLinks(frag);
        remember(path, frag);
        holder.replaceWith(frag);
      } catch (err) {
        console.error('[include]', err);
        holder.removeAttribute('data-include');
      }
    }));
  }
  resolveLinks(document);
  highlightNav(document);
  refreshCached();
}
