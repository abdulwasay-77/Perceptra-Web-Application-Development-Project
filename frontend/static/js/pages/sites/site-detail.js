/**
 * Perceptra Phase 1 — Site Detail Controller
 * File: static/js/pages/site-detail.js
 *
 * Implements Page #16 (Site detail):
 * - Agent health card (status, 15-second live heartbeat tick, CPU/RAM meters, FPS summary)
 * - Pairing code modal with K7Q4-M2XD, 15-minute countdown, and exact Sec 7.3 copy
 * - Download agent installer simulation
 * - Revoke agent danger modal
 * - Connected cameras list table
 * - Arming schedule summary with overnight range wrap
 * - Danger zone: Delete site requiring exact typed name confirmation
 */

import { boot } from '../../app.js';
import * as store from '../../core/store.js';
import * as urls from '../../core/urls.js';
import * as render from '../../core/render.js';
import { escapeHtml } from '../../core/format.js';
import { can } from '../../core/permissions.js';
import { showToast } from '../../core/toast.js';
import { flash } from '../../core/flash.js';
import { mountScheduleEditor } from '../../components/schedule-editor.js';

let currentSiteId = null;
let heartbeatTimer = null;
let countdownTimer = null;
let countdownSeconds = 15 * 60; // 15 minutes
let scheduleEditorInstance = null;

export function initSiteDetail() {
  const params = urls.currentParams();
  currentSiteId = params.id;
  const site = currentSiteId ? store.getSiteById(currentSiteId) : null;

  if (!site) {
    render.renderNotFound(document.getElementById('main-content'), {
      title: "We couldn't find that site.",
      message: 'The site ID is missing or does not belong to your organisation.',
      backRoute: 'sites:list',
      backLabel: 'Back to sites'
    });
    return;
  }

  renderSiteDetail();

  // Subscribe to store updates
  store.subscribe(() => {
    renderSiteDetail();
  });

  // Wire static event listeners
  setupEventListeners();

  // 15-second heartbeat update loop
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  heartbeatTimer = setInterval(() => {
    tickHeartbeat();
  }, 15000);

  // If ?pair=1 in URL (e.g. from new site creation), automatically pop pairing modal
  if (params.pair === '1') {
    openPairingModal();
  }
}

function tickHeartbeat() {
  const site = store.getSiteById(currentSiteId);
  if (!site || site.agentStatus !== 'online') return;

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  site.lastHeartbeat = timeStr;
  site.agentCpuPct = Math.min(95, Math.max(15, site.agentCpuPct + (Math.floor(Math.random() * 7) - 3)));

  // Update DOM elements in place without re-rendering everything
  const hbEl = document.getElementById('agent-heartbeat-val');
  if (hbEl) hbEl.textContent = timeStr;

  const cpuVal = document.getElementById('agent-cpu-val');
  const cpuBar = document.getElementById('agent-cpu-bar');
  if (cpuVal && cpuBar) {
    cpuVal.textContent = `${site.agentCpuPct}%`;
    cpuBar.style.width = `${site.agentCpuPct}%`;
    cpuBar.setAttribute('aria-valuenow', site.agentCpuPct);
  }
}

export function renderSiteDetail() {
  const site = store.getSiteById(currentSiteId);
  if (!site) return;

  const state = store.getState();
  const userRole = state.role || 'manager';
  const canManage = can(userRole, 'site.manage');

  // Header & Breadcrumb
  const breadcrumbEl = document.getElementById('site-breadcrumb-name');
  const headingEl = document.getElementById('site-heading-name');
  const addressEl = document.getElementById('site-address-text');
  const cityBadge = document.getElementById('site-city-badge');

  if (breadcrumbEl) breadcrumbEl.textContent = site.name;
  if (headingEl) headingEl.textContent = site.name;
  if (addressEl) {
    addressEl.textContent = `${site.address || site.city} · ${site.timezone || 'Asia/Karachi'} (PKT UTC+5)`;
  }
  if (cityBadge) cityBadge.textContent = site.city || 'Karachi';

  // Arming status pill and toggle button
  const armedPill = document.getElementById('site-armed-pill');
  const armedPillText = document.getElementById('site-armed-pill-text');
  const armBtn = document.getElementById('site-arm-toggle-btn');
  const armIcon = document.getElementById('site-arm-icon');
  const armText = document.getElementById('site-arm-text');

  const isArmed = Boolean(site.armed);
  if (armedPill && armedPillText) {
    armedPill.className = `pc-pill ${isArmed ? 'pc-pill--info' : 'pc-pill--neutral'} pc-tabular`;
    armedPillText.textContent = isArmed ? `Armed · Until ${site.armedUntil || '10:30'}` : 'Disarmed';
  }

  if (armBtn && armIcon && armText) {
    armBtn.setAttribute('aria-pressed', isArmed);
    if (isArmed) {
      armIcon.className = 'bi bi-shield-slash';
      armText.textContent = 'Disarm now';
    } else {
      armIcon.className = 'bi bi-shield-check';
      armText.textContent = 'Arm now';
    }
  }

  // Update Discover & Add Camera Links
  const discoverLink = document.getElementById('site-discover-link');
  const addCameraLink = document.getElementById('site-add-camera-link');
  const camerasDiscoverBtn = document.getElementById('cameras-discover-btn');
  const camerasAddBtn = document.getElementById('cameras-add-btn');

  const discoverUrl = urls.url('sites:discover', { site: site.id });
  const addCameraUrl = urls.url('sites:camera_new', { site: site.id });
  if (discoverLink) discoverLink.href = discoverUrl;
  if (addCameraLink) addCameraLink.href = addCameraUrl;
  if (camerasDiscoverBtn) camerasDiscoverBtn.href = discoverUrl;
  if (camerasAddBtn) camerasAddBtn.href = addCameraUrl;

  // Agent Card Rendering
  renderAgentCard(site);

  // Cameras Table Rendering
  renderCamerasTable(site);

  // Arming Schedule Preview
  renderSchedulePreview(site);

  // Form Fields Population
  const nameInput = document.getElementById('detail-site-name');
  const citySelect = document.getElementById('detail-site-city');
  const addrText = document.getElementById('detail-site-address');
  const escInput = document.getElementById('detail-site-escalation');

  if (nameInput) nameInput.value = site.name || '';
  if (citySelect) citySelect.value = site.city || 'Karachi';
  if (addrText) addrText.value = site.address || '';
  if (escInput) escInput.value = site.escalationMinutes || 3;

  // Danger Zone Prompts
  const deleteTargetPrompt = document.getElementById('delete-site-confirm-prompt');
  const deleteTargetName = document.getElementById('delete-site-target-name');
  const revokeSiteName = document.getElementById('revoke-site-name');

  if (deleteTargetPrompt) deleteTargetPrompt.textContent = site.name;
  if (deleteTargetName) deleteTargetName.textContent = site.name;
  if (revokeSiteName) revokeSiteName.textContent = site.name;
}

function renderAgentCard(site) {
  const isOnline = site.agentStatus === 'online';
  const isOffline = site.agentStatus === 'offline';
  const isUnlinked = site.agentStatus === 'unlinked';

  const statusBadge = document.getElementById('agent-status-badge');
  const statusText = document.getElementById('agent-status-text');
  const offlineAlert = document.getElementById('agent-offline-alert');
  const offlineSiteName = document.getElementById('agent-offline-site-name');
  const offlineTime = document.getElementById('agent-offline-time');
  const metricsPanel = document.getElementById('agent-metrics-panel');

  if (statusBadge && statusText) {
    if (isOnline) {
      statusBadge.className = 'pc-badge pc-device-online pc-tabular';
      statusBadge.innerHTML = '<span class="pc-dot-pulse bg-success me-1"></span><span>Agent online</span>';
    } else if (isOffline) {
      statusBadge.className = 'pc-badge pc-threat-critical pc-tabular';
      statusBadge.innerHTML = '<span class="pc-dot-pulse bg-danger me-1"></span><span>Agent offline</span>';
    } else {
      statusBadge.className = 'pc-badge pc-badge-neutral pc-tabular';
      statusBadge.innerHTML = '<span class="pc-dot-pulse bg-secondary me-1"></span><span>Agent unlinked</span>';
    }
  }

  if (offlineAlert) {
    if (isOffline) {
      offlineAlert.classList.remove('d-none');
      if (offlineSiteName) offlineSiteName.textContent = site.name;
      if (offlineTime) offlineTime.textContent = site.lastHeartbeat || '21:40';
    } else {
      offlineAlert.classList.add('d-none');
    }
  }

  if (metricsPanel) {
    if (isUnlinked) {
      metricsPanel.classList.add('opacity-50');
    } else {
      metricsPanel.classList.remove('opacity-50');
    }
  }

  // Populate spec values
  const hbVal = document.getElementById('agent-heartbeat-val');
  const verVal = document.getElementById('agent-version-val');
  const ipVal = document.getElementById('agent-ip-val');
  const hostVal = document.getElementById('agent-hostname-val');
  const diskVal = document.getElementById('agent-disk-val');
  const cpuVal = document.getElementById('agent-cpu-val');
  const cpuBar = document.getElementById('agent-cpu-bar');
  const ramVal = document.getElementById('agent-ram-val');
  const ramBar = document.getElementById('agent-ram-bar');
  const fpsSummary = document.getElementById('agent-fps-summary');

  if (hbVal) hbVal.textContent = site.lastHeartbeat || '—';
  if (verVal) verVal.textContent = site.agentVersion || 'v1.0.0';
  if (ipVal) ipVal.textContent = site.agentIp || '192.168.1.10';
  if (hostVal) hostVal.textContent = site.agentHostname || 'ALNOOR-SADDAR-PC';
  if (diskVal) diskVal.textContent = `${site.agentDiskFreeGb || '18.4'} GB free`;

  const cpuPct = site.agentCpuPct || 38;
  if (cpuVal) cpuVal.textContent = `${cpuPct}%`;
  if (cpuBar) {
    cpuBar.style.width = `${cpuPct}%`;
    cpuBar.setAttribute('aria-valuenow', cpuPct);
  }

  const ramPct = site.agentRamPct || 44;
  if (ramVal) ramVal.textContent = `${ramPct}% (3.5 / 8.0 GB)`;
  if (ramBar) {
    ramBar.style.width = `${ramPct}%`;
    ramBar.setAttribute('aria-valuenow', ramPct);
  }

  // Per camera fps calculation
  const siteCameras = store.getState().cameras.filter((c) => c.siteId === site.id);
  if (fpsSummary) {
    if (siteCameras.length > 0) {
      const parts = siteCameras.map((c) => `${escapeHtml(c.name)}: ${c.status === 'online' ? `${c.fps || 15} fps` : '0 fps'}`);
      const totalFps = siteCameras.reduce((acc, c) => acc + (c.status === 'online' ? (c.fps || 15) : 0), 0);
      fpsSummary.textContent = `${parts.join(' · ')} (Total ${totalFps} fps processed)`;
    } else {
      fpsSummary.textContent = 'No active camera feeds currently assigned.';
    }
  }
}

function renderCamerasTable(site) {
  const tbody = document.getElementById('site-cameras-tbody');
  const subtitle = document.getElementById('cameras-table-subtitle');
  if (!tbody) return;

  const siteCameras = store.getState().cameras.filter((c) => c.siteId === site.id);
  if (subtitle) {
    subtitle.textContent = `${siteCameras.length} ${siteCameras.length === 1 ? 'camera' : 'cameras'} linked to this site`;
  }

  if (siteCameras.length === 0) {
    const addCamUrl = urls.url('sites:camera_new', { site: site.id });
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center py-4 pc-text-secondary">
          <i class="bi bi-camera-video-off fs-4 d-block mb-2 text-muted" aria-hidden="true"></i>
          No cameras attached to this site.
          <div class="mt-2">
            <a href="${escapeHtml(addCamUrl)}" class="btn-pc-tint btn-sm">Add First Camera</a>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = siteCameras.map((cam, idx) => {
    const isOnline = cam.status === 'online';
    const isAlerting = cam.alerting;
    const isWebcam = cam.sourceType === 'webcam' || cam.sourceType === 'browser_webcam';
    const detailUrl = urls.url('sites:camera_detail', { id: cam.id });
    const liveUrl = urls.url('monitoring:live', { id: cam.id });
    const broadcastUrl = urls.url('webcam:broadcast', { id: cam.id });

    return `
      <tr data-camera-id="${escapeHtml(cam.id)}">
        <td class="pc-tabular fw-semibold">${idx + 1}</td>
        <td>
          <div class="d-flex align-items-center gap-2">
            <i class="bi ${isWebcam ? 'bi-webcam text-info' : 'bi-camera-video text-primary'}" aria-hidden="true"></i>
            <div>
              <a href="${escapeHtml(detailUrl)}" class="fw-medium text-decoration-none pc-text-primary hover-underline">
                ${escapeHtml(cam.name)}
              </a>
              ${isWebcam ? '<span class="badge bg-info-subtle text-info pc-small ms-1">Browser Webcam</span>' : ''}
            </div>
          </div>
        </td>
        <td>
          <div class="pc-small">
            <span class="d-block">${escapeHtml(cam.brand || 'Generic')} · ${escapeHtml(cam.sourceType?.toUpperCase() || 'RTSP')}</span>
            <span class="pc-tabular pc-text-secondary">${escapeHtml(cam.resolution || '1920×1080')} @ ${cam.fps || 15} fps</span>
          </div>
        </td>
        <td>
          <span class="pc-badge ${isAlerting ? 'pc-threat-critical' : isOnline ? 'pc-device-online' : 'pc-device-offline'} pc-tabular">
            <span class="pc-dot-pulse ${isAlerting ? 'bg-danger' : isOnline ? 'bg-success' : 'bg-secondary'} me-1"></span>
            ${isAlerting ? 'Alerting' : isOnline ? `Online (${cam.fps || 15} fps)` : 'Offline'}
          </span>
        </td>
        <td class="pc-tabular pc-small">
          <div class="d-flex align-items-center gap-1.5">
            <div class="progress flex-grow-1" style="height: 6px; width: 60px;">
              <div class="progress-bar ${cam.uptime24hPct >= 99 ? 'bg-success' : 'bg-warning'}" style="width: ${cam.uptime24hPct || 99}%;"></div>
            </div>
            <span>${cam.uptime24hPct || 99.8}%</span>
          </div>
        </td>
        <td class="text-end">
          <div class="d-inline-flex align-items-center gap-1">
            <a href="${escapeHtml(liveUrl)}" class="btn-pc-tint btn-sm py-1 px-2" title="Live stream">
              <i class="bi bi-play-circle" aria-hidden="true"></i>
              <span class="d-none d-md-inline ms-1">Live</span>
            </a>
            <a href="${escapeHtml(detailUrl)}" class="btn-pc-tint btn-sm py-1 px-2" title="Configure & Zones">
              <i class="bi bi-sliders" aria-hidden="true"></i>
              <span class="d-none d-md-inline ms-1">Zones</span>
            </a>
            ${isWebcam ? `
              <a href="${escapeHtml(broadcastUrl)}" class="btn-pc-tint btn-sm py-1 px-2 text-info" title="Broadcast feed">
                <i class="bi bi-broadcast" aria-hidden="true"></i>
              </a>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function renderSchedulePreview(site) {
  const mountEl = document.getElementById('schedule-editor-mount');
  if (mountEl && (!mountEl.dataset.initialized || mountEl.dataset.siteId !== site.id)) {
    mountEl.dataset.initialized = 'true';
    mountEl.dataset.siteId = site.id;
    scheduleEditorInstance = mountScheduleEditor(mountEl, site.id);
  }
}

function setupEventListeners() {
  const site = store.getSiteById(currentSiteId);
  if (!site) return;

  // Arm / Disarm toggle
  const armBtn = document.getElementById('site-arm-toggle-btn');
  if (armBtn) {
    armBtn.addEventListener('click', () => {
      const updated = store.toggleSiteArmed(currentSiteId);
      if (updated) {
        showToast({
          level: updated.armed ? 'success' : 'info',
          title: `${updated.name} is now ${updated.armed ? `Armed (until ${updated.armedUntil})` : 'Disarmed'}.`
        });
      }
    });
  }

  // Manual heartbeat trigger
  const manualHbBtn = document.getElementById('btn-manual-heartbeat');
  if (manualHbBtn) {
    manualHbBtn.addEventListener('click', () => {
      tickHeartbeat();
      showToast({ level: 'info', title: 'Agent heartbeat ping received from shop PC.' });
    });
  }

  // Pairing code dialog wiring
  const openPairingBtn = document.getElementById('btn-open-pairing-modal');
  const pairingDialog = document.getElementById('pairing-code-dialog');
  const closePairingBtn = document.getElementById('btn-close-pairing-dialog');
  const donePairingBtn = document.getElementById('btn-done-pairing');
  const copyCodeBtn = document.getElementById('btn-copy-pairing-code');

  if (openPairingBtn) {
    openPairingBtn.addEventListener('click', () => openPairingModal());
  }
  if (closePairingBtn) {
    closePairingBtn.addEventListener('click', () => closePairingModal());
  }
  if (donePairingBtn) {
    donePairingBtn.addEventListener('click', () => closePairingModal());
  }
  if (copyCodeBtn) {
    copyCodeBtn.addEventListener('click', () => {
      const code = document.getElementById('pairing-code-display')?.textContent || 'K7Q4-M2XD';
      navigator.clipboard?.writeText(code).then(() => {
        showToast({ level: 'success', title: 'Pairing code copied to clipboard: K7Q4-M2XD' });
        const icon = document.getElementById('btn-copy-pairing-icon');
        const label = document.getElementById('btn-copy-pairing-label');
        if (icon) icon.className = 'bi bi-check2';
        if (label) label.textContent = 'Copied!';
        setTimeout(() => {
          if (icon) icon.className = 'bi bi-clipboard';
          if (label) label.textContent = 'Copy';
        }, 2000);
      }).catch(() => {
        showToast({ level: 'info', title: 'Pairing code: K7Q4-M2XD' });
      });
    });
  }

  // Download agent button
  const dlBtn = document.getElementById('btn-download-agent');
  if (dlBtn) {
    dlBtn.addEventListener('click', () => {
      showToast({ level: 'info', title: 'Downloading Perceptra Agent v1.0.0 for Windows x64 (142 MB)...' });
    });
  }

  // Revoke agent modal wiring
  const openRevokeBtn = document.getElementById('btn-open-revoke-modal');
  const revokeDialog = document.getElementById('revoke-agent-dialog');
  const closeRevokeBtn = document.getElementById('btn-close-revoke-dialog');
  const cancelRevokeBtn = document.getElementById('btn-cancel-revoke');
  const confirmRevokeBtn = document.getElementById('btn-confirm-revoke');

  if (openRevokeBtn && revokeDialog) {
    openRevokeBtn.addEventListener('click', () => revokeDialog.showModal());
  }
  if (closeRevokeBtn && revokeDialog) {
    closeRevokeBtn.addEventListener('click', () => revokeDialog.close());
  }
  if (cancelRevokeBtn && revokeDialog) {
    cancelRevokeBtn.addEventListener('click', () => revokeDialog.close());
  }
  if (confirmRevokeBtn && revokeDialog) {
    confirmRevokeBtn.addEventListener('click', () => {
      store.revokeAgent(currentSiteId);
      revokeDialog.close();
      showToast({ level: 'medium', title: `Agent connection for ${site.name} has been revoked. Feeds paused.` });
      renderSiteDetail();
    });
  }

  // Settings form submit
  const settingsForm = document.getElementById('site-settings-form');
  if (settingsForm) {
    settingsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('detail-site-name')?.value.trim();
      const city = document.getElementById('detail-site-city')?.value;
      const address = document.getElementById('detail-site-address')?.value.trim();
      const escalationMinutes = parseInt(document.getElementById('detail-site-escalation')?.value || '3', 10);

      if (!name) {
        showToast({ level: 'critical', title: 'Please provide a site name.' });
        return;
      }

      store.updateSite(currentSiteId, { name, city, address, escalationMinutes });
      showToast({ level: 'success', title: 'Site settings updated successfully.' });
      renderSiteDetail();
    });
  }

  // Delete site modal wiring (type-to-confirm)
  const openDeleteBtn = document.getElementById('btn-open-delete-site-modal');
  const deleteDialog = document.getElementById('delete-site-dialog');
  const closeDeleteBtn = document.getElementById('btn-close-delete-dialog');
  const cancelDeleteBtn = document.getElementById('btn-cancel-delete');
  const confirmInput = document.getElementById('delete-site-confirm-input');
  const confirmDeleteBtn = document.getElementById('btn-confirm-delete');
  const deleteError = document.getElementById('delete-site-error');
  const deleteForm = document.getElementById('delete-site-form');

  if (openDeleteBtn && deleteDialog) {
    openDeleteBtn.addEventListener('click', () => {
      if (confirmInput) {
        confirmInput.value = '';
        confirmInput.classList.remove('is-invalid');
      }
      if (confirmDeleteBtn) confirmDeleteBtn.disabled = true;
      if (deleteError) deleteError.classList.add('d-none');
      deleteDialog.showModal();
    });
  }

  if (closeDeleteBtn && deleteDialog) {
    closeDeleteBtn.addEventListener('click', () => deleteDialog.close());
  }
  if (cancelDeleteBtn && deleteDialog) {
    cancelDeleteBtn.addEventListener('click', () => deleteDialog.close());
  }

  if (confirmInput && confirmDeleteBtn) {
    confirmInput.addEventListener('input', () => {
      const match = confirmInput.value.trim() === site.name.trim();
      confirmDeleteBtn.disabled = !match;
      if (match) {
        confirmInput.classList.remove('is-invalid');
        confirmInput.classList.add('is-valid');
        if (deleteError) deleteError.classList.add('d-none');
      } else {
        confirmInput.classList.remove('is-valid');
      }
    });
  }

  if (deleteForm && deleteDialog) {
    deleteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (confirmInput.value.trim() !== site.name.trim()) {
        confirmInput.classList.add('is-invalid');
        if (deleteError) deleteError.classList.remove('d-none');
        return;
      }

      deleteDialog.close();
      const siteName = site.name;
      store.deleteSite(currentSiteId);
      flash('info', `Site "${siteName}" and attached cameras were permanently deleted.`);
      urls.go('sites:list');
    });
  }
}

function openPairingModal() {
  const dialog = document.getElementById('pairing-code-dialog');
  if (!dialog) return;

  const result = store.generatePairingCode(currentSiteId);
  const codeDisplay = document.getElementById('pairing-code-display');
  const copyPrompt = document.getElementById('pairing-dialog-copy');

  if (codeDisplay) codeDisplay.textContent = result.code;
  if (copyPrompt) {
    // Exact UX Copy from Section 7.3:
    copyPrompt.innerHTML = `Enter this code in the Perceptra Agent on the shop PC within 15 minutes: <strong>${result.code}</strong>. It works once.`;
  }

  countdownSeconds = result.expiresSeconds || 900;
  startCountdownTimer();

  dialog.showModal();
}

function closePairingModal() {
  const dialog = document.getElementById('pairing-code-dialog');
  if (dialog) dialog.close();
  if (countdownTimer) clearInterval(countdownTimer);
}

function startCountdownTimer() {
  const timerEl = document.getElementById('pairing-countdown-timer');
  if (countdownTimer) clearInterval(countdownTimer);

  const update = () => {
    if (countdownSeconds <= 0) {
      if (timerEl) timerEl.textContent = 'Expired';
      clearInterval(countdownTimer);
      return;
    }
    const mins = Math.floor(countdownSeconds / 60);
    const secs = countdownSeconds % 60;
    if (timerEl) {
      timerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    countdownSeconds -= 1;
  };

  update();
  countdownTimer = setInterval(update, 1000);
}

// Boot Perceptra shell & page controller
boot(() => {
  initSiteDetail();
});
