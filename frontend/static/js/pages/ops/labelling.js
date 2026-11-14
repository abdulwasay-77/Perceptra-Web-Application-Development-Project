/**
 * Perceptra Phase 1 — Clip Labelling Queue Controller (F-25, FR-ML-07..10)
 * Pairs ClipPlayer timeline playback with 1-6 keyboard shortcuts,
 * tenant training opt-in consent badge verification, and real ZIP export.
 */

import { boot } from '../../app.js';
import { ClipPlayer } from '../../components/clip-player.js';
import {
  escapeHtml,
  createStoredZip,
  downloadTextFile
} from './_common.js';

const LABEL_CHOICES = [
  { key: '1', value: 'robbery', label: 'Robbery / Cash-Counter Threat', icon: 'bi-exclamation-octagon' },
  { key: '2', value: 'weapon', label: 'Weapon Visible (Pistol / Knife)', icon: 'bi-shield-exclamation' },
  { key: '3', value: 'fight', label: 'Fighting / Physical Assault', icon: 'bi-people' },
  { key: '4', value: 'intrusion', label: 'Night Perimeter Intrusion', icon: 'bi-door-open' },
  { key: '5', value: 'false_alarm', label: 'False Alarm / Safe Object', icon: 'bi-bell-slash' },
  { key: '6', value: 'skip', label: 'Skip / Ambiguous Clip', icon: 'bi-skip-forward' }
];

const CLIP_PRESETS = {
  'lbl-301': { preset: 'cash_counter_robbery', optedIn: true, consentText: 'Opted-in · Anonymised training approved' },
  'lbl-302': { preset: 'entrance', optedIn: true, consentText: 'Opted-in · Anonymised training approved' },
  'lbl-303': { preset: 'back_alley', optedIn: true, consentText: 'Opted-in · Anonymised training approved' },
  'lbl-304': { preset: 'parking', optedIn: false, consentText: 'Not opted-in · Excluded from dataset export' }
};

boot(({ data, toast }) => {
  const baseClips = (data.LABELLED_CLIPS || []).map((c) => ({
    ...c,
    ...(CLIP_PRESETS[c.id] || { preset: 'cash_counter_robbery', optedIn: true, consentText: 'Opted-in' }),
    note: ''
  }));

  baseClips.push({
    id: 'lbl-304',
    incidentId: 'INC-0029',
    orgName: 'Chenab Jewellers (Opted out)',
    camera: 'Parking gate',
    predictedClass: 'intrusion',
    confidencePct: 68,
    humanLabel: 'unlabelled',
    recordedAt: '2026-12-01 03:18:22',
    durationSec: 10,
    ...CLIP_PRESETS['lbl-304'],
    note: ''
  });

  const params = new URLSearchParams(window.location.search);
  const initialClipId = params.get('clip');
  let activeIndex = Math.max(0, baseClips.findIndex((c) => c.id === initialClipId));

  const canvasEl = document.getElementById('lbl-player-canvas');
  const timeEl = document.getElementById('lbl-player-time');
  const frameEl = document.getElementById('lbl-player-frame');
  const playBtn = document.getElementById('lbl-play-btn');
  const backBtn = document.getElementById('lbl-back-btn');
  const fwdBtn = document.getElementById('lbl-fwd-btn');
  const scrubber = document.getElementById('lbl-scrubber');
  const skelCb = document.getElementById('lbl-ov-skeletons');
  const boxCb = document.getElementById('lbl-ov-boxes');
  const zoneCb = document.getElementById('lbl-ov-zones');

  const queueListEl = document.getElementById('lbl-queue-list');
  const progressTextEl = document.getElementById('lbl-progress-text');
  const progressFillEl = document.getElementById('lbl-progress-fill');
  const clipHeaderTitle = document.getElementById('lbl-clip-title');
  const clipHeaderMeta = document.getElementById('lbl-clip-meta');
  const consentBadgeEl = document.getElementById('lbl-consent-badge');
  const predictedMetaEl = document.getElementById('lbl-predicted-meta');
  const choicesEl = document.getElementById('lbl-choices-grid');
  const noteInputEl = document.getElementById('lbl-note-input');
  const prevClipBtn = document.getElementById('lbl-prev-clip-btn');
  const nextClipBtn = document.getElementById('lbl-next-clip-btn');
  const exportZipBtn = document.getElementById('lbl-export-zip-btn');
  const liveAnnouncerEl = document.getElementById('lbl-live-status');

  const player = new ClipPlayer(canvasEl, {
    preset: baseClips[activeIndex].preset,
    caption: baseClips[activeIndex].camera,
    durationSec: baseClips[activeIndex].durationSec || 10,
    onUpdate: (state) => {
      if (timeEl) timeEl.textContent = state.timestampStr;
      if (frameEl) frameEl.textContent = `Frame ${state.currentFrame} / ${state.totalFrames}`;
      if (scrubber) scrubber.value = String(state.currentSec);
      if (playBtn) {
        playBtn.innerHTML = state.playing
          ? '<i class="bi bi-pause-fill me-1"></i> Pause'
          : '<i class="bi bi-play-fill me-1"></i> Play';
      }
    }
  });

  function formatLabelBadge(humanLabel) {
    if (!humanLabel || humanLabel === 'unlabelled') {
      return '<span class="pc-pill pc-pill--warning">Unlabelled</span>';
    }
    if (humanLabel === 'skip') {
      return '<span class="pc-pill pc-pill--neutral">Skipped</span>';
    }
    return `<span class="pc-pill pc-pill--success">${escapeHtml(humanLabel)}</span>`;
  }

  function renderQueue() {
    const labelledCount = baseClips.filter(
      (c) => c.humanLabel && c.humanLabel !== 'unlabelled' && c.humanLabel !== 'skip'
    ).length;
    const pct = Math.round((labelledCount / baseClips.length) * 100);
    if (progressTextEl) progressTextEl.textContent = `${labelledCount} of ${baseClips.length} clips annotated`;
    if (progressFillEl) progressFillEl.style.width = `${pct}%`;

    if (!queueListEl) return;
    queueListEl.innerHTML = baseClips
      .map((clip, idx) => {
        const isActive = idx === activeIndex;
        return `
          <button
            type="button"
            class="list-group-item list-group-item-action ${isActive ? 'active' : ''}"
            data-select-clip="${idx}"
          >
            <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
              <span class="font-monospace fw-bold small text-nowrap flex-shrink-0">${escapeHtml(clip.incidentId)}</span>
              ${formatLabelBadge(clip.humanLabel)}
            </div>
            <div class="small fw-semibold">${escapeHtml(clip.camera)}</div>
            <div class="small ${isActive ? 'text-white-50' : 'text-secondary'}">${escapeHtml(clip.orgName)}</div>
          </button>
        `;
      })
      .join('');

    queueListEl.querySelectorAll('[data-select-clip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectClip(Number(btn.dataset.selectClip));
      });
    });
  }

  function renderActiveClip() {
    const clip = baseClips[activeIndex];
    if (!clip) return;

    player.setClipConfig({
      preset: clip.preset,
      caption: clip.camera
    });

    if (clipHeaderTitle) {
      clipHeaderTitle.textContent = `${clip.incidentId} · ${clip.camera}`;
    }
    if (clipHeaderMeta) {
      clipHeaderMeta.textContent = `Recorded ${clip.recordedAt} PKT · ${clip.durationSec}s preview · ${clip.orgName}`;
    }
    if (consentBadgeEl) {
      consentBadgeEl.className = clip.optedIn ? 'pc-pill pc-pill--success' : 'pc-pill pc-pill--danger';
      consentBadgeEl.innerHTML = `<i class="bi ${clip.optedIn ? 'bi-shield-check' : 'bi-shield-slash'}"></i> ${escapeHtml(clip.consentText)}`;
    }
    if (predictedMetaEl) {
      predictedMetaEl.textContent = `Model pred: ${clip.predictedClass} (${clip.confidencePct}%) · Current human label: ${clip.humanLabel}`;
    }
    if (noteInputEl) {
      noteInputEl.value = clip.note || '';
    }
    if (prevClipBtn) prevClipBtn.disabled = activeIndex === 0;
    if (nextClipBtn) nextClipBtn.disabled = activeIndex >= baseClips.length - 1;

    renderChoices();
    renderQueue();
  }

  function renderChoices() {
    const clip = baseClips[activeIndex];
    if (!choicesEl || !clip) return;

    choicesEl.innerHTML = LABEL_CHOICES.map((choice) => {
      const selected = String(clip.humanLabel || '').startsWith(choice.value);
      return `
        <button
          type="button"
          class="btn btn-outline-secondary pc-label-choice ${selected ? 'is-selected' : ''}"
          data-assign-label="${escapeHtml(choice.value)}"
        >
          <span><i class="bi ${choice.icon} me-2"></i>${escapeHtml(choice.label)}</span>
          <kbd class="pc-kbd-key">${choice.key}</kbd>
        </button>
      `;
    }).join('');

    choicesEl.querySelectorAll('[data-assign-label]').forEach((btn) => {
      btn.addEventListener('click', () => applyLabel(btn.dataset.assignLabel));
    });
  }

  function selectClip(index) {
    if (index < 0 || index >= baseClips.length) return;
    activeIndex = index;
    renderActiveClip();
  }

  function applyLabel(value) {
    const clip = baseClips[activeIndex];
    if (!clip) return;

    if (!clip.optedIn && value !== 'skip') {
      toast.showToast({
        level: 'warning',
        title: `${clip.incidentId} belongs to an opt-out tenant; label saved locally for QA only (excluded from ZIP export).`
      });
    }

    clip.humanLabel = value;
    clip.note = noteInputEl?.value?.trim() || clip.note;

    const msg = `${clip.incidentId} tagged as "${value}".`;
    if (liveAnnouncerEl) liveAnnouncerEl.textContent = msg;
    if (clip.optedIn || value === 'skip') {
      toast.showToast({ level: 'success', title: msg });
    }

    const nextIdx = baseClips.findIndex((c, idx) => idx > activeIndex && c.humanLabel === 'unlabelled');
    if (nextIdx !== -1) {
      selectClip(nextIdx);
    } else if (activeIndex < baseClips.length - 1) {
      selectClip(activeIndex + 1);
    } else {
      renderActiveClip();
    }
  }

  playBtn?.addEventListener('click', () => player.togglePlay());
  backBtn?.addEventListener('click', () => player.stepSeconds(-1));
  fwdBtn?.addEventListener('click', () => player.stepSeconds(1));
  scrubber?.addEventListener('input', () => player.seekToSecond(Number(scrubber.value)));

  skelCb?.addEventListener('change', () => player.setOverlays({ showSkeletons: skelCb.checked }));
  boxCb?.addEventListener('change', () => player.setOverlays({ showBoxes: boxCb.checked }));
  zoneCb?.addEventListener('change', () => player.setOverlays({ showZones: zoneCb.checked }));

  noteInputEl?.addEventListener('input', () => {
    if (baseClips[activeIndex]) {
      baseClips[activeIndex].note = noteInputEl.value;
    }
  });

  prevClipBtn?.addEventListener('click', () => selectClip(activeIndex - 1));
  nextClipBtn?.addEventListener('click', () => selectClip(activeIndex + 1));

  exportZipBtn?.addEventListener('click', () => {
    const exportable = baseClips.filter(
      (c) => c.optedIn && c.humanLabel && c.humanLabel !== 'unlabelled' && c.humanLabel !== 'skip'
    );
    if (exportable.length === 0) {
      toast.showToast({ level: 'warning', title: 'No opted-in labelled clips available to export yet.' });
      return;
    }

    const manifest = {
      schema: 'perceptra-training-dataset/v1',
      exportedAt: new Date().toISOString(),
      consentFilter: 'opted_in_only',
      clipCount: exportable.length,
      excludedNonConsented: baseClips.filter((c) => !c.optedIn).map((c) => c.id),
      clips: exportable.map((c) => ({
        clipId: c.id,
        incidentId: c.incidentId,
        predictedClass: c.predictedClass,
        confidencePct: c.confidencePct,
        humanLabel: c.humanLabel,
        reviewerNote: c.note || '',
        durationSec: c.durationSec
      }))
    };

    const csvRows = [
      'clip_id,incident_id,predicted_class,confidence_pct,human_label,duration_sec',
      ...exportable.map((c) => `${c.id},${c.incidentId},${c.predictedClass},${c.confidencePct},"${c.humanLabel.replace(/"/g, '""')}",${c.durationSec}`)
    ];

    const zipBytes = createStoredZip([
      { name: 'manifest.json', data: `${JSON.stringify(manifest, null, 2)}\n` },
      { name: 'annotations.csv', data: `${csvRows.join('\n')}\n` },
      { name: 'README.txt', data: 'Perceptra Dataset Export (opted-in tenants only; no biometric faces).\n' }
    ]);

    downloadTextFile('perceptra-labelled-dataset.zip', zipBytes, 'application/zip');
    toast.showToast({
      level: 'success',
      title: `Exported ${exportable.length} opted-in clips to perceptra-labelled-dataset.zip.`
    });
  });

  document.addEventListener('keydown', (event) => {
    const tag = event.target?.tagName?.toLowerCase() || '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable) {
      return;
    }
    if (document.querySelector('dialog[open]')) {
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const choice = LABEL_CHOICES.find((c) => c.key === event.key);
    if (choice) {
      event.preventDefault();
      applyLabel(choice.value);
    }
  });

  renderActiveClip();
});
