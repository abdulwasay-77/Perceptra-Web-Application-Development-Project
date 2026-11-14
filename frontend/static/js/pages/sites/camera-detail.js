/**
 * Perceptra Phase 1 — Camera Detail Controller
 * File: static/js/pages/camera-detail.js
 *
 * Implements Page #19 (Camera detail):
 * - Tabs: Connection, Zones, Detectors, Health
 * - Tab 1 (Connection): Form with brand presets, hidden password with Change modal,
 *   Test connection button -> loading -> snapshot success or auth/unreachable error (Sec 7.3)
 * - Tab 2 (Zones): Embeds zone-editor.js polygon canvas
 * - Tab 3 (Detectors): 8 AI detectors with on/off, mode (Always / When armed / When disarmed / Later),
 *   sensitivity sliders, and loiter dwell
 * - Tab 4 (Health): 24-hour uptime bar (99.8%) and event log
 */

import { boot } from '../../app.js';
import * as store from '../../core/store.js';
import * as urls from '../../core/urls.js';
import * as render from '../../core/render.js';
import { escapeHtml } from '../../core/format.js';
import { showToast } from '../../core/toast.js';
import { mountZoneEditor } from '../../components/zone-editor.js';
import { drawSceneToCanvas } from '../../components/scene.js';

let currentCameraId = null;
let zoneEditorInstance = null;

const AI_DETECTORS_CATALOG = [
  {
    key: 'weapon',
    name: 'Weapon Detection',
    description: 'Detects visible firearms, handguns, shotguns, and long blades/knives in real-time.',
    defaultMode: 'always',
    defaultSensitivity: 80,
    icon: 'bi-shield-exclamation'
  },
  {
    key: 'robbery',
    name: 'Robbery Detection',
    description: 'Analyzes aggressive threatening posturing, hands-raised gestures, and counter reaches.',
    defaultMode: 'always',
    defaultSensitivity: 85,
    icon: 'bi-exclamation-diamond'
  },
  {
    key: 'fighting',
    name: 'Fighting & Brawl Detection',
    description: 'Identifies violent physical assaults, grappling, punches, and crowd brawls.',
    defaultMode: 'always',
    defaultSensitivity: 75,
    icon: 'bi-lightning'
  },
  {
    key: 'intrusion',
    name: 'Intrusion Detection',
    description: 'Triggers when a person enters a designated restricted zone during armed hours.',
    defaultMode: 'when_armed',
    defaultSensitivity: 70,
    icon: 'bi-person-fill-exclamation'
  },
  {
    key: 'loitering',
    name: 'Loitering Detection',
    description: 'Alerts when suspicious individuals linger inside a zone beyond the dwell time.',
    defaultMode: 'when_armed',
    defaultSensitivity: 65,
    hasDwell: true,
    defaultDwell: 120,
    icon: 'bi-hourglass-split'
  },
  {
    key: 'tamper',
    name: 'Camera Tamper Detection',
    description: 'Detects camera lens obstruction, optical spray, heavy defocusing, or sudden redirection.',
    defaultMode: 'always',
    defaultSensitivity: 90,
    icon: 'bi-eye-slash'
  },
  {
    key: 'falldown',
    name: 'Fall / Person-Down Detection',
    description: 'Alerts when a staff member or visitor collapses and remains incapacitated on the ground.',
    defaultMode: 'when_armed',
    defaultSensitivity: 60,
    icon: 'bi-heart-pulse'
  },
  {
    key: 'crowd',
    name: 'Crowd / Gathering Detection',
    description: 'Detects abnormal crowd flocking or surge density outside standard traffic patterns.',
    defaultMode: 'always',
    defaultSensitivity: 50,
    icon: 'bi-people'
  }
];

export function initCameraDetail() {
  const params = urls.currentParams();
  currentCameraId = params.id;
  const camera = currentCameraId ? store.getCameraById(currentCameraId) : null;

  if (!camera) {
    render.renderNotFound(document.getElementById('main-content'), {
      title: "We couldn't find that camera.",
      message: 'The camera ID is missing or does not belong to your organisation.',
      backRoute: 'monitoring:wall',
      backLabel: 'Back to cameras'
    });
    return;
  }

  // Populate Header & Navigation
  renderHeader(camera);

  // Initialize Tab 1: Connection
  setupConnectionTab(camera);

  // Initialize Tab 2: Zones
  setupZonesTab(camera);

  // Initialize Tab 3: Detectors
  setupDetectorsTab(camera);

  // Initialize Tab 4: Health
  setupHealthTab(camera);

  // Sync tab selection with URL hash (#connection, #zones, #detectors, #health)
  const hashMap = {
    '#connection': 'tab-connection-btn',
    '#zones': 'tab-zones-btn',
    '#detectors': 'tab-detectors-btn',
    '#health': 'tab-health-btn'
  };
  const initialBtnId = hashMap[window.location.hash];
  if (initialBtnId) {
    const tabBtn = document.getElementById(initialBtnId);
    if (tabBtn) tabBtn.click();
  }

  document.querySelectorAll('#camera-tabs [data-bs-toggle="tab"]').forEach((btn) => {
    btn.addEventListener('shown.bs.tab', () => {
      const target = btn.getAttribute('data-bs-target') || '';
      const tabHash = target.replace('#tab-', '');
      if (tabHash) {
        urls.syncUrlState({}, { hash: tabHash });
      }
    });
  });
}

function renderHeader(camera) {
  const breadcrumbSite = document.getElementById('cam-breadcrumb-site');
  const breadcrumbName = document.getElementById('cam-breadcrumb-name');
  const headerTitle = document.getElementById('cam-header-title');
  const headerStatus = document.getElementById('cam-header-status');
  const headerBrand = document.getElementById('cam-header-brand');
  const headerLocation = document.getElementById('cam-header-location');
  const viewLiveBtn = document.getElementById('cam-view-live-btn');
  const webcamBroadcastBtn = document.getElementById('cam-webcam-broadcast-btn');
  const webcamNotice = document.getElementById('cam-webcam-notice');

  const site = store.getSiteById(camera.siteId);
  const siteName = site ? site.name : camera.siteName || 'Saddar branch';

  if (breadcrumbSite) {
    breadcrumbSite.textContent = siteName;
    breadcrumbSite.href = urls.url('sites:detail', { id: camera.siteId || 'site-saddar' });
  }
  if (breadcrumbName) breadcrumbName.textContent = camera.name;
  if (headerTitle) headerTitle.textContent = `Cam ${camera.number || 2}: ${camera.name}`;

  if (headerStatus) {
    const isOnline = camera.status === 'online';
    headerStatus.className = `pc-badge ${isOnline ? 'pc-device-online' : 'pc-device-offline'} pc-tabular`;
    headerStatus.innerHTML = `
      <span class="pc-dot-pulse ${isOnline ? 'bg-success' : 'bg-secondary'} me-1"></span>
      <span>${isOnline ? `Online · ${camera.fps || 15} fps` : 'Offline'}</span>
    `;
  }

  if (headerBrand) {
    headerBrand.textContent = `${camera.brand || 'Hikvision'} · ${camera.sourceType?.toUpperCase() || 'RTSP'}`;
  }

  if (headerLocation) {
    headerLocation.textContent = `${siteName} · ${camera.ip || '192.168.1.62'}:${camera.port || 554} (${camera.resolution || '1920×1080'})`;
  }

  if (viewLiveBtn) {
    viewLiveBtn.href = urls.url('monitoring:live', { id: camera.id });
  }

  const broadcastUrl = urls.url('webcam:broadcast', { id: camera.id });
  if (webcamBroadcastBtn) {
    webcamBroadcastBtn.href = broadcastUrl;
  }
  if (webcamNotice) {
    const noticeLink = webcamNotice.querySelector('a');
    if (noticeLink) noticeLink.href = broadcastUrl;
  }

  const isWebcam = camera.sourceType === 'webcam' || camera.sourceType === 'browser_webcam';
  if (webcamBroadcastBtn) {
    webcamBroadcastBtn.classList.toggle('d-none', !isWebcam);
  }
  if (webcamNotice) {
    webcamNotice.classList.toggle('d-none', !isWebcam);
  }
}

function setupConnectionTab(camera) {
  const nameInput = document.getElementById('conn-name');
  const brandSelect = document.getElementById('conn-brand');
  const channelInput = document.getElementById('conn-channel');
  const ipInput = document.getElementById('conn-ip');
  const portInput = document.getElementById('conn-port');
  const rtspUrlInput = document.getElementById('conn-rtsp-url');

  if (nameInput) nameInput.value = camera.name || 'Cash counter';
  if (brandSelect) brandSelect.value = camera.brand || 'Hikvision';
  if (channelInput) channelInput.value = camera.channel || 2;
  if (ipInput) ipInput.value = camera.ip || '192.168.1.62';
  if (portInput) portInput.value = camera.port || 554;
  if (rtspUrlInput) rtspUrlInput.value = camera.rtspUrl || `rtsp://admin:••••••@${camera.ip || '192.168.1.62'}:554/Streaming/Channels/202`;

  // Change Password Modal
  const changePassBtn = document.getElementById('btn-change-password');
  const changePassDialog = document.getElementById('change-pass-dialog');
  const closeChangePassBtn = document.getElementById('btn-close-change-pass');
  const cancelChangePassBtn = document.getElementById('btn-cancel-change-pass');
  const changePassForm = document.getElementById('change-pass-form');
  const newPassInput = document.getElementById('new-pass-input');
  const connPassInput = document.getElementById('conn-password');
  let lastEnteredPassword = '';

  if (changePassBtn && changePassDialog) {
    changePassBtn.addEventListener('click', () => changePassDialog.showModal());
  }
  if (closeChangePassBtn && changePassDialog) {
    closeChangePassBtn.addEventListener('click', () => changePassDialog.close());
  }
  if (cancelChangePassBtn && changePassDialog) {
    cancelChangePassBtn.addEventListener('click', () => changePassDialog.close());
  }
  if (changePassForm && changePassDialog) {
    changePassForm.addEventListener('submit', (e) => {
      e.preventDefault();
      lastEnteredPassword = newPassInput ? newPassInput.value.trim() : '';
      if (connPassInput && lastEnteredPassword) {
        connPassInput.value = lastEnteredPassword;
      }
      changePassDialog.close();
      showToast({ level: 'success', title: 'Camera password updated and encrypted in local agent.' });
    });
  }

  // Connection Test Wiring
  const testBtn = document.getElementById('btn-test-connection');

  function resolveTestOutcome() {
    const pw = lastEnteredPassword || (connPassInput ? connPassInput.value.trim() : '');
    const ip = ipInput ? ipInput.value.trim() : '';
    if (pw === 'wrong') return 'auth';
    if (ip === '192.168.1.64') return 'unreachable';
    return 'success';
  }

  if (testBtn) {
    testBtn.addEventListener('click', () => runConnectionTest(resolveTestOutcome()));
  }

  const viewParam = new URLSearchParams(window.location.search).get('view');
  if (viewParam === 'test_auth') {
    runConnectionTest('auth');
  } else if (viewParam === 'test_unreachable') {
    runConnectionTest('unreachable');
  } else if (viewParam === 'test_success') {
    runConnectionTest('success');
  }

  // Form submission
  const connForm = document.getElementById('cam-connection-form');
  if (connForm) {
    connForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const updatedName = nameInput ? nameInput.value.trim() : camera.name;
      store.updateCamera(currentCameraId, {
        name: updatedName,
        brand: brandSelect ? brandSelect.value : camera.brand,
        channel: channelInput ? parseInt(channelInput.value, 10) : camera.channel,
        ip: ipInput ? ipInput.value.trim() : camera.ip,
        port: portInput ? parseInt(portInput.value, 10) : camera.port
      });
      showToast({ level: 'success', title: 'Connection parameters saved successfully.' });
      renderHeader(store.getCameraById(currentCameraId));
    });
  }
}

function runConnectionTest(outcome = 'success') {
  const idleState = document.getElementById('test-state-idle');
  const loadingState = document.getElementById('test-state-loading');
  const successState = document.getElementById('test-state-success');
  const authErrState = document.getElementById('test-state-error-auth');
  const unreachErrState = document.getElementById('test-state-error-unreachable');
  const testBtn = document.getElementById('btn-test-connection');
  const testText = document.getElementById('btn-test-text');

  if (idleState) idleState.classList.add('d-none');
  if (successState) successState.classList.add('d-none');
  if (authErrState) authErrState.classList.add('d-none');
  if (unreachErrState) unreachErrState.classList.add('d-none');
  if (loadingState) loadingState.classList.remove('d-none');

  if (testBtn) testBtn.disabled = true;
  if (testText) testText.textContent = 'Testing...';

  setTimeout(() => {
    if (loadingState) loadingState.classList.add('d-none');
    if (testBtn) testBtn.disabled = false;
    if (testText) testText.textContent = 'Test Connection';

    if (outcome === 'success') {
      if (successState) successState.classList.remove('d-none');
      const canvas = document.getElementById('conn-test-snapshot-canvas');
      if (canvas) {
        drawSceneToCanvas(canvas, {
          preset: 'cash_counter_robbery',
          showZones: true,
          showSkeletons: true,
          showBoxes: true,
          showCaption: true
        });
      }
      showToast({ level: 'success', title: 'Connection verified: RTSP stream active (15 fps).' });
    } else if (outcome === 'auth') {
      if (authErrState) authErrState.classList.remove('d-none');
      showToast({ level: 'critical', title: 'Connection failed: camera authentication rejected.' });
    } else {
      if (unreachErrState) unreachErrState.classList.remove('d-none');
      showToast({ level: 'critical', title: 'Connection failed: camera host unreachable.' });
    }
  }, 750);
}

function setupZonesTab(camera) {
  const mountEl = document.getElementById('camera-zone-editor-mount');
  if (!mountEl) return;

  // Mount zone editor when Zones tab is opened or initially
  const zonesTabBtn = document.getElementById('tab-zones-btn');
  if (zonesTabBtn) {
    zonesTabBtn.addEventListener('shown.bs.tab', () => {
      if (!zoneEditorInstance) {
        zoneEditorInstance = mountZoneEditor(mountEl, currentCameraId);
      }
    });
  }

  // Pre-mount immediately so it's ready
  if (!zoneEditorInstance) {
    zoneEditorInstance = mountZoneEditor(mountEl, currentCameraId);
  }
}

function setupDetectorsTab(camera) {
  const grid = document.getElementById('detectors-grid');
  const saveBtn = document.getElementById('btn-save-detectors');
  if (!grid) return;

  const currentDetectors = camera.detectors || {};

  grid.innerHTML = AI_DETECTORS_CATALOG.map((det) => {
    const saved = currentDetectors[det.key] || {
      enabled: det.key !== 'falldown' && det.key !== 'crowd',
      mode: det.defaultMode,
      sensitivity: det.defaultSensitivity,
      dwellSeconds: det.defaultDwell
    };

    return `
      <div class="col-12 col-md-6">
        <div class="pc-card h-100 p-3" data-detector-card="${det.key}">
          <!-- Header with toggle switch -->
          <div class="d-flex align-items-center justify-content-between mb-2">
            <div class="d-flex align-items-center gap-2">
              <div class="pc-avatar bg-primary bg-opacity-10 text-primary" style="width: 32px; height: 32px;">
                <i class="bi ${det.icon}" aria-hidden="true"></i>
              </div>
              <strong class="fs-6">${escapeHtml(det.name)}</strong>
            </div>
            <div class="form-check form-switch mb-0">
              <input
                class="form-check-input cursor-pointer detector-toggle"
                type="checkbox"
                role="switch"
                id="det-toggle-${det.key}"
                data-key="${det.key}"
                ${saved.enabled ? 'checked' : ''}>
            </div>
          </div>

          <p class="pc-text-secondary pc-small mb-3">
            ${escapeHtml(det.description)}
          </p>

          <!-- Configuration Controls -->
          <div class="p-2.5 rounded-2 bg-light-subtle ${saved.enabled ? '' : 'opacity-50'}" id="det-controls-${det.key}">
            <div class="row g-2 align-items-center mb-2">
              <div class="col-5">
                <label for="det-mode-${det.key}" class="pc-label pc-small mb-0">Schedule Mode</label>
              </div>
              <div class="col-7">
                <select id="det-mode-${det.key}" class="form-select form-select-sm pc-input detector-mode" data-key="${det.key}">
                  <option value="always" ${saved.mode === 'always' ? 'selected' : ''}>Always Active</option>
                  <option value="when_armed" ${saved.mode === 'when_armed' ? 'selected' : ''}>When Armed</option>
                  <option value="when_disarmed" ${saved.mode === 'when_disarmed' ? 'selected' : ''}>When Disarmed</option>
                  <option value="later" ${saved.mode === 'later' ? 'selected' : ''}>Later (Scheduled)</option>
                </select>
              </div>
            </div>

            <div class="mb-1">
              <div class="d-flex justify-content-between pc-small mb-1">
                <span>Sensitivity</span>
                <span class="pc-tabular fw-bold" id="det-sens-val-${det.key}">${saved.sensitivity}%</span>
              </div>
              <input
                type="range"
                class="form-range detector-sens"
                id="det-sens-${det.key}"
                data-key="${det.key}"
                min="30"
                max="95"
                step="5"
                value="${saved.sensitivity}">
            </div>

            ${det.hasDwell ? `
              <div class="mt-2 pt-2 border-top">
                <div class="d-flex justify-content-between pc-small mb-1">
                  <span>Loiter Dwell Time</span>
                  <span class="pc-tabular fw-bold" id="det-dwell-val-${det.key}">${saved.dwellSeconds || 120}s</span>
                </div>
                <input
                  type="range"
                  class="form-range detector-dwell"
                  id="det-dwell-${det.key}"
                  data-key="${det.key}"
                  min="30"
                  max="900"
                  step="10"
                  value="${saved.dwellSeconds || 120}">
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Wire interactive sliders
  grid.querySelectorAll('.detector-toggle').forEach((toggle) => {
    toggle.addEventListener('change', (e) => {
      const key = e.target.dataset.key;
      const controls = document.getElementById(`det-controls-${key}`);
      if (controls) controls.classList.toggle('opacity-50', !e.target.checked);
    });
  });

  grid.querySelectorAll('.detector-sens').forEach((slider) => {
    slider.addEventListener('input', (e) => {
      const key = e.target.dataset.key;
      const valEl = document.getElementById(`det-sens-val-${key}`);
      if (valEl) valEl.textContent = `${e.target.value}%`;
    });
  });

  grid.querySelectorAll('.detector-dwell').forEach((slider) => {
    slider.addEventListener('input', (e) => {
      const key = e.target.dataset.key;
      const valEl = document.getElementById(`det-dwell-val-${key}`);
      if (valEl) valEl.textContent = `${e.target.value}s`;
    });
  });

  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      const updatedDetectors = {};
      AI_DETECTORS_CATALOG.forEach((det) => {
        const enabled = document.getElementById(`det-toggle-${det.key}`)?.checked;
        const mode = document.getElementById(`det-mode-${det.key}`)?.value;
        const sensitivity = parseInt(document.getElementById(`det-sens-${det.key}`)?.value || '75', 10);
        const dwellSeconds = det.hasDwell ? parseInt(document.getElementById(`det-dwell-${det.key}`)?.value || '120', 10) : undefined;

        updatedDetectors[det.key] = {
          enabled: Boolean(enabled),
          mode: mode || 'always',
          sensitivity,
          dwellSeconds
        };
      });

      store.updateCameraDetectors(currentCameraId, updatedDetectors);
      showToast({ level: 'success', title: '8 AI Detectors updated successfully.' });
    });
  }
}

function setupHealthTab(camera) {
  const segmentsContainer = document.getElementById('cam-uptime-segments');
  const uptimePct = document.getElementById('cam-uptime-pct');

  if (uptimePct) uptimePct.textContent = `${camera.uptime24hPct || 99.8}% Uptime`;

  if (segmentsContainer) {
    // 24 segments (each represents 1 hour in the last 24h)
    // 23 green, 1 warning (jitter spike at hour 18)
    const segments = [];
    for (let h = 0; h < 24; h++) {
      const isJitter = h === 18;
      segments.push(`
        <div
          class="flex-grow-1 rounded-1 ${isJitter ? 'bg-warning' : 'bg-success'}"
          style="height: 100%;"
          title="Hour ${h}:00 - ${isJitter ? 'Packet jitter (recovered)' : '100% online'}">
        </div>
      `);
    }
    segmentsContainer.innerHTML = segments.join('');
  }

  // Reboot & Restart Stream actions
  const rebootBtn = document.getElementById('btn-reboot-camera');
  const restartBtn = document.getElementById('btn-restart-stream');

  if (rebootBtn) {
    rebootBtn.addEventListener('click', () => {
      showToast({ level: 'info', title: 'Sending ONVIF reboot command to camera...' });
      setTimeout(() => {
        showToast({ level: 'medium', title: 'Camera reboot command acknowledged. Reconnecting in 30s.' });
      }, 1000);
    });
  }

  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      showToast({ level: 'info', title: 'Restarting RTSP capture worker on edge agent...' });
      setTimeout(() => {
        showToast({ level: 'success', title: 'Capture worker restarted. 15 fps stream healthy.' });
      }, 600);
    });
  }
}

// Boot Perceptra shell & page controller
boot(() => {
  initCameraDetail();
});

