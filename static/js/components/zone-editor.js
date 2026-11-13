/**
 * Perceptra Phase 1 — Interactive Polygon Zone Canvas Editor Component
 * File: static/js/components/zone-editor.js
 *
 * Implements Section 9.4:
 * - Canvas over camera snapshot
 * - 5 Zone Types: cash_counter (orange), restricted (red hatched), loiter (amber + 30-900s dwell),
 *   entrance (cyan), ignore (grey hatched)
 * - Click to add points (3-12 vertices), double-click or click first point to close, drag vertices to move
 * - Undo point, Clear, Delete zone
 * - Self-intersecting edge validation check with exact copy from Section 7.3:
 *   "Zone edges cross. Move a point so the shape doesn't overlap itself."
 * - Accessible keyboard alternative: points table with editable X/Y percentages
 * - Mobile view warning notice
 * - Save zones writes to store and updates live view
 */

import * as store from '../core/store.js';
import { drawSceneToCanvas } from './scene.js';
import { escapeHtml } from '../core/format.js';
import { showToast } from '../core/toast.js';

export const ZONE_TYPES = {
  cash_counter: {
    label: 'Cash counter',
    color: '#F79009',
    fill: 'rgba(247, 144, 9, 0.22)',
    stroke: '#F79009',
    dash: [6, 4]
  },
  restricted: {
    label: 'Restricted area',
    color: '#F04438',
    fill: 'rgba(240, 68, 56, 0.22)',
    stroke: '#F04438',
    dash: [6, 4],
    hatched: true
  },
  loiter: {
    label: 'Loitering zone',
    color: '#F59E0B',
    fill: 'rgba(245, 158, 11, 0.22)',
    stroke: '#F59E0B',
    dash: [6, 4],
    hasDwell: true
  },
  entrance: {
    label: 'Entrance / Exit',
    color: '#06B6D4',
    fill: 'rgba(6, 182, 212, 0.20)',
    stroke: '#06B6D4',
    dash: [6, 4]
  },
  ignore: {
    label: 'Ignore zone',
    color: '#94A3B8',
    fill: 'rgba(148, 163, 184, 0.35)',
    stroke: '#94A3B8',
    dash: [4, 4],
    hatched: true
  }
};

export class ZoneEditor {
  /**
   * @param {HTMLElement} container
   * @param {string} cameraId
   */
  constructor(container, cameraId) {
    this.container = container;
    this.cameraId = cameraId;
    this.camera = store.getCameraById(cameraId) || {};
    
    // Load initial zones or defaults
    this.zones = this.loadInitialZones();
    this.activeZoneIndex = this.zones.length > 0 ? 0 : -1;
    this.isDrawingNew = false;
    this.newPoints = [];
    this.newZoneType = 'cash_counter';
    this.newZoneDwell = 120;
    this.hoverPointIndex = -1;
    this.dragPointIndex = -1;
    this.mousePos = { x: 0, y: 0 };
    this.validationError = null;

    this.init();
  }

  loadInitialZones() {
    if (Array.isArray(this.camera.zones) && this.camera.zones.length > 0) {
      return JSON.parse(JSON.stringify(this.camera.zones));
    }
    // Default zones for Cash counter camera (Cam 2)
    return [
      {
        id: 'zone-1',
        name: 'Cash Register Guard Zone',
        type: 'cash_counter',
        points: [
          [0.14, 0.34],
          [0.74, 0.34],
          [0.78, 0.86],
          [0.10, 0.86]
        ]
      },
      {
        id: 'zone-2',
        name: 'Wall TV Glare Filter',
        type: 'ignore',
        points: [
          [0.76, 0.08],
          [0.94, 0.08],
          [0.94, 0.30],
          [0.76, 0.30]
        ]
      }
    ];
  }

  init() {
    this.renderLayout();
    this.canvas = this.container.querySelector('#zone-editor-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;

    if (this.canvas) {
      this.attachCanvasEvents();
      this.drawCanvas();
    }
    this.renderZoneControls();
    this.renderKeyboardTable();
  }

  renderLayout() {
    this.container.innerHTML = `
      <!-- Mobile Warning Notice (Master Prompt Section 9.4) -->
      <div class="alert alert-info d-md-none mb-3" role="alert">
        <i class="bi bi-display me-1" aria-hidden="true"></i>
        <span>Zone configuration requires a desktop or tablet screen (minimum 768px). Please open this page on a larger display to draw or adjust detection zones.</span>
      </div>

      <div class="row g-4">
        <!-- Canvas & Canvas Overlay Controls -->
        <div class="col-12 col-lg-8">
          <div class="pc-card p-2 position-relative bg-black rounded-3 overflow-hidden shadow-sm">
            <!-- Canvas -->
            <div style="position: relative; width: 100%; aspect-ratio: 16 / 9;">
              <canvas
                id="zone-editor-canvas"
                width="640"
                height="360"
                style="width: 100%; height: 100%; display: block; cursor: crosshair;"
                tabindex="0"
                aria-label="Interactive camera zone canvas editor"></canvas>

              <!-- Top Left Overlay Status -->
              <div class="position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 text-white pc-tabular pc-small border border-secondary border-opacity-25" id="zone-canvas-status">
                ${this.isDrawingNew ? 'Click to place point (3–12 points)' : 'Click & drag vertices to adjust'}
              </div>

              <!-- Top Right Resolution Indicator -->
              <div class="position-absolute top-0 end-0 m-2 badge bg-dark bg-opacity-75 text-white pc-tabular pc-small border border-secondary border-opacity-25">
                640 × 360 · 15 fps
              </div>
            </div>

            <!-- Canvas Bottom Controls -->
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 bg-dark text-white rounded-bottom mt-1 pc-small">
              <div class="d-flex align-items-center gap-2">
                <span class="pc-text-secondary">Action:</span>
                <span class="text-info fw-medium" id="zone-action-hint">
                  ${this.isDrawingNew ? 'Click first point or double-click to close polygon' : 'Select a zone below to edit its vertices'}
                </span>
              </div>
              <div class="d-flex align-items-center gap-1.5">
                ${this.isDrawingNew ? `
                  <button type="button" class="btn btn-outline-light btn-sm py-0.5 px-2" id="btn-undo-point">
                    <i class="bi bi-arrow-counterclockwise me-1"></i>Undo Point
                  </button>
                  <button type="button" class="btn btn-outline-warning btn-sm py-0.5 px-2" id="btn-cancel-draw">
                    Cancel
                  </button>
                ` : `
                  <button type="button" class="btn btn-outline-primary btn-sm py-0.5 px-2" id="btn-start-draw">
                    <i class="bi bi-bounding-box me-1"></i>+ Draw New Zone
                  </button>
                `}
              </div>
            </div>
          </div>

          <!-- Self-Intersection Error Alert (Section 7.3) -->
          <div id="zone-intersection-alert" class="alert alert-danger d-none align-items-center gap-2 mt-3 mb-0" role="alert">
            <i class="bi bi-exclamation-triangle-fill fs-5" aria-hidden="true"></i>
            <div>
              <strong>Zone edges cross.</strong> Move a point so the shape doesn't overlap itself.
            </div>
          </div>
        </div>

        <!-- Zone Properties & Controls Sidebar -->
        <div class="col-12 col-lg-4">
          <!-- Active Zones List Card -->
          <div class="pc-card mb-3">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <h3 class="h6 mb-0">Active Detection Zones</h3>
              <span class="pc-badge pc-badge-neutral pc-tabular pc-small">${this.zones.length} configured</span>
            </div>
            <div class="list-group list-group-flush mb-3" id="zones-list-group">
              <!-- Populated by renderZoneControls -->
            </div>

            <!-- New Zone Form (Visible when isDrawingNew is true) -->
            <div id="new-zone-form-panel" class="${this.isDrawingNew ? '' : 'd-none'} p-2.5 rounded-2 bg-light-subtle border mb-3">
              <h4 class="h6 mb-2 text-primary">New Zone Setup</h4>
              <div class="mb-2">
                <label for="new-zone-kind" class="pc-label pc-small">Zone Type</label>
                <select id="new-zone-kind" class="form-select form-select-sm pc-input">
                  <option value="cash_counter" ${this.newZoneType === 'cash_counter' ? 'selected' : ''}>Cash counter (Orange)</option>
                  <option value="restricted" ${this.newZoneType === 'restricted' ? 'selected' : ''}>Restricted area (Red hatched)</option>
                  <option value="loiter" ${this.newZoneType === 'loiter' ? 'selected' : ''}>Loitering zone (Amber)</option>
                  <option value="entrance" ${this.newZoneType === 'entrance' ? 'selected' : ''}>Entrance / Exit (Cyan)</option>
                  <option value="ignore" ${this.newZoneType === 'ignore' ? 'selected' : ''}>Ignore zone (Grey hatched)</option>
                </select>
              </div>

              <!-- Dwell time input (visible when loiter selected) -->
              <div id="loiter-dwell-field" class="mb-2 ${this.newZoneType === 'loiter' ? '' : 'd-none'}">
                <label for="new-zone-dwell" class="pc-label pc-small">Loiter Dwell Threshold</label>
                <div class="input-group input-group-sm">
                  <input type="number" id="new-zone-dwell" class="form-control pc-input pc-tabular" value="${this.newZoneDwell}" min="30" max="900" step="10">
                  <span class="input-group-text bg-light-subtle">seconds</span>
                </div>
                <span class="pc-field-hint">Range: 30–900 seconds (Default: 120s).</span>
              </div>
            </div>

            <!-- Zone Action Buttons -->
            <div class="d-flex flex-wrap gap-2">
              <button type="button" class="btn btn-outline-danger btn-sm" id="btn-delete-active-zone" ${this.activeZoneIndex >= 0 ? '' : 'disabled'}>
                <i class="bi bi-trash me-1" aria-hidden="true"></i>Delete Zone
              </button>
              <button type="button" class="btn-pc btn-sm ms-auto" id="btn-save-zones">
                <i class="bi bi-check-lg me-1" aria-hidden="true"></i>Save Zones
              </button>
            </div>
          </div>

          <!-- Zone Type Legend -->
          <div class="pc-card bg-light-subtle">
            <h4 class="h6 mb-2">Zone Legend</h4>
            <div class="d-flex flex-column gap-1.5 pc-small">
              <div class="d-flex align-items-center gap-2">
                <span class="rounded" style="width: 14px; height: 14px; background: #F79009; border: 1px dashed #F79009;"></span>
                <span><strong>Cash counter</strong>: robbery &amp; weapon rules</span>
              </div>
              <div class="d-flex align-items-center gap-2">
                <span class="rounded" style="width: 14px; height: 14px; background: #F04438; border: 1px dashed #F04438;"></span>
                <span><strong>Restricted area</strong>: armed intrusion detection</span>
              </div>
              <div class="d-flex align-items-center gap-2">
                <span class="rounded" style="width: 14px; height: 14px; background: #F59E0B; border: 1px dashed #F59E0B;"></span>
                <span><strong>Loitering zone</strong>: triggers after dwell time</span>
              </div>
              <div class="d-flex align-items-center gap-2">
                <span class="rounded" style="width: 14px; height: 14px; background: #06B6D4; border: 1px dashed #06B6D4;"></span>
                <span><strong>Entrance / Exit</strong>: visitor flow &amp; tampering</span>
              </div>
              <div class="d-flex align-items-center gap-2">
                <span class="rounded" style="width: 14px; height: 14px; background: #94A3B8; border: 1px dashed #94A3B8;"></span>
                <span><strong>Ignore zone</strong>: suppresses reflections &amp; glare</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Accessible Points Table (Keyboard Alternative) -->
      <div class="pc-card mt-4" id="keyboard-points-card">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-2 border-bottom mb-3">
          <div>
            <h3 class="h6 mb-0">Points (Keyboard Alternative)</h3>
            <span class="pc-small pc-text-secondary">Editable percentage coordinates (0%–100%) for active zone vertices</span>
          </div>
          <button type="button" class="btn-pc-tint btn-sm" id="btn-add-point-keyboard">
            <i class="bi bi-plus-lg me-1"></i>Add Point
          </button>
        </div>

        <div class="table-responsive">
          <table class="pc-table w-100" id="zone-points-table">
            <thead>
              <tr>
                <th scope="col" style="width: 80px;">Vertex #</th>
                <th scope="col">X Coordinate (%)</th>
                <th scope="col">Y Coordinate (%)</th>
                <th scope="col" class="text-end">Action</th>
              </tr>
            </thead>
            <tbody id="zone-points-tbody">
              <!-- Dynamically populated -->
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  renderZoneControls() {
    const listGroup = this.container.querySelector('#zones-list-group');
    if (!listGroup) return;

    if (this.zones.length === 0) {
      listGroup.innerHTML = `
        <div class="py-3 text-center text-muted pc-small">
          No detection zones defined. Click "+ Draw New Zone" to add one.
        </div>
      `;
      return;
    }

    listGroup.innerHTML = this.zones.map((zone, idx) => {
      const typeDef = ZONE_TYPES[zone.type] || ZONE_TYPES.cash_counter;
      const isActive = idx === this.activeZoneIndex && !this.isDrawingNew;

      return `
        <button
          type="button"
          class="list-group-item list-group-item-action d-flex align-items-center justify-content-between p-2 rounded-2 mb-1 border ${isActive ? 'active bg-primary text-white' : ''}"
          data-zone-index="${idx}">
          <div class="d-flex align-items-center gap-2">
            <span class="rounded" style="width: 12px; height: 12px; background: ${typeDef.color};"></span>
            <div>
              <strong class="d-block pc-small ${isActive ? 'text-white' : ''}">${escapeHtml(zone.name || typeDef.label)}</strong>
              <span class="pc-small opacity-75">${typeDef.label} · ${zone.points.length} points</span>
            </div>
          </div>
          <i class="bi bi-chevron-right pc-small" aria-hidden="true"></i>
        </button>
      `;
    }).join('');

    // Wire zone selection
    listGroup.querySelectorAll('[data-zone-index]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeZoneIndex = parseInt(btn.dataset.zoneIndex, 10);
        this.isDrawingNew = false;
        this.validationError = null;
        this.renderZoneControls();
        this.renderKeyboardTable();
        this.drawCanvas();
      });
    });

    // Wire action buttons
    const startDrawBtn = this.container.querySelector('#btn-start-draw');
    if (startDrawBtn) {
      startDrawBtn.addEventListener('click', () => {
        this.isDrawingNew = true;
        this.newPoints = [];
        this.validationError = null;
        this.renderLayout();
        this.canvas = this.container.querySelector('#zone-editor-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.attachCanvasEvents();
        this.renderZoneControls();
        this.renderKeyboardTable();
        this.drawCanvas();
      });
    }

    const cancelDrawBtn = this.container.querySelector('#btn-cancel-draw');
    if (cancelDrawBtn) {
      cancelDrawBtn.addEventListener('click', () => {
        this.isDrawingNew = false;
        this.newPoints = [];
        this.validationError = null;
        this.renderLayout();
        this.canvas = this.container.querySelector('#zone-editor-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.attachCanvasEvents();
        this.renderZoneControls();
        this.renderKeyboardTable();
        this.drawCanvas();
      });
    }

    const undoPointBtn = this.container.querySelector('#btn-undo-point');
    if (undoPointBtn) {
      undoPointBtn.addEventListener('click', () => {
        if (this.newPoints.length > 0) {
          this.newPoints.pop();
          this.drawCanvas();
          this.renderKeyboardTable();
        }
      });
    }

    const deleteBtn = this.container.querySelector('#btn-delete-active-zone');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (this.activeZoneIndex >= 0 && this.zones[this.activeZoneIndex]) {
          this.zones.splice(this.activeZoneIndex, 1);
          this.activeZoneIndex = this.zones.length > 0 ? 0 : -1;
          this.drawCanvas();
          this.renderZoneControls();
          this.renderKeyboardTable();
          showToast({ level: 'info', title: 'Zone removed.' });
        }
      });
    }

    const saveBtn = this.container.querySelector('#btn-save-zones');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        this.saveZones();
      });
    }

    // New zone type selector
    const kindSelect = this.container.querySelector('#new-zone-kind');
    const dwellField = this.container.querySelector('#loiter-dwell-field');
    if (kindSelect) {
      kindSelect.addEventListener('change', (e) => {
        this.newZoneType = e.target.value;
        if (dwellField) {
          dwellField.classList.toggle('d-none', this.newZoneType !== 'loiter');
        }
        this.drawCanvas();
      });
    }

    const dwellInput = this.container.querySelector('#new-zone-dwell');
    if (dwellInput) {
      dwellInput.addEventListener('input', (e) => {
        this.newZoneDwell = parseInt(e.target.value, 10) || 120;
      });
    }
  }

  renderKeyboardTable() {
    const tbody = this.container.querySelector('#zone-points-tbody');
    const addBtn = this.container.querySelector('#btn-add-point-keyboard');
    if (!tbody) return;

    let points = [];
    if (this.isDrawingNew) {
      points = this.newPoints;
    } else if (this.activeZoneIndex >= 0 && this.zones[this.activeZoneIndex]) {
      points = this.zones[this.activeZoneIndex].points;
    }

    if (points.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="4" class="text-center py-3 text-muted pc-small">
            No vertices to display. Click "+ Add Point" or draw directly on the canvas.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = points.map(([px, py], i) => `
      <tr data-point-index="${i}">
        <td class="pc-tabular fw-semibold">P${i + 1}</td>
        <td>
          <div class="input-group input-group-sm" style="max-width: 140px;">
            <input
              type="number"
              class="form-control pc-input pc-tabular point-x-input"
              value="${(px * 100).toFixed(1)}"
              min="0"
              max="100"
              step="0.5"
              data-point="${i}">
            <span class="input-group-text bg-light-subtle">%</span>
          </div>
        </td>
        <td>
          <div class="input-group input-group-sm" style="max-width: 140px;">
            <input
              type="number"
              class="form-control pc-input pc-tabular point-y-input"
              value="${(py * 100).toFixed(1)}"
              min="0"
              max="100"
              step="0.5"
              data-point="${i}">
            <span class="input-group-text bg-light-subtle">%</span>
          </div>
        </td>
        <td class="text-end">
          <button type="button" class="btn btn-outline-danger btn-sm py-0.5 px-2 delete-point-btn" data-point="${i}" ${points.length <= 3 ? 'disabled title="A polygon requires at least 3 points"' : ''}>
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </td>
      </tr>
    `).join('');

    // Wire input changes
    tbody.querySelectorAll('.point-x-input').forEach((input) => {
      input.addEventListener('input', (e) => {
        const ptIdx = parseInt(e.target.dataset.point, 10);
        const val = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)) / 100;
        points[ptIdx][0] = val;
        this.validateShape();
        this.drawCanvas();
      });
    });

    tbody.querySelectorAll('.point-y-input').forEach((input) => {
      input.addEventListener('input', (e) => {
        const ptIdx = parseInt(e.target.dataset.point, 10);
        const val = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)) / 100;
        points[ptIdx][1] = val;
        this.validateShape();
        this.drawCanvas();
      });
    });

    tbody.querySelectorAll('.delete-point-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const ptIdx = parseInt(btn.dataset.point, 10);
        if (points.length > 3) {
          points.splice(ptIdx, 1);
          this.validateShape();
          this.renderKeyboardTable();
          this.drawCanvas();
        }
      });
    });

    if (addBtn) {
      addBtn.onclick = () => {
        if (points.length >= 12) {
          showToast({ level: 'medium', title: 'Maximum 12 vertices allowed per zone.' });
          return;
        }
        points.push([0.5, 0.5]);
        this.validateShape();
        this.renderKeyboardTable();
        this.drawCanvas();
      };
    }
  }

  attachCanvasEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mousePos = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height
      };

      if (this.dragPointIndex >= 0) {
        // Dragging an existing point
        const activeZone = this.zones[this.activeZoneIndex];
        if (activeZone && activeZone.points[this.dragPointIndex]) {
          activeZone.points[this.dragPointIndex] = [
            Math.max(0.01, Math.min(0.99, this.mousePos.x)),
            Math.max(0.01, Math.min(0.99, this.mousePos.y))
          ];
          this.validateShape();
          this.renderKeyboardTable();
          this.drawCanvas();
        }
      } else {
        // Hover vertex detection
        this.checkHoverPoint();
        this.drawCanvas();
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.isDrawingNew) {
        this.handleNewPointClick();
      } else if (this.hoverPointIndex >= 0) {
        this.dragPointIndex = this.hoverPointIndex;
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.dragPointIndex >= 0) {
        this.dragPointIndex = -1;
        this.validateShape();
        this.drawCanvas();
      }
    });

    this.canvas.addEventListener('dblclick', () => {
      if (this.isDrawingNew && this.newPoints.length >= 3) {
        this.finishDrawingNewZone();
      }
    });
  }

  checkHoverPoint() {
    let points = [];
    if (!this.isDrawingNew && this.activeZoneIndex >= 0 && this.zones[this.activeZoneIndex]) {
      points = this.zones[this.activeZoneIndex].points;
    } else if (this.isDrawingNew) {
      points = this.newPoints;
    }

    this.hoverPointIndex = -1;
    for (let i = 0; i < points.length; i++) {
      const [px, py] = points[i];
      const dist = Math.hypot(px - this.mousePos.x, py - this.mousePos.y);
      if (dist < 0.035) { // hover radius in fractions
        this.hoverPointIndex = i;
        break;
      }
    }
  }

  handleNewPointClick() {
    // If user clicked close to the first point and we have at least 3 points, close polygon!
    if (this.newPoints.length >= 3) {
      const [fx, fy] = this.newPoints[0];
      const dist = Math.hypot(fx - this.mousePos.x, fy - this.mousePos.y);
      if (dist < 0.04) {
        this.finishDrawingNewZone();
        return;
      }
    }

    if (this.newPoints.length >= 12) {
      showToast({ level: 'info', title: 'Maximum 12 vertices reached. Double-click to close.' });
      return;
    }

    this.newPoints.push([
      Math.max(0.01, Math.min(0.99, this.mousePos.x)),
      Math.max(0.01, Math.min(0.99, this.mousePos.y))
    ]);

    this.renderKeyboardTable();
    this.drawCanvas();
  }

  finishDrawingNewZone() {
    if (this.newPoints.length < 3) return;

    // Validate self-intersection
    if (!this.validatePolygon(this.newPoints)) {
      this.showIntersectionError();
      return;
    }

    const typeDef = ZONE_TYPES[this.newZoneType] || ZONE_TYPES.cash_counter;
    const newZone = {
      id: `zone-${Date.now()}`,
      name: `${typeDef.label} ${this.zones.length + 1}`,
      type: this.newZoneType,
      points: [...this.newPoints],
      dwellSeconds: this.newZoneType === 'loiter' ? this.newZoneDwell : undefined
    };

    this.zones.push(newZone);
    this.activeZoneIndex = this.zones.length - 1;
    this.isDrawingNew = false;
    this.newPoints = [];
    this.hideIntersectionError();

    this.renderLayout();
    this.canvas = this.container.querySelector('#zone-editor-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.attachCanvasEvents();
    this.renderZoneControls();
    this.renderKeyboardTable();
    this.drawCanvas();

    showToast({ level: 'success', title: `Added ${newZone.name}. Click "Save Zones" to apply.` });
  }

  validateShape() {
    let points = [];
    if (this.activeZoneIndex >= 0 && this.zones[this.activeZoneIndex]) {
      points = this.zones[this.activeZoneIndex].points;
    } else if (this.isDrawingNew) {
      points = this.newPoints;
    }

    if (points.length >= 4) {
      const isValid = this.validatePolygon(points);
      if (!isValid) {
        this.showIntersectionError();
        return false;
      }
    }
    this.hideIntersectionError();
    return true;
  }

  /**
   * Geometric self-intersection check
   * Checks if any non-adjacent edges cross.
   */
  validatePolygon(pts) {
    const n = pts.length;
    if (n < 4) return true;

    for (let i = 0; i < n; i++) {
      const a1 = pts[i];
      const a2 = pts[(i + 1) % n];

      for (let j = i + 1; j < n; j++) {
        // Do not check adjacent edges or the closing edge when adjacent
        if (Math.abs(i - j) <= 1 || (i === 0 && j === n - 1)) continue;

        const b1 = pts[j];
        const b2 = pts[(j + 1) % n];

        if (this.segmentsIntersect(a1, a2, b1, b2)) {
          return false;
        }
      }
    }
    return true;
  }

  segmentsIntersect(p1, p2, p3, p4) {
    const ccw = (a, b, c) => (c[1] - a[1]) * (b[0] - a[0]) > (b[1] - a[1]) * (c[0] - a[0]);
    return (ccw(p1, p3, p4) !== ccw(p2, p3, p4)) && (ccw(p1, p2, p3) !== ccw(p1, p2, p4));
  }

  showIntersectionError() {
    const alertEl = this.container.querySelector('#zone-intersection-alert');
    if (alertEl) alertEl.classList.remove('d-none');
    this.validationError = "Zone edges cross. Move a point so the shape doesn't overlap itself.";
  }

  hideIntersectionError() {
    const alertEl = this.container.querySelector('#zone-intersection-alert');
    if (alertEl) alertEl.classList.add('d-none');
    this.validationError = null;
  }

  drawCanvas() {
    if (!this.ctx || !this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.ctx;

    // 1. Draw base camera background snapshot
    drawSceneToCanvas(this.canvas, {
      preset: this.camera.scenePreset || 'cash_counter_robbery',
      showZones: false,
      showSkeletons: true,
      showBoxes: true,
      showCaption: false
    });

    // 2. Draw existing zones
    this.zones.forEach((zone, idx) => {
      const typeDef = ZONE_TYPES[zone.type] || ZONE_TYPES.cash_counter;
      const isActive = idx === this.activeZoneIndex && !this.isDrawingNew;
      this.drawPolygon(ctx, zone.points, typeDef, isActive, zone.name || typeDef.label);
    });

    // 3. Draw in-progress new zone
    if (this.isDrawingNew && this.newPoints.length > 0) {
      const typeDef = ZONE_TYPES[this.newZoneType] || ZONE_TYPES.cash_counter;
      this.drawInProgressPolygon(ctx, this.newPoints, typeDef);
    }
  }

  drawPolygon(ctx, points, typeDef, isActive, label) {
    if (!points || points.length < 3) return;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.save();
    ctx.beginPath();
    points.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px * w, py * h);
      else ctx.lineTo(px * w, py * h);
    });
    ctx.closePath();

    // Fill
    ctx.fillStyle = isActive ? typeDef.fill.replace('0.22', '0.35') : typeDef.fill;
    ctx.fill();

    // Stroke
    ctx.strokeStyle = typeDef.stroke;
    ctx.lineWidth = isActive ? 2.5 : 1.5;
    ctx.setLineDash(typeDef.dash || [6, 4]);
    ctx.stroke();

    // Draw vertex handle dots if active
    if (isActive) {
      points.forEach(([px, py], i) => {
        const isHovered = (i === this.hoverPointIndex);
        ctx.beginPath();
        ctx.arc(px * w, py * h, isHovered ? 7 : 5, 0, Math.PI * 2);
        ctx.fillStyle = isHovered ? '#FFFFFF' : typeDef.color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.stroke();

        // Point number badge
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`P${i + 1}`, px * w + 8, py * h - 6);
      });
    }

    // Label on centroid
    if (points.length >= 3) {
      const cx = points.reduce((acc, p) => acc + p[0], 0) / points.length * w;
      const cy = points.reduce((acc, p) => acc + p[1], 0) / points.length * h;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.fillRect(cx - 30, cy - 10, 60, 20);
      ctx.fillStyle = typeDef.color;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label.slice(0, 14), cx, cy);
    }

    ctx.restore();
  }

  drawInProgressPolygon(ctx, points, typeDef) {
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.save();
    ctx.beginPath();
    points.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px * w, py * h);
      else ctx.lineTo(px * w, py * h);
    });

    // Draw guideline from last point to mouse cursor
    if (points.length > 0) {
      ctx.lineTo(this.mousePos.x * w, this.mousePos.y * h);
    }

    ctx.strokeStyle = typeDef.color;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();

    // Vertices
    points.forEach(([px, py], i) => {
      ctx.beginPath();
      ctx.arc(px * w, py * h, i === 0 ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? '#10B981' : typeDef.color;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([]);
      ctx.stroke();

      if (i === 0) {
        ctx.fillStyle = '#10B981';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText('Start', px * w + 8, py * h - 4);
      }
    });

    ctx.restore();
  }

  saveZones() {
    if (this.validationError) {
      showToast({ level: 'critical', title: this.validationError });
      return;
    }

    store.updateCameraZones(this.cameraId, this.zones);
    showToast({ level: 'success', title: `Saved ${this.zones.length} detection zones. Live feed updated.` });
  }
}

/**
 * Convenience helper to mount zone editor.
 */
export function mountZoneEditor(container, cameraId) {
  return new ZoneEditor(container, cameraId);
}
