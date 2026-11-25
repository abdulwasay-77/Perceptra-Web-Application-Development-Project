/**
 * App layout (member area): sidebar, top bar, alert bar, bottom nav,
 * real-time handling. Pages call: boot(init, { perm: 'incident.view' }).
 */
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import * as notify from '../core/notify.js';
import * as dialog from '../core/dialog.js';
import { url } from '../core/urls.js';
import { can, denied, ROLE_LABEL } from '../core/permissions.js';
import { h, $, $$, bindText, fill, icon } from '../core/dom.js';
import { toast } from '../core/toast.js';
import { LEVEL_GLYPH } from '../core/ui.js';
import { connect, isRemote } from '../mock/realtime.js';
import { UX_COPY } from '../mock/data.js';
import { bootCommon, runPage, closeMenus } from './shared.js';
import * as alertBar from './alert-bar.js';

const PHONE = window.matchMedia('(max-width: 991.98px)');
const handlers = {};

/** Pages and later phases can react to messages: onMessage('alert.new', fn). */
export function onMessage(type, fn) {
  (handlers[type] ||= new Set()).add(fn);
}

/* ---------- Chrome ---------- */
function syncUser() {
  const m = store.member();
  bindText('user-name', m.name);
  bindText('initials', m.name.split(' ').map((p) => p[0]).join(''));
  bindText('role-label', ROLE_LABEL[store.role()]);
  bindText('org-name', store.get('org').name);
}

function syncSites() {
  const site = store.currentSite();
  bindText('site-name', site ? site.name : 'No site yet');
  const menu = $('[data-site-menu]');
  if (menu) {
    const sites = store.get('sites');
    fill(menu,
      sites.map((s) => h('button', {
        class: 'pc-menu-item', type: 'button', role: 'menuitemradio', 'aria-checked': String(s.id === site?.id),
        onclick: () => store.update('session', (x) => ({ ...x, siteId: s.id }))
      }, icon('building'), s.name)),
      sites.length ? h('div', { class: 'pc-menu-sep' }) : null,
      can('site.manage') ? h('a', { class: 'pc-menu-item', role: 'menuitem', href: url('site_new') }, icon('plus-lg'), 'Add a site') : null,
      h('a', { class: 'pc-menu-item', role: 'menuitem', href: url('site_list') }, icon('list-ul'), 'All sites'));
  }
  const armed = $('[data-armed]');
  if (armed) {
    armed.hidden = !site;
    if (site) {
      const paused = store.get('org').status === 'expired';
      armed.setAttribute('aria-pressed', String(site.armed));
      $('[data-armed-text]', armed).textContent = paused ? 'Detection paused' : site.armed ? `Armed until ${site.armedUntil}` : 'Disarmed';
      $('[data-armed-icon]', armed).className = `bi ${site.armed ? 'bi-shield-lock' : 'bi-shield-slash'}`;
      armed.setAttribute('aria-label', site.armed ? `${site.name} is armed. Disarm` : `${site.name} is disarmed. Arm`);
    }
  }
}

function syncCounts() {
  const open = store.openIncidents().length;
  $$('[data-open-count]').forEach((el) => { el.textContent = String(open); el.hidden = open === 0; el.setAttribute('aria-label', `${open} open`); });
}

function syncPlan() {
  const lim = actions.limits();
  const org = store.get('org');
  bindText('plan-name', `${lim.plan.name} plan`);
  const trialDays = org.trialEnds ? Math.max(0, Math.ceil((Date.parse(org.trialEnds) - clock.nowMs()) / 86400000)) : 0;
  bindText('plan-state', org.status === 'expired' ? 'Expired' : org.status === 'trial' ? `${trialDays} days left` : 'Active');
  bindText('plan-usage', `${lim.cameras.used} of ${lim.cameras.max}`);
  const meter = $('[data-plan-meter]');
  if (meter) {
    const frac = typeof lim.cameras.max === 'number' ? Math.min(1, lim.cameras.used / lim.cameras.max) : 0.2;
    meter.style.setProperty('--pc-value', String(frac));
    meter.setAttribute('aria-valuenow', String(lim.cameras.used));
    meter.setAttribute('aria-valuemax', String(lim.cameras.max));
  }
}

function syncBell() {
  const items = store.get('notifications');
  const unread = items.filter((n) => !n.read).length;
  $$('[data-bell-dot]').forEach((d) => { d.hidden = unread === 0; });
  const bell = $('[data-bell]');
  if (bell) bell.setAttribute('aria-label', unread ? `Notifications, ${unread} unread` : 'Notifications');
  $$('[data-notif-list]').forEach((list) => fill(list, items.length ? items.slice(0, 8).map((n) => h('li', { class: n.read ? '' : 'is-unread' },
    h('a', { href: url('incident', { id: n.incidentId }) },
      h('span', { class: 'pc-threat', dataset: { level: n.level }, 'aria-label': n.level }, h('span', { 'aria-hidden': 'true', text: LEVEL_GLYPH[n.level] })),
      h('span', {}, n.text, h('small', { text: `${n.incidentId} · ${clock.time(n.at)}` }))))) : h('li', { class: 'pc-muted pc-small p-2', text: 'No notifications yet.' })));
}

function orgBanner(main) {
  const org = store.get('org');
  $('[data-org-banner]', main)?.remove();
  let banner = null;
  if (org.status === 'expired') {
    banner = h('div', { class: 'pc-notice mb-4', dataset: { tone: 'danger', orgBanner: '' }, role: 'status' }, icon('pause-circle'),
      h('span', { text: UX_COPY.subscriptionExpired }),
      can('billing.manage') ? h('span', { class: 'pc-notice-actions' }, h('a', { class: 'btn-pc-danger pc-btn-sm', href: url('billing'), text: 'Renew' })) : null);
  } else if (org.status === 'trial' && org.trialEnds) {
    const days = Math.max(0, Math.ceil((Date.parse(org.trialEnds) - clock.nowMs()) / 86400000));
    if (days <= 3) {
      banner = h('div', { class: 'pc-notice mb-4', dataset: { tone: 'warn', orgBanner: '' } }, icon('hourglass-split'),
        h('span', { text: `Your trial ends in ${days} days.` }),
        can('billing.manage') ? h('span', { class: 'pc-notice-actions' }, h('a', { class: 'btn-pc pc-btn-sm', href: url('billing'), text: 'Choose a plan' })) : null);
    }
  }
  if (banner) main.prepend(banner);
}

function bindChrome() {
  syncUser();
  syncSites();
  syncCounts();
  syncPlan();
  syncBell();
  store.subscribe(['sites', 'session', 'org'], syncSites);
  store.subscribe('incidents', syncCounts);
  store.subscribe(['cameras', 'org'], syncPlan);
  store.subscribe('notifications', syncBell);

  $('[data-armed]')?.addEventListener('click', () => {
    const site = store.currentSite();
    if (!site || !can('site.arm')) return;
    if (store.get('org').status === 'expired') { toast({ level: 'info', title: 'Detection is paused', body: 'Renew the subscription to arm sites.' }); return; }
    actions.setArmed(site.id, !site.armed);
    const now = store.site(site.id);
    toast({ level: 'success', title: now.armed ? `${now.name} armed` : `${now.name} disarmed`, body: now.armed ? `Until ${now.armedUntil}` : 'Intrusion and loitering detectors are off.' });
  });

  $$('[data-mark-read]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); actions.markAllRead(); }));

  const bell = $('[data-bell]');
  const notifSheet = $('[data-notif-sheet]');
  bell?.addEventListener('click', (event) => {
    if (PHONE.matches && notifSheet) {
      event.stopImmediatePropagation();
      closeMenus();
      dialog.open(notifSheet, bell);
    }
  }, { capture: true });

  const moreBtn = $('[data-more-open]');
  const moreSheet = $('[data-more-sheet]');
  moreBtn?.addEventListener('click', () => dialog.open(moreSheet, moreBtn));

  const search = $('[data-nl-search]');
  search?.addEventListener('submit', (event) => {
    event.preventDefault();
    const q = new FormData(search).get('q')?.toString().trim();
    location.href = url('incident_list', q ? { q } : undefined);
  });
}

/* ---------- Real-time messages ---------- */
function handleMessage(msg) {
  const fns = handlers[msg.type];
  if (msg.type === 'alert.new') {
    const a = msg.alert;
    const inc = store.incident(a.incident);
    const level = a.threat_level;
    const title = `${inc?.title || a.event_type} · ${a.camera}`;
    alertBar.sync();
    toast({ level, title, body: `${level[0].toUpperCase()}${level.slice(1)} · ${clock.time(a.detected_at)} · ${a.site}`, href: url('incident', { id: a.incident }), linkText: 'Open', duration: level === 'critical' ? 9000 : 6000 });
    if (level === 'high') notify.play('high');
    if (['critical', 'high', 'medium'].includes(level)) notify.browserNotify({ title, body: `${level} · ${clock.time(a.detected_at)} · Click to open`, href: url('incident', { id: a.incident }), tag: a.incident });
    alertBar.announce(`${level} alert. ${title}. ${clock.time(a.detected_at)}.`, level === 'critical');
  }
  if (msg.type === 'incident.updated') {
    alertBar.sync();
    if (isRemote(msg)) {
      const first = String(msg.by || '').split(' ')[0];
      toast({ level: 'success', title: `${msg.incident} ${msg.status.replace('_', ' ')}`, body: first ? `by ${first}` : '', href: url('incident', { id: msg.incident }) });
      if (msg.status !== 'new' && notify.criticalLoopId() === msg.incident) notify.stopCriticalLoop();
    }
    alertBar.announce(`${msg.incident} ${msg.status.replace('_', ' ')}${msg.by ? ` by ${msg.by}` : ''}.`);
  }
  if (msg.type === 'evidence.ready') {
    const inc = store.incident(msg.incident);
    if (inc && (inc.level === 'critical' || inc.level === 'high')) toast({ level: 'info', title: `Clip ready · ${msg.incident}`, href: url('incident', { id: msg.incident }), linkText: 'Watch' });
  }
  if (msg.type === 'incident.escalated') {
    toast({ level: 'critical', title: `Escalated ${msg.incident} (${msg.count}/3)`, body: 'Emailed all owners and managers.' });
    alertBar.sync();
  }
  if (msg.type === 'agent.status' && msg.status === 'online') toast({ level: 'success', title: 'Agent back online' });
  if (msg.type === 'camera.status' && msg.status === 'online') toast({ level: 'success', title: `${store.camera(msg.camera_id)?.name || 'Camera'} back online` });
  fns?.forEach((fn) => fn(msg));
}

/**
 * Boot an app page.
 * @param {(ctx: {main: HTMLElement}) => any} init
 * @param {{perm?: string}} [opts]
 */
export async function boot(init, { perm } = {}) {
  await bootCommon('app');
  bindChrome();
  alertBar.mount();
  connect(handleMessage);
  const main = $('#main-content');
  const required = perm || document.body.dataset.pagePerm;
  if (required && !can(required)) {
    denied(main, { perm: required, backHref: url('dashboard') });
    return;
  }
  orgBanner(main);
  await runPage(init, { main });
}

export { alertBar };
