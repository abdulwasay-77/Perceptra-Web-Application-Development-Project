/**
 * Perceptra Phase 1 — Printable A4 Incident Evidence Report Controller (F-13, Spec Section 8.7)
 * Renders organisation, site, camera, times, AI summary with mandatory label,
 * 3 annotated keyframe snapshots, SHA-256 evidence fingerprints table, and timeline.
 */

import { boot } from '../../app.js';
import { drawSceneToCanvas } from '../../components/scene.js';

boot(({ store, urls, render }) => {
  const params = urls.currentParams();
  let activeIncidentId = params.id;
  const initialInc = activeIncidentId ? store.getIncidentById(activeIncidentId) : null;

  if (!initialInc) {
    render.renderNotFound(document.getElementById('main-content'), {
      title: "We couldn't find that incident.",
      message: 'The incident ID is missing or does not belong to your organisation.',
      backRoute: 'incidents:list',
      backLabel: 'Back to incidents'
    });
    return;
  }

  const backLink = document.getElementById('rpt-back-link');
  const printBtn = document.getElementById('rpt-print-btn');

  const docSubtitle = document.getElementById('rpt-doc-subtitle');
  const incIdEl = document.getElementById('rpt-inc-id');
  const levelSlot = document.getElementById('rpt-level-badge-slot');
  const statusSlot = document.getElementById('rpt-status-badge-slot');

  const orgNameEl = document.getElementById('rpt-org-name');
  const siteNameEl = document.getElementById('rpt-site-name');
  const siteAddressEl = document.getElementById('rpt-site-address');
  const cameraNameEl = document.getElementById('rpt-camera-name');
  const zoneNameEl = document.getElementById('rpt-zone-name');

  const eventTitleEl = document.getElementById('rpt-event-title');
  const rulesEl = document.getElementById('rpt-rules');
  const detectTimeEl = document.getElementById('rpt-detect-time');
  const clipWindowEl = document.getElementById('rpt-clip-window');
  const assigneeHoldEl = document.getElementById('rpt-assignee-hold');

  const aiSummaryEl = document.getElementById('rpt-ai-summary');
  const snap2ShortEl = document.getElementById('rpt-snap2-short');
  const fingerprintsTbody = document.getElementById('rpt-fingerprints-tbody');
  const timelineTbody = document.getElementById('rpt-timeline-tbody');

  function renderReport() {
    const state = store.getState();
    const inc = store.getIncidentById(activeIncidentId);
    if (!inc) return;
    activeIncidentId = inc.id;

    if (backLink) backLink.href = urls.url('incidents:detail', { id: inc.id });
    if (docSubtitle) {
      docSubtitle.textContent = `Reference: RPT-2026-${inc.id} · Generated: 2026-12-04 21:44:00 PKT (Asia/Karachi)`;
    }
    if (incIdEl) incIdEl.textContent = inc.id;

    if (levelSlot) {
      levelSlot.textContent = '';
      levelSlot.appendChild(render.createThreatBadge(inc.level));
    }
    if (statusSlot) {
      statusSlot.textContent = '';
      statusSlot.appendChild(render.createStatusBadge(inc.status, inc.acknowledgedBy));
    }

    const siteObj = state.sites.find((s) => s.id === inc.siteId) || state.sites[0];
    const camObj = state.cameras.find((c) => c.id === inc.cameraId || c.name === inc.camera) || state.cameras[1];

    if (orgNameEl) orgNameEl.textContent = state.organisation.name;
    if (siteNameEl) siteNameEl.textContent = `${inc.site} (${siteObj?.city || 'Karachi'})`;
    if (siteAddressEl) siteAddressEl.textContent = siteObj?.address || state.organisation.address;
    if (cameraNameEl) {
      cameraNameEl.textContent = `${camObj ? `${camObj.number}. ${camObj.name}` : inc.camera} (${camObj?.brand || 'Hikvision'} Ch ${camObj?.channel || 2})`;
    }
    if (zoneNameEl) {
      zoneNameEl.textContent = `${inc.zoneName || 'Counter (cash_counter)'} · ${inc.peopleCount ?? 2} people in view`;
    }

    if (eventTitleEl) eventTitleEl.textContent = inc.event;
    if (rulesEl) {
      rulesEl.innerHTML = inc.secondaryRuleId
        ? `<code>${inc.ruleId}</code> (${inc.confidencePct}%) + <code>${inc.secondaryRuleId}</code> (${inc.secondaryConfidencePct}%)`
        : `<code>${inc.ruleId || 'R-ROB-2'}</code> (${inc.confidencePct || 81}%)`;
    }
    if (detectTimeEl) detectTimeEl.textContent = `${inc.date} ${inc.time} PKT`;
    if (clipWindowEl) {
      clipWindowEl.textContent = `21:42:02 → 21:42:12 PKT (${inc.clipDurationSec || 10}.0 s)`;
    }
    if (assigneeHoldEl) {
      assigneeHoldEl.textContent = `${inc.assignee || 'Unassigned'} · ${inc.legalHold ? 'LEGAL HOLD ACTIVE' : `Standard ${state.organisation.retentionDays}-day retention`}`;
    }

    if (aiSummaryEl) {
      aiSummaryEl.textContent =
        inc.aiSummary ||
        `At ${inc.time} Perceptra detected ${inc.event.toLowerCase()} on ${inc.camera} (${inc.level}, ${inc.confidencePct}%).`;
    }
    if (snap2ShortEl) {
      snap2ShortEl.textContent = inc.sha256Short || '9c0e…41b2';
    }

    // Draw 3 keyframes
    const c1 = document.getElementById('rpt-snap-1');
    const c2 = document.getElementById('rpt-snap-2');
    const c3 = document.getElementById('rpt-snap-3');
    const preset = inc.scenePreset || 'cash_counter_robbery';
    const zones = camObj?.zones || [];

    if (c1) drawSceneToCanvas(c1, { preset, zones, phase: 0.4, showCaption: false });
    if (c2) drawSceneToCanvas(c2, { preset, zones, phase: 1.8, showCaption: false });
    if (c3) drawSceneToCanvas(c3, { preset, zones, phase: 3.4, showCaption: false });

    // Fingerprints table
    if (fingerprintsTbody) {
      fingerprintsTbody.textContent = '';
      const clipHash =
        inc.sha256 ||
        '9c0e8f4a2d7b1e6c5a3f0987d6e5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a09841b2';
      const artifacts = [
        {
          file: `${inc.id}_clip_10s.mp4`,
          spec: `${inc.clipDurationSec || 10}.0 s · 640×360 H.264 (8 fps)`,
          hash: clipHash
        },
        {
          file: `${inc.id}_keyframe_01_preevent.jpg`,
          spec: 'JPEG keyframe (−2.0 s)',
          hash: '4a71c09e3b8d2f6a1e5c9084d7b3a2f1c6e8d0b9a4f3e2d1c0b9a8f7e6d58f03'
        },
        {
          file: `${inc.id}_keyframe_02_peak.jpg`,
          spec: 'JPEG keyframe (0.0 s peak detection)',
          hash: clipHash
        },
        {
          file: `${inc.id}_keyframe_03_followup.jpg`,
          spec: 'JPEG keyframe (+2.0 s follow-up)',
          hash: 'd29b7e1c4a8f03d6b5e2c9a1f8d4b7e0c3a6f9d2b5e8c1a4f7d0b3e6c9a210e4'
        },
        {
          file: `${inc.id}_detections_manifest.json`,
          spec: '17-keypoint tracks & weapon bounding boxes',
          hash: '6f3a9d2e8b1c4f7a0d5e8b2c6f9a3d1e7b4c8f2a5d9e0b3c7f1a4d8e2b6c5519'
        }
      ];

      for (const art of artifacts) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td class="fw-semibold pc-tabular">${art.file}</td>
          <td class="text-secondary">${art.spec}</td>
          <td class="pc-report-hash">${art.hash}</td>
        `;
        fingerprintsTbody.appendChild(tr);
      }
    }

    // Timeline table
    if (timelineTbody) {
      timelineTbody.textContent = '';
      const entries = Array.isArray(inc.timeline) ? inc.timeline : [];
      for (const entry of entries) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td class="fw-semibold pc-tabular">${entry.time}</td>
          <td data-rpt-tl-text></td>
          <td class="text-secondary">${entry.actor || 'System'}</td>
        `;
        const textCell = tr.querySelector('[data-rpt-tl-text]');
        if (textCell) textCell.textContent = entry.text;
        timelineTbody.appendChild(tr);
      }
    }
  }

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }

  renderReport();
  store.subscribe(() => renderReport());
});
