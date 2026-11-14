/**
 * Perceptra Phase 1 — Public Evidence Share Portal Controller (F-23, Spec 12.5 Fig. 26)
 * Handles PIN gate unlock (4826 / 482910, 5 attempts), ?state= presets
 * (valid|unlocked|expired|revoked), 10-second ClipPlayer, keyframe snapshots,
 * asset export, and SHA-256 chain-of-custody verification table.
 */

import { boot } from '../../app.js';
import { ClipPlayer } from '../../components/clip-player.js';
import { drawSceneToCanvas } from '../../components/scene.js';
import { initPinGate } from '../../components/pin-gate.js';
import { SAMPLE_EVIDENCE_SHA256 } from '../../components/sha256-verify.js';

const KEYFRAMES = [
  { id: 'kf-01', sec: 2.0, timeLabel: '21:42:04', caption: 'Pre-entry · Cash counter', label: 'Counter approach' },
  { id: 'kf-02', sec: 5.0, timeLabel: '21:42:07', caption: 'CRITICAL · R-ROB-2 (81%)', label: 'Weapon drawn' },
  { id: 'kf-03', sec: 7.5, timeLabel: '21:42:09', caption: 'R-HUP-1 (88%) · Hands raised', label: 'Hands-up pose' }
];

boot(({ store, data, toast, resolveRootPath }) => {
  const params = new URLSearchParams(window.location.search);
  const requestedState = params.get('state') || 'valid';
  const incidentId = params.get('id') || 'INC-0042';

  const mainEl = document.getElementById('main-content');
  const pinPanel = document.getElementById('sp-pin-panel');
  const unlockedPanel = document.getElementById('sp-unlocked-panel');
  const statusPanel = document.getElementById('sp-status-panel');
  const statusHeading = document.getElementById('sp-status-heading');
  const statusBody = document.getElementById('sp-status-body');
  const statusBadge = document.getElementById('sp-status-badge');

  const incidents = store.getState().incidents || data.INCIDENTS || [];
  const incident = incidents.find((i) => i.id === incidentId) || incidents[0];
  const shareLink = (store.getState().shareLinks || data.SHARE_LINKS || []).find((s) => s.incidentId === incident?.id)
    || (data.SHARE_LINKS || [])[0];

  if (!incident) return;

  let player = null;

  function initUnlockedExperience() {
    if (mainEl) mainEl.classList.add('pc-bare-main-wide');
    if (pinPanel) pinPanel.hidden = true;
    if (statusPanel) statusPanel.hidden = true;
    if (unlockedPanel) unlockedPanel.hidden = false;

    const titleEl = document.getElementById('sp-inc-title');
    const metaEl = document.getElementById('sp-inc-meta');
    const summaryEl = document.getElementById('sp-inc-summary');
    const recipientEl = document.getElementById('sp-recipient-label');
    const clipCanvas = document.getElementById('sp-clip-canvas');
    const scrubber = document.getElementById('sp-scrubber');
    const timeHud = document.getElementById('sp-time-hud');
    const playBtn = document.getElementById('sp-play-btn');
    const back1sBtn = document.getElementById('sp-back1s-btn');
    const fwd1sBtn = document.getElementById('sp-fwd1s-btn');
    const downloadPngBtn = document.getElementById('sp-download-png-btn');
    const snapshotsGrid = document.getElementById('sp-snapshots-grid');
    const checksumBody = document.getElementById('sp-checksum-body');
    const reportLink = document.getElementById('sp-report-link');

    if (titleEl) titleEl.textContent = `${incident.id} — ${incident.event}`;
    if (metaEl) {
      metaEl.textContent = `${incident.site} · ${incident.camera} · ${incident.date} ${incident.time} PKT · ${incident.ruleId} (${incident.confidencePct}%)`;
    }
    if (summaryEl) summaryEl.textContent = incident.aiSummary || '';
    if (recipientEl && shareLink) recipientEl.textContent = shareLink.recipientLabel;
    if (reportLink) {
      reportLink.href = `${resolveRootPath('templates/incidents/report.html')}?id=${encodeURIComponent(incident.id)}`;
    }

    if (clipCanvas && !player) {
      player = new ClipPlayer(clipCanvas, {
        preset: incident.scenePreset || 'cash_counter_robbery',
        caption: `${incident.id} · ${incident.camera} · ${incident.ruleId}`,
        durationSec: incident.clipDurationSec || 10,
        onUpdate: ({ currentSec, durationSec, timestampStr, playing }) => {
          if (scrubber) {
            scrubber.value = String(Math.round((currentSec / (durationSec || 10)) * 100));
          }
          if (timeHud) {
            timeHud.textContent = `${currentSec.toFixed(1)}s / ${durationSec}s · ${timestampStr}`;
          }
          if (playBtn) {
            playBtn.innerHTML = playing
              ? '<i class="bi bi-pause-fill me-1" aria-hidden="true"></i>Pause'
              : '<i class="bi bi-play-fill me-1" aria-hidden="true"></i>Play';
          }
        }
      });

      if (playBtn) playBtn.addEventListener('click', () => player.togglePlay());
      if (back1sBtn) back1sBtn.addEventListener('click', () => player.stepSeconds(-1));
      if (fwd1sBtn) fwd1sBtn.addEventListener('click', () => player.stepSeconds(1));
      if (scrubber) {
        scrubber.addEventListener('input', () => {
          const pct = Number(scrubber.value || 0) / 100;
          player.seekToSecond(pct * (incident.clipDurationSec || 10));
        });
      }

      player.seekToSecond(5.0);

      if (downloadPngBtn) {
        downloadPngBtn.addEventListener('click', () => {
          clipCanvas.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${incident.id}-active-frame.png`;
            a.click();
            URL.revokeObjectURL(url);
            toast.show('Exported active frame PNG from canvas.', 'success');
          }, 'image/png');
        });
      }
    }

    if (snapshotsGrid) {
      snapshotsGrid.innerHTML = KEYFRAMES.map(
        (kf, idx) => `
          <div class="pc-card overflow-hidden">
            <div class="ratio ratio-16x9 bg-dark">
              <canvas width="320" height="180" data-kf-idx="${idx}" aria-label="Keyframe ${kf.timeLabel} — ${kf.label}"></canvas>
            </div>
            <div class="p-2 d-flex align-items-center justify-content-between gap-2">
              <div>
                <div class="small fw-semibold">${kf.label}</div>
                <div class="font-monospace text-secondary" style="font-size: 0.75rem;">${kf.timeLabel} PKT</div>
              </div>
              <button type="button" class="btn btn-outline-primary btn-sm" data-seek-sec="${kf.sec}">Seek</button>
            </div>
          </div>
        `
      ).join('');

      snapshotsGrid.querySelectorAll('canvas[data-kf-idx]').forEach((cv) => {
        const idx = Number(cv.dataset.kfIdx || 0);
        const kf = KEYFRAMES[idx];
        drawSceneToCanvas(cv, {
          preset: incident.scenePreset || 'cash_counter_robbery',
          caption: kf.caption,
          showCaption: true,
          showSkeletons: true,
          showBoxes: true,
          showZones: true,
          phase: 0.25 + idx * 0.65
        });
      });

      snapshotsGrid.querySelectorAll('[data-seek-sec]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sec = Number(btn.dataset.seekSec || 0);
          if (player) {
            player.seekToSecond(sec);
            toast.show(`Seeked clip to ${sec.toFixed(1)}s mark.`, 'info');
          }
        });
      });
    }

    if (checksumBody) {
      const rows = [
        {
          asset: `${incident.id}-clip.mp4 (10s H.264)`,
          algo: 'SHA-256',
          digest: incident.sha256,
          status: 'Sealed by Edge Agent v1.0.0'
        },
        {
          asset: 'evidence-sample.jpg (Keyframe kf-01)',
          algo: 'SHA-256',
          digest: SAMPLE_EVIDENCE_SHA256,
          status: 'Verifiable in Verify Portal'
        }
      ];

      checksumBody.innerHTML = rows
        .map(
          (r) => `
            <tr>
              <td data-label="Evidence artifact" class="fw-semibold">${r.asset}</td>
              <td data-label="Algorithm">${r.algo}</td>
              <td data-label="Digest">
                <code class="small font-monospace text-break user-select-all">${r.digest}</code>
              </td>
              <td data-label="Status">
                <span class="badge text-bg-success">${r.status}</span>
              </td>
              <td data-label="Copy" class="text-md-end">
                <button type="button" class="btn btn-outline-secondary btn-sm" data-copy-hash="${r.digest}">
                  <i class="bi bi-clipboard me-1" aria-hidden="true"></i>Copy
                </button>
              </td>
            </tr>
          `
        )
        .join('');

      checksumBody.querySelectorAll('[data-copy-hash]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const val = btn.dataset.copyHash || '';
          try {
            await navigator.clipboard.writeText(val);
            toast.show('SHA-256 checksum copied.', 'success');
          } catch {
            toast.show('Copy checksum manually from the selected text.', 'info');
          }
        });
      });
    }
  }

  function showUnavailableState(mode) {
    if (mainEl) mainEl.classList.remove('pc-bare-main-wide');
    if (pinPanel) pinPanel.hidden = true;
    if (unlockedPanel) unlockedPanel.hidden = true;
    if (statusPanel) statusPanel.hidden = false;

    if (mode === 'revoked') {
      if (statusBadge) {
        statusBadge.textContent = 'Revoked by Owner';
        statusBadge.className = 'badge text-bg-danger mb-2';
      }
      if (statusHeading) statusHeading.textContent = 'Evidence link revoked';
      if (statusBody) {
        statusBody.textContent = 'This share link was manually revoked by Hina Khan (Al-Noor Mobile & Electronics Owner) and can no longer be viewed or downloaded.';
      }
    } else {
      if (statusBadge) {
        statusBadge.textContent = 'Expired';
        statusBadge.className = 'badge text-bg-warning mb-2';
      }
      if (statusHeading) statusHeading.textContent = 'Evidence link expired';
      if (statusBody) {
        statusBody.textContent = data.UX_COPY?.expiredShareLink || 'This evidence link has expired.';
      }
    }
  }

  if (requestedState === 'expired' || requestedState === 'revoked') {
    showUnavailableState(requestedState);
    return;
  }

  if (requestedState === 'unlocked') {
    initUnlockedExperience();
    return;
  }

  // Default state: PIN gate locked
  if (pinPanel) pinPanel.hidden = false;
  if (unlockedPanel) unlockedPanel.hidden = true;
  if (statusPanel) statusPanel.hidden = true;

  initPinGate({
    formEl: document.getElementById('sp-pin-form'),
    inputEl: document.getElementById('sp-pin-input'),
    errorEl: document.getElementById('sp-pin-error'),
    attemptsBadgeEl: document.getElementById('sp-attempts-badge'),
    validPins: ['4826', shareLink?.pinCode].filter(Boolean),
    onUnlock: () => {
      toast.show('PIN verified. Evidence package unlocked.', 'success');
      initUnlockedExperience();
    },
    onLockout: () => {
      toast.show('PIN locked after 5 failed attempts.', 'danger');
    }
  });
});
