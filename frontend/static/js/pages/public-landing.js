/**
 * Landing (Spec 12.4): hero, how it works, threat examples, camera modes, pricing teaser.
 */
import { boot } from '../layouts/public-shell.js';
import * as store from '../core/store.js';
import { h, $, fill } from '../core/dom.js';
import { threatBadge, pkr } from '../core/ui.js';
import { url } from '../core/urls.js';
import { drawScene } from '../components/scene.js';
import { LiveCanvas } from '../components/live-canvas.js';
import { bindTabs } from '../components/controls.js';

const THREATS = [
  { level: 'critical', title: 'Robbery', text: 'Weapon at the counter, hands up.', scene: 'cash_counter_robbery' },
  { level: 'high', title: 'Weapon', text: 'Pistol or knife in view.', scene: 'entrance_weapon' },
  { level: 'high', title: 'After-hours intrusion', text: 'Anyone in a closed area when armed.', scene: 'storeroom' },
  { level: 'low', title: 'Loitering', text: 'Someone lingering too long.', scene: 'entrance' }
];

export const landing = { hero: null };

boot(() => {
  landing.hero = new LiveCanvas($('[data-hero-canvas]'), { preset: 'cash_counter_robbery', zones: store.camera('cam-2')?.zones || [], fps: 6 }).start();

  fill($('[data-threats]'), THREATS.map((t) => {
    const c = h('canvas', { width: 480, height: 270, 'aria-hidden': 'true' });
    drawScene(c, { preset: t.scene, zones: [], phase: 2 });
    return h('div', { class: 'col-6 col-lg-3' },
      h('article', { class: 'pc-card pc-threat-card h-100' }, c,
        h('div', { class: 'pc-threat-card-body' }, threatBadge(t.level), h('h3', { text: t.title }), h('p', { class: 'pc-small pc-muted', text: t.text }))));
  }));

  bindTabs($('[data-modes]'));

  const plans = store.plans().filter((p) => p.id !== 'trial');
  fill($('[data-price-teaser]'), plans.map((p) => h('div', { class: 'col-12 col-md-4' },
    h('a', { class: ['pc-card', 'is-link', 'pc-price-mini', p.popular && 'is-selected'], href: url('pricing') },
      h('span', { class: 'pc-eyebrow', text: p.name }),
      h('span', { class: 'pc-display-num', text: pkr(p.price) }),
      h('span', { class: 'pc-small pc-muted', text: p.price === null ? 'For chains' : `per month · ${p.cameras} cameras` })))));
});
