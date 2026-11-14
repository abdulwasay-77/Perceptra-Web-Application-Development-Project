/**
 * Perceptra Phase 1 — Browser Webcam Broadcast Page Controller (F-10, Spec Section 8.3 #20 & 9.6)
 * Features:
 * - Controls WebcamBroadcaster (getUserMedia + synthetic canvas fallback)
 * - Supports front ('user'), rear ('environment'), and simulated camera sources
 * - Displays "Sending · 8 fps" status with pulsing dot
 * - Implements HTTPS required, Permission Denied, Webcam Limit, and 5-min hidden auto-stop states
 */

import { boot } from '../../app.js';
import { WebcamBroadcaster } from '../../components/webcam.js';

boot(({ store, urls, render, toast }) => {
  const params = urls.currentParams();
  const camId = params.id;
  const webcamCam = camId ? store.getCameraById(camId) : null;
  const isWebcam =
    webcamCam && (webcamCam.sourceType === 'webcam' || webcamCam.sourceType === 'browser_webcam');

  if (!webcamCam || !isWebcam) {
    render.renderNotFound(document.getElementById('main-content'), {
      title: webcamCam
        ? "We couldn't find a browser webcam for that camera."
        : "We couldn't find that camera.",
      message: webcamCam
        ? `${webcamCam.name} (${webcamCam.id}) uses an on-site RTSP agent stream rather than browser webcam broadcast.`
        : 'The camera ID is missing or does not belong to your organisation.',
      backRoute: webcamCam ? 'sites:camera_detail' : 'monitoring:wall',
      backParams: webcamCam ? { id: webcamCam.id } : {},
      backLabel: webcamCam ? `Back to ${webcamCam.name}` : 'Back to cameras'
    });
    return;
  }

  const videoEl = document.getElementById('wb-video-el');
  const fallbackCanvasEl = document.getElementById('wb-fallback-canvas');
  const statusBadge = document.getElementById('wb-status-badge');
  const statusText = document.getElementById('wb-status-text');
  const pulsingDot = document.getElementById('wb-pulsing-dot');

  const hudBadge = document.getElementById('wb-hud-badge');
  const hudStatus = document.getElementById('wb-hud-status');
  const hudSource = document.getElementById('wb-hud-source');

  const httpsBanner = document.getElementById('wb-https-banner');
  const deniedBanner = document.getElementById('wb-denied-banner');
  const limitBanner = document.getElementById('wb-limit-banner');
  const hiddenBanner = document.getElementById('wb-hidden-banner');

  const blockedOverlay = document.getElementById('wb-blocked-overlay');
  const blockedIcon = document.getElementById('wb-blocked-icon');
  const blockedTitle = document.getElementById('wb-blocked-title');
  const blockedCopy = document.getElementById('wb-blocked-copy');

  const startBtn = document.getElementById('wb-start-btn');
  const stopBtn = document.getElementById('wb-stop-btn');
  const facingSelect = document.getElementById('wb-facing-select');
  const timerApiEl = document.getElementById('wb-timer-api');

  const camFpsEl = document.getElementById('wb-metric-cam-fps');
  const sendFpsEl = document.getElementById('wb-metric-send-fps');
  const framesEl = document.getElementById('wb-metric-frames');

  // Populate header & breadcrumb for the loaded webcam camera
  const pageTitle = document.querySelector('#main-content .pc-page-title');
  if (pageTitle) pageTitle.textContent = `${webcamCam.name} (Browser Mode)`;
  const camBreadcrumbLink = document.getElementById('wb-breadcrumb-cam-link');
  if (camBreadcrumbLink) {
    camBreadcrumbLink.textContent = webcamCam.name;
    camBreadcrumbLink.href = urls.url('sites:camera_detail', { id: webcamCam.id });
  }

  if (timerApiEl && videoEl) {
    timerApiEl.textContent =
      typeof videoEl.requestVideoFrameCallback === 'function'
        ? 'requestVideoFrameCallback'
        : 'requestAnimationFrame (fallback)';
  }

  let currentMode = 'sending';

  const broadcaster = new WebcamBroadcaster({
    videoEl,
    fallbackCanvasEl,
    camera: webcamCam,
    getFastTimer: () => Boolean(store.getState().fastTimers),
    onStateChange: ({ status, sourceLabel }) => {
      if (status === 'sending') {
        updateStatusUI('sending', { sourceLabel });
      } else if (status === 'https_required') {
        updateStatusUI('https');
      } else if (status === 'permission_denied') {
        updateStatusUI('denied');
      } else if (status === 'stopped_hidden') {
        updateStatusUI('hidden');
        toast.showToast({
          level: 'warning',
          title: 'Webcam auto-stopped',
          body: 'Capture stopped because this tab remained hidden in the background.'
        });
      } else if (status === 'stopped') {
        updateStatusUI('stopped');
      }
    },
    onMetrics: ({ sendFps, cameraFps, framesSent }) => {
      if (camFpsEl) camFpsEl.textContent = String(cameraFps);
      if (sendFpsEl) sendFpsEl.textContent = `${sendFps} fps`;
      if (framesEl) framesEl.textContent = String(framesSent);
    }
  });

  function updateStatusUI(mode, extra = {}) {
    currentMode = mode;

    if (httpsBanner) httpsBanner.hidden = mode !== 'https';
    if (deniedBanner) deniedBanner.hidden = mode !== 'denied';
    if (limitBanner) limitBanner.hidden = mode !== 'limit';
    if (hiddenBanner) hiddenBanner.hidden = mode !== 'hidden';

    if (mode === 'sending') {
      if (statusBadge) statusBadge.className = 'pc-badge pc-device-online';
      if (pulsingDot) pulsingDot.hidden = false;
      if (statusText) statusText.textContent = 'Sending · 8 fps';

      if (hudBadge) hudBadge.className = 'pc-badge pc-device-online on-night';
      if (hudStatus) hudStatus.textContent = 'Sending · 8 fps';
      if (hudSource && extra.sourceLabel) hudSource.textContent = extra.sourceLabel;

      if (blockedOverlay) {
        blockedOverlay.classList.add('d-none');
        blockedOverlay.classList.remove('d-flex');
      }
      if (startBtn) startBtn.hidden = true;
      if (stopBtn) stopBtn.hidden = false;
    } else {
      if (pulsingDot) pulsingDot.hidden = true;
      if (startBtn) startBtn.hidden = false;
      if (stopBtn) stopBtn.hidden = true;
      if (blockedOverlay) {
        blockedOverlay.classList.remove('d-none');
        blockedOverlay.classList.add('d-flex');
      }

      if (mode === 'https') {
        if (statusBadge) statusBadge.className = 'pc-badge pc-threat-critical';
        if (statusText) statusText.textContent = 'HTTPS Required';
        if (hudBadge) hudBadge.className = 'pc-badge pc-threat-critical';
        if (hudStatus) hudStatus.textContent = 'Blocked (Insecure Page)';
        if (blockedIcon) blockedIcon.className = 'bi bi-shield-exclamation text-danger display-5 mb-2';
        if (blockedTitle) blockedTitle.textContent = 'HTTPS Required for Camera Access';
        if (blockedCopy) {
          blockedCopy.textContent =
            'Your browser only allows camera access on secure pages. Open Perceptra over HTTPS, or on this computer at localhost.';
        }
      } else if (mode === 'denied') {
        if (statusBadge) statusBadge.className = 'pc-badge pc-threat-high';
        if (statusText) statusText.textContent = 'Permission Denied';
        if (hudBadge) hudBadge.className = 'pc-badge pc-threat-high';
        if (hudStatus) hudStatus.textContent = 'Camera Blocked';
        if (blockedIcon) blockedIcon.className = 'bi bi-camera-video-off-fill text-warning display-5 mb-2';
        if (blockedTitle) blockedTitle.textContent = 'Camera Permission Denied';
        if (blockedCopy) {
          blockedCopy.textContent =
            "Perceptra can't see your camera. Allow camera access in the browser's address bar, then try again.";
        }
      } else if (mode === 'limit') {
        if (statusBadge) statusBadge.className = 'pc-badge pc-threat-medium';
        if (statusText) statusText.textContent = 'Webcam Limit Reached';
        if (hudBadge) hudBadge.className = 'pc-badge pc-threat-medium';
        if (hudStatus) hudStatus.textContent = 'Limit Reached';
        if (blockedIcon) blockedIcon.className = 'bi bi-exclamation-octagon text-warning display-5 mb-2';
        if (blockedTitle) blockedTitle.textContent = 'Browser Webcam Limit Reached';
        if (blockedCopy) {
          blockedCopy.textContent = 'Your plan allows 1 browser webcam. Upgrade to add more.';
        }
      } else if (mode === 'hidden') {
        if (statusBadge) statusBadge.className = 'pc-badge pc-device-offline';
        if (statusText) statusText.textContent = 'Paused (Background Tab)';
        if (hudBadge) hudBadge.className = 'pc-badge pc-device-offline on-night';
        if (hudStatus) hudStatus.textContent = 'Paused';
        if (blockedIcon) blockedIcon.className = 'bi bi-pause-circle text-info display-5 mb-2';
        if (blockedTitle) blockedTitle.textContent = 'Stopped After 5 Minutes in Background';
        if (blockedCopy) {
          blockedCopy.textContent =
            'Browser webcam capture stops automatically when the tab stays hidden for more than 5 minutes.';
        }
      } else {
        if (statusBadge) statusBadge.className = 'pc-badge pc-device-offline';
        if (statusText) statusText.textContent = 'Stopped';
        if (hudBadge) hudBadge.className = 'pc-badge pc-device-offline on-night';
        if (hudStatus) hudStatus.textContent = 'Stopped';
        if (blockedIcon) blockedIcon.className = 'bi bi-camera-video-off text-secondary display-5 mb-2';
        if (blockedTitle) blockedTitle.textContent = 'Broadcast Stopped';
        if (blockedCopy) {
          blockedCopy.textContent =
            'All camera tracks have been released. Click Start to resume watching this counter.';
        }
      }
    }
  }

  function startBroadcast() {
    const facing = facingSelect ? facingSelect.value : 'user';
    broadcaster.start(facing);
  }

  function applyStateMode(simMode) {
    if (simMode === 'sending') {
      startBroadcast();
    } else {
      broadcaster.stop('manual');
      updateStatusUI(simMode);
    }
  }

  if (startBtn) startBtn.addEventListener('click', startBroadcast);
  if (stopBtn) stopBtn.addEventListener('click', () => broadcaster.stop('manual'));
  if (facingSelect) {
    facingSelect.addEventListener('change', () => {
      if (currentMode === 'sending') startBroadcast();
    });
  }

  const retryBtn = document.getElementById('wb-retry-perm-btn');
  if (retryBtn) retryBtn.addEventListener('click', startBroadcast);

  const resumeBtn = document.getElementById('wb-resume-hidden-btn');
  if (resumeBtn) resumeBtn.addEventListener('click', startBroadcast);

  // Initial state from URL or store
  const urlState = params.view;
  if (urlState && ['sending', 'https', 'denied', 'limit', 'hidden', 'stopped'].includes(urlState)) {
    applyStateMode(urlState);
  } else if (store.getState().scenarioState === 'limit_reached') {
    applyStateMode('limit');
  } else {
    applyStateMode('sending');
  }

  store.subscribe(() => {
    const nextState = store.getState();
    if (nextState.scenarioState === 'limit_reached') {
      applyStateMode('limit');
    }
  });
});
