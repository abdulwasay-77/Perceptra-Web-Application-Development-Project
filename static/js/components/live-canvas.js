/**
 * Perceptra Phase 1 — ~8 FPS Animated Live Stream Canvas Component (F-09, Section 9.3)
 * Renders animated 17-point skeleton poses, bounding boxes, and polygon zones onto a <canvas>,
 * with immediate overlay toggles (Skeletons, Boxes, Zones) and play/pause control.
 */

import { drawSceneToCanvas } from './scene.js';

export class LiveCanvasPlayer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{
   *   preset?: string,
   *   caption?: string,
   *   zones?: Array<object>,
   *   fps?: number,
   *   showSkeletons?: boolean,
   *   showBoxes?: boolean,
   *   showZones?: boolean,
   *   onTick?: (frameInfo: { fps: number, phase: number, timeStr: string }) => void
   * }} [options]
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.preset = options.preset || 'cash_counter_robbery';
    this.caption = options.caption || 'Cash counter';
    this.zones = options.zones || [];
    this.targetFps = options.fps || 8;
    this.showSkeletons = options.showSkeletons !== false;
    this.showBoxes = options.showBoxes !== false;
    this.showZones = options.showZones !== false;
    this.onTick = options.onTick || null;

    this.phase = 0;
    this.paused = false;
    this.timerId = null;
    this.simSeconds = 7; // Starts at 21:42:07
  }

  start() {
    this.paused = false;
    this.renderFrame();
    if (this.timerId) window.clearInterval(this.timerId);

    const intervalMs = Math.round(1000 / this.targetFps);
    this.timerId = window.setInterval(() => {
      if (this.paused) return;
      this.phase += 0.28;
      this.simSeconds = (this.simSeconds + 0.125) % 60;
      this.renderFrame();
    }, intervalMs);
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  stop() {
    this.paused = true;
    if (this.timerId) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  setCamera({ preset, caption, zones }) {
    if (preset) this.preset = preset;
    if (caption !== undefined) this.caption = caption;
    if (zones !== undefined) this.zones = zones;
    this.renderFrame();
  }

  setOverlays({ showSkeletons, showBoxes, showZones }) {
    if (typeof showSkeletons === 'boolean') this.showSkeletons = showSkeletons;
    if (typeof showBoxes === 'boolean') this.showBoxes = showBoxes;
    if (typeof showZones === 'boolean') this.showZones = showZones;
    this.renderFrame();
  }

  renderFrame() {
    if (!this.canvas) return;
    const secStr = String(Math.floor(this.simSeconds)).padStart(2, '0');
    const timeStr = `21:42:${secStr}`;
    drawSceneToCanvas(this.canvas, {
      preset: this.preset,
      zones: this.zones,
      phase: this.phase,
      showSkeletons: this.showSkeletons,
      showBoxes: this.showBoxes,
      showZones: this.showZones,
      caption: `${this.caption} · ${timeStr} PKT · 640×360 · ${this.targetFps} fps`,
      showCaption: true
    });

    if (typeof this.onTick === 'function') {
      this.onTick({
        fps: this.paused ? 0 : this.targetFps,
        phase: this.phase,
        timeStr
      });
    }
  }
}
