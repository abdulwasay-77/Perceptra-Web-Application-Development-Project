/**
 * Simulated live stream on a canvas (~8 fps) with overlay layers that fade
 * in and out (skeletons, boxes, zones). Stops itself when off-screen or when
 * the tab is hidden.
 */
import { drawScene } from './scene.js';

export class LiveCanvas {
  constructor(canvas, { preset, zones = [], fps = 8, caption = '' } = {}) {
    this.canvas = canvas;
    this.preset = preset;
    this.zones = zones;
    this.fps = fps;
    this.caption = caption;
    this.phase = 0;
    this.layers = { skeletons: 1, boxes: 1, zones: 1 };
    this.target = { skeletons: 1, boxes: 1, zones: 1 };
    this.running = false;
    this.visible = true;
    this.timer = null;
    this.observer = null;
    this.onVisibility = () => this.update();
  }

  start() {
    this.running = true;
    if ('IntersectionObserver' in window && !this.observer) {
      this.observer = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.update(); });
      this.observer.observe(this.canvas);
    }
    document.addEventListener('visibilitychange', this.onVisibility);
    this.update();
    this.draw();
    return this;
  }

  update() {
    const go = this.running && this.visible && document.visibilityState === 'visible';
    if (go && !this.timer) this.timer = setInterval(() => this.tick(), Math.round(1000 / this.fps));
    if (!go && this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  tick() {
    this.phase += 0.28;
    const step = 1 / Math.max(1, Math.round(0.15 * this.fps));
    Object.keys(this.layers).forEach((k) => {
      const d = this.target[k] - this.layers[k];
      this.layers[k] = Math.abs(d) <= step ? this.target[k] : this.layers[k] + Math.sign(d) * step;
    });
    this.draw();
  }

  draw() {
    drawScene(this.canvas, {
      preset: this.preset, zones: this.zones, phase: this.phase,
      skeletons: this.layers.skeletons, boxes: this.layers.boxes, showZones: this.layers.zones, caption: this.caption
    });
  }

  /** Toggle an overlay layer; reduced motion → instant. */
  setLayer(name, on, instant = false) {
    this.target[name] = on ? 1 : 0;
    if (instant || !this.timer) { this.layers[name] = this.target[name]; this.draw(); }
  }

  pause() { this.running = false; this.update(); }
  resume() { this.running = true; this.update(); }

  stop() {
    this.running = false;
    this.update();
    this.observer?.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
  }
}
