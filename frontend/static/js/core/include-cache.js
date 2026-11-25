/*
 * Perceptra partial cache (classic script, NOT a module).
 * Loaded with a normal <script> right after the page's top placeholders, so it
 * runs while the HTML is still being parsed, before the first paint:
 *  1. replaces [data-include] placeholders with partial HTML saved in
 *     sessionStorage by include.js (from the second page view on, the frame is
 *     present on first paint, so it never "pops in");
 *  2. keeps watching the parser for later placeholders (bottom nav, footer);
 *  3. sets <html data-motion="reduce"> from the saved preference;
 *  4. skips cross-document view transitions in reduced mode (pagereveal).
 * The cache only holds same-origin static template markup, never data, so
 * inserting it as HTML is an allowed exception to the innerHTML rule.
 * Phase 2: removed. Django renders {% include %}; base.html sets data-motion.
 */
(function () {
  'use strict';
  var VERSION = 'v1';
  var doc = document;
  var html = doc.documentElement;

  try {
    if (localStorage.getItem('perceptra.motion') === 'reduce') html.setAttribute('data-motion', 'reduce');
  } catch (e) { /* storage unavailable */ }

  window.addEventListener('pagereveal', function (event) {
    var reduce = html.getAttribute('data-motion') === 'reduce' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (reduce && event.viewTransition) event.viewTransition.skipTransition();
  });

  var body = doc.body;
  var root = (body && body.getAttribute('data-root')) || '.';
  var current = [body && body.getAttribute('data-nav'), body && body.getAttribute('data-subnav')];

  function key(path) { return 'perceptra.partial.' + VERSION + ':' + root + ':' + path; }

  function highlight(scope) {
    var items = scope.querySelectorAll('[data-nav-item]');
    for (var i = 0; i < items.length; i += 1) {
      var el = items[i];
      var keys = [el.getAttribute('data-nav-item')].concat((el.getAttribute('data-nav-also') || '').split(' '));
      var on = false;
      for (var k = 0; k < keys.length; k += 1) if (keys[k] && current.indexOf(keys[k]) !== -1) on = true;
      if (on) {
        el.classList.add('active');
        if (el.tagName === 'A') el.setAttribute('aria-current', 'page');
      }
    }
  }

  function fill(holder) {
    if (!holder || !holder.parentNode) return;
    var path = holder.getAttribute('data-include');
    var cached = null;
    try { cached = sessionStorage.getItem(key(path)); } catch (e) { cached = null; }
    if (!cached) return;
    filled.push(path);
    var tpl = doc.createElement('template');
    tpl.innerHTML = cached;
    highlight(tpl.content);
    holder.parentNode.replaceChild(tpl.content, holder);
  }

  var filled = [];
  window.__perceptraCachedPartials = filled;
  var holders = doc.querySelectorAll('[data-include]');
  for (var i = 0; i < holders.length; i += 1) fill(holders[i]);

  // Placeholders parsed after this script (bottom nav, footer, settings tabs).
  if (window.MutationObserver) {
    var mo = new MutationObserver(function (records) {
      for (var r = 0; r < records.length; r += 1) {
        var added = records[r].addedNodes;
        for (var n = 0; n < added.length; n += 1) {
          var node = added[n];
          if (node.nodeType !== 1) continue;
          if (node.hasAttribute('data-include')) fill(node);
          var inner = node.querySelectorAll ? node.querySelectorAll('[data-include]') : [];
          for (var j = 0; j < inner.length; j += 1) fill(inner[j]);
          if (node.querySelector && node.querySelector('[data-alert-bar]')) restoreAlertBar();
        }
      }
    });
    mo.observe(body, { childList: true, subtree: true });
    doc.addEventListener('DOMContentLoaded', function () { mo.disconnect(); });
  }

  // Alert bar: show the last known state at once so the page does not jump
  // when the module confirms it (alert-bar.js keeps this snapshot up to date).
  function restoreAlertBar() {
    var bar = doc.querySelector('[data-alert-bar]');
    if (!bar || bar.getAttribute('data-restored')) return;
    bar.setAttribute('data-restored', '1');
    var snap = null;
    try { snap = JSON.parse(sessionStorage.getItem('perceptra.alertbar') || 'null'); } catch (e) { snap = null; }
    if (!snap || !snap.visible) return;
    bar.setAttribute('data-level', snap.level);
    bar.setAttribute('data-state', 'alert');
    var set = function (sel, text) { var el = bar.querySelector(sel); if (el) el.textContent = text; };
    set('[data-alert-title]', snap.title);
    set('[data-alert-meta]', snap.meta);
    var pill = bar.querySelector('[data-alert-pill]');
    if (pill) { pill.setAttribute('data-level', snap.level); pill.lastChild.textContent = snap.level.toUpperCase(); pill.firstChild.textContent = snap.level === 'critical' ? '\u2B23' : '\u25B2'; }
    var open = bar.querySelector('[data-alert-open]');
    if (open && snap.href) open.setAttribute('href', snap.href);
    var ack = bar.querySelector('[data-alert-ack]');
    if (ack && snap.ackHidden) ack.hidden = true;
    bar.hidden = false;
  }
  restoreAlertBar();
  doc.addEventListener('DOMContentLoaded', restoreAlertBar);

  window.__perceptraPartialKey = key;
})();
