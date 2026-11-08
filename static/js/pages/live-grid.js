/**
 * Multi-Camera Live Grid Controller (Task F-09)
 * - Camera picker for 2x2 or 3x3 live stream grid
 * - Enforces plan concurrent stream limit (2 on Starter, 4 on Business)
 * - Over-limit tile shows exact Section 7.3 copy with "Close another stream" & "Upgrade plan"
 */

import { getState, getActiveSiteId } from '../core/store.js';
import { el, clear } from '../core/render.js';
import { can } from '../core/permissions.js';
import { showToast } from '../core/toast.js';
import { LiveCanvasPlayer } from '../components/live-canvas.js';

let activePlayers = [];
let selectedCamIds = ['cam-cash', 'cam-entrance', 'cam-webcam-counter', 'cam-storeroom'];
let streamLimit = 2; // Starter default so over-limit tile is immediately verifiable
let gridLayout = '2x2';

function destroyAllPlayers() {
  for (const player of activePlayers) {
    player.destroy();
  }
  activePlayers = [];
}

function getFilteredCameras(state) {
  const siteId = getActiveSiteId();
  return state.cameras.filter(c => siteId === 'all' || c.siteId === siteId);
}

function renderPickerChips(cameras) {
  const container = document.getElementById('cameraPickerChips');
  if (!container) return;
  clear(container);

  for (const cam of cameras) {
    const isSelected = selectedCamIds.includes(cam.id);
    const chip = el('button', {
      type: 'button',
      className: `pc-btn pc-btn--sm ${isSelected ? 'pc-btn--primary' : 'pc-btn--secondary'}`,
      'aria-pressed': isSelected ? 'true' : 'false',
      onClick: () => {
        if (isSelected) {
          selectedCamIds = selectedCamIds.filter(id => id !== cam.id);
        } else {
          selectedCamIds.push(cam.id);
        }
        renderPage();
      }
    }, [
      el('i', {
        className: `bi ${isSelected ? 'bi-check-circle-fill' : 'bi-circle'} me-1`,
        'aria-hidden': 'true'
      }),
      cam.name,
      cam.sourceType === 'webcam'
        ? el('span', { className: 'badge bg-dark-subtle text-body ms-1' }, 'Webcam')
        : null
    ]);
    container.appendChild(chip);
  }
}

function renderLiveGrid(state, cameras) {
  destroyAllPlayers();

  const container = document.getElementById('liveGridContainer');
  const quotaBadge = document.getElementById('streamQuotaBadge');
  const quotaText = document.getElementById('streamQuotaText');
  const viewerBanner = document.getElementById('viewerRestrictBanner');
  if (!container) return;

  clear(container);
  container.dataset.cols = gridLayout === '3x3' ? '3' : '2';

  const canStream = can('view_live_streams');
  if (viewerBanner) {
    viewerBanner.classList.toggle('d-none', canStream);
  }

  // Keep selected order
  const chosenCameras = selectedCamIds
    .map(id => cameras.find(c => c.id === id))
    .filter(Boolean);

  if (chosenCameras.length === 0) {
    container.appendChild(
      el('div', {
        className: 'pc-empty-state text-light py-5',
        style: 'grid-column: 1 / -1;'
      }, [
        el('div', { className: 'pc-empty-state__icon text-light' }, [
          el('i', { className: 'bi bi-grid-3x3-gap', 'aria-hidden': 'true' })
        ]),
        el('h2', { className: 'h3 text-white mb-1' }, 'No cameras selected for the live grid'),
        el('p', { className: 'small text-white-50 mb-3' }, 'Use the camera selector above to pick up to 4 cameras to watch simultaneously.'),
        el('button', {
          type: 'button',
          className: 'pc-btn pc-btn--primary pc-btn--sm',
          onClick: () => {
            selectedCamIds = cameras.slice(0, 4).map(c => c.id);
            renderPage();
          }
        }, 'Select Default Cameras')
      ])
    );
    if (quotaText) quotaText.textContent = `0 / ${streamLimit} streams active`;
    return;
  }

  let activeStreamsCount = 0;

  for (const cam of chosenCameras) {
    const site = state.sites.find(s => s.id === cam.siteId);
    const isOffline = cam.status === 'offline';
    const isAlerting = cam.status === 'alerting';

    // Determine whether this tile can stream or hits the concurrent limit
    const canStartThisTile = canStream && !isOffline && activeStreamsCount < streamLimit;
    const isOverLimit = canStream && !isOffline && activeStreamsCount >= streamLimit;

    if (canStartThisTile) {
      activeStreamsCount += 1;
    }

    const canvas = el('canvas', {
      className: 'w-100 h-100 d-block',
      width: 640,
      height: 360,
      role: 'img',
      'aria-label': `Live stream for ${cam.name}`
    });

    const fpsLabel = el('span', { className: 'pc-mono' }, canStartThisTile ? `${cam.fps || 15} fps` : 'Paused');

    const tile = el('article', {
      className: `pc-camera-tile ${isAlerting ? 'is-alerting' : ''}`
    }, [
      canvas,
      // Top HUD
      el('div', { className: 'pc-camera-tile__hud-top' }, [
        el('div', { className: 'd-flex align-items-center gap-1 flex-wrap' }, [
          el('span', {
            className: `pc-badge ${
              isOffline
                ? 'pc-badge--offline'
                : isOverLimit
                  ? 'pc-badge--medium'
                  : isAlerting
                    ? 'pc-badge--critical'
                    : 'pc-badge--online'
            }`
          }, [
            canStartThisTile ? el('span', { className: 'pc-pulsing-dot', 'aria-hidden': 'true' }) : null,
            isOffline ? 'Offline' : isOverLimit ? 'Limit Reached' : 'LIVE'
          ]),
          cam.sourceType === 'webcam'
            ? el('span', { className: 'pc-badge pc-badge--webcam' }, [
                el('i', { className: 'bi bi-laptop', 'aria-hidden': 'true' }),
                'Webcam'
              ])
            : null
        ]),
        el('div', { className: 'd-flex align-items-center gap-1' }, [
          el('a', {
            href: `live_view.html?id=${encodeURIComponent(cam.id)}`,
            className: 'badge bg-dark bg-opacity-75 text-white text-decoration-none',
            title: 'Expand single live view'
          }, [
            el('i', { className: 'bi bi-arrows-fullscreen me-1', 'aria-hidden': 'true' }),
            'Expand'
          ]),
          el('button', {
            type: 'button',
            className: 'badge bg-dark bg-opacity-75 text-white border-0',
            title: 'Close this stream',
            'aria-label': `Close ${cam.name} stream`,
            onClick: () => {
              selectedCamIds = selectedCamIds.filter(id => id !== cam.id);
              renderPage();
            }
          }, [
            el('i', { className: 'bi bi-x-lg', 'aria-hidden': 'true' })
          ])
        ])
      ]),
      // Bottom HUD
      el('div', { className: 'pc-camera-tile__hud-bottom' }, [
        el('div', { className: 'text-truncate pe-2' }, [
          el('div', { className: 'pc-camera-tile__name text-truncate' }, cam.name),
          el('div', { className: 'pc-camera-tile__meta text-truncate' }, `${site ? site.name : cam.siteId} · ${cam.resolution}`)
        ]),
        el('div', { className: 'pc-camera-tile__meta flex-shrink-0' }, [fpsLabel])
      ]),
      // Over-limit Overlay (Section 7.3 exact copy)
      isOverLimit
        ? el('div', {
            className: 'position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-center p-3',
            style: 'background: rgba(11, 18, 32, 0.90); backdrop-filter: blur(4px); z-index: 4;'
          }, [
            el('i', { className: 'bi bi-layers-half text-warning fs-3 mb-2', 'aria-hidden': 'true' }),
            el('p', { className: 'small text-white fw-medium mb-3', style: 'max-width: 34ch;' },
              `Your plan allows ${streamLimit} live streams at a time. Close another stream or upgrade.`
            ),
            el('div', { className: 'd-flex flex-wrap justify-content-center gap-2' }, [
              el('button', {
                type: 'button',
                className: 'pc-btn pc-btn--secondary pc-btn--sm',
                onClick: () => {
                  // Close the first active stream so this camera moves into an active slot
                  const firstActiveId = chosenCameras.find(c => c.status !== 'offline' && c.id !== cam.id)?.id;
                  if (firstActiveId) {
                    selectedCamIds = selectedCamIds.filter(id => id !== firstActiveId);
                    showToast({
                      title: 'Stream slot freed',
                      message: `Closed another stream to start ${cam.name}.`,
                      variant: 'info'
                    });
                    renderPage();
                  }
                }
              }, 'Close another stream'),
              el('a', {
                href: '../settings/billing.html',
                className: 'pc-btn pc-btn--primary pc-btn--sm text-decoration-none'
              }, 'Upgrade plan')
            ])
          ])
        : null,
      // Offline Overlay
      isOffline
        ? el('div', {
            className: 'position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-center p-3',
            style: 'background: rgba(11, 18, 32, 0.86); z-index: 4;'
          }, [
            el('i', { className: 'bi bi-wifi-off text-danger fs-3 mb-1', 'aria-hidden': 'true' }),
            el('div', { className: 'small text-white fw-semibold mb-1' }, 'Camera Offline'),
            el('div', { className: 'small text-white-50 mb-2' }, 'Waiting for RTSP reconnect...')
          ])
        : null
    ]);

    container.appendChild(tile);

    if (canStartThisTile) {
      const player = new LiveCanvasPlayer(canvas, cam, {
        showSkeleton: true,
        showBboxes: true,
        showZones: false,
        onMetrics: ({ fps }) => {
          fpsLabel.textContent = `${fps} fps`;
        }
      });
      player.start();
      activePlayers.push(player);
    }
  }

  if (quotaText && quotaBadge) {
    quotaText.textContent = `${activeStreamsCount} / ${streamLimit} streams active`;
    quotaBadge.className = `pc-badge ${activeStreamsCount >= streamLimit ? 'pc-badge--medium' : 'pc-badge--armed'}`;
  }
}

function renderPage() {
  const state = getState();
  const cameras = getFilteredCameras(state);

  // If simulation state is limit_reached, force 2-stream limit
  const planSelect = document.getElementById('planLimitSelect');
  if (state.simulation.state === 'limit_reached' && planSelect) {
    streamLimit = 2;
    planSelect.value = '2';
  }

  renderPickerChips(cameras);
  renderLiveGrid(state, cameras);
}

function bindControls() {
  const planSelect = document.getElementById('planLimitSelect');
  if (planSelect) {
    planSelect.addEventListener('change', () => {
      streamLimit = Number(planSelect.value) || 2;
      renderPage();
    });
  }

  document.querySelectorAll('[data-grid-layout]').forEach(btn => {
    btn.addEventListener('click', () => {
      gridLayout = btn.dataset.gridLayout;
      document.querySelectorAll('[data-grid-layout]').forEach(b => {
        const active = b.dataset.gridLayout === gridLayout;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      renderPage();
    });
  });

  const selectAllBtn = document.getElementById('selectAllOnlineBtn');
  if (selectAllBtn) {
    selectAllBtn.addEventListener('click', () => {
      const cameras = getFilteredCameras(getState());
      selectedCamIds = cameras.filter(c => c.status !== 'offline').map(c => c.id);
      renderPage();
    });
  }

  const stopAllBtn = document.getElementById('stopAllStreamsBtn');
  if (stopAllBtn) {
    stopAllBtn.addEventListener('click', () => {
      selectedCamIds = [];
      renderPage();
    });
  }
}

document.addEventListener('perceptra:ready', () => {
  bindControls();
  renderPage();
});

window.addEventListener('perceptra:re-render', () => {
  renderPage();
});

window.addEventListener('beforeunload', () => {
  destroyAllPlayers();
});
