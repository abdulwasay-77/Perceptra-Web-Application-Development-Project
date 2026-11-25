/**
 * Zone editor (FR-ST-11, FR-ST-12, BR-11). Click points on the snapshot to draw
 * a polygon (3–12 points, normalised 0–1, no self-intersection). Keyboard
 * alternative: a table of points with editable x/y percentages (Spec 12.8).
 */
import { h, icon } from '../core/dom.js';
import { drawScene, drawZones, zoneColour } from './scene.js';
import { UX_COPY } from '../mock/data.js';

export const KINDS = { restricted: 'Restricted', cash_counter: 'Cash counter', loitering: 'Loitering', entrance: 'Entrance', ignore: 'Ignore' };

function segmentsCross(p1, p2, p3, p4) {
  const d = (a, b, c) => (c[0] - a[0]) * (b[1] - a[1]) - (b[0] - a[0]) * (c[1] - a[1]);
  const d1 = d(p3, p4, p1); const d2 = d(p3, p4, p2); const d3 = d(p1, p2, p3); const d4 = d(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/** Index of the first edge that crosses another, or -1. */
export function selfIntersection(points) {
  const n = points.length;
  if (n < 4) return -1;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      if (Math.abs(i - j) <= 1 || (i === 0 && j === n - 1)) continue;
      if (segmentsCross(points[i], points[(i + 1) % n], points[j], points[(j + 1) % n])) return i;
    }
  }
  return -1;
}

export class ZoneEditor {
  constructor(host, { camera, onSave, hooks = {} }) {
    this.host = host;
    this.camera = camera;
    this.zones = (camera.zones || []).map((z) => ({ ...z, points: z.points.map((p) => [...p]) }));
    this.onSave = onSave;
    this.hooks = hooks;
    this.draft = null; // { name, kind, dwell, points }
    this.selected = this.zones[0]?.id || null;
    this.badEdge = -1;
    this.build();
    this.render();
  }

  build() {
    this.canvas = h('canvas', { class: 'pc-zone-canvas', width: 960, height: 540, role: 'img', 'aria-label': 'Camera snapshot with zones. Click to add points.' });
    this.canvas.addEventListener('click', (e) => this.addPoint(e));
    this.kind = h('select', { class: 'pc-select', id: 'zone-kind' }, Object.entries(KINDS).map(([k, v]) => h('option', { value: k, text: v })));
    this.name = h('input', { class: 'pc-input', id: 'zone-name', placeholder: 'e.g. Counter', autocomplete: 'off' });
    this.dwell = h('input', { class: 'pc-input', id: 'zone-dwell', type: 'number', min: 30, max: 900, step: 10, value: 120 });
    this.dwellField = h('div', { class: 'pc-field', hidden: true }, h('label', { class: 'pc-label', for: 'zone-dwell', text: 'Loitering time (s)' }), this.dwell, h('span', { class: 'pc-help', text: '30 to 900 seconds' }));
    this.kind.addEventListener('change', () => { this.dwellField.hidden = this.kind.value !== 'loitering'; if (this.draft) this.draft.kind = this.kind.value; this.render(); });
    this.error = h('p', { class: 'pc-error', role: 'alert', hidden: true }, icon('exclamation-circle'), h('span', { text: UX_COPY.zoneSelfIntersection }));
    this.startBtn = h('button', { class: 'btn-pc-tint', type: 'button' }, icon('pentagon'), 'New zone');
    this.finishBtn = h('button', { class: 'btn-pc', type: 'button', disabled: true }, icon('check2'), 'Finish zone');
    this.cancelBtn = h('button', { class: 'btn-pc-tint', type: 'button', hidden: true, text: 'Cancel' });
    this.startBtn.addEventListener('click', () => this.start());
    this.finishBtn.addEventListener('click', () => this.finish());
    this.cancelBtn.addEventListener('click', () => { this.draft = null; this.badEdge = -1; this.render(); });
    this.list = h('ul', { class: 'pc-zone-list' });
    this.pointsTable = h('div', { class: 'pc-zone-points' });
    this.hint = h('p', { class: 'pc-small pc-muted', 'aria-live': 'polite' });
    this.saveBtn = h('button', { class: 'btn-pc', type: 'button' }, icon('cloud-check'), 'Save zones');
    this.saveBtn.addEventListener('click', () => this.save());

    this.host.replaceChildren(
      h('div', { class: 'pc-zone-layout' },
        h('div', {}, h('div', { class: 'pc-zone-stage' }, this.canvas), this.hint, this.error,
          h('div', { class: 'pc-zone-legend' }, Object.entries(KINDS).map(([k, v]) => h('span', {}, h('span', { class: 'pc-zone-swatch', vars: { '--swatch': zoneColour(k) } }), v)))),
        h('div', { class: 'pc-zone-side' },
          h('div', { class: 'pc-field' }, h('label', { class: 'pc-label', for: 'zone-name', text: 'Zone name' }), this.name),
          h('div', { class: 'pc-field' }, h('label', { class: 'pc-label', for: 'zone-kind', text: 'Kind' }), this.kind),
          this.dwellField,
          h('div', { class: 'd-flex flex-wrap gap-2 mb-3' }, this.startBtn, this.finishBtn, this.cancelBtn),
          h('h3', { class: 'mb-1', text: 'Zones' }), this.list,
          h('h3', { class: 'mt-3 mb-1', text: 'Points (%)' }), this.pointsTable,
          h('div', { class: 'mt-3' }, this.saveBtn))));
  }

  start() {
    this.draft = { id: `zn-${Date.now()}`, name: this.name.value.trim() || KINDS[this.kind.value], kind: this.kind.value, dwell: Number(this.dwell.value) || 120, points: [] };
    this.selected = null;
    this.render();
    this.canvas.focus?.();
  }

  addPoint(e) {
    if (!this.draft) return;
    if (this.draft.points.length >= 12) return;
    const r = this.canvas.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    const pts = this.draft.points;
    if (pts.length >= 3) {
      const [fx, fy] = pts[0];
      if (Math.hypot((fx - x) * r.width, (fy - y) * r.height) < 14) { this.finish(); return; }
    }
    pts.push([+x.toFixed(3), +y.toFixed(3)]);
    this.hooks.onPoint?.(this.canvas, pts.length);
    this.render();
  }

  finish() {
    const d = this.draft;
    if (!d || d.points.length < 3) return;
    const bad = selfIntersection(d.points);
    if (bad >= 0) { this.badEdge = bad; this.render(); this.hooks.onInvalid?.(this.canvas, bad); return; }
    d.name = this.name.value.trim() || d.name;
    d.kind = this.kind.value;
    if (d.kind === 'loitering') d.dwell = Math.min(900, Math.max(30, Number(this.dwell.value) || 120));
    this.zones.push(d);
    this.selected = d.id;
    this.draft = null;
    this.badEdge = -1;
    this.name.value = '';
    this.render();
  }

  render() {
    const editing = Boolean(this.draft);
    this.startBtn.hidden = editing;
    this.finishBtn.hidden = !editing;
    this.cancelBtn.hidden = !editing;
    this.finishBtn.disabled = !editing || this.draft.points.length < 3;
    this.error.hidden = this.badEdge < 0;
    this.hint.textContent = editing
      ? `Click to add points (${this.draft.points.length}/12). Click the first point or Finish to close.`
      : 'Choose New zone, then click on the image.';

    drawScene(this.canvas, { preset: this.camera.status === 'online' ? this.camera.scene : 'storeroom', zones: [], skeletons: 0.35, boxes: 0 });
    const ctx = this.canvas.getContext('2d');
    drawZones(ctx, this.canvas.width, this.canvas.height, this.zones);
    const sel = this.zones.find((z) => z.id === this.selected);
    if (sel) this.outline(ctx, sel.points, zoneColour(sel.kind), true);
    if (this.draft) this.outline(ctx, this.draft.points, zoneColour(this.draft.kind), false);

    this.list.replaceChildren(...(this.zones.length ? this.zones.map((z) => h('li', { class: z.id === this.selected ? 'is-selected' : '' },
      h('button', { class: 'pc-zone-pick', type: 'button', 'aria-pressed': String(z.id === this.selected), onclick: () => { this.selected = z.id; this.render(); } },
        h('span', { class: 'pc-zone-swatch', vars: { '--swatch': zoneColour(z.kind) } }), h('span', { class: 'pc-clamp-1', text: z.name }), h('span', { class: 'pc-muted pc-small', text: KINDS[z.kind] + (z.kind === 'loitering' ? ` · ${z.dwell || 120} s` : '') })),
      h('button', { class: 'pc-close', type: 'button', 'aria-label': `Delete zone ${z.name}`, onclick: () => { this.zones = this.zones.filter((x) => x.id !== z.id); if (this.selected === z.id) this.selected = this.zones[0]?.id || null; this.render(); } }, icon('trash'))))
      : [h('li', { class: 'pc-muted pc-small', text: 'No zones yet.' })]));
    this.renderPoints();
  }

  outline(ctx, pts, colour, closed) {
    const w = this.canvas.width; const hgt = this.canvas.height;
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * hgt) : ctx.moveTo(x * w, y * hgt)));
    if (closed) ctx.closePath();
    ctx.stroke();
    if (this.badEdge >= 0 && !closed && this.draft) {
      const a = pts[this.badEdge]; const b = pts[(this.badEdge + 1) % pts.length];
      ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--pc-critical').trim();
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(a[0] * w, a[1] * hgt); ctx.lineTo(b[0] * w, b[1] * hgt); ctx.stroke();
    }
    pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x * w, y * hgt, 6, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  }

  renderPoints() {
    const target = this.draft || this.zones.find((z) => z.id === this.selected);
    if (!target || !target.points.length) { this.pointsTable.replaceChildren(h('p', { class: 'pc-muted pc-small', text: 'Select a zone to edit its points.' })); return; }
    const input = (i, axis) => {
      const el = h('input', { class: 'pc-input', type: 'number', min: 0, max: 100, step: 0.1, 'aria-label': `Point ${i + 1} ${axis === 0 ? 'x' : 'y'} percent` });
      el.value = (target.points[i][axis] * 100).toFixed(1);
      el.addEventListener('change', () => {
        target.points[i][axis] = Math.min(1, Math.max(0, Number(el.value) / 100));
        this.badEdge = this.draft ? -1 : this.badEdge;
        const bad = selfIntersection(target.points);
        this.error.hidden = bad < 0;
        this.render();
      });
      return el;
    };
    this.pointsTable.replaceChildren(h('table', { class: 'pc-table' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: '#' }), h('th', { scope: 'col', text: 'x %' }), h('th', { scope: 'col', text: 'y %' }))),
      h('tbody', {}, target.points.map((_, i) => h('tr', {}, h('td', { text: String(i + 1) }), h('td', {}, input(i, 0)), h('td', {}, input(i, 1)))))));
  }

  save() {
    const bad = this.zones.findIndex((z) => selfIntersection(z.points) >= 0);
    if (bad >= 0) { this.error.hidden = false; this.selected = this.zones[bad].id; this.render(); this.error.hidden = false; return; }
    this.onSave?.(this.zones, this.saveBtn);
  }
}
