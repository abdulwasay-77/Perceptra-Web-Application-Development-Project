/**
 * Perceptra Phase 1 — Incident Detail Page Controller (F-12 & F-13, Spec Section 8.3 #13, 9.2, 9.3)
 * Features:
 * - 10-second ClipPlayer (21:42:02 to 21:42:12) with red/amber markers & keyboard controls
 * - 3 keyframe snapshots with short SHA-256 fingerprints & click-to-seek
 * - "What was detected" facts & full SHA-256 copy
 * - Section 7.2 state-machine action buttons, False-alarm modal, and Resolution-note modal
 * - Notes feed (adding 1st note on acknowledged incident transitions to Investigating)
 * - Member assignment (Manager+) & Legal hold toggle (Owner)
 * - AI summary generator with 700ms loading state & monthly allowance counter
 * - Evidence share link creator modal (one-time copy box) & active links list with Revoke
 */

import { boot } from '../../app.js';
import { drawSceneToCanvas } from '../../components/scene.js';
import { ClipPlayer } from '../../components/clip-player.js';

boot(({ store, render, permissions, incidentState, modal, toast }) => {
  const params = new URLSearchParams(window.location.search);
  let activeIncidentId = params.get('id') || 'INC-0042';

  // Header elements
  const breadcrumbNum = document.getElementById('id-breadcrumb-number');
  const headerNum = document.getElementById('id-header-number');
  const headerTitle = document.getElementById('id-header-title');
  const headerLevelSlot = document.getElementById('id-header-level-slot');
  const headerStatusSlot = document.getElementById('id-header-status-slot');
  const headerSub = document.getElementById('id-header-sub');
  const legalHoldBadge = document.getElementById('id-legal-hold-badge');
  const legalHoldBtn = document.getElementById('id-legal-hold-btn');
  const legalHoldIcon = document.getElementById('id-legal-hold-icon');
  const legalHoldLabel = document.getElementById('id-legal-hold-label');
  const reportLink = document.getElementById('id-report-link');
  const switcherSelect = document.getElementById('id-incident-switcher');

  // Clip player elements
  const clipCanvas = document.getElementById('id-clip-canvas');
  const frameCounterEl = document.getElementById('id-frame-counter');
  const scrubber = document.getElementById('id-clip-scrubber');
  const playBtn = document.getElementById('id-clip-play-btn');
  const playIcon = document.getElementById('id-clip-play-icon');
  const playLabel = document.getElementById('id-clip-play-label');
  const back1sBtn = document.getElementById('id-clip-back1s-btn');
  const fwd1sBtn = document.getElementById('id-clip-fwd1s-btn');
  const speedSelect = document.getElementById('id-clip-speed-select');
  const skelBtn = document.getElementById('id-clip-toggle-skel');
  const boxBtn = document.getElementById('id-clip-toggle-box');
  const zoneBtn = document.getElementById('id-clip-toggle-zone');
  const viewerClipNotice = document.getElementById('id-viewer-clip-notice');
  const clipViewportWrap = document.getElementById('id-clip-viewport-wrap');
  const clipHudRule = document.getElementById('id-clip-hud-rule');
  const clipHudSecondary = document.getElementById('id-clip-hud-secondary');
  const clipHudHash = document.getElementById('id-clip-hud-hash');

  // Facts elements
  const factRule = document.getElementById('id-fact-rule');
  const factSecondary = document.getElementById('id-fact-secondary');
  const factZone = document.getElementById('id-fact-zone');
  const factSha = document.getElementById('id-fact-sha256');
  const copyShaBtn = document.getElementById('id-copy-sha-btn');

  // State machine actions
  const actionsStatusLabel = document.getElementById('id-actions-status-label');
  const stateActionsSlot = document.getElementById('id-state-actions-slot');
  const viewerActionsNotice = document.getElementById('id-viewer-actions-notice');

  // AI Summary elements
  const aiQuotaPill = document.getElementById('id-ai-quota-pill');
  const generateSummaryBtn = document.getElementById('id-generate-summary-btn');
  const generateSummaryLabel = document.getElementById('id-generate-summary-label');
  const aiSummaryLoading = document.getElementById('id-ai-summary-loading');
  const aiSummaryContent = document.getElementById('id-ai-summary-content');
  const aiSummaryText = document.getElementById('id-ai-summary-text');

  // Notes & Assignee
  const assigneeSelect = document.getElementById('id-assignee-select');
  const notesListEl = document.getElementById('id-notes-list');
  const noteForm = document.getElementById('id-note-form');
  const noteInput = document.getElementById('id-note-input');
  const noteError = document.getElementById('id-note-error');

  // Timeline & Share links
  const timelineListEl = document.getElementById('id-timeline-list');
  const shareLinksListEl = document.getElementById('id-share-links-list');
  const openShareModalBtn = document.getElementById('id-open-share-modal-btn');
  const cardShareBtn = document.getElementById('id-card-share-btn');

  // Initialize 10-second ClipPlayer
  const player = new ClipPlayer(clipCanvas, {
    preset: 'cash_counter_robbery',
    caption: 'Cash counter',
    durationSec: 10,
    fps: 8,
    startClockSec: 2,
    baseMinutePrefix: '21:42:',
    onUpdate: ({ currentSec, durationSec, currentFrame, totalFrames, timestampStr, playing }) => {
      if (scrubber) scrubber.value = String(currentSec);
      if (frameCounterEl) {
        frameCounterEl.textContent = `Frame ${currentFrame} / ${totalFrames} · ${currentSec.toFixed(1)}s / ${durationSec.toFixed(1)}s · ${timestampStr} PKT`;
      }
      if (playIcon) playIcon.className = playing ? 'bi bi-pause-fill' : 'bi bi-play-fill';
      if (playLabel) playLabel.textContent = playing ? 'Pause' : 'Play clip';
    }
  });

  function getActiveIncident() {
    const state = store.getState();
    return (
      state.incidents.find((i) => i.id === activeIncidentId) ||
      state.incidents[0]
    );
  }

  function renderSnapshots(inc, camZones) {
    const c1 = document.getElementById('id-snap-canvas-1');
    const c2 = document.getElementById('id-snap-canvas-2');
    const c3 = document.getElementById('id-snap-canvas-3');
    const preset = inc.scenePreset || 'cash_counter_robbery';

    if (c1) {
      drawSceneToCanvas(c1, {
        preset,
        zones: camZones,
        phase: 0.4,
        showCaption: false
      });
    }
    if (c2) {
      drawSceneToCanvas(c2, {
        preset,
        zones: camZones,
        phase: 1.8,
        showCaption: false
      });
    }
    if (c3) {
      drawSceneToCanvas(c3, {
        preset,
        zones: camZones,
        phase: 3.4,
        showCaption: false
      });
    }
  }

  function renderStateActions(inc, role) {
    if (!stateActionsSlot) return;
    stateActionsSlot.textContent = '';

    if (actionsStatusLabel) {
      actionsStatusLabel.textContent = inc.statusLabel || inc.status;
    }

    const allowed = incidentState.getAllowedIncidentActions(inc, role);
    if (allowed.length === 0) {
      if (viewerActionsNotice) {
        viewerActionsNotice.hidden = false;
        viewerActionsNotice.textContent =
          role === 'viewer'
            ? 'Viewer accounts have read-only access and cannot change incident status.'
            : `No further status transitions available for "${inc.statusLabel || inc.status}" with your current role.`;
      }
      return;
    }

    if (viewerActionsNotice) viewerActionsNotice.hidden = true;

    for (const item of allowed) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = item.btnClass || 'btn-pc';
      btn.innerHTML = `<i class="bi ${item.icon}" aria-hidden="true"></i><span>${item.label}</span>`;

      btn.addEventListener('click', () => {
        if (item.requiresReason) {
          modal.openModal('id-false-alarm-dialog');
          return;
        }
        if (item.requiresNote) {
          modal.openModal('id-resolve-dialog');
          return;
        }

        incidentState.transitionIncident(inc.id, item.to);
        if (item.to === 'acknowledged') {
          toast.showToast({
            level: 'success',
            title: 'Incident acknowledged',
            body: "Acknowledged. Escalation stopped. Open the clip to decide if it's real."
          });
        } else {
          toast.showToast({
            level: 'info',
            title: `Status updated`,
            body: `${inc.id} moved to ${item.label}.`
          });
        }
        renderPage();
      });

      stateActionsSlot.appendChild(btn);
    }
  }

  function renderNotes(inc) {
    if (!notesListEl) return;
    notesListEl.textContent = '';

    const notes = Array.isArray(inc.notes) ? inc.notes : [];
    if (notes.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'pc-small pc-text-secondary mb-0 fst-italic';
      empty.textContent = 'No investigation notes added yet.';
      notesListEl.appendChild(empty);
      return;
    }

    for (const n of notes) {
      const card = document.createElement('article');
      card.className = 'p-3 rounded-3 bg-light border';
      card.innerHTML = `
        <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
          <div class="pc-small">
            <strong class="text-dark">${n.author}</strong>
            <span class="pc-text-secondary ms-1">(${n.role || 'Staff'})</span>
          </div>
          <span class="pc-small pc-text-secondary pc-tabular">${n.time} PKT</span>
        </div>
        <p class="pc-small text-dark mb-0"></p>
      `;
      const p = card.querySelector('p');
      if (p) p.textContent = n.text;
      notesListEl.appendChild(card);
    }
  }

  function renderTimeline(inc) {
    if (!timelineListEl) return;
    timelineListEl.textContent = '';

    const entries = Array.isArray(inc.timeline) ? inc.timeline : [];
    for (const entry of entries) {
      const li = document.createElement('li');
      li.className = 'd-flex align-items-start gap-3 pb-2 border-bottom';
      li.innerHTML = `
        <span class="badge bg-light text-dark border pc-tabular mt-1">${entry.time}</span>
        <div class="flex-grow-1">
          <div class="pc-small fw-semibold text-dark" data-tl-text></div>
          <div class="pc-small pc-text-secondary">Actor: ${entry.actor || 'System'}</div>
        </div>
      `;
      const tEl = li.querySelector('[data-tl-text]');
      if (tEl) tEl.textContent = entry.text;
      timelineListEl.appendChild(li);
    }
  }

  function renderShareLinks(inc) {
    if (!shareLinksListEl) return;
    shareLinksListEl.textContent = '';

    const state = store.getState();
    const links = state.shareLinks.filter((l) => l.incidentId === inc.id);

    if (links.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'pc-small pc-text-secondary mb-0';
      empty.textContent = 'No external share links created for this incident yet.';
      shareLinksListEl.appendChild(empty);
      return;
    }

    for (const link of links) {
      const item = document.createElement('article');
      item.className = 'p-3 rounded-3 border bg-light';

      const statusBadgeClass =
        link.status === 'active'
          ? 'pc-status-resolved'
          : link.status === 'revoked'
            ? 'pc-threat-critical'
            : 'pc-device-offline';

      item.innerHTML = `
        <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
          <strong class="pc-small text-dark text-truncate" data-sh-recipient></strong>
          <span class="pc-badge ${statusBadgeClass}">${link.status.toUpperCase()}</span>
        </div>
        <div class="pc-small pc-text-secondary pc-tabular mb-2">
          Views: <strong>${link.viewsUsed} / ${link.viewsLimit}</strong> · Expires: ${link.expiresAt} · PIN: <code>${link.pinCode || 'None'}</code>
        </div>
        <div class="d-flex align-items-center justify-content-between gap-2">
          <a href="../public/share_portal.html?id=${encodeURIComponent(inc.id)}" class="pc-small fw-semibold text-primary text-decoration-none">
            Open portal →
          </a>
          <div data-sh-revoke-slot></div>
        </div>
      `;

      const recEl = item.querySelector('[data-sh-recipient]');
      if (recEl) recEl.textContent = link.recipientLabel;

      const revokeSlot = item.querySelector('[data-sh-revoke-slot]');
      if (revokeSlot && link.status === 'active') {
        const revBtn = document.createElement('button');
        revBtn.type = 'button';
        revBtn.className = 'btn-pc-danger py-0 px-2 pc-small';
        revBtn.textContent = 'Revoke';
        revBtn.addEventListener('click', () => {
          store.revokeShareLink(link.id);
          store.addAuditLogEntry({
            action: 'share_link.revoked',
            target: `${inc.id} (${link.recipientLabel})`
          });
          toast.showToast({
            level: 'warning',
            title: 'Share link revoked',
            body: `Revoked external access for "${link.recipientLabel}".`
          });
          renderPage();
        });
        revokeSlot.appendChild(revBtn);
      }

      shareLinksListEl.appendChild(item);
    }
  }

  function renderPage() {
    const state = store.getState();
    const inc = getActiveIncident();
    if (!inc) return;
    activeIncidentId = inc.id;

    if (switcherSelect) switcherSelect.value = inc.id;
    if (breadcrumbNum) breadcrumbNum.textContent = inc.id;
    if (headerNum) headerNum.textContent = inc.id;
    if (headerTitle) headerTitle.textContent = inc.event;
    if (headerSub) {
      headerSub.textContent = `${inc.site} · ${inc.camera} · ${inc.date} at ${inc.time} PKT`;
    }
    if (reportLink) {
      reportLink.href = `report.html?id=${encodeURIComponent(inc.id)}`;
    }

    if (headerLevelSlot) {
      headerLevelSlot.textContent = '';
      headerLevelSlot.appendChild(render.createThreatBadge(inc.level));
    }
    if (headerStatusSlot) {
      headerStatusSlot.textContent = '';
      headerStatusSlot.appendChild(render.createStatusBadge(inc.status, inc.acknowledgedBy));
    }

    // Legal hold badge & button
    if (legalHoldBadge) legalHoldBadge.hidden = !inc.legalHold;
    if (legalHoldBtn) {
      legalHoldBtn.setAttribute('aria-pressed', String(Boolean(inc.legalHold)));
      if (legalHoldIcon) {
        legalHoldIcon.className = inc.legalHold ? 'bi bi-unlock' : 'bi bi-lock';
      }
      if (legalHoldLabel) {
        legalHoldLabel.textContent = inc.legalHold ? 'Remove legal hold' : 'Place legal hold';
      }
    }

    // Role check for clip playback (Viewer = snapshots only)
    const canPlayClip = permissions.can(state.role, 'live.view');
    if (viewerClipNotice) viewerClipNotice.hidden = canPlayClip;
    if (clipViewportWrap) clipViewportWrap.hidden = !canPlayClip;

    // Camera zones for scene rendering
    const cam = state.cameras.find((c) => c.id === inc.cameraId || c.name === inc.camera);
    const camZones = cam ? cam.zones : [];

    // Update ClipPlayer
    const timeParts = (inc.time || '21:42:07').split(':');
    const baseMinutePrefix = `${timeParts[0] || '21'}:${timeParts[1] || '42'}:`;
    const peakSec = Math.max(2, (Number(timeParts[2]) || 7) - 5);

    player.setClipConfig({
      preset: inc.scenePreset || 'cash_counter_robbery',
      caption: inc.camera,
      zones: camZones,
      baseMinutePrefix,
      startClockSec: peakSec
    });

    if (clipHudRule) {
      clipHudRule.textContent = `⬣ ${inc.ruleId || 'R-ROB-2'} · ${inc.confidencePct || 81}%`;
    }
    if (clipHudSecondary) {
      if (inc.secondaryRuleId) {
        clipHudSecondary.hidden = false;
        clipHudSecondary.textContent = `▲ ${inc.secondaryRuleId} · ${inc.secondaryConfidencePct}%`;
      } else {
        clipHudSecondary.hidden = true;
      }
    }
    if (clipHudHash) {
      clipHudHash.textContent = `SHA-256: ${inc.sha256Short || '9c0e…41b2'}`;
    }

    renderSnapshots(inc, camZones);

    // Facts card
    if (factRule) {
      factRule.innerHTML = `<code>${inc.ruleId || 'R-ROB-2'}</code> · ${inc.confidencePct || 81}% confidence`;
    }
    if (factSecondary) {
      factSecondary.innerHTML = inc.secondaryRuleId
        ? `<code>${inc.secondaryRuleId}</code> · ${inc.secondaryConfidencePct}% (Hands-up pose)`
        : 'None';
    }
    if (factZone) {
      factZone.textContent = `${inc.zoneName || 'Counter (cash_counter)'} · ${inc.peopleCount ?? 2} people in view`;
    }
    if (factSha) {
      factSha.textContent = inc.sha256Short || '9c0e…41b2';
      factSha.title = inc.sha256 || '';
    }

    // AI Summary card
    if (aiQuotaPill) {
      aiQuotaPill.textContent = `${state.organisation.aiSummariesUsed} / ${state.organisation.aiSummariesLimit} used this month`;
    }
    if (aiSummaryText) {
      aiSummaryText.textContent =
        inc.aiSummary ||
        `At ${inc.time} Perceptra detected ${inc.event.toLowerCase()} on ${inc.camera} (${inc.level}, ${inc.confidencePct}%).`;
    }

    // Assignee
    if (assigneeSelect) {
      assigneeSelect.value = inc.assignee || 'Unassigned';
    }

    renderStateActions(inc, state.role);
    renderNotes(inc);
    renderTimeline(inc);
    renderShareLinks(inc);
  }

  // Bind ClipPlayer controls
  if (playBtn) {
    playBtn.addEventListener('click', () => player.togglePlay());
  }
  if (back1sBtn) {
    back1sBtn.addEventListener('click', () => player.stepSeconds(-1));
  }
  if (fwd1sBtn) {
    fwd1sBtn.addEventListener('click', () => player.stepSeconds(1));
  }
  if (scrubber) {
    scrubber.addEventListener('input', () => {
      player.pause();
      player.seekToSecond(Number(scrubber.value));
    });
  }
  if (speedSelect) {
    speedSelect.addEventListener('change', () => {
      player.setSpeed(Number(speedSelect.value));
    });
  }

  // Detection timeline marker buttons
  document.querySelectorAll('[data-seek-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = Number(btn.getAttribute('data-seek-sec')) || 5;
      player.pause();
      player.seekToSecond(sec);
    });
  });

  // Snapshot strip seek buttons
  document.querySelectorAll('[data-snap-seek]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = Number(btn.getAttribute('data-snap-seek')) || 5;
      player.pause();
      player.seekToSecond(sec);
      toast.showToast({
        level: 'info',
        title: 'Clip sought to keyframe',
        body: `Jumped clip timeline to +${sec.toFixed(1)}s.`
      });
    });
  });

  // Overlay toggles
  if (skelBtn) {
    skelBtn.addEventListener('click', () => {
      const next = !player.showSkeletons;
      player.setOverlays({ showSkeletons: next });
      skelBtn.classList.toggle('active', next);
      skelBtn.setAttribute('aria-pressed', String(next));
    });
  }
  if (boxBtn) {
    boxBtn.addEventListener('click', () => {
      const next = !player.showBoxes;
      player.setOverlays({ showBoxes: next });
      boxBtn.classList.toggle('active', next);
      boxBtn.setAttribute('aria-pressed', String(next));
    });
  }
  if (zoneBtn) {
    zoneBtn.addEventListener('click', () => {
      const next = !player.showZones;
      player.setOverlays({ showZones: next });
      zoneBtn.classList.toggle('active', next);
      zoneBtn.setAttribute('aria-pressed', String(next));
    });
  }

  // Incident switcher
  if (switcherSelect) {
    switcherSelect.addEventListener('change', () => {
      activeIncidentId = switcherSelect.value;
      renderPage();
    });
  }

  // Legal hold toggle
  if (legalHoldBtn) {
    legalHoldBtn.addEventListener('click', () => {
      const inc = getActiveIncident();
      if (!inc) return;
      const nextHold = !inc.legalHold;
      store.updateIncident(inc.id, (curr) => ({
        ...curr,
        legalHold: nextHold,
        timeline: [
          ...(curr.timeline || []),
          {
            time: '21:44:30',
            text: nextHold
              ? `Legal hold placed by ${store.getCurrentMember().name}`
              : `Legal hold removed by ${store.getCurrentMember().name}`,
            actor: store.getCurrentMember().name
          }
        ]
      }));
      store.addAuditLogEntry({
        action: nextHold ? 'incident.legal_hold_enabled' : 'incident.legal_hold_removed',
        target: `${inc.id} (${inc.event} · ${inc.camera})`
      });
      toast.showToast({
        level: nextHold ? 'warning' : 'info',
        title: nextHold ? 'Legal hold placed' : 'Legal hold removed',
        body: nextHold
          ? `${inc.id} evidence is now locked against automatic retention purge.`
          : `Standard retention schedule restored for ${inc.id}.`
      });
      renderPage();
    });
  }

  // Copy SHA-256
  if (copyShaBtn) {
    copyShaBtn.addEventListener('click', () => {
      const inc = getActiveIncident();
      if (!inc) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(inc.sha256 || '').catch(() => {});
      }
      toast.showToast({
        level: 'success',
        title: 'SHA-256 copied',
        body: `Copied 64-character fingerprint (${inc.sha256Short}) to clipboard.`
      });
    });
  }

  // AI Summary generator (700ms loading state)
  if (generateSummaryBtn) {
    generateSummaryBtn.addEventListener('click', () => {
      if (aiSummaryLoading) aiSummaryLoading.hidden = false;
      if (aiSummaryContent) aiSummaryContent.hidden = true;
      generateSummaryBtn.disabled = true;

      window.setTimeout(() => {
        const state = store.getState();
        state.organisation.aiSummariesUsed = Math.min(
          state.organisation.aiSummariesLimit,
          state.organisation.aiSummariesUsed + 1
        );
        if (aiSummaryLoading) aiSummaryLoading.hidden = true;
        if (aiSummaryContent) aiSummaryContent.hidden = false;
        generateSummaryBtn.disabled = false;
        if (generateSummaryLabel) generateSummaryLabel.textContent = 'Regenerate AI summary';

        toast.showToast({
          level: 'success',
          title: 'AI summary generated',
          body: 'Summary synthesized from pose, weapon, and zone detections.'
        });
        renderPage();
      }, 700);
    });
  }

  // Assignee change
  if (assigneeSelect) {
    assigneeSelect.addEventListener('change', () => {
      const inc = getActiveIncident();
      if (!inc) return;
      const nextAssignee = assigneeSelect.value;
      store.updateIncident(inc.id, (curr) => ({
        ...curr,
        assignee: nextAssignee,
        timeline: [
          ...(curr.timeline || []),
          {
            time: '21:44:35',
            text: `Assigned to ${nextAssignee} by ${store.getCurrentMember().name}`,
            actor: store.getCurrentMember().name
          }
        ]
      }));
      toast.showToast({
        level: 'info',
        title: 'Assignee updated',
        body: `${inc.id} assigned to ${nextAssignee}.`
      });
      renderPage();
    });
  }

  // Add Investigation Note (advances 'acknowledged' -> 'investigating' per Section 7.2)
  if (noteForm && noteInput) {
    noteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = noteInput.value.trim();
      if (!text) {
        noteInput.classList.add('is-invalid');
        if (noteError) noteError.hidden = false;
        noteInput.focus();
        return;
      }

      noteInput.classList.remove('is-invalid');
      if (noteError) noteError.hidden = true;

      const inc = getActiveIncident();
      const actor = store.getCurrentMember();
      const wasAck = inc.status === 'acknowledged';

      store.updateIncident(inc.id, (curr) => {
        const nextStatus = curr.status === 'acknowledged' ? 'investigating' : curr.status;
        const nextStatusLabel =
          curr.status === 'acknowledged'
            ? `Investigating · ${actor.name.split(' ')[0]}`
            : curr.statusLabel;

        return {
          ...curr,
          status: nextStatus,
          statusLabel: nextStatusLabel,
          notes: [
            ...(curr.notes || []),
            {
              id: `nt-${Date.now()}`,
              author: actor.name,
              role: actor.roleLabel,
              time: '21:44:40',
              text
            }
          ],
          timeline: [
            ...(curr.timeline || []),
            {
              time: '21:44:40',
              text: wasAck
                ? `Note added by ${actor.name} · Status automatically moved to Investigating`
                : `Note added by ${actor.name}: "${text}"`,
              actor: actor.name
            }
          ]
        };
      });

      noteInput.value = '';
      toast.showToast({
        level: 'success',
        title: wasAck ? 'Note added · Now Investigating' : 'Investigation note added',
        body: wasAck
          ? 'Adding the first note moved this incident to Investigating.'
          : 'Your note has been recorded in the incident timeline.'
      });
      renderPage();
    });
  }

  // False-Alarm Modal wiring
  const faForm = document.getElementById('id-fa-form');
  const faCloseBtn = document.getElementById('id-fa-close-btn');
  const faCancelBtn = document.getElementById('id-fa-cancel-btn');
  const faNoteInput = document.getElementById('id-fa-note');

  if (faCloseBtn) faCloseBtn.addEventListener('click', () => modal.closeModal('id-false-alarm-dialog'));
  if (faCancelBtn) faCancelBtn.addEventListener('click', () => modal.closeModal('id-false-alarm-dialog'));
  if (faForm) {
    faForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const inc = getActiveIncident();
      const checked = faForm.querySelector('input[name="idFaReason"]:checked');
      const reason = checked ? checked.value : 'other';
      const note = faNoteInput ? faNoteInput.value.trim() : '';

      incidentState.transitionIncident(inc.id, 'false_alarm', { reason, note });
      if (faNoteInput) faNoteInput.value = '';
      modal.closeModal('id-false-alarm-dialog');

      toast.showToast({
        level: 'success',
        title: 'Marked as false alarm',
        body: `Recorded false-alarm reason: "${reason}".`
      });
      renderPage();
    });
  }

  // Resolve Modal wiring
  const resolveForm = document.getElementById('id-resolve-form');
  const resolveCloseBtn = document.getElementById('id-resolve-close-btn');
  const resolveCancelBtn = document.getElementById('id-resolve-cancel-btn');
  const resolveNoteInput = document.getElementById('id-resolve-note');
  const resolveError = document.getElementById('id-resolve-error');

  if (resolveCloseBtn) resolveCloseBtn.addEventListener('click', () => modal.closeModal('id-resolve-dialog'));
  if (resolveCancelBtn) resolveCancelBtn.addEventListener('click', () => modal.closeModal('id-resolve-dialog'));
  if (resolveForm && resolveNoteInput) {
    resolveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const note = resolveNoteInput.value.trim();
      if (!note) {
        resolveNoteInput.classList.add('is-invalid');
        if (resolveError) resolveError.hidden = false;
        resolveNoteInput.focus();
        return;
      }
      resolveNoteInput.classList.remove('is-invalid');
      if (resolveError) resolveError.hidden = true;

      const inc = getActiveIncident();
      incidentState.transitionIncident(inc.id, 'resolved', { note });
      resolveNoteInput.value = '';
      modal.closeModal('id-resolve-dialog');

      toast.showToast({
        level: 'success',
        title: 'Incident resolved',
        body: `${inc.id} marked Resolved with your resolution note.`
      });
      renderPage();
    });
  }

  // Share Evidence Modal wiring (Task F-13)
  const shareForm = document.getElementById('id-share-form');
  const shareCloseBtn = document.getElementById('id-share-close-btn');
  const shareCancelBtn = document.getElementById('id-share-cancel-btn');
  const shareRecipientInput = document.getElementById('id-share-recipient');
  const shareRecipientError = document.getElementById('id-share-recipient-error');
  const shareExpiryInput = document.getElementById('id-share-expiry');
  const sharePinInput = document.getElementById('id-share-pin');
  const shareCreatedBox = document.getElementById('id-share-created-box');
  const shareCreatedUrl = document.getElementById('id-share-created-url');
  const shareCreatedPin = document.getElementById('id-share-created-pin');
  const shareCopyUrlBtn = document.getElementById('id-share-copy-url-btn');
  const shareOpenPortalLink = document.getElementById('id-share-open-portal-link');

  function openShareDialog() {
    if (shareCreatedBox) shareCreatedBox.hidden = true;
    modal.openModal('id-share-dialog');
  }

  if (openShareModalBtn) openShareModalBtn.addEventListener('click', openShareDialog);
  if (cardShareBtn) cardShareBtn.addEventListener('click', openShareDialog);
  if (shareCloseBtn) shareCloseBtn.addEventListener('click', () => modal.closeModal('id-share-dialog'));
  if (shareCancelBtn) shareCancelBtn.addEventListener('click', () => modal.closeModal('id-share-dialog'));

  if (shareForm) {
    shareForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const recipient = shareRecipientInput ? shareRecipientInput.value.trim() : '';
      if (!recipient) {
        if (shareRecipientInput) shareRecipientInput.classList.add('is-invalid');
        if (shareRecipientError) shareRecipientError.hidden = false;
        if (shareRecipientInput) shareRecipientInput.focus();
        return;
      }
      if (shareRecipientInput) shareRecipientInput.classList.remove('is-invalid');
      if (shareRecipientError) shareRecipientError.hidden = true;

      const inc = getActiveIncident();
      const days = Math.max(1, Math.min(30, Number(shareExpiryInput?.value) || 7));
      const pin = (sharePinInput?.value || '').trim() || '4826';
      const token = `ev_${inc.id.toLowerCase().replace(/[^a-z0-9]/g, '')}_${Math.random().toString(36).slice(2, 7)}`;
      const url = `https://app.perceptra.pk/e/${token}/`;

      const newLink = {
        id: `sh-${Date.now()}`,
        incidentId: inc.id,
        recipientLabel: recipient,
        url,
        pinCode: pin,
        createdBy: store.getCurrentMember().name,
        createdAt: '2026-12-04 21:44:50',
        expiresAt: `In ${days} day(s)`,
        viewsUsed: 0,
        viewsLimit: 10,
        allowDownload: true,
        status: 'active'
      };

      store.addShareLink(newLink);
      store.addAuditLogEntry({
        action: 'share_link.created',
        target: `${inc.id} (${recipient})`
      });

      if (shareCreatedUrl) shareCreatedUrl.value = url;
      if (shareCreatedPin) shareCreatedPin.textContent = pin;
      if (shareOpenPortalLink) {
        shareOpenPortalLink.href = `../public/share_portal.html?id=${encodeURIComponent(inc.id)}&token=${encodeURIComponent(token)}`;
      }
      if (shareCreatedBox) shareCreatedBox.hidden = false;

      toast.showToast({
        level: 'success',
        title: 'One-time share link created',
        body: "Copy this link now. For security, it won't be shown again. Send the PIN separately, for example by phone."
      });
      renderPage();
    });
  }

  if (shareCopyUrlBtn && shareCreatedUrl) {
    shareCopyUrlBtn.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareCreatedUrl.value).catch(() => {});
      }
      toast.showToast({
        level: 'success',
        title: 'Share URL copied',
        body: 'Evidence link copied to clipboard. Send the PIN code separately.'
      });
    });
  }

  renderPage();
  store.subscribe(() => renderPage());
});
