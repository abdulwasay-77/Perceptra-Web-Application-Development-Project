/**
 * Evidence share portal (FR-IN-12..14; BR-20): PIN gate (5 tries → 15-minute
 * lock), incident facts, clip, downloads and fingerprints. Works at 360 px.
 */
import { boot } from '../layouts/bare-shell.js';
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import { url, param, asset } from '../core/urls.js';
import { h, $, fill, icon, wait } from '../core/dom.js';
import { threatBadge, EVENT_LABEL } from '../core/ui.js';
import { attach, busy, setError } from '../core/validate.js';
import { ClipPlayer } from '../components/clip-player.js';
import { SAMPLE_FILE, UX_COPY } from '../mock/data.js';

const LOCK = 'perceptra.pin';
const hooks = { onUnlock: null, onWrongPin: null, onLocked: null };
export function setPortalHooks(next) { Object.assign(hooks, next); }

function lockState() {
  try { return JSON.parse(sessionStorage.getItem(LOCK) || '{"tries":0,"until":0}'); } catch { return { tries: 0, until: 0 }; }
}

function evidence(link) {
  const i = store.incident(link.incidentId);
  const cam = store.camera(i.cameraId);
  const site = store.site(i.siteId);
  $('[data-ev-org]').textContent = `${store.get('org').name} · shared with ${link.recipient}`;
  $('[data-ev-title]').textContent = `${i.id} · ${i.title}`;
  fill($('[data-ev-badges]'), threatBadge(i.level), h('span', { class: 'pc-muted pc-small', text: `Link expires ${clock.date(link.expiresAt)}` }));
  const facts = [['Detected', clock.dateTime(i.detectedAt)], ['Where', `${site?.name || ''} · ${cam?.name || ''}`], ['What', `${EVENT_LABEL[i.eventType] || i.title} (${i.rule}, ${i.confidence}%)`], ['People in view', String(i.people ?? '—')]];
  fill($('[data-ev-facts]'), facts.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })]));
  // eslint-disable-next-line no-new
  new ClipPlayer($('[data-ev-clip]'), { preset: i.scene, zones: cam?.zones || [], start: new Date(Date.parse(i.detectedAt) - 5000).toISOString(), duration: i.clip?.duration || 10, markers: [{ t: 5, level: i.level, label: EVENT_LABEL[i.eventType] || i.title }], caption: cam?.name || '' });
  $('[data-ev-report]').href = url('incident_report', { id: i.id });
  $('[data-ev-file]').href = asset('static/img/demo/evidence-sample.jpg');
  const files = [['Clip (10 s)', i.clip?.sha256], ['Snapshot', SAMPLE_FILE.sha256]].filter(([, s]) => s);
  fill($('[data-ev-hashes]'), files.map(([label, sha]) => h('li', { class: 'd-block' }, h('strong', { class: 'd-block pc-small', text: label }), h('code', { class: 'pc-mono pc-hash', text: sha }))));
}

function unlock(link) {
  $('[data-gate]').hidden = true;
  $('[data-evidence]').hidden = false;
  evidence(link);
  store.update('shareLinks', (l) => l.map((x) => (x.id === link.id ? { ...x, views: x.views + 1 } : x)));
  hooks.onUnlock?.($('[data-evidence]'));
}

function gone(title, text) {
  $('[data-gone]').hidden = false;
  $('[data-gone-title]').textContent = title;
  $('[data-gone-text]').textContent = text;
}

boot(() => {
  const token = param('t');
  const links = store.get('shareLinks');
  const link = token ? links.find((l) => l.token === token) : links.find((l) => l.status === 'active');
  if (!link) { gone('Link not found', 'Check the address, or contact the organisation that shared it.'); return; }
  if (link.status === 'revoked') { gone('Link revoked', 'The sender turned this link off. Please contact them.'); return; }
  if (link.status === 'expired' || Date.parse(link.expiresAt) < clock.nowMs()) { gone('Link expired', UX_COPY.expiredShareLink); return; }
  if (!link.pin) { unlock(link); return; }

  $('[data-gate]').hidden = false;
  $('[data-pin-hint]').textContent = link.pin === '4826' ? 'Demo PIN: 4826' : 'Ask the sender for the PIN.';
  const form = $('[data-pin-form]');
  const lockedUi = (until) => {
    form.pin.disabled = true;
    form.querySelector('[type="submit"]').disabled = true;
    fill($('[data-gate-icon]'), icon('lock-fill'));
    setError(form.pin, `Too many wrong PINs. Try again after ${clock.hm(until)}.`);
    hooks.onLocked?.($('[data-gate-icon]'));
  };
  const st = lockState();
  if (st.until > Date.now()) lockedUi(st.until);
  attach(form, {
    onSubmit: async () => {
      await busy(form.querySelector('[type="submit"]'), () => wait(400));
      if (form.pin.value === link.pin) { sessionStorage.removeItem(LOCK); unlock(link); return; }
      const s = lockState();
      s.tries += 1;
      if (s.tries >= 5) { s.until = Date.now() + 15 * 60000; s.tries = 0; sessionStorage.setItem(LOCK, JSON.stringify(s)); lockedUi(s.until); return; }
      sessionStorage.setItem(LOCK, JSON.stringify(s));
      setError(form.pin, `Wrong PIN. ${5 - s.tries} tries left.`);
      hooks.onWrongPin?.(form.pin);
      document.dispatchEvent(new CustomEvent('perceptra:wrong-code', { detail: { el: form.pin } }));
      form.pin.select();
    }
  });
}, { label: 'Shared evidence' });
