/**
 * Perceptra Phase 1 — Add Camera Controller
 * File: static/js/pages/camera-new.js
 *
 * Implements Page #18 (Add camera):
 * - Source selection cards: CCTV via Agent vs Browser webcam
 * - Brand presets: Hikvision, Dahua, TP-Link Tapo, Generic
 * - Live RTSP URL builder preview
 * - Plan camera limit check & Browser webcam limit check (Exact Sec 7.3 copy)
 * - Pre-fill support from discovery.html query parameters
 * - Saves to store and redirects to camera_detail.html
 */

import { boot } from '../../app.js';
import * as store from '../../core/store.js';
import { showToast } from '../../core/toast.js';

let currentSiteId = 'site-saddar';
let selectedSource = 'rtsp'; // 'rtsp' | 'browser_webcam'
let selectedBrand = 'Hikvision';

export function initCameraNew() {
  const params = new URLSearchParams(window.location.search);
  const state = store.getState();

  // Determine site
  currentSiteId = params.get('site') || (state.sites[0] ? state.sites[0].id : 'site-saddar');
  const site = store.getSiteById(currentSiteId);

  // Update breadcrumb and cancel links
  const siteBreadcrumb = document.getElementById('cam-new-site-breadcrumb');
  const discoveryLink = document.getElementById('cam-new-discovery-link');
  const cancelLink = document.getElementById('cam-cancel-link');

  if (site) {
    if (siteBreadcrumb) {
      siteBreadcrumb.textContent = site.name;
      siteBreadcrumb.href = `site_detail.html?id=${encodeURIComponent(site.id)}`;
    }
    if (discoveryLink) discoveryLink.href = `discovery.html?site=${encodeURIComponent(site.id)}`;
    if (cancelLink) cancelLink.href = `site_detail.html?id=${encodeURIComponent(site.id)}`;
  }

  // Populate Sites Select Dropdown
  const siteSelect = document.getElementById('cam-site-select');
  if (siteSelect) {
    siteSelect.innerHTML = state.sites.map((s) => `
      <option value="${s.id}" ${s.id === currentSiteId ? 'selected' : ''}>
        ${s.name} (${s.city})
      </option>
    `).join('');
  }

  // Check Plan Limits (Master Prompt Section 7.3)
  checkPlanLimits(params);

  // Pre-fill from discovery parameters if present
  prefillFromParams(params);

  // Wire up event listeners
  setupSourceSwitching();
  setupBrandPresets();
  setupRtspUrlBuilder();
  setupFormSubmission();
}

function checkPlanLimits(params) {
  const state = store.getState();
  const isStarter = (state.organisation && (state.organisation.planId === 'starter' || state.organisation.planName === 'Starter' || state.organisation.plan === 'Starter')) || params.get('plan') === 'starter';
  const totalCameras = state.cameras.length;
  const totalWebcams = state.cameras.filter((c) => c.sourceType === 'browser_webcam').length;

  const cameraLimitReached = params.get('limit') === 'camera' || (isStarter && totalCameras >= 4);
  const webcamLimitReached = params.get('limit') === 'webcam' || (isStarter && totalWebcams >= 1);

  const camAlert = document.getElementById('cam-plan-limit-alert');
  const webcamAlert = document.getElementById('cam-webcam-limit-alert');
  const submitBtn = document.getElementById('btn-submit-camera');

  if (cameraLimitReached) {
    if (camAlert) camAlert.classList.remove('d-none');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('disabled');
    }
  }

  if (webcamLimitReached && selectedSource === 'browser_webcam') {
    if (webcamAlert) webcamAlert.classList.remove('d-none');
  }
}

function prefillFromParams(params) {
  const brand = params.get('brand');
  const ip = params.get('ip');
  const port = params.get('port');
  const name = params.get('name');

  if (brand) {
    const radio = document.querySelector(`input[name="brandPreset"][value="${brand}"]`);
    if (radio) {
      radio.checked = true;
      selectedBrand = brand;
    }
  }

  if (ip) {
    const ipInput = document.getElementById('cam-ip');
    if (ipInput) ipInput.value = ip;
  }

  if (port) {
    const portInput = document.getElementById('cam-port');
    if (portInput) portInput.value = port;
  }

  if (name) {
    const nameInput = document.getElementById('cam-name');
    if (nameInput) nameInput.value = name;
  } else {
    const nameInput = document.getElementById('cam-name');
    if (nameInput) nameInput.value = 'Cash Counter Dome';
  }
}

function setupSourceSwitching() {
  const sourceRadios = document.querySelectorAll('input[name="sourceType"]');
  const cardAgent = document.getElementById('source-card-agent');
  const cardWebcam = document.getElementById('source-card-webcam');
  const rtspSection = document.getElementById('section-rtsp-settings');
  const webcamAlert = document.getElementById('cam-webcam-limit-alert');
  const nameInput = document.getElementById('cam-name');

  sourceRadios.forEach((radio) => {
    radio.addEventListener('change', (e) => {
      selectedSource = e.target.value;

      if (selectedSource === 'rtsp') {
        if (cardAgent) cardAgent.style.borderColor = 'var(--pc-brand)';
        if (cardWebcam) cardWebcam.style.borderColor = 'var(--pc-border)';
        if (rtspSection) rtspSection.classList.remove('d-none');
        if (webcamAlert) webcamAlert.classList.add('d-none');
        if (nameInput && nameInput.value.includes('Webcam')) {
          nameInput.value = 'Cash Counter Dome';
        }
      } else {
        if (cardAgent) cardAgent.style.borderColor = 'var(--pc-border)';
        if (cardWebcam) cardWebcam.style.borderColor = 'var(--pc-brand)';
        if (rtspSection) rtspSection.classList.add('d-none');

        // Check webcam limit
        const params = new URLSearchParams(window.location.search);
        const state = store.getState();
        const totalWebcams = state.cameras.filter((c) => c.sourceType === 'browser_webcam').length;
        if (totalWebcams >= 1 || params.get('limit') === 'webcam') {
          if (webcamAlert) webcamAlert.classList.remove('d-none');
        }

        if (nameInput) nameInput.value = 'Storefront Browser Webcam';
      }
    });
  });
}

function setupBrandPresets() {
  const presetRadios = document.querySelectorAll('input[name="brandPreset"]');
  presetRadios.forEach((radio) => {
    radio.addEventListener('change', (e) => {
      selectedBrand = e.target.value;
      updateRtspUrlPreview();
    });
  });
}

function setupRtspUrlBuilder() {
  const inputs = ['cam-ip', 'cam-port', 'cam-channel', 'cam-stream-type', 'cam-username', 'cam-password'];
  inputs.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => updateRtspUrlPreview());
      el.addEventListener('change', () => updateRtspUrlPreview());
    }
  });

  const copyBtn = document.getElementById('btn-copy-rtsp-preview');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const text = document.getElementById('rtsp-url-preview')?.textContent.trim();
      if (text) {
        navigator.clipboard?.writeText(text).then(() => {
          showToast({ level: 'success', title: 'RTSP URL copied to clipboard.' });
        });
      }
    });
  }

  updateRtspUrlPreview();
}

function updateRtspUrlPreview() {
  const ip = document.getElementById('cam-ip')?.value.trim() || '192.168.1.62';
  const port = document.getElementById('cam-port')?.value.trim() || '554';
  const channel = document.getElementById('cam-channel')?.value || '2';
  const streamType = document.getElementById('cam-stream-type')?.value || 'sub';
  const username = document.getElementById('cam-username')?.value.trim() || 'admin';
  const previewEl = document.getElementById('rtsp-url-preview');

  if (!previewEl) return;

  let path = '';
  if (selectedBrand === 'Hikvision') {
    // Hikvision Channel 2 sub-stream preview: rtsp://admin:••••••@192.168.1.62:554/Streaming/Channels/202
    // Channel 101 = main, 102 = sub, 201 = main ch 2, 202 = sub ch 2
    const streamCode = streamType === 'sub' ? '02' : '01';
    path = `/Streaming/Channels/${channel}${streamCode}`;
  } else if (selectedBrand === 'Dahua') {
    // Dahua: /cam/realmonitor?channel=1&subtype=1 (sub) or 0 (main)
    const subtype = streamType === 'sub' ? '1' : '0';
    path = `/cam/realmonitor?channel=${channel}&subtype=${subtype}`;
  } else if (selectedBrand === 'TP-Link Tapo') {
    // Tapo: /stream1 (main) or /stream2 (sub)
    path = streamType === 'sub' ? '/stream2' : '/stream1';
  } else {
    // Generic
    path = streamType === 'sub' ? '/live/sub' : '/live/main';
  }

  const generatedUrl = `rtsp://${username}:••••••@${ip}:${port}${path}`;
  previewEl.textContent = generatedUrl;
}

function setupFormSubmission() {
  const form = document.getElementById('new-camera-form');
  const nameInput = document.getElementById('cam-name');

  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = nameInput?.value.trim();
    if (!name) {
      if (nameInput) nameInput.classList.add('is-invalid');
      showToast({ level: 'critical', title: 'Please provide a camera name.' });
      return;
    }

    const siteId = document.getElementById('cam-site-select')?.value || currentSiteId;
    const site = store.getSiteById(siteId);
    const siteName = site ? site.name : 'Saddar branch';

    let cameraData = {};

    if (selectedSource === 'browser_webcam') {
      cameraData = {
        name,
        siteId,
        siteName,
        sourceType: 'browser_webcam',
        brand: 'Browser Webcam',
        resolution: '1280×720',
        fps: 8,
        status: 'online',
        statusText: 'Sending · 8 fps'
      };
    } else {
      const ip = document.getElementById('cam-ip')?.value.trim() || '192.168.1.65';
      const port = parseInt(document.getElementById('cam-port')?.value || '554', 10);
      const channel = parseInt(document.getElementById('cam-channel')?.value || '1', 10);
      const rtspUrl = document.getElementById('rtsp-url-preview')?.textContent.trim() || '';

      cameraData = {
        name,
        siteId,
        siteName,
        sourceType: 'rtsp',
        brand: selectedBrand,
        channel,
        ip,
        port,
        rtspUrl,
        resolution: '1920×1080',
        fps: 15,
        status: 'online',
        statusText: 'Online · 15 fps'
      };
    }

    const newCamera = store.addCamera(cameraData);
    showToast({ level: 'success', title: `Camera "${newCamera.name}" added successfully. Opening configuration...` });

    setTimeout(() => {
      window.location.href = `camera_detail.html?id=${encodeURIComponent(newCamera.id)}`;
    }, 450);
  });
}

// Boot Perceptra shell & page controller
boot(() => {
  initCameraNew();
});

