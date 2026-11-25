/**
 * Privacy-safe camera scenes on <canvas>: never photos of people.
 * Night CCTV look, 17-keypoint stick figures, detection boxes and zones.
 * All colours come from the --pc-scene-* / --pc-zone-* tokens.
 */

let palette = null;
function colours() {
  if (palette) return palette;
  const cs = getComputedStyle(document.documentElement);
  const v = (name) => cs.getPropertyValue(name).trim();
  palette = {
    top: v('--pc-scene-top'), bottom: v('--pc-scene-bottom'), wire: v('--pc-scene-wire'), glass: v('--pc-scene-glass'),
    skeleton: v('--pc-scene-skeleton'), joint: v('--pc-scene-joint'), person: v('--pc-scene-person'), weapon: v('--pc-scene-weapon'),
    counter: v('--pc-zone-counter'), restricted: v('--pc-zone-restricted'), entrance: v('--pc-zone-entrance'), ignore: v('--pc-zone-ignore'),
    loiter: v('--pc-zone-loiter'), scrim: v('--pc-night-scrim-strong'), text: v('--pc-on-gradient'), muted: v('--pc-night-muted'),
    font: v('--pc-font-ui'), display: v('--pc-font-display'), white: v('--pc-white')
  };
  return palette;
}

/** Colour for a zone kind (also used by the zone editor legend). */
export function zoneColour(kind) {
  const c = colours();
  return { cash_counter: c.counter, restricted: c.restricted, entrance: c.entrance, ignore: c.ignore, loitering: c.loiter }[kind] || c.counter;
}

function withAlpha(colour, alpha) {
  const hex = colour.replace('#', '');
  if (hex.length !== 6) return colour;
  const n = parseInt(hex, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function hatch(ctx, colour) {
  const p = document.createElement('canvas');
  p.width = 12; p.height = 12;
  const g = p.getContext('2d');
  g.strokeStyle = withAlpha(colour, 0.45);
  g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(0, 12); g.lineTo(12, 0); g.stroke();
  return ctx.createPattern(p, 'repeat');
}

function skeleton(ctx, w, h, a) {
  const c = colours();
  const ph = a.phase || 0;
  const cx = (a.cx + Math.cos(ph * 0.8) * 0.005) * w;
  const cy = (a.cy + Math.sin(ph) * 0.006) * h;
  const s = (a.scale || 1) * (h / 360);
  const P = {
    nose: [cx, cy - 58 * s], lEye: [cx - 4 * s, cy - 62 * s], rEye: [cx + 4 * s, cy - 62 * s], lEar: [cx - 8 * s, cy - 60 * s], rEar: [cx + 8 * s, cy - 60 * s],
    lSh: [cx - 18 * s, cy - 38 * s], rSh: [cx + 18 * s, cy - 38 * s], lEl: [cx - 26 * s, cy - 14 * s], rEl: [cx + 26 * s, cy - 14 * s],
    lWr: [cx - 22 * s, cy + 8 * s], rWr: [cx + 22 * s, cy + 8 * s], lHip: [cx - 12 * s, cy + 6 * s], rHip: [cx + 12 * s, cy + 6 * s],
    lKn: [cx - 14 * s, cy + 38 * s], rKn: [cx + 14 * s, cy + 38 * s], lAn: [cx - 16 * s, cy + 70 * s], rAn: [cx + 16 * s, cy + 70 * s]
  };
  if (a.pose === 'arm_out') {
    const j = Math.sin(ph * 1.6) * 2 * s;
    P.rEl = [cx + 34 * s, cy - 36 * s + j]; P.rWr = [cx + 62 * s, cy - 38 * s + j];
    P.lEl = [cx - 24 * s, cy - 18 * s]; P.lWr = [cx - 16 * s, cy - 4 * s];
  } else if (a.pose === 'hands_up') {
    const wv = Math.sin(ph * 1.4) * 3 * s;
    P.lEl = [cx - 26 * s, cy - 58 * s]; P.rEl = [cx + 26 * s, cy - 58 * s];
    P.lWr = [cx - 22 * s + wv, cy - 86 * s]; P.rWr = [cx + 22 * s - wv, cy - 86 * s];
  }
  const bones = [['nose', 'lEye'], ['nose', 'rEye'], ['lEye', 'lEar'], ['rEye', 'rEar'], ['lSh', 'rSh'], ['lSh', 'lEl'], ['lEl', 'lWr'], ['rSh', 'rEl'], ['rEl', 'rWr'],
    ['lSh', 'lHip'], ['rSh', 'rHip'], ['lHip', 'rHip'], ['lHip', 'lKn'], ['lKn', 'lAn'], ['rHip', 'rKn'], ['rKn', 'rAn']];
  ctx.save();
  ctx.globalAlpha = a.alpha ?? 1;
  ctx.strokeStyle = c.skeleton;
  ctx.lineWidth = Math.max(1.6, 2.2 * (w / 640));
  ctx.lineCap = 'round';
  bones.forEach(([p, q]) => { ctx.beginPath(); ctx.moveTo(...P[p]); ctx.lineTo(...P[q]); ctx.stroke(); });
  ctx.beginPath(); ctx.arc(P.nose[0], P.nose[1], 9 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = c.joint;
  const r = Math.max(2, 2.6 * (w / 640));
  Object.values(P).forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
  ctx.restore();
}

function box(ctx, w, h, b, alpha = 1) {
  const c = colours();
  const [x, y, bw, bh] = [b.x * w, b.y * h, b.w * w, b.h * h];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = b.colour;
  ctx.lineWidth = Math.max(1.5, 2 * (w / 640));
  ctx.strokeRect(x, y, bw, bh);
  const fs = Math.max(10, Math.round(12 * (w / 640)));
  ctx.font = `600 ${fs}px ${c.font}`;
  const tw = ctx.measureText(b.label).width;
  const pad = 6 * (w / 640);
  const ph = fs + 6;
  const py = Math.max(0, y - ph);
  ctx.fillStyle = b.colour;
  ctx.fillRect(x, py, tw + pad * 2, ph);
  ctx.fillStyle = c.white;
  ctx.fillText(b.label, x + pad, py + fs + 1);
  ctx.restore();
}

function room(ctx, w, h, preset) {
  const c = colours();
  ctx.save();
  ctx.strokeStyle = c.wire;
  ctx.lineWidth = Math.max(1, 1.4 * (w / 640));
  ctx.beginPath(); ctx.moveTo(0, h * 0.36); ctx.lineTo(w, h * 0.36); ctx.stroke();
  if (preset === 'cash_counter_robbery' || preset === 'webcam') {
    ctx.strokeStyle = c.glass;
    ctx.strokeRect(w * 0.16, h * 0.44, w * 0.56, h * 0.36);
    ctx.beginPath(); ctx.moveTo(w * 0.16, h * 0.54); ctx.lineTo(w * 0.72, h * 0.54); ctx.stroke();
    ctx.strokeStyle = c.wire;
    ctx.strokeRect(w * 0.76, h * 0.08, w * 0.18, h * 0.22);
  } else if (preset === 'entrance' || preset === 'entrance_weapon') {
    ctx.strokeRect(w * 0.1, h * 0.14, w * 0.32, h * 0.7);
    ctx.beginPath(); ctx.moveTo(w * 0.26, h * 0.14); ctx.lineTo(w * 0.26, h * 0.84); ctx.stroke();
    for (let i = 0; i < 3; i += 1) ctx.strokeRect(w * 0.54, h * (0.28 + i * 0.18), w * 0.36, h * 0.12);
  } else if (preset === 'storeroom') {
    for (let i = 0; i < 4; i += 1) {
      ctx.strokeRect(w * 0.12, h * (0.2 + i * 0.15), w * 0.28, h * 0.11);
      ctx.strokeRect(w * 0.58, h * (0.2 + i * 0.15), w * 0.28, h * 0.11);
    }
  }
  ctx.restore();
}

/** Draw zone polygons (normalised 0..1 points). */
export function drawZones(ctx, w, h, zones, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  zones.forEach((z) => {
    if (!z.points || z.points.length < 3) return;
    const col = zoneColour(z.kind);
    ctx.beginPath();
    z.points.forEach(([px, py], i) => (i ? ctx.lineTo(px * w, py * h) : ctx.moveTo(px * w, py * h)));
    ctx.closePath();
    ctx.fillStyle = z.kind === 'ignore' ? hatch(ctx, col) : withAlpha(col, 0.18);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.setLineDash(z.kind === 'ignore' ? [4, 4] : [6, 4]);
    ctx.lineWidth = Math.max(1.5, 2 * (w / 640));
    ctx.stroke();
    ctx.setLineDash([]);
  });
  ctx.restore();
}

const ACTORS = {
  cash_counter_robbery: {
    people: [{ cx: 0.3, cy: 0.56, scale: 0.95, pose: 'arm_out' }, { cx: 0.58, cy: 0.54, scale: 0.92, pose: 'hands_up', offset: 1.1 }],
    boxes: [{ x: 0.21, y: 0.3, w: 0.19, h: 0.5, label: 'person 0.94' }, { x: 0.49, y: 0.24, w: 0.18, h: 0.54, label: 'person 0.91' }, { x: 0.37, y: 0.41, w: 0.09, h: 0.08, label: 'pistol 0.81', weapon: true }]
  },
  entrance_weapon: {
    people: [{ cx: 0.34, cy: 0.56, scale: 0.92, pose: 'arm_out' }, { cx: 0.66, cy: 0.58, scale: 0.88, pose: 'standing', offset: 0.7 }],
    boxes: [{ x: 0.25, y: 0.31, w: 0.18, h: 0.49, label: 'person 0.93' }, { x: 0.41, y: 0.43, w: 0.08, h: 0.07, label: 'knife 0.86', weapon: true }]
  },
  entrance: { people: [{ cx: 0.62, cy: 0.56, scale: 0.9, pose: 'standing' }], boxes: [{ x: 0.54, y: 0.32, w: 0.16, h: 0.48, label: 'person 0.94' }] },
  storeroom: { people: [{ cx: 0.46, cy: 0.58, scale: 0.86, pose: 'standing' }], boxes: [{ x: 0.38, y: 0.35, w: 0.16, h: 0.46, label: 'person 0.89' }] },
  webcam: { people: [{ cx: 0.48, cy: 0.56, scale: 1, pose: 'standing' }], boxes: [{ x: 0.39, y: 0.29, w: 0.18, h: 0.52, label: 'person 0.96' }] }
};

/**
 * Draw a scene.
 * @param {HTMLCanvasElement} canvas
 * @param {{preset?: string, zones?: Array, phase?: number, skeletons?: boolean|number, boxes?: boolean|number, showZones?: boolean|number, caption?: string, offlineText?: string}} o
 * Overlay flags accept 0..1 so layers can fade.
 */
export function drawScene(canvas, o = {}) {
  if (!canvas?.getContext) return;
  const ctx = canvas.getContext('2d');
  const c = colours();
  const w = canvas.width;
  const h = canvas.height;
  const preset = o.preset || 'cash_counter_robbery';
  const a = (v) => (v === undefined ? 1 : Number(v));

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, c.top);
  bg.addColorStop(1, c.bottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (preset === 'offline') {
    ctx.save();
    ctx.strokeStyle = c.wire;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, h); ctx.moveTo(w, 0); ctx.lineTo(0, h); ctx.stroke();
    ctx.fillStyle = c.muted;
    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.max(12, Math.round(16 * (w / 640)))}px ${c.display}`;
    if (o.offlineText !== '') ctx.fillText(o.offlineText || 'No signal', w / 2, h / 2 + 4);
    ctx.restore();
    return;
  }

  room(ctx, w, h, preset);
  if (a(o.showZones) > 0 && o.zones?.length) drawZones(ctx, w, h, o.zones, a(o.showZones));

  const scene = ACTORS[preset];
  if (scene) {
    if (a(o.skeletons) > 0) scene.people.forEach((p) => skeleton(ctx, w, h, { ...p, phase: (o.phase || 0) + (p.offset || 0), alpha: a(o.skeletons) }));
    if (a(o.boxes) > 0) scene.boxes.forEach((b) => box(ctx, w, h, { ...b, colour: b.weapon ? c.weapon : c.person }, a(o.boxes)));
  }

  if (o.caption) {
    const barH = Math.max(22, Math.round(28 * (h / 360)));
    ctx.fillStyle = c.scrim;
    ctx.fillRect(0, h - barH, w, barH);
    ctx.fillStyle = c.text;
    ctx.font = `500 ${Math.max(10, Math.round(12 * (w / 640)))}px ${c.font}`;
    ctx.fillText(o.caption, 10, h - Math.round(barH * 0.32));
  }
}

/** Draw every <canvas data-scene="preset"> inside root once. */
export function drawStaticScenes(root = document) {
  root.querySelectorAll('canvas[data-scene]').forEach((cv) => drawScene(cv, { preset: cv.dataset.scene, caption: cv.dataset.caption || '' }));
}
