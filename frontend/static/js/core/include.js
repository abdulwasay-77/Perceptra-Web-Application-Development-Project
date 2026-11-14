/**
 * Perceptra Phase 1 — Client-Side Partial Loader & Navigation Highlighter (F-04)
 * Resolves [data-include] partials relative to body[data-root] and highlights
 * active navigation items matching body[data-nav].
 * In Phase 2 (Django), [data-include] becomes {% include "partials/..." %}.
 */

import { resolveDataUrls } from './urls.js';

/**
 * Resolve a repository-root-relative path against body[data-root].
 * @param {string} targetPath
 * @returns {string}
 */
export function resolveRootPath(targetPath) {
  if (!targetPath) return '#';
  if (/^(https?:|mailto:|tel:|#)/i.test(targetPath)) return targetPath;
  const rawRoot = (document.body?.dataset?.root || document.documentElement?.dataset?.root || '.').replace(/\/+$/, '');
  const cleanTarget = targetPath.replace(/^\/+/, '');
  return `${rawRoot}/${cleanTarget}`;
}

/**
 * Rewrite [data-url], [data-href] and [data-src] attributes inside rootEl using body[data-root].
 * @param {ParentNode} [rootEl=document]
 */
export function resolveDataLinks(rootEl = document) {
  resolveDataUrls(rootEl);

  rootEl.querySelectorAll('[data-href]').forEach((el) => {
    const target = el.getAttribute('data-href');
    if (target) {
      el.setAttribute('href', resolveRootPath(target));
    }
  });

  rootEl.querySelectorAll('[data-src]').forEach((el) => {
    const target = el.getAttribute('data-src');
    if (target) {
      el.setAttribute('src', resolveRootPath(target));
    }
  });
}

/**
 * Highlight active navigation items matching body[data-nav].
 * @param {string} [activeKey]
 */
export function highlightActiveNav(activeKey = document.body?.dataset?.nav) {
  if (!activeKey) return;
  document.querySelectorAll('[data-nav-item]').forEach((link) => {
    const itemKey = link.getAttribute('data-nav-item');
    if (itemKey === activeKey) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    } else {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    }
  });
}

/**
 * Ensure a keyboard skip link is present and targets #main-content.
 */
export function ensureSkipLink() {
  const mainEl = document.getElementById('main-content') || document.querySelector('main');
  if (!mainEl) return;
  if (!mainEl.id) {
    mainEl.id = 'main-content';
  }
  if (!mainEl.hasAttribute('tabindex')) {
    mainEl.setAttribute('tabindex', '-1');
  }

  let skipLink = document.querySelector('.pc-skip-link');
  if (!skipLink) {
    skipLink = document.createElement('a');
    skipLink.href = `#${mainEl.id}`;
    skipLink.className = 'pc-skip-link';
    skipLink.textContent = 'Skip to main content';
    document.body.prepend(skipLink);
  }
}

/**
 * Fetch and inject all [data-include] partials in the document.
 * Supports nested [data-include] up to 2 levels deep.
 * @param {ParentNode} [scope=document]
 */
export async function loadIncludes(scope = document) {
  const parser = new DOMParser();

  for (let pass = 0; pass < 2; pass += 1) {
    const placeholders = Array.from(scope.querySelectorAll('[data-include]'));
    if (placeholders.length === 0) break;

    await Promise.all(
      placeholders.map(async (holder) => {
        const relPath = holder.getAttribute('data-include');
        holder.removeAttribute('data-include');
        if (!relPath) return;

        const url = resolveRootPath(`templates/${relPath.replace(/^\/+/, '')}`);
        try {
          const response = await fetch(url, { cache: 'no-cache' });
          if (!response.ok) {
            throw new Error(`HTTP ${response.status} fetching ${url}`);
          }
          const htmlText = await response.text();
          const parsed = parser.parseFromString(htmlText, 'text/html');
          holder.replaceWith(...Array.from(parsed.body.childNodes));
        } catch (err) {
          console.error('[Perceptra include.js]', err);
          const fallback = document.createElement('div');
          fallback.className = 'p-2 small text-danger';
          fallback.textContent = `Could not load partial: ${relPath}`;
          holder.replaceChildren(fallback);
        }
      })
    );
  }

  resolveDataLinks(document);
  highlightActiveNav();
  ensureSkipLink();
}
