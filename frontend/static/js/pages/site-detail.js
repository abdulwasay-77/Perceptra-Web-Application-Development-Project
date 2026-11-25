/**
 * Site detail (Spec 12.4; FR-ST-02..05, FR-ST-13): agent health, pairing code,
 * cameras, schedule editor, Arm/Disarm now, escalation time, delete.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import * as actions from '../core/actions.js';
import * as dialog from '../core/dialog.js';
import { url, param } from '../core/urls.js';
import { can } from '../core/permissions.js';
import { h, $, fill, icon, wait } from '../core/dom.js';
import { deviceBadge, emptyState } from '../core/ui.js';
import { busy } from '../core/validate.js';
import { toast } from '../core/toast.js';
import { ScheduleEditor } from '../components/schedule-editor.js';
import { UX_COPY } from '../mock/data.js';

let siteId = null;
let editor = null;
let pairTimer = null;
const site = () => store.site(siteId);
const hooks = { onPairCode: null };
export function setSiteHooks(next) { Object.assign(hooks, next); }

function head() {
  const s = site();
  document.title = `${s.name} · Perceptra`;
  $('[data-crumb]').textContent = s.name;
  $('[data-site-name]').textContent = s.name;
  $('[data-site-address]').textContent = `${s.address} · ${s.timezone}`;
  fill($('[data-armed-badge]'), deviceBadge(s.armed ? 'armed' : 'offline', s.armed ? `Armed until ${s.armedUntil}` : 'Disarmed'));
  const btn = $('[data-arm-toggle]');
  btn.className = s.armed ? 'btn-pc-tint' : 'btn-pc';
  fill(btn, icon(s.armed ? 'shield-slash' : 'shield-lock'), s.armed ? 'Disarm now' : 'Arm now');
}

function agent() {
  const a = site().agent;
  const state = a.status;
  fill($('[data-agent-badge]'), deviceBadge(state));
  const off = state === 'offline';
  $('[data-agent-offline]').hidden = !off;
  if (off) $('[data-agent-offline-text]').textContent = `The agent at ${site().name} has been offline since ${clock.hm(a.lastHeartbeat)}. Check that the shop PC is on and connected to the internet.`;
  const rows = state === 'pending'
    ? [['Status', 'Not paired yet'], ['Next step', 'Generate a pairing code and enter it in the agent.']]
    : [['Version', a.version], ['Computer', a.host], ['CPU · RAM', state === 'online' ? `${a.cpu}% · ${a.ram}%` : '—'], ['Heartbeat', a.lastHeartbeat ? clock.time(a.lastHeartbeat) : '—'], ['Config', `v${a.configVersion}`]];
  fill($('[data-agent-facts]'), rows.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { class: 'pc-num', text: v })]));
  const revoke = $('[data-revoke]');
  if (revoke) revoke.hidden = state === 'pending' || state === 'revoked';
}

function cameras() {
  const cams = store.camerasOf(siteId);
  $('[data-discover]').href = url('discovery', { site: siteId });
  $('[data-add-camera]').href = url('camera_new', { site: siteId });
  const body = $('[data-cams]');
  if (!cams.length) { fill(body, h('tr', {}, h('td', { colspan: 4 }, emptyState('camera-video', 'No cameras yet', 'Find cameras on the network or add one by hand.')))); return; }
  fill(body, cams.map((c) => h('tr', {},
    h('td', { class: 'is-primary' }, can('site.manage') ? h('a', { class: 'pc-row-title', href: url('camera', { id: c.id }), text: c.name }) : h('span', { class: 'pc-row-title', text: c.name })),
    h('td', { 'data-label': 'Source', text: c.source === 'webcam' ? 'Browser webcam' : `${c.brand[0].toUpperCase()}${c.brand.slice(1)} · ${c.host}` }),
    h('td', { 'data-label': 'Status' }, deviceBadge(c.status, c.status === 'online' ? `${c.fps} fps` : null)),
    h('td', { 'data-label': 'Zones', class: 'pc-num', text: String(c.zones?.length || 0) }))));
}

function schedule() {
  const s = site();
  editor = new ScheduleEditor($('[data-schedule]'), { schedule: s.schedule, readOnly: !can('site.manage') });
  $('[data-escalation]').value = String(s.escalationMinutes);
}

function pairing(opener) {
  clearInterval(pairTimer);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = siteId === 'site-saddar' && !opener?.dataset.again ? 'K7Q4-M2XD' : Array.from({ length: 8 }, (_, i) => chars[Math.floor(Math.random() * chars.length)] + (i === 3 ? '-' : '')).join('');
  const total = store.fastTimers() ? 30 : 15 * 60;
  const ends = Date.now() + total * 1000;
  $('[data-pair-text]').textContent = UX_COPY.pairingCode;
  const codeEl = $('[data-pair-code]');
  fill(codeEl, Array.from(code).map((ch) => h('span', { class: ch === '-' ? 'is-sep' : '', text: ch })));
  codeEl.setAttribute('aria-label', `Pairing code ${code.split('').join(' ')}`);
  codeEl.classList.remove('is-expired');
  $('[data-pair-status]').textContent = 'Waiting for the agent…';
  const ring = $('[data-pair-ring]');
  const tick = () => {
    const left = Math.max(0, Math.round((ends - Date.now()) / 1000));
    $('[data-pair-left]').textContent = clock.countdown(left);
    ring.style.setProperty('--pc-value', String(left / total));
    ring.classList.toggle('is-warn', left <= 60);
    if (!left) {
      clearInterval(pairTimer);
      codeEl.classList.add('is-expired');
      $('[data-pair-status]').textContent = 'Expired. Generate a new code.';
    }
  };
  tick();
  pairTimer = setInterval(tick, 1000);
  actions.audit('agent.pairing_code', site().name);
  hooks.onPairCode?.(codeEl);
  if (opener) dialog.open($('#pair-dialog'), opener);
}

boot(({ main }) => {
  siteId = param('id') || store.session().siteId || store.get('sites')[0]?.id;
  if (!site()) { fill(main, h('section', { class: 'pc-card' }, emptyState('building', 'Site not found', '', h('a', { class: 'btn-pc', href: url('site_list'), text: 'All sites' })))); return; }
  head(); agent(); cameras(); schedule();

  $('[data-arm-toggle]').addEventListener('click', () => {
    if (store.get('org').status === 'expired') { toast({ level: 'info', title: 'Detection is paused', body: 'Renew to arm sites.' }); return; }
    actions.setArmed(siteId, !site().armed);
    toast({ level: 'success', title: site().armed ? `${site().name} armed` : `${site().name} disarmed` });
  });
  $('[data-pair]').addEventListener('click', (e) => pairing(e.currentTarget));
  $('[data-pair-new]').addEventListener('click', (e) => { e.currentTarget.dataset.again = '1'; pairing(); });
  $('#pair-dialog').addEventListener('close', () => clearInterval(pairTimer));
  $('[data-revoke]').addEventListener('click', async () => {
    const ok = await dialog.confirm({ title: 'Revoke agent?', text: 'The agent stops working at once. You will need a new pairing code.', confirmLabel: 'Revoke agent', tone: 'btn-pc-danger' });
    if (!ok) return;
    store.update('sites', (list) => list.map((s) => (s.id === siteId ? { ...s, agent: { ...s.agent, status: 'revoked' } } : s)));
    actions.audit('agent.revoked', site().name);
    toast({ level: 'success', title: 'Agent revoked' });
  });
  $('[data-save-schedule]').addEventListener('click', async (e) => {
    const v = editor.value();
    await busy(e.currentTarget, () => wait(500));
    store.update('sites', (list) => list.map((s) => (s.id === siteId ? { ...s, schedule: { grid: v.grid }, scheduleText: v.text, escalationMinutes: Number($('[data-escalation]').value) } : s)));
    actions.audit('site.schedule_updated', site().name);
    toast({ level: 'success', title: 'Schedule saved', body: 'Sent to the agent.' });
  });
  $('[data-delete-site]').addEventListener('click', async () => {
    const s = site();
    const ok = await dialog.confirm({ title: `Delete ${s.name}?`, text: 'Its cameras, zones and schedule are removed. Incidents are kept.', confirmLabel: 'Delete site', tone: 'btn-pc-danger', typeToConfirm: s.name });
    if (!ok) return;
    store.update('cameras', (list) => list.filter((c) => c.siteId !== siteId));
    store.update('sites', (list) => list.filter((x) => x.id !== siteId));
    store.update('session', (x) => ({ ...x, siteId: store.get('sites')[0]?.id || null }));
    actions.audit('site.deleted', s.name);
    store.flush();
    location.href = url('site_list');
  });

  if (param('pair') === '1' && can('site.manage')) pairing($('[data-pair]'));
  store.subscribe('sites', () => { if (site()) { head(); agent(); } });
  store.subscribe('cameras', cameras);
});
