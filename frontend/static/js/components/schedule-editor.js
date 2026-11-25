/**
 * Weekly arming schedule (FR-ST-13). 7 × 24 grid you can paint with a mouse
 * or finger, plus a keyboard-friendly "set hours" form. Overnight periods wrap.
 */
import { h, icon } from '../core/dom.js';
import * as clock from '../core/clock.js';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** {days:[0..6], from:'22:30', to:'10:30'} → 7×24 booleans (Mon = 0). */
export function toGrid(schedule) {
  const grid = DAYS.map(() => Array(24).fill(false));
  if (!schedule) return grid;
  if (schedule.grid) return schedule.grid.map((r) => [...r]);
  const from = Number(schedule.from.split(':')[0]);
  const to = Number(schedule.to.split(':')[0]);
  (schedule.days || []).forEach((d) => {
    if (from < to) for (let hr = from; hr < to; hr += 1) grid[d][hr] = true;
    else {
      for (let hr = from; hr < 24; hr += 1) grid[d][hr] = true;
      for (let hr = 0; hr < to; hr += 1) grid[(d + 1) % 7][hr] = true;
    }
  });
  return grid;
}

/** Short human summary, e.g. "Every day 22:00–10:00". */
export function describe(grid) {
  const armedHours = grid.flat().filter(Boolean).length;
  if (!armedHours) return 'Never armed';
  if (armedHours === 168) return 'Always armed';
  const ranges = [];
  grid.forEach((row, d) => {
    let start = null;
    for (let hr = 0; hr <= 24; hr += 1) {
      const on = hr < 24 && row[hr];
      if (on && start === null) start = hr;
      if (!on && start !== null) { ranges.push({ d, from: start, to: hr }); start = null; }
    }
  });
  const fmt = (x) => `${String(x % 24).padStart(2, '0')}:00`;
  const sig = (d) => ranges.filter((r) => r.d === d).map((r) => `${r.from}-${r.to}`).join(',');
  const same = DAYS.every((_, d) => sig(d) === sig(0));
  const first = ranges.filter((r) => r.d === 0);
  if (same && first.length === 2 && first[0].from === 0 && first[1].to === 24) return `Every day ${fmt(first[1].from)}–${fmt(first[0].to)}`;
  if (same && first.length === 1) return `Every day ${fmt(first[0].from)}–${fmt(first[0].to)}`;
  return `${ranges.length} armed periods a week`;
}

/** Next change from the demo clock: { armedNow, text }. */
export function nextChange(grid) {
  const now = clock.now();
  const local = new Date(now.getTime() + 5 * 3600 * 1000);
  const day = (local.getUTCDay() + 6) % 7;
  const hour = local.getUTCHours();
  const armedNow = grid[day][hour];
  for (let step = 1; step <= 168; step += 1) {
    const d = (day + Math.floor((hour + step) / 24)) % 7;
    const hr = (hour + step) % 24;
    if (grid[d][hr] !== armedNow) {
      const when = step < 24 && hr > hour ? `${String(hr).padStart(2, '0')}:00` : `${DAYS[d]} ${String(hr).padStart(2, '0')}:00`;
      return { armedNow, text: `${armedNow ? 'Disarms' : 'Arms'} at ${when}` };
    }
  }
  return { armedNow, text: armedNow ? 'Always armed' : 'Never armed' };
}

export class ScheduleEditor {
  constructor(host, { schedule, readOnly = false, onChange } = {}) {
    this.host = host;
    this.grid = toGrid(schedule);
    this.readOnly = readOnly;
    this.onChange = onChange;
    this.painting = null;
    this.build();
  }

  build() {
    const cells = [];
    const head = [h('span', { class: 'pc-sched-corner' }), ...Array.from({ length: 24 }, (_, hr) => h('span', { class: 'pc-sched-hour', text: hr % 3 === 0 ? String(hr).padStart(2, '0') : '' }))];
    this.cellEls = DAYS.map((label, d) => {
      const row = [h('span', { class: 'pc-sched-day', text: label })];
      const els = Array.from({ length: 24 }, (_, hr) => h('span', { class: 'pc-sched-cell', dataset: { d, hr } }));
      cells.push(...row, ...els);
      return els;
    });
    this.board = h('div', { class: ['pc-sched', this.readOnly && 'is-readonly'], 'aria-hidden': 'true' }, head, cells);
    this.summary = h('p', { class: 'pc-sched-summary', 'aria-live': 'polite' });

    const fromSel = h('select', { class: 'pc-select', id: 'sched-from', name: 'from' }, Array.from({ length: 24 }, (_, i) => h('option', { value: i, text: `${String(i).padStart(2, '0')}:00`, selected: i === 22 })));
    const toSel = h('select', { class: 'pc-select', id: 'sched-to', name: 'to' }, Array.from({ length: 24 }, (_, i) => h('option', { value: i, text: `${String(i).padStart(2, '0')}:00`, selected: i === 10 })));
    const dayBoxes = DAYS.map((d, i) => h('label', { class: 'pc-check pc-day-check' }, h('input', { type: 'checkbox', value: i, checked: true }), d));
    const apply = h('button', { class: 'btn-pc-tint', type: 'button' }, icon('check2'), 'Apply');
    const clear = h('button', { class: 'btn-pc-tint', type: 'button' }, icon('eraser'), 'Clear all');
    apply.addEventListener('click', () => {
      const days = dayBoxes.map((l) => l.querySelector('input')).filter((i) => i.checked).map((i) => Number(i.value));
      this.grid = toGrid({ days, from: `${fromSel.value}:00`, to: `${toSel.value}:00` });
      this.changed();
    });
    clear.addEventListener('click', () => { this.grid = DAYS.map(() => Array(24).fill(false)); this.changed(); });
    this.form = this.readOnly ? null : h('fieldset', { class: 'pc-sched-form' },
      h('legend', { class: 'pc-label', text: 'Set hours (replaces the grid)' }),
      h('div', { class: 'pc-sched-days' }, dayBoxes),
      h('div', { class: 'pc-sched-range' },
        h('label', { class: 'pc-small', for: 'sched-from', text: 'Armed from' }), fromSel,
        h('label', { class: 'pc-small', for: 'sched-to', text: 'to' }), toSel, apply, clear));

    this.host.replaceChildren(h('div', { class: 'pc-sched-scroll' }, this.board), this.summary, this.form);
    this.bindPaint();
    this.paint();
  }

  bindPaint() {
    if (this.readOnly) return;
    const at = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      return el?.classList.contains('pc-sched-cell') ? el : null;
    };
    this.board.addEventListener('pointerdown', (e) => {
      const cell = at(e);
      if (!cell) return;
      e.preventDefault();
      this.board.setPointerCapture(e.pointerId);
      this.painting = !this.grid[cell.dataset.d][cell.dataset.hr];
      this.set(cell);
    });
    this.board.addEventListener('pointermove', (e) => { if (this.painting !== null) { const c = at(e); if (c) this.set(c); } });
    const end = () => { if (this.painting !== null) { this.painting = null; this.changed(); } };
    this.board.addEventListener('pointerup', end);
    this.board.addEventListener('pointercancel', end);
  }

  set(cell) {
    const { d, hr } = cell.dataset;
    if (this.grid[d][hr] === this.painting) return;
    this.grid[d][hr] = this.painting;
    cell.classList.toggle('is-on', this.painting);
  }

  changed() {
    this.paint();
    this.onChange?.(this.value());
  }

  paint() {
    this.cellEls.forEach((row, d) => row.forEach((el, hr) => el.classList.toggle('is-on', this.grid[d][hr])));
    const next = nextChange(this.grid);
    this.summary.replaceChildren(icon(next.armedNow ? 'shield-lock' : 'shield-slash'), ` ${describe(this.grid)} · ${next.text}`);
  }

  value() {
    return { grid: this.grid.map((r) => [...r]), text: describe(this.grid) };
  }
}
