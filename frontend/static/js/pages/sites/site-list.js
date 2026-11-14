/**
 * Perceptra Phase 1 — Site Management List Controller
 * File: static/js/pages/site-list.js
 *
 * Implements Page #14 (Sites list):
 * - Displays site cards with agent status, cameras online, armed state, schedule summary
 * - Quick Arm/Disarm action per site
 * - Heartbeat live simulation (every 15s)
 * - Starter plan site-limit check (1 site max)
 * - Empty state for new organisations
 */

import { boot } from '../../app.js';
import * as store from '../../core/store.js';
import { escapeHtml } from '../../core/format.js';
import { can } from '../../core/permissions.js';
import { showToast } from '../../core/toast.js';

let heartbeatInterval = null;

export function initSiteList() {
  renderSitesList();

  // Subscribe to store updates
  store.subscribe(() => {
    renderSitesList();
  });

  // Manual heartbeat refresh button
  const refreshBtn = document.getElementById('sites-refresh-heartbeat-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      advanceHeartbeats();
      showToast({ level: 'info', title: 'Agent heartbeats refreshed from edge PCs.' });
    });
  }

  // 15-second heartbeat update simulation (Master Prompt Section 8.3 #16)
  if (heartbeatInterval) clearInterval(heartbeatInterval);
  heartbeatInterval = setInterval(() => {
    advanceHeartbeats();
  }, 15000);
}

function advanceHeartbeats() {
  const state = store.getState();
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  state.sites.forEach((site) => {
    if (site.agentStatus === 'online') {
      site.lastHeartbeat = timeStr;
      // Slight CPU jitter for realism
      site.agentCpuPct = Math.min(95, Math.max(15, site.agentCpuPct + (Math.floor(Math.random() * 7) - 3)));
    }
  });

  renderSitesList();
}

export function renderSitesList() {
  const gridContainer = document.getElementById('sites-grid-container');
  const emptyState = document.getElementById('sites-empty-state');
  const limitBanner = document.getElementById('site-limit-banner');
  const addBtn = document.getElementById('btn-add-site');
  const countBadge = document.getElementById('sites-count-badge');
  const agentsBadge = document.getElementById('agents-online-badge');

  if (!gridContainer) return;

  const state = store.getState();
  const params = new URLSearchParams(window.location.search);
  const isNewOrg = state.scenarioState === 'new_org' || params.get('state') === 'new_org';
  const isStarterPlan = state.organisation && (state.organisation.planId === 'starter' || state.organisation.planName === 'Starter' || state.organisation.plan === 'Starter');
  const forceLimit = params.get('limit') === '1' || (isStarterPlan && state.sites.length >= 1);

  if (isNewOrg || state.sites.length === 0) {
    gridContainer.innerHTML = '';
    emptyState.classList.remove('d-none');
    if (countBadge) countBadge.textContent = '0 Sites';
    if (agentsBadge) agentsBadge.textContent = '0 Agents Online';
    if (limitBanner) limitBanner.classList.add('d-none');
    return;
  }

  emptyState.classList.add('d-none');

  // Plan limit check
  if (forceLimit) {
    if (limitBanner) limitBanner.classList.remove('d-none');
    if (addBtn) {
      addBtn.classList.add('disabled');
      addBtn.setAttribute('aria-disabled', 'true');
      addBtn.title = 'Plan limit reached (1 site allowed on Starter plan)';
    }
  } else {
    if (limitBanner) limitBanner.classList.add('d-none');
    if (addBtn) {
      addBtn.classList.remove('disabled');
      addBtn.removeAttribute('aria-disabled');
      addBtn.title = 'Add a new branch site';
    }
  }

  // Summary counts
  const totalSites = state.sites.length;
  const onlineAgents = state.sites.filter((s) => s.agentStatus === 'online').length;
  if (countBadge) countBadge.textContent = `${totalSites} ${totalSites === 1 ? 'Site' : 'Sites'}`;
  if (agentsBadge) agentsBadge.textContent = `${onlineAgents} ${onlineAgents === 1 ? 'Agent' : 'Agents'} Online`;

  // Render Site Cards
  const userRole = state.role || 'manager';
  const canManage = can(userRole, 'site.manage');

  gridContainer.innerHTML = state.sites.map((site) => {
    const siteCameras = state.cameras.filter((c) => c.siteId === site.id);
    const camerasOnline = siteCameras.filter((c) => c.status === 'online').length;
    const isOnline = site.agentStatus === 'online';
    const isArmed = Boolean(site.armed);

    return `
      <div class="col-12 col-lg-6">
        <div class="pc-card h-100 d-flex flex-column" data-site-id="${escapeHtml(site.id)}">
          <!-- Card Header -->
          <div class="d-flex flex-wrap align-items-start justify-content-between gap-2 pb-3 border-bottom mb-3">
            <div>
              <div class="d-flex align-items-center gap-2 mb-1">
                <h2 class="h5 mb-0">
                  <a href="site_detail.html?id=${encodeURIComponent(site.id)}" class="text-decoration-none pc-text-primary hover-underline">
                    ${escapeHtml(site.name)}
                  </a>
                </h2>
                <span class="pc-badge ${isArmed ? 'pc-threat-low' : 'pc-badge-neutral'} pc-tabular">
                  <i class="bi ${isArmed ? 'bi-shield-check text-success' : 'bi-shield-slash'}" aria-hidden="true"></i>
                  ${isArmed ? `Armed · Until ${escapeHtml(site.armedUntil || '10:30')}` : 'Disarmed'}
                </span>
              </div>
              <p class="pc-text-secondary pc-small mb-0">
                <i class="bi bi-geo-alt me-1" aria-hidden="true"></i>
                ${escapeHtml(site.address || site.city || 'Karachi, Pakistan')}
                <span class="mx-1">·</span>
                <span class="pc-tabular">${escapeHtml(site.timezone || 'Asia/Karachi')} (PKT UTC+5)</span>
              </p>
            </div>

            <!-- Arm / Disarm Action -->
            ${canManage ? `
              <button
                type="button"
                class="btn-pc-tint btn-sm pc-arm-toggle-btn"
                data-site-id="${escapeHtml(site.id)}"
                aria-pressed="${isArmed}">
                <i class="bi ${isArmed ? 'bi-shield-slash' : 'bi-shield-check'}" aria-hidden="true"></i>
                <span>${isArmed ? 'Disarm now' : 'Arm now'}</span>
              </button>
            ` : ''}
          </div>

          <!-- Card Body Details -->
          <div class="d-flex flex-column gap-3 flex-grow-1">
            <!-- Agent Status Chip -->
            <div>
              <div class="d-flex align-items-center justify-content-between mb-1">
                <span class="pc-small text-uppercase fw-semibold pc-text-secondary">Local Agent PC</span>
                <span class="pc-small pc-tabular pc-text-secondary">Heartbeat: ${escapeHtml(site.lastHeartbeat || '—')}</span>
              </div>
              ${isOnline ? `
                <div class="p-2.5 rounded-3 d-flex align-items-center justify-content-between flex-wrap gap-2" style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.2);">
                  <div class="d-flex align-items-center gap-2">
                    <span class="pc-dot-pulse bg-success" aria-hidden="true"></span>
                    <span class="fw-medium pc-small">
                      Agent online · <span class="pc-tabular">${escapeHtml(site.agentVersion || 'v1.0.0')}</span> · Host: <span class="pc-tabular">${escapeHtml(site.agentHostname || 'PC')}</span>
                    </span>
                  </div>
                  <div class="d-flex align-items-center gap-2 pc-small pc-tabular pc-text-secondary">
                    <span>CPU: <strong>${site.agentCpuPct || 35}%</strong></span>
                    <span>·</span>
                    <span>RAM: <strong>${site.agentRamPct || 42}%</strong></span>
                  </div>
                </div>
              ` : `
                <div class="p-2.5 rounded-3 d-flex align-items-start gap-2" style="background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.2);">
                  <i class="bi bi-exclamation-octagon-fill text-danger mt-0.5" aria-hidden="true"></i>
                  <div class="pc-small text-danger">
                    <strong>The agent at ${escapeHtml(site.name)} has been offline since ${escapeHtml(site.lastHeartbeat || '21:40')}.</strong>
                    <div>Check that the shop PC is on and connected to the internet.</div>
                  </div>
                </div>
              `}
            </div>

            <!-- Cameras Section -->
            <div>
              <div class="d-flex align-items-center justify-content-between mb-1.5">
                <span class="pc-small text-uppercase fw-semibold pc-text-secondary">Cameras</span>
                <span class="pc-badge pc-badge-neutral pc-tabular pc-small">
                  ${camerasOnline} of ${siteCameras.length} online
                </span>
              </div>
              <div class="d-flex flex-wrap gap-1.5">
                ${siteCameras.length > 0 ? siteCameras.map((cam) => `
                  <a href="../sites/camera_detail.html?id=${encodeURIComponent(cam.id)}" class="pc-badge ${cam.status === 'online' ? 'pc-badge-neutral' : 'pc-threat-critical'} text-decoration-none pc-small">
                    <i class="bi ${cam.sourceType === 'browser_webcam' ? 'bi-webcam' : 'bi-camera-video'} me-1" aria-hidden="true"></i>
                    ${escapeHtml(cam.name)}
                    <span class="opacity-75 ms-1">(${cam.status === 'online' ? `${cam.fps || 15} fps` : 'Offline'})</span>
                  </a>
                `).join('') : `
                  <span class="pc-text-muted pc-small">No cameras configured for this site.</span>
                `}
              </div>
            </div>

            <!-- Schedule & Escalation -->
            <div class="p-2 rounded-2 bg-light-subtle d-flex align-items-center justify-content-between gap-2 pc-small">
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-clock-history pc-text-secondary" aria-hidden="true"></i>
                <span>${escapeHtml(site.scheduleSummary || 'Every day 22:30 to 10:30; escalation 3 min')}</span>
              </div>
              <span class="pc-tabular pc-text-secondary">${site.escalationMinutes || 3}m escalation</span>
            </div>
          </div>

          <!-- Card Footer Actions -->
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 border-top mt-3">
            <a href="site_detail.html?id=${encodeURIComponent(site.id)}" class="btn-pc-tint btn-sm">
              <i class="bi bi-gear me-1" aria-hidden="true"></i>
              <span>Manage Site</span>
            </a>

            <div class="d-flex align-items-center gap-1.5">
              ${canManage ? `
                <a href="discovery.html?site=${encodeURIComponent(site.id)}" class="btn-pc-tint btn-sm">
                  <i class="bi bi-radar me-1" aria-hidden="true"></i>
                  <span>Discover</span>
                </a>
                <a href="camera_new.html?site=${encodeURIComponent(site.id)}" class="btn-pc btn-sm">
                  <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>
                  <span>Add Camera</span>
                </a>
              ` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Wire Arm / Disarm buttons
  gridContainer.querySelectorAll('.pc-arm-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const siteId = btn.dataset.siteId;
      const updatedSite = store.toggleSiteArmed(siteId);
      if (updatedSite) {
        showToast({
          level: updatedSite.armed ? 'success' : 'info',
          title: `${updatedSite.name} is now ${updatedSite.armed ? `Armed (until ${updatedSite.armedUntil})` : 'Disarmed'}.`
        });
      }
    });
  });
}

// Boot Perceptra shell & page controller
boot(() => {
  initSiteList();
});

