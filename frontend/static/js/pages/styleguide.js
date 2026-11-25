/**
 * Living style guide.
 */
import { boot } from '../layouts/public-shell.js';
import * as dialog from '../core/dialog.js';
import { h, $, fill } from '../core/dom.js';
import { threatBadge, statusBadge, deviceBadge, LEVELS, STATUS, DEVICE } from '../core/ui.js';
import { toast } from '../core/toast.js';

const TOKENS = ['--pc-scan-cyan', '--pc-night-indigo', '--pc-indigo-ink', '--pc-indigo-tint', '--pc-cyan-tint', '--pc-night', '--pc-night-raised', '--pc-page', '--pc-line', '--pc-ink', '--pc-ink-secondary', '--pc-critical', '--pc-high', '--pc-medium', '--pc-low', '--pc-success'];

boot(() => {
  const cs = getComputedStyle(document.documentElement);
  fill($('[data-swatches]'), TOKENS.map((t) => {
    const chip = h('span', { class: 'pc-swatch-chip' });
    chip.style.setProperty('--swatch', `var(${t})`);
    return h('div', { class: 'pc-swatch' }, chip, h('code', { class: 'pc-mono pc-small', text: t }), h('span', { class: 'pc-small pc-muted', text: cs.getPropertyValue(t).trim() }));
  }), h('div', { class: 'pc-swatch' }, h('span', { class: 'pc-swatch-chip is-grad' }), h('code', { class: 'pc-mono pc-small', text: '--pc-grad-scan' }), h('span', { class: 'pc-small pc-muted', text: 'Night scan' })));
  fill($('[data-sg-threats]'), LEVELS.map((l) => threatBadge(l)));
  fill($('[data-sg-status]'), Object.keys(STATUS).map((s) => statusBadge(s, s === 'acknowledged' ? 'Hina Khan' : null)));
  fill($('[data-sg-device]'), Object.keys(DEVICE).map((d) => deviceBadge(d)));
  $('[data-sg-progress]').style.setProperty('--pc-value', '0.6');
  $('[data-sg-toast]').addEventListener('click', () => toast({ level: 'success', title: 'Saved', body: 'Toasts pause on hover.' }));
  $('[data-sg-dialog]').addEventListener('click', () => { dialog.confirm({ title: 'Example dialog', text: 'Focus is trapped; Escape closes it.' }); });
});
