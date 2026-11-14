/**
 * Perceptra Phase 1 — Multi-Camera Live Grid Controller (F-09, Spec Section 8.3 #11 & Section 9.3)
 * Features:
 * - Camera picker for 2x2 or 3x3 live stream grid
 * - Enforces plan concurrent stream limit (2 on Starter, 4 on Business)
 * - Over-limit tile displays exact copy from Section 7.3:
 *   "Your plan allows 2 live streams at a time. Close another stream or upgrade."
 *   with working "Close another stream" and "Upgrade plan" actions
 */

import { boot } from '../../app.js';
import { LiveCanvasPlayer } from '../../components/live-canvas.js';

boot(({ store, toast }) => {
  const pickerContainer = document.getElementById('lg-picker-chips');
  const tilesContainer = document.getElementById('lg-tiles-container');
  const quotaBadge = document.getElementById('lg-quota-badge');
  const quotaText = document.getElementById('lg-quota-text');
  const planSelect = document.getElementById('lg-plan-limit-select');

  let activePlayers = [];
  let selectedCamIds = ['cam-2', 'cam-1', 'cam-3', 'cam-5'];
  let streamLimit = 2; // Starter default so over-limit tile is immediately visible
  let gridLayout = '2x2';

  function stopAllPlayers() {
    for (const player of activePlayers) {
      player.stop();
    }
    activePlayers = [];
  }

  function getFilteredCameras() {
    const state = store.getState();
    const activeSiteId = state.activeSiteId || 'site-saddar';
    return state.cameras.filter((c) => activeSiteId === 'all' || c.siteId === activeSiteId);
  }

  function renderPicker(cameras) {
    if (!pickerContainer) return;
    pickerContainer.textContent = '';

    for (const cam of cameras) {
      const isSelected = selectedCamIds.includes(cam.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = isSelected ? 'btn-pc py-1 px-3 pc-small' : 'btn-pc-tint py-1 px-3 pc-small';
      btn.setAttribute('aria-pressed', String(isSelected));

      const icon = document.createElement('i');
      icon.className = `bi ${isSelected ? 'bi-check-circle-fill' : 'bi-circle'} me-1`;
      icon.setAttribute('aria-hidden', 'true');
      btn.appendChild(icon);

      const label = document.createElement('span');
      label.textContent = cam.name;
      btn.appendChild(label);

      if (cam.sourceType === 'webcam') {
        const badge = document.createElement('span');
        badge.className = 'badge bg-dark-subtle text-dark ms-1';
        badge.textContent = 'Webcam';
        btn.appendChild(badge);
      }

      btn.addEventListener('click', () => {
        if (isSelected) {
          selectedCamIds = selectedCamIds.filter((id) => id !== cam.id);
        } else {
          selectedCamIds.push(cam.id);
        }
        renderGrid();
      });

      pickerContainer.appendChild(btn);
    }
  }

  function renderGrid() {
    stopAllPlayers();
    const cameras = getFilteredCameras();
    renderPicker(cameras);

    if (!tilesContainer) return;
    tilesContainer.textContent = '';

    const chosen = selectedCamIds
      .map((id) => cameras.find((c) => c.id === id))
      .filter(Boolean);

    if (chosen.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'col-12';
      empty.innerHTML = `
        <div class="pc-empty-state text-white py-5">
          <div class="pc-empty-icon" aria-hidden="true">
            <i class="bi bi-grid-3x3-gap"></i>
          </div>
          <h3 class="h6 fw-bold text-white mb-1">No cameras selected for the live grid</h3>
          <p class="pc-small text-white-50 mb-3">Pick cameras above to watch up to ${streamLimit} simultaneous streams.</p>
          <button type="button" class="btn-pc-on" id="lg-empty-restore-btn">Select 4 cameras</button>
        </div>
      `;
      tilesContainer.appendChild(empty);
      const restoreBtn = empty.querySelector('#lg-empty-restore-btn');
      if (restoreBtn) {
        restoreBtn.addEventListener('click', () => {
          selectedCamIds = cameras.slice(0, 4).map((c) => c.id);
          renderGrid();
        });
      }
      if (quotaText) quotaText.textContent = `0 of ${streamLimit} streams active`;
      return;
    }

    const colClass = gridLayout === '3x3' ? 'col-12 col-md-6 col-xl-4' : 'col-12 col-md-6';
    let activeStreamsCount = 0;

    for (const cam of chosen) {
      const isOffline = cam.status === 'offline';
      const canStartThisTile = !isOffline && activeStreamsCount < streamLimit;
      const isOverLimit = !isOffline && activeStreamsCount >= streamLimit;

      if (canStartThisTile) {
        activeStreamsCount += 1;
      }

      const col = document.createElement('div');
      col.className = colClass;

      const tile = document.createElement('article');
      tile.className = `pc-camera-tile position-relative ${cam.alerting ? 'is-alerting' : ''}`;

      const canvas = document.createElement('canvas');
      canvas.className = 'pc-camera-canvas';
      canvas.width = 640;
      canvas.height = 360;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `Live stream for ${cam.name}`);
      tile.appendChild(canvas);

      // Top overlay
      const topOverlay = document.createElement('div');
      topOverlay.className = 'pc-camera-overlay-top';

      const leftBadges = document.createElement('div');
      leftBadges.className = 'd-flex flex-wrap align-items-center gap-1';

      const statusBadge = document.createElement('span');
      if (isOffline) {
        statusBadge.className = 'pc-badge pc-device-offline on-night';
        statusBadge.textContent = '○ Offline';
      } else if (isOverLimit) {
        statusBadge.className = 'pc-badge pc-threat-medium';
        statusBadge.textContent = '◆ Stream Limit';
      } else {
        statusBadge.className = 'pc-badge pc-device-online on-night';
        statusBadge.textContent = '● LIVE · 8 fps';
      }
      leftBadges.appendChild(statusBadge);

      if (cam.sourceType === 'webcam') {
        const wcBadge = document.createElement('span');
        wcBadge.className = 'pc-badge pc-status-investigating';
        wcBadge.innerHTML = '<i class="bi bi-webcam me-1" aria-hidden="true"></i>Webcam';
        leftBadges.appendChild(wcBadge);
      }

      topOverlay.appendChild(leftBadges);

      const rightActions = document.createElement('div');
      rightActions.className = 'd-flex align-items-center gap-1';

      const closeTileBtn = document.createElement('button');
      closeTileBtn.type = 'button';
      closeTileBtn.className = 'pc-dev-chip py-0 px-2';
      closeTileBtn.title = `Close ${cam.name} stream`;
      closeTileBtn.setAttribute('aria-label', `Close ${cam.name} stream`);
      closeTileBtn.innerHTML = '<i class="bi bi-x-lg" aria-hidden="true"></i>';
      closeTileBtn.addEventListener('click', () => {
        selectedCamIds = selectedCamIds.filter((id) => id !== cam.id);
        renderGrid();
      });
      rightActions.appendChild(closeTileBtn);

      topOverlay.appendChild(rightActions);
      tile.appendChild(topOverlay);

      // Over-limit Overlay (Exact Section 7.3 UX copy)
      if (isOverLimit) {
        const limitOverlay = document.createElement('div');
        limitOverlay.className =
          'position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-center p-3';
        limitOverlay.style.background = 'rgba(11, 16, 32, 0.92)';
        limitOverlay.style.backdropFilter = 'blur(4px)';
        limitOverlay.style.zIndex = '4';

        const icon = document.createElement('i');
        icon.className = 'bi bi-layers-half text-warning fs-3 mb-2';
        icon.setAttribute('aria-hidden', 'true');
        limitOverlay.appendChild(icon);

        const msg = document.createElement('p');
        msg.className = 'pc-small text-white fw-semibold mb-3';
        msg.style.maxWidth = '34ch';
        msg.textContent = `Your plan allows ${streamLimit} live streams at a time. Close another stream or upgrade.`;
        limitOverlay.appendChild(msg);

        const btnRow = document.createElement('div');
        btnRow.className = 'd-flex flex-wrap justify-content-center gap-2';

        const closeOtherBtn = document.createElement('button');
        closeOtherBtn.type = 'button';
        closeOtherBtn.className = 'btn-pc-on-ghost py-1 px-3 pc-small';
        closeOtherBtn.textContent = 'Close another stream';
        closeOtherBtn.addEventListener('click', () => {
          const firstActive = chosen.find((c) => c.status !== 'offline' && c.id !== cam.id);
          if (firstActive) {
            selectedCamIds = selectedCamIds.filter((id) => id !== firstActive.id);
            toast.showToast({
              level: 'info',
              title: 'Stream slot freed',
              body: `Closed ${firstActive.name} to start ${cam.name}.`
            });
            renderGrid();
          }
        });
        btnRow.appendChild(closeOtherBtn);

        const upgradeLink = document.createElement('a');
        upgradeLink.href = '../settings/billing.html';
        upgradeLink.className = 'btn-pc-on py-1 px-3 pc-small';
        upgradeLink.textContent = 'Upgrade plan';
        btnRow.appendChild(upgradeLink);

        limitOverlay.appendChild(btnRow);
        tile.appendChild(limitOverlay);
      }

      // Bottom caption strip
      const caption = document.createElement('div');
      caption.className = 'pc-camera-caption';
      caption.innerHTML = `
        <div class="text-truncate">
          <strong class="text-white">${cam.name}</strong>
          <span class="text-white-50 ms-1 pc-tabular">${cam.siteName}</span>
        </div>
        <div class="d-flex align-items-center gap-2 flex-shrink-0">
          <a href="live_view.html?id=${encodeURIComponent(cam.id)}" class="text-info text-decoration-none fw-bold pc-small">
            Single view →
          </a>
        </div>
      `;
      tile.appendChild(caption);

      col.appendChild(tile);
      tilesContainer.appendChild(col);

      // Start animated stream or draw static frame
      const player = new LiveCanvasPlayer(canvas, {
        preset: cam.scenePreset,
        caption: cam.name,
        zones: cam.zones,
        fps: 8
      });
      if (canStartThisTile) {
        player.start();
        activePlayers.push(player);
      } else {
        player.renderFrame();
      }
    }

    if (quotaText) {
      quotaText.textContent = `${activeStreamsCount} of ${streamLimit} streams active`;
    }
    if (quotaBadge) {
      quotaBadge.className =
        activeStreamsCount >= streamLimit
          ? 'pc-badge pc-threat-medium'
          : 'pc-badge pc-device-online';
    }
  }

  // Bind controls
  if (planSelect) {
    planSelect.addEventListener('change', () => {
      streamLimit = Number(planSelect.value) || 2;
      renderGrid();
    });
  }

  document.querySelectorAll('[data-lg-grid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      gridLayout = btn.getAttribute('data-lg-grid') || '2x2';
      document.querySelectorAll('[data-lg-grid]').forEach((b) => {
        const active = b.getAttribute('data-lg-grid') === gridLayout;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderGrid();
    });
  });

  const selectDefaultBtn = document.getElementById('lg-select-default-btn');
  if (selectDefaultBtn) {
    selectDefaultBtn.addEventListener('click', () => {
      selectedCamIds = ['cam-2', 'cam-1', 'cam-3', 'cam-5'];
      renderGrid();
    });
  }

  const clearAllBtn = document.getElementById('lg-clear-all-btn');
  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', () => {
      selectedCamIds = [];
      renderGrid();
    });
  }

  renderGrid();

  store.subscribe(() => {
    const state = store.getState();
    if (state.scenarioState === 'limit_reached' && planSelect) {
      streamLimit = 2;
      planSelect.value = '2';
    }
    renderGrid();
  });
});
