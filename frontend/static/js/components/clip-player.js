/**
 * Perceptra Phase 1 — 10-Second Evidence Clip Player Component (F-12, Section 9.3)
 * Features:
 * - 10-second timeline (21:42:02 to 21:42:12 for INC-0042, 8 fps = 80 frames)
 * - Detection markers with text labels (Red critical @ 05.0s, Amber high @ 07.0s)
 * - Keyboard controls: Space to play/pause, ArrowLeft / ArrowRight to seek -1s / +1s
 * - Accessible frame counter updated in an aria-live="polite" region
 */

import { drawSceneToCanvas } from './scene.js';

export class ClipPlayer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{
   *   preset?: string,
   *   caption?: string,
   *   zones?: Array<object>,
   *   durationSec?: number,
   *   fps?: number,
   *   startClockSec?: number,
   *   baseMinutePrefix?: string,
   *   onUpdate?: (state: {
   *     currentSec: number,
   *     durationSec: number,
   *     currentFrame: number,
   *     totalFrames: number,
   *     timestampStr: string,
   *     playing: boolean
   *   }) => void
   * }} [options]
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.preset = options.preset || 'cash_counter_robbery';
    this.caption = options.caption || 'Cash counter';
    this.zones = options.zones || [];
    this.durationSec = options.durationSec || 10;
    this.fps = options.fps || 8;
    this.startClockSec = options.startClockSec ?? 2; // 21:42:02 -> 21:42:12
    this.baseMinutePrefix = options.baseMinutePrefix || '21:42:';
    this.onUpdate = options.onUpdate || null;

    this.currentSec = 5.0; // Start paused at peak detection (21:42:07 = +5.0s)
    this.playing = false;
    this.speed = 1;
    this.showSkeletons = true;
    this.showBoxes = true;
    this.showZones = true;
    this.timerId = null;

    this._onKeyDown = this._handleKeyDown.bind(this);
    window.addEventListener('keydown', this._onKeyDown);
  }

  get totalFrames() {
    return Math.round(this.durationSec * this.fps);
  }

  get currentFrame() {
    return Math.min(
      this.totalFrames,
      Math.max(1, Math.round(this.currentSec * this.fps) + 1)
    );
  }

  formatClockAt(secOffset) {
    const totalSec = Math.floor(this.startClockSec + secOffset);
    const s = String(((totalSec % 60) + 60) % 60).padStart(2, '0');
    return `${this.baseMinutePrefix}${s}`;
  }

  play() {
    if (this.playing) return;
    if (this.currentSec >= this.durationSec) {
      this.currentSec = 0;
    }
    this.playing = true;
    this._startLoop();
    this.render();
  }

  pause() {
    this.playing = false;
    if (this.timerId) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.render();
  }

  togglePlay() {
    if (this.playing) this.pause();
    else this.play();
  }

  seekToSecond(sec) {
    this.currentSec = Math.max(0, Math.min(this.durationSec, Number(sec) || 0));
    this.render();
  }

  stepSeconds(deltaSec) {
    this.seekToSecond(this.currentSec + deltaSec);
  }

  setSpeed(rate) {
    this.speed = Number(rate) || 1;
    if (this.playing) {
      this._startLoop();
    }
  }

  setOverlays({ showSkeletons, showBoxes, showZones }) {
    if (typeof showSkeletons === 'boolean') this.showSkeletons = showSkeletons;
    if (typeof showBoxes === 'boolean') this.showBoxes = showBoxes;
    if (typeof showZones === 'boolean') this.showZones = showZones;
    this.render();
  }

  setClipConfig({ preset, caption, zones, baseMinutePrefix, startClockSec }) {
    if (preset) this.preset = preset;
    if (caption !== undefined) this.caption = caption;
    if (zones !== undefined) this.zones = zones;
    if (baseMinutePrefix) this.baseMinutePrefix = baseMinutePrefix;
    if (typeof startClockSec === 'number') this.startClockSec = startClockSec;
    this.render();
  }

  _startLoop() {
    if (this.timerId) window.clearInterval(this.timerId);
    const stepSec = 1 / this.fps;
    const intervalMs = Math.max(30, Math.round(1000 / (this.fps * this.speed)));

    this.timerId = window.setInterval(() => {
      if (!this.playing) return;
      this.currentSec = Math.min(this.durationSec, +(this.currentSec + stepSec).toFixed(3));
      this.render();
      if (this.currentSec >= this.durationSec) {
        this.pause();
      }
    }, intervalMs);
  }

  _handleKeyDown(e) {
    // Ignore when typing inside an input, textarea, select, or open dialog
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
      // Allow range slider arrow keys natively, only handle Space on slider
      if (e.target.id !== 'id-clip-scrubber') return;
    }
    if (document.querySelector('dialog[open]')) return;

    if (e.code === 'Space') {
      e.preventDefault();
      this.togglePlay();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      this.stepSeconds(-1);
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      this.stepSeconds(1);
    }
  }

  render() {
    if (!this.canvas) return;
    const timestampStr = this.formatClockAt(this.currentSec);
    const phase = this.currentSec * 1.8;

    drawSceneToCanvas(this.canvas, {
      preset: this.preset,
      zones: this.zones,
      phase,
      showSkeletons: this.showSkeletons,
      showBoxes: this.showBoxes,
      showZones: this.showZones,
      caption: `${this.caption} · ${timestampStr} PKT · Clip ${this.currentSec.toFixed(1)}s / ${this.durationSec.toFixed(1)}s`,
      showCaption: true
    });

    if (typeof this.onUpdate === 'function') {
      this.onUpdate({
        currentSec: this.currentSec,
        durationSec: this.durationSec,
        currentFrame: this.currentFrame,
        totalFrames: this.totalFrames,
        timestampStr,
        playing: this.playing
      });
    }
  }

  destroy() {
    this.pause();
    window.removeEventListener('keydown', this._onKeyDown);
  }
}
