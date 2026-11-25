/**
 * Printable incident report (Spec Appendix C.4). Phase 2 renders this with WeasyPrint.
 */
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';
import { url, param } from '../core/urls.js';
import { h, $, fill } from '../core/dom.js';
import { EVENT_LABEL, LEVEL_LABEL, STATUS } from '../core/ui.js';
import { drawScene } from '../components/scene.js';

const i = store.incident(param('id')) || store.get('incidents')[0];
if (i) {
  const cam = store.camera(i.cameraId);
  const site = store.site(i.siteId);
  document.title = `${i.id} report · Perceptra`;
  $('[data-generated]').textContent = `Generated ${clock.dateTime(clock.now())}`;
  $('[data-r-title]').textContent = `${i.id} · ${i.title}`;
  $('[data-r-sub]').textContent = `${store.get('org').name} · ${site?.name || ''} · ${cam?.name || ''}`;
  drawScene($('[data-r-snap]'), { preset: i.scene, zones: cam?.zones || [], phase: 9, caption: `${cam?.name || ''} · ${clock.time(i.detectedAt)}` });
  const facts = [['Detected', clock.dateTime(i.detectedAt)], ['Event', EVENT_LABEL[i.eventType] || i.title], ['Threat', LEVEL_LABEL[i.level]], ['Status', STATUS[i.status]?.label || i.status],
    ['Rule', `${i.rule} · ${i.confidence}%`], ['Zone', i.zone || '—'], ['People', String(i.people ?? '—')], ['Acknowledged by', i.ackBy || '—']];
  fill($('[data-r-facts]'), facts.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })]));
  $('[data-r-summary]').textContent = i.aiSummary || `${EVENT_LABEL[i.eventType] || i.title} detected on ${cam?.name || 'a camera'} at ${clock.time(i.detectedAt)} (${i.level}, ${i.confidence}%).`;
  fill($('[data-r-timeline]'), i.timeline.map((t) => h('li', {}, h('time', { text: clock.time(t.at) }), h('span', { class: 'pc-tl-text' }, t.text, h('span', { class: 'pc-tl-actor', text: t.by })))));
  const files = [i.clip?.ready ? ['Clip (10 s)', i.clip.sha256] : null, ...(i.snapshots || []).map((s) => [`Snapshot ${clock.time(s.at)}`, s.sha256])].filter(Boolean);
  fill($('[data-r-hashes]'), files.length ? files.map(([f, s]) => h('tr', {}, h('td', { text: f }), h('td', { class: 'pc-mono', text: s }))) : h('tr', {}, h('td', { colspan: 2, text: 'No files yet.' })));
  $('[data-back]').href = url('incident', { id: i.id });
}
$('[data-print]').addEventListener('click', () => window.print());
