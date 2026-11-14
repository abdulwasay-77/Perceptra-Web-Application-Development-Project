/**
 * Perceptra Phase 1 — Camera Wall Controller (F-08, Spec 12.5 Fig. 23 & FR-LV-04)
 * Features:
 * - Dark night surface with `scene.js` snapshot rendering
 * - 2×2 and 3×3 grid layout selector
 * - Status filter chips (All, Online, Alerting, Offline)
 * - 30-second automatic snapshot refresh countdown + manual Refresh Now
 * - Red alerting border for active critical/high camera alerts
 * - Browser webcam badge ("Webcam")
 * - Viewer role snapshot-only modal fallback
 */

import { boot } from '../../app.js';
import { drawSceneToCanvas } from '../../components/scene.js';

boot(({ store, render, permissions, modal, toast }) => {
  const containerEl = document.getElementById('cw-tiles-container');
  const tileTpl = document.getElementById('cw-tile-tpl');
  const emptyStateEl = document.getElementById('cw-empty-state');
  const countdownEl = document.getElementById('cw-refresh-countdown');
  const refreshNowBtn = document.getElementById('cw-refresh-now-btn');
  const resetFilterBtn = document.getElementById('cw-reset-filter-btn');

  let currentFilter = 'all';
  let currentGrid = '3x3'; // '2x2' | '3x3'
  let refreshSeconds = 30;
  let jitterPhase = 0;

  function getSiteCameras(state) {
    if (state.selectedSiteId === 'all') return state.cameras;
    return state.cameras.filter((c) => c.siteId === state.selectedSiteId);
  }

  function renderWall() {
    const state = store.getState();
    const siteCameras = getSiteCameras(state);
    const canLive = permissions.can(state.role, 'live.view');
    const canManage = permissions.can(state.role, 'site.manage');

    // Update filter counts
    const countAll = document.getElementById('cw-count-all');
    const countOnline = document.getElementById('cw-count-online');
    const countAlerting = document.getElementById('cw-count-alerting');
    const countOffline = document.getElementById('cw-count-offline');

    if (countAll) countAll.textContent = String(siteCameras.length);
    if (countOnline) countOnline.textContent = String(siteCameras.filter((c) => c.status === 'online').length);
    if (countAlerting) countAlerting.textContent = String(siteCameras.filter((c) => c.alerting).length);
    if (countOffline) countOffline.textContent = String(siteCameras.filter((c) => c.status === 'offline').length);

    const filtered = siteCameras.filter((cam) => {
      if (currentFilter === 'online') return cam.status === 'online';
      if (currentFilter === 'alerting') return Boolean(cam.alerting);
      if (currentFilter === 'offline') return cam.status === 'offline';
      return true;
    });

    if (emptyStateEl) {
      emptyStateEl.hidden = filtered.length > 0;
    }

    const colClass =
      currentGrid === '2x2' ? 'col-12 col-md-6' : 'col-12 col-md-6 col-xl-4';

    render.renderList(containerEl, tileTpl, filtered, (frag, cam) => {
      const colEl = frag.querySelector('[data-cw-col]');
      const tileEl = frag.querySelector('[data-cw-tile]');
      const canvas = frag.querySelector('[data-cw-canvas]');
      const statusBadge = frag.querySelector('[data-cw-status-badge]');
      const webcamBadge = frag.querySelector('[data-cw-webcam-badge]');
      const alertSlot = frag.querySelector('[data-cw-alert-slot]');
      const settingsLink = frag.querySelector('[data-cw-settings-link]');
      const primaryLink = frag.querySelector('[data-cw-primary-link]');

      if (colEl) colEl.className = colClass;
      if (tileEl) {
        tileEl.classList.toggle('is-alerting', Boolean(cam.alerting));
      }

      if (statusBadge) {
        if (cam.status === 'offline') {
          statusBadge.className = 'pc-badge pc-device-offline on-night';
          statusBadge.textContent = `○ ${cam.statusText}`;
        } else {
          statusBadge.className = 'pc-badge pc-device-online on-night';
          statusBadge.textContent = `● ${cam.statusText}`;
        }
      }

      if (webcamBadge) {
        webcamBadge.hidden = cam.sourceType !== 'webcam';
      }

      if (alertSlot && cam.alerting) {
        const pill = document.createElement('a');
        pill.href = `../incidents/incident_detail.html?id=${cam.activeIncidentId || 'INC-0042'}`;
        pill.className = 'pc-badge pc-threat-critical text-decoration-none';
        pill.textContent = '⬣ CRITICAL · Possible robbery';
        alertSlot.appendChild(pill);
      }

      if (settingsLink) {
        settingsLink.hidden = !canManage;
        settingsLink.href =
          cam.sourceType === 'webcam'
            ? `../webcam/broadcast.html?id=${cam.id}`
            : `../sites/camera_detail.html?id=${cam.id}`;
      }

      if (primaryLink) {
        if (cam.sourceType === 'webcam' && canManage) {
          primaryLink.href = `../webcam/broadcast.html?id=${cam.id}`;
          primaryLink.textContent = 'Webcam →';
        } else if (canLive) {
          primaryLink.href = `live_view.html?id=${cam.id}`;
          primaryLink.textContent = 'Live →';
        } else {
          primaryLink.href = '#';
          primaryLink.textContent = 'Snapshot';
          primaryLink.addEventListener('click', (e) => {
            e.preventDefault();
            openSnapshotDialog(cam);
          });
        }
      }

      if (canvas) {
        canvas.setAttribute('aria-label', `${cam.name} snapshot (${cam.statusText})`);
        canvas.style.cursor = 'pointer';
        drawSceneToCanvas(canvas, {
          preset: cam.scenePreset,
          zones: cam.zones,
          phase: jitterPhase,
          showCaption: false
        });

        canvas.addEventListener('click', () => {
          if (canLive) {
            window.location.href = `live_view.html?id=${cam.id}`;
          } else {
            openSnapshotDialog(cam);
          }
        });
      }
    });
  }

  function openSnapshotDialog(cam) {
    const titleEl = document.getElementById('cw-snap-dialog-title');
    const dialogCanvas = document.getElementById('cw-dialog-canvas');
    const metaEl = document.getElementById('cw-dialog-meta');
    if (titleEl) titleEl.textContent = `${cam.name} · ${cam.siteName} (${cam.lastFrameTime} PKT)`;
    if (metaEl) {
      metaEl.textContent = `Zones: ${cam.zonesSummary || 'None'}. Viewer accounts can inspect static snapshots; switch to Operator, Manager, or Owner to watch live streams.`;
    }
    if (dialogCanvas) {
      drawSceneToCanvas(dialogCanvas, {
        preset: cam.scenePreset,
        zones: cam.zones,
        caption: `${cam.name} · ${cam.lastFrameTime}`,
        showCaption: true
      });
    }
    modal.openModal('cw-snapshot-dialog');
  }

  // Filter buttons
  document.querySelectorAll('[data-cw-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter = btn.getAttribute('data-cw-filter') || 'all';
      document.querySelectorAll('[data-cw-filter]').forEach((b) => {
        const active = b.getAttribute('data-cw-filter') === currentFilter;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderWall();
    });
  });

  if (resetFilterBtn) {
    resetFilterBtn.addEventListener('click', () => {
      const allBtn = document.querySelector('[data-cw-filter="all"]');
      if (allBtn) allBtn.click();
    });
  }

  // 2x2 / 3x3 Grid selector buttons
  document.querySelectorAll('[data-cw-grid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentGrid = btn.getAttribute('data-cw-grid') || '3x3';
      document.querySelectorAll('[data-cw-grid]').forEach((b) => {
        const active = b.getAttribute('data-cw-grid') === currentGrid;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderWall();
    });
  });

  // 30-second auto-refresh countdown
  window.setInterval(() => {
    refreshSeconds -= 1;
    if (refreshSeconds <= 0) {
      refreshSeconds = 30;
      jitterPhase += 0.6;
      renderWall();
    }
    if (countdownEl) {
      countdownEl.textContent = `${refreshSeconds}s`;
    }
  }, 1000);

  if (refreshNowBtn) {
    refreshNowBtn.addEventListener('click', () => {
      refreshSeconds = 30;
      jitterPhase += 0.8;
      renderWall();
      if (countdownEl) countdownEl.textContent = '30s';
      toast.showToast({
        level: 'info',
        title: 'Snapshots refreshed',
        body: 'Re-rendered all camera snapshots across active sites.'
      });
    });
  }

  renderWall();
  store.subscribe(renderWall);
});
