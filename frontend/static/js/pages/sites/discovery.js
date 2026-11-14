/**
 * Perceptra Phase 1 — Camera Discovery Controller
 * File: static/js/pages/discovery.js
 *
 * Implements Page #17 (Camera discovery):
 * - "Find cameras" trigger with animated scanning radar simulation
 * - Discovered ONVIF device list (Hikvision, Dahua, TP-Link Tapo, Uniview)
 * - "Add" action that pre-fills the Add Camera form
 */

import { boot } from '../../app.js';
import * as store from '../../core/store.js';
import { escapeHtml } from '../../core/format.js';
import { showToast } from '../../core/toast.js';

const MOCK_DISCOVERED_DEVICES = [
  {
    brand: 'Hikvision',
    model: 'DS-2CD2043G2-I (4MP Bullet)',
    ip: '192.168.1.62',
    port: 554,
    mac: '00:12:17:84:3A:91',
    profiles: 'Profile S, Profile G, Profile T',
    defaultName: 'Main Entrance Bullet'
  },
  {
    brand: 'Dahua',
    model: 'IPC-HFW2431S-S-S2 (4MP Eyeball)',
    ip: '192.168.1.63',
    port: 554,
    mac: '3C:EF:8C:1A:44:B2',
    profiles: 'Profile S, Profile G',
    defaultName: 'Cash Counter Dome'
  },
  {
    brand: 'TP-Link Tapo',
    model: 'Tapo C310 Outdoor Security',
    ip: '192.168.1.64',
    port: 554,
    mac: '50:D4:F7:88:9C:3E',
    profiles: 'Profile S',
    defaultName: 'Back Alley Outdoor'
  },
  {
    brand: 'Uniview',
    model: 'IPC2122LR3-PF40-D (2MP IR Mini)',
    ip: '192.168.1.65',
    port: 554,
    mac: '48:EA:63:B1:20:FE',
    profiles: 'Profile S',
    defaultName: 'Side Storage Corridor'
  }
];

let currentSiteId = 'site-saddar';
let isScanning = false;

export function initDiscovery() {
  const params = new URLSearchParams(window.location.search);
  const state = store.getState();
  currentSiteId = params.get('site') || (state.sites[0] ? state.sites[0].id : 'site-saddar');
  const site = store.getSiteById(currentSiteId);

  // Update site links & breadcrumb
  if (site) {
    const breadcrumb = document.getElementById('disc-site-breadcrumb');
    const siteNameEl = document.getElementById('disc-scan-site-name');
    const manualAddLink = document.getElementById('disc-manual-add-link');
    const troubleshootLink = document.getElementById('disc-troubleshoot-manual-link');

    if (breadcrumb) {
      breadcrumb.textContent = site.name;
      breadcrumb.href = `site_detail.html?id=${encodeURIComponent(site.id)}`;
    }
    if (siteNameEl) siteNameEl.textContent = site.name;
    if (manualAddLink) manualAddLink.href = `camera_new.html?site=${encodeURIComponent(site.id)}`;
    if (troubleshootLink) troubleshootLink.href = `camera_new.html?site=${encodeURIComponent(site.id)}`;
  }

  // Scan button
  const scanBtn = document.getElementById('btn-start-scan');
  if (scanBtn) {
    scanBtn.addEventListener('click', () => {
      startDiscoveryScan();
    });
  }

  // Render initial list
  renderDiscoveredDevices(MOCK_DISCOVERED_DEVICES);
}

function startDiscoveryScan() {
  if (isScanning) return;
  isScanning = true;

  const scanBtn = document.getElementById('btn-start-scan');
  const scanBtnText = document.getElementById('btn-scan-text');
  const scanningCard = document.getElementById('disc-scanning-card');
  const resultsSection = document.getElementById('disc-results-section');
  const progressBar = document.getElementById('disc-scan-progress-bar');
  const progressText = document.getElementById('disc-scan-progress-text');

  if (scanBtn) scanBtn.disabled = true;
  if (scanBtnText) scanBtnText.textContent = 'Scanning...';
  if (scanningCard) scanningCard.classList.remove('d-none');
  if (resultsSection) resultsSection.classList.add('d-none');

  let progress = 10;
  if (progressBar) progressBar.style.width = '10%';

  const probeIps = ['192.168.1.1', '192.168.1.62', '192.168.1.63', '192.168.1.64', '192.168.1.65', '192.168.1.254'];
  let ipIndex = 0;

  const interval = setInterval(() => {
    progress += 25;
    if (progressBar) progressBar.style.width = `${Math.min(100, progress)}%`;

    if (ipIndex < probeIps.length) {
      if (progressText) progressText.textContent = `Probing ${probeIps[ipIndex]} on port 3702...`;
      ipIndex++;
    }

    if (progress >= 100) {
      clearInterval(interval);
      setTimeout(() => {
        isScanning = false;
        if (scanBtn) scanBtn.disabled = false;
        if (scanBtnText) scanBtnText.textContent = 'Scan Again';
        if (scanningCard) scanningCard.classList.add('d-none');
        if (resultsSection) resultsSection.classList.remove('d-none');

        renderDiscoveredDevices(MOCK_DISCOVERED_DEVICES);
        showToast({
          level: 'success',
          title: 'Discovery scan complete: 4 ONVIF cameras found on 192.168.1.0/24.'
        });
      }, 300);
    }
  }, 400);
}

function renderDiscoveredDevices(devices) {
  const tbody = document.getElementById('disc-table-tbody');
  const countEl = document.getElementById('disc-results-count');
  if (!tbody) return;

  if (countEl) countEl.textContent = `${devices.length} ONVIF devices found on local network`;

  tbody.innerHTML = devices.map((dev) => {
    const addUrl = `camera_new.html?site=${encodeURIComponent(currentSiteId)}&brand=${encodeURIComponent(dev.brand)}&ip=${encodeURIComponent(dev.ip)}&port=${dev.port}&name=${encodeURIComponent(dev.defaultName)}&model=${encodeURIComponent(dev.model)}`;

    return `
      <tr>
        <td>
          <div class="d-flex align-items-center gap-2">
            <div class="pc-avatar bg-primary bg-opacity-10 text-primary" style="width: 32px; height: 32px;">
              <i class="bi bi-camera-video" aria-hidden="true"></i>
            </div>
            <div>
              <strong class="d-block">${escapeHtml(dev.model)}</strong>
              <span class="pc-small pc-text-secondary">Default: ${escapeHtml(dev.defaultName)}</span>
            </div>
          </div>
        </td>
        <td>
          <span class="badge bg-secondary-subtle text-secondary pc-small">${escapeHtml(dev.brand)}</span>
        </td>
        <td class="pc-tabular font-monospace pc-small">
          ${escapeHtml(dev.ip)}:${dev.port}
        </td>
        <td class="pc-tabular font-monospace pc-small text-muted">
          ${escapeHtml(dev.mac)}
        </td>
        <td class="pc-small">
          <span class="badge bg-success-subtle text-success">${escapeHtml(dev.profiles)}</span>
        </td>
        <td class="text-end">
          <a href="${addUrl}" class="btn-pc btn-sm">
            <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>
            <span>Add</span>
          </a>
        </td>
      </tr>
    `;
  }).join('');
}

// Boot Perceptra shell & page controller
boot(() => {
  initDiscovery();
});

