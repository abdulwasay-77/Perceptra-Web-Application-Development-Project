/**
 * Sites (Spec 12.4): agent status, cameras online, armed state, next change.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import { url } from '../core/urls.js';
import { can } from '../core/permissions.js';
import { h, $, fill, icon } from '../core/dom.js';
import { deviceBadge, emptyState } from '../core/ui.js';
import { toast } from '../core/toast.js';
import { toGrid, nextChange } from '../components/schedule-editor.js';

function card(site) {
  const cams = store.camerasOf(site.id);
  const online = cams.filter((c) => c.status === 'online').length;
  const next = nextChange(toGrid(site.schedule));
  const armBtn = can('site.arm') ? h('button', { class: site.armed ? 'btn-pc-tint' : 'btn-pc', type: 'button', dataset: { arm: site.id } }, icon(site.armed ? 'shield-slash' : 'shield-lock'), site.armed ? 'Disarm' : 'Arm') : null;
  return h('div', { class: 'col-12 col-lg-6' },
    h('article', { class: 'pc-card h-100 pc-site-card', 'aria-labelledby': `site-${site.id}` },
      h('div', { class: 'pc-card-head mb-2' },
        h('div', {}, h('h2', { id: `site-${site.id}` }, h('a', { href: url('site', { id: site.id }), text: site.name })), h('p', { class: 'pc-small pc-muted', text: site.address })),
        deviceBadge(site.armed ? 'armed' : 'offline', site.armed ? `Armed until ${site.armedUntil}` : 'Disarmed')),
      h('dl', { class: 'pc-kv mt-3' },
        h('dt', { text: 'Agent' }), h('dd', {}, deviceBadge(site.agent.status, site.agent.status === 'online' ? `Online · CPU ${site.agent.cpu}%` : `Offline since ${clock.hm(site.agent.lastHeartbeat)}`)),
        h('dt', { text: 'Cameras' }), h('dd', { class: 'pc-num', text: `${online} of ${cams.length} online` }),
        h('dt', { text: 'Schedule' }), h('dd', { text: `${site.scheduleText} · ${next.text}` })),
      h('div', { class: 'd-flex flex-wrap gap-2 mt-4' }, h('a', { class: 'btn-pc-tint', href: url('site', { id: site.id }), text: 'Open' }), armBtn)));
}

function render() {
  const sites = store.get('sites');
  const host = $('[data-sites]');
  $('[data-sites-summary]').textContent = `${sites.length} of ${actions.limits().sites.max} sites on your plan`;
  if (!sites.length) {
    fill(host, h('div', { class: 'col-12' }, h('div', { class: 'pc-card' }, emptyState('building', 'No sites yet', 'A site is one shop or branch with its own agent.', can('site.manage') ? h('a', { class: 'btn-pc', href: url('site_new'), text: 'Add site' }) : null))));
    return;
  }
  fill(host, sites.map(card));
}

boot(({ main }) => {
  render();
  main.addEventListener('click', (e) => {
    const b = e.target.closest('[data-arm]');
    if (!b) return;
    const site = store.site(b.dataset.arm);
    actions.setArmed(site.id, !site.armed);
    toast({ level: 'success', title: `${site.name} ${site.armed ? 'disarmed' : 'armed'}` });
  });
  store.subscribe(['sites', 'cameras'], render);
});
