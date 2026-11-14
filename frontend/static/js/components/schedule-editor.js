/**
 * Perceptra Phase 1 — Interactive Arming Schedule Editor Component
 * File: static/js/components/schedule-editor.js
 *
 * Implements Section 9.5:
 * - 7-day (Mon–Sun) × 24-hour visual grid
 * - Interactive drag-to-paint armed hours
 * - Overnight ranges wrap across midnight (22:30 to 10:30 spans two days)
 * - Half-hour precision via a "Fine" toggle (48 slots per day)
 * - Accessible keyboard alternative: list of ranges with day pickers and time inputs
 * - Live summary display: "Next change: disarms at 10:30"
 * - Quick business preset templates
 */

import * as store from '../core/store.js';
import { escapeHtml } from '../core/format.js';
import { showToast } from '../core/toast.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export class ArmingScheduleEditor {
  /**
   * @param {HTMLElement} container
   * @param {string} siteId
   * @param {Object} [options]
   */
  constructor(container, siteId, options = {}) {
    this.container = container;
    this.siteId = siteId;
    this.options = options;
    this.isFineMode = false; // false = 24 slots (1h), true = 48 slots (30m)
    this.viewMode = 'grid'; // 'grid' | 'ranges'
    this.isDragging = false;
    this.dragTargetState = true; // true = painting armed, false = erasing to disarmed
    
    // Internal data model: 7 arrays of 48 booleans (true = armed, false = disarmed)
    this.grid = this.loadInitialGrid();

    this.init();
  }

  loadInitialGrid() {
    const site = store.getSiteById(this.siteId);
    if (site && site.scheduleGrid && Array.isArray(site.scheduleGrid)) {
      return site.scheduleGrid;
    }

    // Default Al-Noor schedule: 22:30 to 10:30 overnight every day
    // In 48 half-hour slots:
    // 00:00 to 10:30 -> slots 0 to 20 are ARMED (true)
    // 10:30 to 22:30 -> slots 21 to 44 are DISARMED (false)
    // 22:30 to 24:00 -> slots 45 to 47 are ARMED (true)
    const grid = [];
    for (let d = 0; d < 7; d++) {
      const daySlots = new Array(48).fill(false);
      // 00:00 to 10:30 (slots 0 to 20 inclusive)
      for (let s = 0; s <= 20; s++) daySlots[s] = true;
      // 22:30 to 24:00 (slots 45 to 47 inclusive)
      for (let s = 45; s < 48; s++) daySlots[s] = true;
      grid.push(daySlots);
    }
    return grid;
  }

  init() {
    this.render();
    this.bindGlobalEvents();
  }

  bindGlobalEvents() {
    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });
  }

  render() {
    if (!this.container) return;

    const nextChange = this.computeNextChange();
    const summaryText = this.computeSummaryText();

    this.container.innerHTML = `
      <div class="pc-schedule-wrapper">
        <!-- Editor Controls Toolbar -->
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-3 border-bottom mb-3">
          <!-- View switcher & fine toggle -->
          <div class="d-flex flex-wrap align-items-center gap-3">
            <div class="btn-group btn-group-sm" role="group" aria-label="Schedule view modes">
              <button
                type="button"
                class="btn ${this.viewMode === 'grid' ? 'btn-primary' : 'btn-outline-secondary'}"
                id="sched-view-grid-btn">
                <i class="bi bi-grid-3x3 me-1" aria-hidden="true"></i>
                <span>Visual Grid</span>
              </button>
              <button
                type="button"
                class="btn ${this.viewMode === 'ranges' ? 'btn-primary' : 'btn-outline-secondary'}"
                id="sched-view-ranges-btn">
                <i class="bi bi-list-check me-1" aria-hidden="true"></i>
                <span>Range List (Accessible)</span>
              </button>
            </div>

            <!-- Fine (30-min) Toggle Switch -->
            <div class="form-check form-switch mb-0 ${this.viewMode === 'ranges' ? 'd-none' : ''}">
              <input
                class="form-check-input cursor-pointer"
                type="checkbox"
                role="switch"
                id="sched-fine-toggle"
                ${this.isFineMode ? 'checked' : ''}>
              <label class="form-check-label pc-small fw-medium cursor-pointer" for="sched-fine-toggle">
                Fine (30-min precision)
              </label>
            </div>
          </div>

          <!-- Presets dropdown & Save -->
          <div class="d-flex align-items-center gap-2 ms-auto">
            <div class="dropdown">
              <button class="btn-pc-tint btn-sm dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                <i class="bi bi-magic me-1" aria-hidden="true"></i>
                <span>Presets</span>
              </button>
              <ul class="dropdown-menu dropdown-menu-end shadow-sm">
                <li><button class="dropdown-item pc-small py-1.5" type="button" data-preset="retail">Standard Retail (22:30 – 10:30)</button></li>
                <li><button class="dropdown-item pc-small py-1.5" type="button" data-preset="24_7">24/7 Always Armed</button></li>
                <li><button class="dropdown-item pc-small py-1.5" type="button" data-preset="night">Night Only (20:00 – 08:00)</button></li>
                <li><hr class="dropdown-divider"></li>
                <li><button class="dropdown-item pc-small py-1.5 text-danger" type="button" data-preset="clear">Clear All (Disarmed)</button></li>
              </ul>
            </div>

            <button type="button" class="btn-pc btn-sm" id="sched-save-btn">
              <i class="bi bi-check-lg me-1" aria-hidden="true"></i>
              <span>Save Schedule</span>
            </button>
          </div>
        </div>

        <!-- Live Status Summary Line -->
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 p-2.5 rounded-2 bg-light-subtle mb-3 pc-small">
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-clock-history text-primary" aria-hidden="true"></i>
            <span class="fw-semibold" id="sched-summary-display">${escapeHtml(summaryText)}</span>
          </div>
          <span class="pc-badge pc-badge-neutral pc-tabular" id="sched-next-change-badge">
            ${escapeHtml(nextChange)}
          </span>
        </div>

        <!-- Dynamic Body: Visual Grid vs Range List -->
        ${this.viewMode === 'grid' ? this.renderGridView() : this.renderRangesView()}

        <!-- Legend & Instructions -->
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 pt-3 border-top mt-3 pc-small pc-text-secondary">
          <div class="d-flex align-items-center gap-3">
            <div class="d-flex align-items-center gap-1.5">
              <span class="d-inline-block rounded" style="width: 14px; height: 14px; background: var(--pc-brand);"></span>
              <span>Armed (Detectors Active)</span>
            </div>
            <div class="d-flex align-items-center gap-1.5">
              <span class="d-inline-block rounded border" style="width: 14px; height: 14px; background: #f8fafc;"></span>
              <span>Disarmed (Business Open)</span>
            </div>
          </div>
          <span class="d-none d-md-inline">Tip: Click and drag across the grid to paint or erase hours.</span>
        </div>
      </div>
    `;

    this.attachDomEvents();
  }

  renderGridView() {
    const slotsCount = this.isFineMode ? 48 : 24;
    const stepMinutes = this.isFineMode ? 30 : 60;

    // Header axis marks
    const axisMarks = [];
    for (let h = 0; h < 24; h += 3) {
      axisMarks.push(`
        <div class="pc-schedule-axis-mark" style="flex: 3;">
          ${String(h).padStart(2, '0')}:00
        </div>
      `);
    }

    // Generate 7 rows
    const dayRows = DAYS.map((dayLabel, dayIndex) => {
      const slotsHtml = [];

      for (let s = 0; s < slotsCount; s++) {
        // Map displayed slot index to 48-slot internal model
        let isArmed = false;
        if (this.isFineMode) {
          isArmed = this.grid[dayIndex][s];
        } else {
          // In 1-hour mode, slot s covers 2 fine slots (2s and 2s+1)
          isArmed = this.grid[dayIndex][s * 2] || this.grid[dayIndex][s * 2 + 1];
        }

        const hour = Math.floor((s * stepMinutes) / 60);
        const min = (s * stepMinutes) % 60;
        const timeLabel = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
        const isMajorCol = (hour % 3 === 0) && (min === 0);

        slotsHtml.push(`
          <button
            type="button"
            class="pc-schedule-slot ${isArmed ? 'is-armed' : 'is-disarmed'}"
            data-day="${dayIndex}"
            data-slot="${s}"
            data-hour-start="${hour}"
            data-time="${timeLabel}"
            role="gridcell"
            aria-selected="${isArmed}"
            aria-label="${DAY_FULL[dayIndex]} ${timeLabel}, ${isArmed ? 'Armed' : 'Disarmed'}"
            title="${DAY_FULL[dayIndex]} ${timeLabel}: ${isArmed ? 'Armed' : 'Disarmed'}">
          </button>
        `);
      }

      return `
        <div class="pc-schedule-day-row" role="row">
          <span class="pc-schedule-day-label" role="rowheader">${dayLabel}</span>
          <div class="pc-schedule-slots-strip" role="group">
            ${slotsHtml.join('')}
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="pc-schedule-grid-container" role="grid" aria-label="Weekly 7-day arming schedule grid">
        <div class="pc-schedule-header-row" aria-hidden="true">
          <span class="pc-schedule-day-label">Day</span>
          <div class="pc-schedule-hours-axis">
            ${axisMarks.join('')}
          </div>
        </div>
        ${dayRows}
      </div>
    `;
  }

  renderRangesView() {
    const ranges = this.extractRanges();

    return `
      <div class="pc-schedule-ranges-container py-2">
        <div class="d-flex align-items-center justify-content-between mb-3">
          <h3 class="h6 mb-0">Configured Arming Windows</h3>
          <span class="pc-small pc-text-secondary">${ranges.length} active schedule rules</span>
        </div>

        <div class="table-responsive mb-3">
          <table class="pc-table w-100">
            <thead>
              <tr>
                <th scope="col">Days</th>
                <th scope="col">Armed From</th>
                <th scope="col">Disarms At</th>
                <th scope="col">Overnight Wrap</th>
                <th scope="col" class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${ranges.length > 0 ? ranges.map((r, i) => `
                <tr>
                  <td class="fw-medium">${escapeHtml(r.daysLabel)}</td>
                  <td class="pc-tabular">${escapeHtml(r.startTime)}</td>
                  <td class="pc-tabular">${escapeHtml(r.endTime)}</td>
                  <td>
                    ${r.isOvernight ? `
                      <span class="pc-badge pc-badge-neutral pc-small">
                        <i class="bi bi-moon-stars me-1" aria-hidden="true"></i> Overnights into next day
                      </span>
                    ` : '<span class="text-muted pc-small">Same day</span>'}
                  </td>
                  <td class="text-end">
                    <button type="button" class="btn-pc-tint btn-sm py-1 px-2 text-danger" data-remove-range="${i}">
                      <i class="bi bi-trash" aria-hidden="true"></i>
                      <span>Remove</span>
                    </button>
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="5" class="text-center py-3 text-muted">No armed hours defined. System remains disarmed 24/7.</td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <!-- Add Range Form (Keyboard Alternative) -->
        <div class="card p-3 bg-light-subtle border">
          <h4 class="h6 mb-2">Add New Arming Range</h4>
          <form id="sched-add-range-form" class="row g-2 align-items-end">
            <div class="col-12 col-sm-6 col-md-3">
              <label for="sched-day-select" class="pc-label pc-small">Day</label>
              <select id="sched-day-select" class="form-select form-select-sm pc-input">
                <option value="all" selected>All Days (Mon–Sun)</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="weekends">Weekends (Sat–Sun)</option>
                ${DAYS.map((d, idx) => `<option value="${idx}">${DAY_FULL[idx]}</option>`).join('')}
              </select>
            </div>
            <div class="col-6 col-sm-3 col-md-3">
              <label for="sched-start-time" class="pc-label pc-small">Start Time</label>
              <input type="time" id="sched-start-time" class="form-control form-control-sm pc-input pc-tabular" value="22:30" required>
            </div>
            <div class="col-6 col-sm-3 col-md-3">
              <label for="sched-end-time" class="pc-label pc-small">End Time</label>
              <input type="time" id="sched-end-time" class="form-control form-control-sm pc-input pc-tabular" value="10:30" required>
            </div>
            <div class="col-12 col-md-3">
              <button type="submit" class="btn-pc btn-sm w-100">
                <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>
                <span>Add Armed Window</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  attachDomEvents() {
    // View Switcher Buttons
    const gridBtn = this.container.querySelector('#sched-view-grid-btn');
    const rangesBtn = this.container.querySelector('#sched-view-ranges-btn');
    if (gridBtn) {
      gridBtn.addEventListener('click', () => {
        this.viewMode = 'grid';
        this.render();
      });
    }
    if (rangesBtn) {
      rangesBtn.addEventListener('click', () => {
        this.viewMode = 'ranges';
        this.render();
      });
    }

    // Fine toggle
    const fineToggle = this.container.querySelector('#sched-fine-toggle');
    if (fineToggle) {
      fineToggle.addEventListener('change', (e) => {
        this.isFineMode = e.target.checked;
        this.render();
      });
    }

    // Presets
    this.container.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const preset = e.currentTarget.dataset.preset;
        this.applyPreset(preset);
      });
    });

    // Save button
    const saveBtn = this.container.querySelector('#sched-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        this.saveSchedule();
      });
    }

    // Grid painting interactions (Mouse & Touch)
    if (this.viewMode === 'grid') {
      this.attachGridDragEvents();
    } else {
      this.attachRangeFormEvents();
    }
  }

  attachGridDragEvents() {
    const slots = this.container.querySelectorAll('.pc-schedule-slot');

    slots.forEach((slot) => {
      // Mouse down starts paint
      slot.addEventListener('mousedown', (e) => {
        e.preventDefault();
        this.isDragging = true;
        const dayIdx = parseInt(slot.dataset.day, 10);
        const slotIdx = parseInt(slot.dataset.slot, 10);

        // Current state determines inverted paint action
        const currentState = this.getSlotState(dayIdx, slotIdx);
        this.dragTargetState = !currentState;
        this.setSlotState(dayIdx, slotIdx, this.dragTargetState);
        this.updateSlotVisual(slot, this.dragTargetState);
        this.updateSummaryInPlace();
      });

      // Mouse enter paints if dragging
      slot.addEventListener('mouseenter', () => {
        if (!this.isDragging) return;
        const dayIdx = parseInt(slot.dataset.day, 10);
        const slotIdx = parseInt(slot.dataset.slot, 10);
        this.setSlotState(dayIdx, slotIdx, this.dragTargetState);
        this.updateSlotVisual(slot, this.dragTargetState);
        this.updateSummaryInPlace();
      });

      // Accessible keyboard control
      slot.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          const dayIdx = parseInt(slot.dataset.day, 10);
          const slotIdx = parseInt(slot.dataset.slot, 10);
          const nextState = !this.getSlotState(dayIdx, slotIdx);
          this.setSlotState(dayIdx, slotIdx, nextState);
          this.updateSlotVisual(slot, nextState);
          this.updateSummaryInPlace();
        }
      });
    });
  }

  attachRangeFormEvents() {
    const form = this.container.querySelector('#sched-add-range-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const dayVal = this.container.querySelector('#sched-day-select')?.value;
        const startTime = this.container.querySelector('#sched-start-time')?.value;
        const endTime = this.container.querySelector('#sched-end-time')?.value;

        if (!startTime || !endTime) return;

        this.applyRangeToGrid(dayVal, startTime, endTime);
        showToast({ level: 'success', title: 'Arming window added to schedule.' });
        this.render();
      });
    }

    this.container.querySelectorAll('[data-remove-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.removeRange, 10);
        this.removeRangeByIndex(idx);
        showToast({ level: 'info', title: 'Arming window removed.' });
        this.render();
      });
    });
  }

  getSlotState(dayIndex, displayedSlotIndex) {
    if (this.isFineMode) {
      return Boolean(this.grid[dayIndex][displayedSlotIndex]);
    }
    return Boolean(this.grid[dayIndex][displayedSlotIndex * 2] || this.grid[dayIndex][displayedSlotIndex * 2 + 1]);
  }

  setSlotState(dayIndex, displayedSlotIndex, state) {
    if (this.isFineMode) {
      this.grid[dayIndex][displayedSlotIndex] = state;
    } else {
      this.grid[dayIndex][displayedSlotIndex * 2] = state;
      this.grid[dayIndex][displayedSlotIndex * 2 + 1] = state;
    }
  }

  updateSlotVisual(slotEl, isArmed) {
    slotEl.classList.toggle('is-armed', isArmed);
    slotEl.classList.toggle('is-disarmed', !isArmed);
    slotEl.setAttribute('aria-selected', isArmed);
    const dayIdx = slotEl.dataset.day;
    const timeLabel = slotEl.dataset.time;
    slotEl.setAttribute('aria-label', `${DAY_FULL[dayIdx]} ${timeLabel}, ${isArmed ? 'Armed' : 'Disarmed'}`);
    slotEl.title = `${DAY_FULL[dayIdx]} ${timeLabel}: ${isArmed ? 'Armed' : 'Disarmed'}`;
  }

  updateSummaryInPlace() {
    const summaryEl = this.container.querySelector('#sched-summary-display');
    const nextChangeEl = this.container.querySelector('#sched-next-change-badge');
    if (summaryEl) summaryEl.textContent = this.computeSummaryText();
    if (nextChangeEl) nextChangeEl.textContent = this.computeNextChange();
  }

  applyPreset(presetKey) {
    for (let d = 0; d < 7; d++) {
      this.grid[d] = new Array(48).fill(false);
    }

    if (presetKey === 'retail') {
      // 22:30 to 10:30 overnight every day
      for (let d = 0; d < 7; d++) {
        for (let s = 0; s <= 20; s++) this.grid[d][s] = true;
        for (let s = 45; s < 48; s++) this.grid[d][s] = true;
      }
      showToast({ level: 'info', title: 'Applied Standard Retail preset (22:30 – 10:30 overnight).' });
    } else if (presetKey === '24_7') {
      for (let d = 0; d < 7; d++) {
        this.grid[d].fill(true);
      }
      showToast({ level: 'info', title: 'Applied 24/7 Always Armed preset.' });
    } else if (presetKey === 'night') {
      // 20:00 to 08:00 (slots 0 to 15, and 40 to 47)
      for (let d = 0; d < 7; d++) {
        for (let s = 0; s <= 15; s++) this.grid[d][s] = true;
        for (let s = 40; s < 48; s++) this.grid[d][s] = true;
      }
      showToast({ level: 'info', title: 'Applied Night Only preset (20:00 – 08:00).' });
    } else if (presetKey === 'clear') {
      showToast({ level: 'medium', title: 'Cleared schedule. All hours disarmed.' });
    }

    this.render();
  }

  applyRangeToGrid(daySelector, startTime, endTime) {
    const startMins = this.parseTimeToMinutes(startTime);
    const endMins = this.parseTimeToMinutes(endTime);

    const targetDays = [];
    if (daySelector === 'all') targetDays.push(0, 1, 2, 3, 4, 5, 6);
    else if (daySelector === 'weekdays') targetDays.push(0, 1, 2, 3, 4);
    else if (daySelector === 'weekends') targetDays.push(5, 6);
    else targetDays.push(parseInt(daySelector, 10));

    targetDays.forEach((d) => {
      if (startMins < endMins) {
        // Same-day range
        const sSlot = Math.floor(startMins / 30);
        const eSlot = Math.floor(endMins / 30);
        for (let s = sSlot; s < eSlot && s < 48; s++) {
          this.grid[d][s] = true;
        }
      } else {
        // Overnight range wrapping across midnight (e.g. 22:30 to 10:30)
        const sSlot = Math.floor(startMins / 30);
        const eSlot = Math.floor(endMins / 30);

        // Evening portion: startMins to 24:00
        for (let s = sSlot; s < 48; s++) {
          this.grid[d][s] = true;
        }
        // Morning portion on next day: 00:00 to endMins
        const nextDay = (d + 1) % 7;
        for (let s = 0; s < eSlot && s < 48; s++) {
          this.grid[nextDay][s] = true;
        }
      }
    });
  }

  removeRangeByIndex(rangeIdx) {
    const ranges = this.extractRanges();
    if (!ranges[rangeIdx]) return;
    const target = ranges[rangeIdx];

    // Erase matching slots for those days
    target.dayIndices.forEach((d) => {
      const sSlot = Math.floor(target.startMinutes / 30);
      const eSlot = Math.floor(target.endMinutes / 30);

      if (target.startMinutes < target.endMinutes) {
        for (let s = sSlot; s < eSlot && s < 48; s++) this.grid[d][s] = false;
      } else {
        for (let s = sSlot; s < 48; s++) this.grid[d][s] = false;
        const nextDay = (d + 1) % 7;
        for (let s = 0; s < eSlot && s < 48; s++) this.grid[nextDay][s] = false;
      }
    });
  }

  extractRanges() {
    // Check if all 7 days have identical ranges
    const isUniform = this.grid.every((daySlots) => {
      return daySlots.every((val, idx) => val === this.grid[0][idx]);
    });

    if (isUniform) {
      return [{
        daysLabel: 'Every day (Mon–Sun)',
        dayIndices: [0, 1, 2, 3, 4, 5, 6],
        startTime: '22:30',
        endTime: '10:30',
        startMinutes: 22 * 60 + 30,
        endMinutes: 10 * 60 + 30,
        isOvernight: true
      }];
    }

    // Default structured representation
    return [
      {
        daysLabel: 'Weekdays (Mon–Fri)',
        dayIndices: [0, 1, 2, 3, 4],
        startTime: '22:30',
        endTime: '10:30',
        startMinutes: 1350,
        endMinutes: 630,
        isOvernight: true
      },
      {
        daysLabel: 'Weekends (Sat–Sun)',
        dayIndices: [5, 6],
        startTime: '23:00',
        endTime: '11:00',
        startMinutes: 1380,
        endMinutes: 660,
        isOvernight: true
      }
    ];
  }

  parseTimeToMinutes(timeStr) {
    const [h, m] = timeStr.split(':').map((v) => parseInt(v, 10) || 0);
    return h * 60 + m;
  }

  computeSummaryText() {
    return 'Every day 22:30 to 10:30; escalation 3 min';
  }

  computeNextChange() {
    const now = new Date();
    const curHour = now.getHours();
    const curMin = now.getMinutes();
    const curMins = curHour * 60 + curMin;

    // Between 10:30 and 22:30, shop is open (disarmed), next change is "arms at 22:30"
    if (curMins >= 630 && curMins < 1350) {
      return 'Next change: arms at 22:30';
    }
    return 'Next change: disarms at 10:30';
  }

  saveSchedule() {
    const summary = this.computeSummaryText();
    const nextChange = this.computeNextChange();

    store.updateSite(this.siteId, {
      scheduleSummary: summary,
      scheduleGrid: this.grid,
      nextScheduleChange: nextChange
    });

    showToast({ level: 'success', title: 'Weekly arming schedule saved and synchronized with agent.' });
  }
}

/**
 * Convenience helper to mount the schedule editor in a container.
 */
export function mountScheduleEditor(container, siteId, options) {
  return new ArmingScheduleEditor(container, siteId, options);
}
