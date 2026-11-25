/**
 * Tabs and segmented controls (keyboard accessible).
 * Tabs:  <div class="pc-tabs" role="tablist"><button role="tab" aria-controls="p1">…</button></div>
 * Seg:   <div class="pc-seg" role="group"><button aria-pressed="true" data-value="…">…</button></div>
 */
import { $$ } from '../core/dom.js';

const hooks = { onTabChange: null, onSegChange: null, onMount: null };
export function setControlHooks(next) { Object.assign(hooks, next); }

export function bindTabs(list, { onChange, initial } = {}) {
  const tabs = $$('[role="tab"]', list);
  const select = (tab, focus = false) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel && !on) panel.hidden = true;
    });
    const shown = document.getElementById(tab.getAttribute('aria-controls'));
    if (shown) { shown.hidden = false; shown.setAttribute('aria-labelledby', tab.id); }
    if (focus) tab.focus();
    hooks.onTabChange?.(list, tab);
    onChange?.(tab.dataset.tab || tab.id, tab);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
  const start = tabs.find((t) => (t.dataset.tab || t.id) === initial) || tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
  if (start) select(start);
  hooks.onMount?.(list);
  return { select: (key) => { const t = tabs.find((x) => (x.dataset.tab || x.id) === key); if (t) select(t); } };
}

export function bindSeg(group, onChange) {
  const buttons = $$('button', group);
  const set = (btn, fire = true) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    hooks.onSegChange?.(group, btn);
    if (fire) onChange?.(btn.dataset.value ?? btn.dataset.cols ?? btn.textContent.trim(), btn);
  };
  buttons.forEach((b) => b.addEventListener('click', () => set(b)));
  hooks.onMount?.(group);
  return {
    set: (value) => {
      const b = buttons.find((x) => (x.dataset.value ?? x.dataset.cols) === String(value));
      if (b) set(b, false);
    },
    value: () => {
      const b = buttons.find((x) => x.getAttribute('aria-pressed') === 'true');
      return b?.dataset.value ?? b?.dataset.cols;
    }
  };
}
