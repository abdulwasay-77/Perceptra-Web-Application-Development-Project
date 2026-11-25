/**
 * Evidence clip player (canvas simulation of the 10-second clip).
 * The clip starts 5 s before the event; markers show detections and have text
 * labels (Spec 12.5, 12.8). Keyboard: Space play/pause, ←/→ seek 1 s.
 */
import { h, icon } from '../core/dom.js';
import * as clock from '../core/clock.js';
import { drawScene } from './scene.js';
import { LEVEL_GLYPH } from '../core/ui.js';

export class ClipPlayer {
  /**
   * @param {HTMLElement} host  container to render into
   * @param {{preset: string, zones?: Array, start: string, duration?: number, markers?: Array<{t: number, level: string, label: string}>, caption?: string}} opts
   */
  constructor(host, opts) {
    this.host = host;
    this.o = { duration: 10, markers: [], zones: [], ...opts };
    this.t = Math.min(5, this.o.duration);
    this.playing = false;
    this.timer = null;
    this.build();
    this.render();
  }

  build() {
    const { duration, markers } = this.o;
    this.canvas = h('canvas', { class: 'pc-clip-canvas', width: 960, height: 540, role: 'img', 'aria-label': `Evidence clip, ${this.o.caption || ''}` });
    this.playBtn = h('button', { class: 'pc-icon-btn is-night', type: 'button', 'aria-label': 'Play' }, icon('play-fill'));
    this.range = h('input', { class: 'pc-clip-range', type: 'range', min: 0, max: duration, step: 0.125, 'aria-label': 'Clip position' });
    this.range.value = String(this.t);
    this.timeEl = h('span', { class: 'pc-clip-time pc-num', 'aria-live': 'off' });
    this.markerRow = h('div', { class: 'pc-clip-markers' }, markers.map((m) => h('button', {
      class: 'pc-clip-marker', type: 'button', dataset: { level: m.level }, vars: { '--pos': `${(m.t / duration) * 100}%` },
      'aria-label': `Jump to ${m.label} at ${this.clockAt(m.t)}`, onclick: () => this.seek(m.t)
    }, h('span', { 'aria-hidden': 'true', text: LEVEL_GLYPH[m.level] }))));
    this.markerList = h('ul', { class: 'pc-clip-legend' }, markers.map((m) => h('li', {},
      h('button', { class: 'pc-link', type: 'button', onclick: () => this.seek(m.t) },
        h('span', { class: 'pc-threat', dataset: { level: m.level } }, h('span', { 'aria-hidden': 'true', text: LEVEL_GLYPH[m.level] }), this.clockAt(m.t)), m.label))));

    this.playBtn.addEventListener('click', () => this.toggle());
    this.range.addEventListener('input', () => this.seek(Number(this.range.value)));
    this.host.addEventListener('keydown', (e) => {
      if (e.target.closest('input:not(.pc-clip-range), textarea, select')) return;
      if (e.code === 'Space') { e.preventDefault(); this.toggle(); }
      if (e.code === 'ArrowLeft' && e.target !== this.range) { e.preventDefault(); this.seek(this.t - 1); }
      if (e.code === 'ArrowRight' && e.target !== this.range) { e.preventDefault(); this.seek(this.t + 1); }
    });
    this.host.tabIndex = -1;
    this.host.replaceChildren(
      h('div', { class: 'pc-clip-stage' }, this.canvas),
      h('div', { class: 'pc-clip-controls' }, this.playBtn,
        h('div', { class: 'pc-clip-track' }, this.range, this.markerRow), this.timeEl),
      this.markerList);
  }

  clockAt(sec) {
    return clock.time(Date.parse(this.o.start) + sec * 1000);
  }

  toggle() { if (this.playing) this.pause(); else this.play(); }

  play() {
    if (this.t >= this.o.duration) this.t = 0;
    this.playing = true;
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      this.t = Math.min(this.o.duration, this.t + 0.125);
      if (this.t >= this.o.duration) this.pause();
      this.render();
    }, 125);
    this.render();
  }

  pause() {
    this.playing = false;
    clearInterval(this.timer);
    this.timer = null;
    this.render();
  }

  seek(sec) {
    this.t = Math.max(0, Math.min(this.o.duration, sec));
    this.render();
  }

  render() {
    drawScene(this.canvas, { preset: this.o.preset, zones: this.o.zones, phase: this.t * 1.8, caption: `${this.o.caption || ''} · ${this.clockAt(this.t)}` });
    this.range.value = String(this.t);
    this.range.style.setProperty('--pc-value', String(this.t / this.o.duration));
    this.timeEl.textContent = `${this.clockAt(this.t)} · ${this.t.toFixed(1)} / ${this.o.duration} s`;
    this.playBtn.replaceChildren(icon(this.playing ? 'pause-fill' : 'play-fill'));
    this.playBtn.setAttribute('aria-label', this.playing ? 'Pause' : 'Play');
  }

  destroy() { this.pause(); }
}
