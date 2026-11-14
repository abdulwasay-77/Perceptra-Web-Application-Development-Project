/**
 * Perceptra Phase 1 — Live View Page Controller (F-09, Spec 12.5 Fig. 23 & Section 9.3)
 * Features:
 * - Animated ~8 fps stream via `LiveCanvasPlayer` (`components/live-canvas.js`)
 * - Immediate overlay toggles (Skeletons, Boxes, Zones)
 * - 15-minute session countdown (15s in `?fast=1` mode) triggering "Still watching?" dialog
 * - Concurrent stream limit state ("Your plan allows 2 live streams at a time. Close another stream or upgrade.")
 * - Camera switcher & recent alerts for the selected camera
 */

import { boot } from '../../app.js';
import { LiveCanvasPlayer } from '../../components/live-canvas.js';

boot(({ store, urls, render, format, modal, toast }) => {
  const params = urls.currentParams();
  let activeCamId = params.id;
  const initialCam = activeCamId ? store.getCameraById(activeCamId) : null;

  if (!initialCam) {
    render.renderNotFound(document.getElementById('main-content'), {
      title: "We couldn't find that camera.",
      message: 'The camera ID is missing or does not belong to your organisation.',
      backRoute: 'monitoring:wall',
      backLabel: 'Back to cameras'
    });
    return;
  }

  const canvasEl = document.getElementById('lv-live-canvas');
  const camSelect = document.getElementById('lv-camera-select');
  const breadcrumbEl = document.getElementById('lv-breadcrumb-name');
  const pageTitleEl = document.getElementById('lv-page-title');
  const editZonesLink = document.getElementById('lv-edit-zones-link');
  const playerTile = document.getElementById('lv-player-tile');
  const canvasBadge = document.getElementById('lv-canvas-badge');
  const alertPill = document.getElementById('lv-canvas-alert-pill');
  const countdownEl = document.getElementById('lv-session-countdown');
  const alertsListEl = document.getElementById('lv-camera-alerts-list');
  const alertItemTpl = document.getElementById('lv-alert-item-tpl');
  const streamLimitCard = document.getElementById('lv-stream-limit-card');

  const metaSourceEl = document.getElementById('lv-meta-source');
  const metaLatencyEl = document.getElementById('lv-meta-latency');
  const metaZonesEl = document.getElementById('lv-meta-zones');

  const player = new LiveCanvasPlayer(canvasEl, {
    preset: 'cash_counter_robbery',
    caption: 'Cash counter',
    fps: 8
  });

  let sessionSecondsLeft = store.getState().fastTimers ? 15 : 900;
  let sessionTimerId = null;

  function loadCamera(camId) {
    const state = store.getState();
    const cam = store.getCameraById(camId);
    if (!cam) return;
    activeCamId = cam.id;

    if (camSelect) camSelect.value = cam.id;
    if (breadcrumbEl) breadcrumbEl.textContent = cam.name;
    if (pageTitleEl) pageTitleEl.textContent = `${cam.name} · Live View`;
    if (editZonesLink) {
      editZonesLink.href = urls.url('sites:camera_detail', { id: cam.id }, { hash: 'zones' });
    }

    if (playerTile) {
      playerTile.classList.toggle('is-alerting', Boolean(cam.alerting));
    }
    if (canvasBadge) {
      if (cam.status === 'offline') {
        canvasBadge.className = 'pc-badge pc-device-offline on-night';
        canvasBadge.textContent = '○ OFFLINE';
      } else {
        canvasBadge.className = 'pc-badge pc-device-online on-night';
        canvasBadge.textContent = '● LIVE · 8 fps';
      }
    }
    if (alertPill) {
      alertPill.hidden = !cam.alerting;
    }

    if (metaSourceEl) metaSourceEl.textContent = `${cam.brand} Ch ${cam.channel} (${cam.ip})`;
    if (metaLatencyEl) metaLatencyEl.textContent = cam.status === 'offline' ? '—' : `${cam.latencyMs} ms (ONNX CPU)`;
    if (metaZonesEl) metaZonesEl.textContent = cam.zonesSummary || 'None';

    player.setCamera({
      preset: cam.scenePreset,
      caption: cam.name,
      zones: cam.zones
    });

    // Render recent alerts for this camera
    const camAlerts = state.incidents
      .filter((inc) => inc.cameraId === cam.id || inc.camera === cam.name)
      .slice(0, 4);

    render.renderList(alertsListEl, alertItemTpl, camAlerts, (frag, item) => {
      const threatSlot = frag.querySelector('[data-slot="threat-badge"]');
      const statusSlot = frag.querySelector('[data-slot="status-badge"]');
      const openLink = frag.querySelector('[data-alert-open-link]');

      if (threatSlot) threatSlot.appendChild(render.createThreatBadge(item.level));
      if (statusSlot) statusSlot.appendChild(render.createStatusBadge(item.status, item.acknowledgedBy));
      if (openLink) openLink.href = urls.url('incidents:detail', { id: item.id });
    });
  }

  function startSessionTimer() {
    if (sessionTimerId) window.clearInterval(sessionTimerId);
    sessionSecondsLeft = store.getState().fastTimers ? 15 : 900;
    if (countdownEl) countdownEl.textContent = format.formatCountdown(sessionSecondsLeft);

    sessionTimerId = window.setInterval(() => {
      if (player.paused) return;
      sessionSecondsLeft -= 1;
      if (countdownEl) {
        countdownEl.textContent = format.formatCountdown(sessionSecondsLeft);
      }
      if (sessionSecondsLeft <= 0) {
        player.pause();
        syncPlayPauseButton();
        modal.openModal('lv-still-watching-dialog');
      }
    }, 1000);
  }

  function syncPlayPauseButton() {
    const icon = document.getElementById('lv-play-pause-icon');
    const label = document.getElementById('lv-play-pause-label');
    if (icon) icon.className = player.paused ? 'bi bi-play-fill' : 'bi bi-pause-fill';
    if (label) label.textContent = player.paused ? 'Resume' : 'Pause';
  }

  // Overlay toggle buttons
  const skelBtn = document.getElementById('lv-toggle-skeletons');
  const boxBtn = document.getElementById('lv-toggle-boxes');
  const zoneBtn = document.getElementById('lv-toggle-zones');

  if (skelBtn) {
    skelBtn.addEventListener('click', () => {
      const next = !player.showSkeletons;
      player.setOverlays({ showSkeletons: next });
      skelBtn.classList.toggle('active', next);
      skelBtn.setAttribute('aria-pressed', String(next));
    });
  }
  if (boxBtn) {
    boxBtn.addEventListener('click', () => {
      const next = !player.showBoxes;
      player.setOverlays({ showBoxes: next });
      boxBtn.classList.toggle('active', next);
      boxBtn.setAttribute('aria-pressed', String(next));
    });
  }
  if (zoneBtn) {
    zoneBtn.addEventListener('click', () => {
      const next = !player.showZones;
      player.setOverlays({ showZones: next });
      zoneBtn.classList.toggle('active', next);
      zoneBtn.setAttribute('aria-pressed', String(next));
    });
  }

  // Play / Pause button
  const playPauseBtn = document.getElementById('lv-play-pause-btn');
  if (playPauseBtn) {
    playPauseBtn.addEventListener('click', () => {
      if (player.paused) player.resume();
      else player.pause();
      syncPlayPauseButton();
    });
  }

  const keepWatchingBtn = document.getElementById('lv-keep-watching-btn');
  const stopWatchingBtn = document.getElementById('lv-stop-watching-btn');
  if (keepWatchingBtn) {
    keepWatchingBtn.addEventListener('click', () => {
      modal.closeModal('lv-still-watching-dialog', 'keep');
      player.resume();
      syncPlayPauseButton();
      startSessionTimer();
      toast.showToast({
        level: 'success',
        title: 'Live stream resumed',
        body: '15-minute bandwidth timer reset.'
      });
    });
  }
  if (stopWatchingBtn) {
    stopWatchingBtn.addEventListener('click', () => {
      modal.closeModal('lv-still-watching-dialog', 'stop');
      player.pause();
      syncPlayPauseButton();
    });
  }

  const closeOtherBtn = document.getElementById('lv-close-other-stream-btn');
  if (closeOtherBtn && streamLimitCard) {
    closeOtherBtn.addEventListener('click', () => {
      streamLimitCard.hidden = true;
      player.resume();
      syncPlayPauseButton();
      toast.showToast({
        level: 'success',
        title: 'Stream slot freed',
        body: 'Closed idle stream and connected to this camera.'
      });
    });
  }

  const viewMode = params.view;
  if (viewMode === 'limit' && streamLimitCard) {
    streamLimitCard.hidden = false;
  }

  if (camSelect) {
    camSelect.addEventListener('change', () => {
      urls.syncUrlState({ id: camSelect.value });
      loadCamera(camSelect.value);
    });
  }

  loadCamera(activeCamId);
  player.start();
  startSessionTimer();

  if (viewMode === 'still_watching') {
    player.pause();
    syncPlayPauseButton();
    modal.openModal('lv-still-watching-dialog');
  }

  store.subscribe(() => {
    const state = store.getState();
    if (streamLimitCard && state.scenarioState === 'limit_reached') {
      streamLimitCard.hidden = false;
    }
    loadCamera(activeCamId);
  });
});
