/**
 * Perceptra Phase 1 — Privacy-Safe Camera Scene Renderer (F-08 / F-07, Section 6.10)
 * Never uses photos of people. Draws synthetic night-vision CCTV scenes on <canvas>:
 * - Dark gradient (#1B2542 -> #0D1428) with architectural outlines (counter, shelves, doorway)
 * - 17-keypoint stick-figure skeletons in #C7D2FE with joint dots (poses: standing, arm-out, hands-up)
 * - Person bounding boxes in #818CF8 ("person 0.94")
 * - Weapon bounding boxes in #F04438 ("pistol 0.81" or "knife 0.86")
 * - Cash-counter zone: dashed orange #F79009 polygon with 22% fill
 * - Ignore zone: grey hatching
 * - Caption strip: "Cash counter · 21:42:07"
 * - Offline cameras: "No signal" screen
 */

function createHatchPattern(ctx, color = 'rgba(148, 163, 184, 0.35)') {
  const patCanvas = document.createElement('canvas');
  patCanvas.width = 12;
  patCanvas.height = 12;
  const pctx = patCanvas.getContext('2d');
  pctx.strokeStyle = color;
  pctx.lineWidth = 1.5;
  pctx.beginPath();
  pctx.moveTo(0, 12);
  pctx.lineTo(12, 0);
  pctx.stroke();
  return ctx.createPattern(patCanvas, 'repeat');
}

/**
 * Draw a 17-keypoint human skeleton inside normalized coordinates (0..1).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {{ cx: number, cy: number, scale: number, pose: 'standing'|'arm_out'|'hands_up', phase?: number }} actor
 */
function drawSkeleton17(ctx, w, h, actor) {
  const phase = actor.phase || 0;
  const breathe = Math.sin(phase) * 0.006;
  const sway = Math.cos(phase * 0.8) * 0.005;
  const cx = (actor.cx + sway) * w;
  const cy = (actor.cy + breathe) * h;
  const s = (actor.scale || 1) * (h / 360);

  // 17 COCO keypoints relative to pelvis/torso center (cx, cy)
  const pts = {
    nose: [cx, cy - 58 * s],
    leftEye: [cx - 4 * s, cy - 62 * s],
    rightEye: [cx + 4 * s, cy - 62 * s],
    leftEar: [cx - 8 * s, cy - 60 * s],
    rightEar: [cx + 8 * s, cy - 60 * s],
    leftShoulder: [cx - 18 * s, cy - 38 * s],
    rightShoulder: [cx + 18 * s, cy - 38 * s],
    leftElbow: [cx - 26 * s, cy - 14 * s],
    rightElbow: [cx + 26 * s, cy - 14 * s],
    leftWrist: [cx - 22 * s, cy + 8 * s],
    rightWrist: [cx + 22 * s, cy + 8 * s],
    leftHip: [cx - 12 * s, cy + 6 * s],
    rightHip: [cx + 12 * s, cy + 6 * s],
    leftKnee: [cx - 14 * s, cy + 38 * s],
    rightKnee: [cx + 14 * s, cy + 38 * s],
    leftAnkle: [cx - 16 * s, cy + 70 * s],
    rightAnkle: [cx + 16 * s, cy + 70 * s]
  };

  if (actor.pose === 'arm_out') {
    // Right arm extended horizontally holding weapon/object
    const extendJitter = Math.sin(phase * 1.6) * 2 * s;
    pts.rightElbow = [cx + 34 * s, cy - 36 * s + extendJitter];
    pts.rightWrist = [cx + 62 * s, cy - 38 * s + extendJitter];
    pts.leftElbow = [cx - 24 * s, cy - 18 * s];
    pts.leftWrist = [cx - 16 * s, cy - 4 * s];
  } else if (actor.pose === 'hands_up') {
    // Both arms raised above head (R-HUP-1)
    const wave = Math.sin(phase * 1.4) * 3 * s;
    pts.leftElbow = [cx - 26 * s, cy - 58 * s];
    pts.rightElbow = [cx + 26 * s, cy - 58 * s];
    pts.leftWrist = [cx - 22 * s + wave, cy - 86 * s];
    pts.rightWrist = [cx + 22 * s - wave, cy - 86 * s];
  }

  const bones = [
    ['nose', 'leftEye'],
    ['nose', 'rightEye'],
    ['leftEye', 'leftEar'],
    ['rightEye', 'rightEar'],
    ['nose', 'leftShoulder'],
    ['nose', 'rightShoulder'],
    ['leftShoulder', 'rightShoulder'],
    ['leftShoulder', 'leftElbow'],
    ['leftElbow', 'leftWrist'],
    ['rightShoulder', 'rightElbow'],
    ['rightElbow', 'rightWrist'],
    ['leftShoulder', 'leftHip'],
    ['rightShoulder', 'rightHip'],
    ['leftHip', 'rightHip'],
    ['leftHip', 'leftKnee'],
    ['leftKnee', 'leftAnkle'],
    ['rightHip', 'rightKnee'],
    ['rightKnee', 'rightAnkle']
  ];

  ctx.save();
  ctx.strokeStyle = '#C7D2FE';
  ctx.lineWidth = Math.max(1.6, 2.2 * (w / 640));
  ctx.lineCap = 'round';

  bones.forEach(([a, b]) => {
    const p1 = pts[a];
    const p2 = pts[b];
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.stroke();
  });

  // Draw head circle
  ctx.beginPath();
  ctx.arc(pts.nose[0], pts.nose[1], 9 * s, 0, Math.PI * 2);
  ctx.stroke();

  // Draw 17 joint dots
  ctx.fillStyle = '#E0E7FF';
  const dotRadius = Math.max(2, 2.8 * (w / 640));
  Object.values(pts).forEach(([px, py]) => {
    ctx.beginPath();
    ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
  return pts;
}

/**
 * Draw a bounding box with a top pill label.
 */
function drawDetectionBox(ctx, w, h, { x, y, bw, bh, color, label }) {
  const rx = x * w;
  const ry = y * h;
  const rw = bw * w;
  const rh = bh * h;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, 2 * (w / 640));
  ctx.strokeRect(rx, ry, rw, rh);

  const fontSize = Math.max(10, Math.round(12 * (w / 640)));
  ctx.font = `600 ${fontSize}px "Inter", system-ui, sans-serif`;
  const textWidth = ctx.measureText(label).width;
  const padX = 6 * (w / 640);
  const pillH = fontSize + 6;
  const pillY = Math.max(0, ry - pillH);

  ctx.fillStyle = color;
  ctx.fillRect(rx, pillY, textWidth + padX * 2, pillH);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(label, rx + padX, pillY + fontSize + 1);
  ctx.restore();
}

/**
 * Draw architectural background grid, shelves, doors, and counter lines.
 */
function drawRoomWireframe(ctx, w, h, preset) {
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = Math.max(1, 1.4 * (w / 640));

  // Perspective floor horizon
  ctx.beginPath();
  ctx.moveTo(0, h * 0.36);
  ctx.lineTo(w, h * 0.36);
  ctx.stroke();

  if (preset === 'cash_counter_robbery' || preset === 'webcam') {
    // Retail glass display counter
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
    ctx.strokeRect(w * 0.16, h * 0.44, w * 0.56, h * 0.36);
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.54);
    ctx.lineTo(w * 0.72, h * 0.54);
    ctx.stroke();

    // Wall TV outline top-right
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.30)';
    ctx.strokeRect(w * 0.76, h * 0.08, w * 0.18, h * 0.22);
  } else if (preset === 'entrance' || preset === 'entrance_weapon') {
    // Double glass entrance doors + display shelves
    ctx.strokeRect(w * 0.10, h * 0.14, w * 0.32, h * 0.70);
    ctx.beginPath();
    ctx.moveTo(w * 0.26, h * 0.14);
    ctx.lineTo(w * 0.26, h * 0.84);
    ctx.stroke();

    // Right aisle shelves
    for (let i = 0; i < 3; i += 1) {
      ctx.strokeRect(w * 0.54, h * (0.28 + i * 0.18), w * 0.36, h * 0.12);
    }
  } else if (preset === 'storeroom') {
    // Storage racks left and right
    for (let i = 0; i < 4; i += 1) {
      ctx.strokeRect(w * 0.12, h * (0.20 + i * 0.15), w * 0.28, h * 0.11);
      ctx.strokeRect(w * 0.58, h * (0.20 + i * 0.15), w * 0.28, h * 0.11);
    }
  }

  ctx.restore();
}

/**
 * Draw polygon zones (cash_counter, ignore, restricted, entrance, loiter).
 */
function drawZones(ctx, w, h, preset, customZones) {
  ctx.save();

  if (Array.isArray(customZones) && customZones.length > 0) {
    customZones.forEach((zone) => {
      if (!Array.isArray(zone.points) || zone.points.length < 3) return;
      ctx.beginPath();
      zone.points.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px * w, py * h);
        else ctx.lineTo(px * w, py * h);
      });
      ctx.closePath();

      if (zone.type === 'ignore') {
        ctx.fillStyle = createHatchPattern(ctx, 'rgba(148, 163, 184, 0.45)');
        ctx.fill();
        ctx.strokeStyle = '#94A3B8';
        ctx.setLineDash([4, 4]);
      } else if (zone.type === 'restricted' || zone.type === 'intrusion') {
        ctx.fillStyle = 'rgba(240, 68, 56, 0.18)';
        ctx.fill();
        ctx.strokeStyle = '#F04438';
        ctx.setLineDash([6, 4]);
      } else if (zone.type === 'entrance') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.fill();
        ctx.strokeStyle = '#38BDF8';
        ctx.setLineDash([6, 4]);
      } else {
        // cash_counter or loiter
        ctx.fillStyle = 'rgba(247, 144, 9, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#F79009';
        ctx.setLineDash([6, 4]);
      }
      ctx.lineWidth = Math.max(1.5, 2 * (w / 640));
      ctx.stroke();
      ctx.setLineDash([]);
    });
    ctx.restore();
    return;
  }

  // Default preset zones
  if (preset === 'cash_counter_robbery') {
    // Cash-counter zone: dashed orange #F79009 polygon with 22% fill
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.34);
    ctx.lineTo(w * 0.74, h * 0.34);
    ctx.lineTo(w * 0.78, h * 0.86);
    ctx.lineTo(w * 0.10, h * 0.86);
    ctx.closePath();
    ctx.fillStyle = 'rgba(247, 144, 9, 0.22)';
    ctx.fill();
    ctx.strokeStyle = '#F79009';
    ctx.lineWidth = Math.max(1.5, 2 * (w / 640));
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ignore zone: grey hatching over Wall TV
    ctx.beginPath();
    ctx.rect(w * 0.76, h * 0.08, w * 0.18, h * 0.22);
    ctx.fillStyle = createHatchPattern(ctx, 'rgba(148, 163, 184, 0.45)');
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (preset === 'entrance' || preset === 'entrance_weapon') {
    ctx.beginPath();
    ctx.rect(w * 0.48, h * 0.26, w * 0.42, h * 0.60);
    ctx.fillStyle = 'rgba(247, 144, 9, 0.16)';
    ctx.fill();
    ctx.strokeStyle = '#F79009';
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (preset === 'storeroom') {
    ctx.beginPath();
    ctx.rect(w * 0.12, h * 0.16, w * 0.76, h * 0.70);
    ctx.fillStyle = 'rgba(240, 68, 56, 0.14)';
    ctx.fill();
    ctx.strokeStyle = '#F04438';
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/**
 * Render a Perceptra Night Scan CCTV scene onto a <canvas>.
 * @param {HTMLCanvasElement} canvas
 * @param {{
 *   preset?: 'cash_counter_robbery'|'entrance'|'entrance_weapon'|'storeroom'|'webcam'|'offline',
 *   caption?: string,
 *   phase?: number,
 *   showSkeletons?: boolean,
 *   showBoxes?: boolean,
 *   showZones?: boolean,
 *   zones?: Array<object>,
 *   showCaption?: boolean
 * }} [opts]
 */
export function drawSceneToCanvas(canvas, opts = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width || 640;
  const h = canvas.height || 360;
  const preset = opts.preset || 'cash_counter_robbery';
  const phase = opts.phase || 0;
  const showSkeletons = opts.showSkeletons !== false;
  const showBoxes = opts.showBoxes !== false;
  const showZones = opts.showZones !== false;
  const showCaption = opts.showCaption !== false;

  // 1. Dark night-vision gradient (#1B2542 -> #0D1428)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, '#1B2542');
  bgGrad.addColorStop(1, '#0D1428');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Offline camera state
  if (preset === 'offline') {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, h);
    ctx.moveTo(w, 0);
    ctx.lineTo(0, h);
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    const fontSize = Math.max(12, Math.round(16 * (w / 640)));
    ctx.font = `600 ${fontSize}px "Space Grotesk", "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('NO SIGNAL · RTSP STREAM OFFLINE', w / 2, h / 2 - 4);

    ctx.fillStyle = '#64748B';
    ctx.font = `400 ${Math.max(10, Math.round(12 * (w / 640)))}px "Inter", sans-serif`;
    ctx.fillText(opts.caption || 'Back door · Offline since 20:15', w / 2, h / 2 + 18);
    ctx.restore();
    return;
  }

  // 2. Room architectural wireframe
  drawRoomWireframe(ctx, w, h, preset);

  // 3. Detection zones
  if (showZones) {
    drawZones(ctx, w, h, preset, opts.zones);
  }

  // 4. Actors (17-point skeletons) & Bounding Boxes
  if (preset === 'cash_counter_robbery') {
    if (showSkeletons) {
      drawSkeleton17(ctx, w, h, { cx: 0.30, cy: 0.56, scale: 0.95, pose: 'arm_out', phase });
      drawSkeleton17(ctx, w, h, { cx: 0.58, cy: 0.54, scale: 0.92, pose: 'hands_up', phase: phase + 1.1 });
    }
    if (showBoxes) {
      drawDetectionBox(ctx, w, h, { x: 0.21, y: 0.30, bw: 0.19, bh: 0.50, color: '#818CF8', label: 'person 0.94' });
      drawDetectionBox(ctx, w, h, { x: 0.49, y: 0.24, bw: 0.18, bh: 0.54, color: '#818CF8', label: 'person 0.91' });
      drawDetectionBox(ctx, w, h, { x: 0.37, y: 0.41, bw: 0.09, bh: 0.08, color: '#F04438', label: 'pistol 0.81' });
    }
  } else if (preset === 'entrance_weapon') {
    if (showSkeletons) {
      drawSkeleton17(ctx, w, h, { cx: 0.34, cy: 0.56, scale: 0.92, pose: 'arm_out', phase });
      drawSkeleton17(ctx, w, h, { cx: 0.66, cy: 0.58, scale: 0.88, pose: 'standing', phase: phase + 0.7 });
    }
    if (showBoxes) {
      drawDetectionBox(ctx, w, h, { x: 0.25, y: 0.31, bw: 0.18, bh: 0.49, color: '#818CF8', label: 'person 0.93' });
      drawDetectionBox(ctx, w, h, { x: 0.41, y: 0.43, bw: 0.08, bh: 0.07, color: '#F04438', label: 'knife 0.86' });
    }
  } else if (preset === 'entrance') {
    if (showSkeletons) {
      drawSkeleton17(ctx, w, h, { cx: 0.62, cy: 0.56, scale: 0.90, pose: 'standing', phase });
    }
    if (showBoxes) {
      drawDetectionBox(ctx, w, h, { x: 0.54, y: 0.32, bw: 0.16, bh: 0.48, color: '#818CF8', label: 'person 0.94' });
    }
  } else if (preset === 'storeroom') {
    if (showSkeletons) {
      drawSkeleton17(ctx, w, h, { cx: 0.46, cy: 0.58, scale: 0.86, pose: 'standing', phase });
    }
    if (showBoxes) {
      drawDetectionBox(ctx, w, h, { x: 0.38, y: 0.35, bw: 0.16, bh: 0.46, color: '#818CF8', label: 'person 0.89' });
    }
  } else if (preset === 'webcam') {
    if (showSkeletons) {
      drawSkeleton17(ctx, w, h, { cx: 0.48, cy: 0.56, scale: 1.0, pose: 'standing', phase });
    }
    if (showBoxes) {
      drawDetectionBox(ctx, w, h, { x: 0.39, y: 0.29, bw: 0.18, bh: 0.52, color: '#818CF8', label: 'person 0.96' });
    }
  }

  // 5. Caption strip at bottom if requested inside canvas
  if (showCaption && opts.caption) {
    const barH = Math.max(22, Math.round(28 * (h / 360)));
    ctx.fillStyle = 'rgba(11, 16, 32, 0.78)';
    ctx.fillRect(0, h - barH, w, barH);
    ctx.fillStyle = '#E0F2FE';
    const fontSize = Math.max(10, Math.round(12 * (w / 640)));
    ctx.font = `500 ${fontSize}px "Inter", system-ui, sans-serif`;
    ctx.fillText(opts.caption, 10, h - Math.round(barH * 0.32));
  }
}

/**
 * Initialize all <canvas data-scene-preset="..."> elements inside rootEl.
 * @param {ParentNode} [rootEl=document]
 */
export function renderAllStaticScenes(rootEl = document) {
  rootEl.querySelectorAll('canvas[data-scene-preset]').forEach((canvas) => {
    const preset = canvas.getAttribute('data-scene-preset') || 'cash_counter_robbery';
    const caption = canvas.getAttribute('data-scene-caption') || '';
    drawSceneToCanvas(canvas, {
      preset,
      caption,
      showCaption: Boolean(caption)
    });
  });
}
