/**
 * Perceptra Phase 1 — Incident List Page Controller (F-11, Spec Section 8.3 #12)
 * Features:
 * - Multi-criteria filters (status, threat level, event type, site, camera, date/time window)
 * - Natural-language search box parsing queries (e.g. "fights at Saddar last week after 10 pm")
 *   into visible, editable, removable filter chips
 * - Default sort: Open incidents first, then highest threat level first, then newest time
 * - Responsive table on desktop and stacked CSS Grid cards on phone (< 600px container)
 * - Bulk select, bulk close false alarms with reason modal, and bulk assign (Manager+)
 * - Real client-side CSV export
 */

import { boot } from '../../app.js';
import { drawSceneToCanvas } from '../../components/scene.js';

const OPEN_STATUSES = ['new', 'acknowledged', 'investigating', 'confirmed'];
const LEVEL_RANK = { critical: 4, high: 3, medium: 2, low: 1 };

boot(({ store, urls, render, permissions, incidentState, modal, toast }) => {
  const tbody = document.getElementById('inc-tbody');
  const emptyState = document.getElementById('inc-empty-state');
  const tableWrapper = document.getElementById('inc-table-wrapper');
  const loadingSkeleton = document.getElementById('inc-loading-skeleton');
  const showingCountEl = document.getElementById('inc-showing-count');
  const exportCountEl = document.getElementById('inc-export-count');
  const openSummaryPill = document.getElementById('inc-open-summary-pill');
  const totalSummaryPill = document.getElementById('inc-total-summary-pill');

  // Filter inputs
  const statusSelect = document.getElementById('inc-filter-status');
  const levelSelect = document.getElementById('inc-filter-level');
  const eventSelect = document.getElementById('inc-filter-event');
  const siteSelect = document.getElementById('inc-filter-site');
  const cameraSelect = document.getElementById('inc-filter-camera');
  const dateSelect = document.getElementById('inc-filter-date');

  // NL search & chips
  const nlForm = document.getElementById('inc-nl-form');
  const nlInput = document.getElementById('inc-nl-input');
  const chipsBar = document.getElementById('inc-chips-bar');
  const chipsList = document.getElementById('inc-chips-list');
  const clearChipsBtn = document.getElementById('inc-clear-chips-btn');
  const resetAllBtn = document.getElementById('inc-reset-all-btn');
  const emptyResetBtn = document.getElementById('inc-empty-reset-btn');

  // Bulk controls
  const bulkBar = document.getElementById('inc-bulk-bar');
  const bulkCountBadge = document.getElementById('inc-bulk-count-badge');
  const selectAllCheckbox = document.getElementById('inc-select-all-checkbox');
  const selectOpenBtn = document.getElementById('inc-select-open-btn');
  const bulkFalseAlarmBtn = document.getElementById('inc-bulk-false-alarm-btn');
  const bulkAssignSelect = document.getElementById('inc-bulk-assign-select');
  const bulkClearBtn = document.getElementById('inc-bulk-clear-btn');

  // Bulk false-alarm dialog
  const bulkFaForm = document.getElementById('inc-bulk-fa-form');
  const bulkFaCloseBtn = document.getElementById('inc-bulk-fa-close-btn');
  const bulkFaCancelBtn = document.getElementById('inc-bulk-fa-cancel-btn');
  const bulkFaNote = document.getElementById('inc-bulk-fa-note');

  // Header buttons
  const exportCsvBtn = document.getElementById('inc-export-csv-btn');

  const selectedIds = new Set();
  let isLoadingView = false;

  // Extra NL-parsed filters (like afterHour or free text keyword)
  const extraFilters = {
    afterHour: null, // e.g. 22 for "after 10 pm"
    keyword: ''
  };

  /**
   * Parse natural-language query into structured filter controls + extra chip filters.
   */
  function parseNaturalLanguageQuery(rawQuery) {
    const q = (rawQuery || '').trim().toLowerCase();
    if (!q) return;

    // Reset before applying parsed intent
    resetFiltersSilent();

    let remaining = q;

    // 1. Event types
    if (/\b(fight|fights|fighting|shoving)\b/.test(remaining)) {
      eventSelect.value = 'fight';
      remaining = remaining.replace(/\b(fight|fights|fighting|shoving)\b/g, ' ');
    } else if (/\b(robbery|robberies|hands-up)\b/.test(remaining)) {
      eventSelect.value = 'robbery';
      remaining = remaining.replace(/\b(robbery|robberies|hands-up)\b/g, ' ');
    } else if (/\b(weapon|weapons|knife|pistol|gun)\b/.test(remaining)) {
      eventSelect.value = 'weapon';
      remaining = remaining.replace(/\b(weapon|weapons|knife|pistol|gun)\b/g, ' ');
    } else if (/\b(intrusion|intrusions|trespass)\b/.test(remaining)) {
      eventSelect.value = 'intrusion';
      remaining = remaining.replace(/\b(intrusion|intrusions|trespass)\b/g, ' ');
    } else if (/\b(loiter|loitering)\b/.test(remaining)) {
      eventSelect.value = 'loitering';
      remaining = remaining.replace(/\b(loiter|loitering)\b/g, ' ');
    } else if (/\b(tamper|blocked)\b/.test(remaining)) {
      eventSelect.value = 'tamper';
      remaining = remaining.replace(/\b(tamper|blocked)\b/g, ' ');
    }

    // 2. Threat level
    if (/\bcritical\b/.test(remaining)) {
      levelSelect.value = 'critical';
      remaining = remaining.replace(/\bcritical\b/g, ' ');
    } else if (/\bhigh\b/.test(remaining)) {
      levelSelect.value = 'high';
      remaining = remaining.replace(/\bhigh\b/g, ' ');
    } else if (/\bmedium\b/.test(remaining)) {
      levelSelect.value = 'medium';
      remaining = remaining.replace(/\bmedium\b/g, ' ');
    } else if (/\blow\b/.test(remaining)) {
      levelSelect.value = 'low';
      remaining = remaining.replace(/\blow\b/g, ' ');
    }

    // 3. Status
    if (/\b(unacknowledged|new)\b/.test(remaining)) {
      statusSelect.value = 'new';
      remaining = remaining.replace(/\b(unacknowledged|new)\b/g, ' ');
    } else if (/\b(false alarms?|false_alarm)\b/.test(remaining)) {
      statusSelect.value = 'false_alarm';
      remaining = remaining.replace(/\b(false alarms?|false_alarm)\b/g, ' ');
    } else if (/\bopen\b/.test(remaining)) {
      statusSelect.value = 'open';
      remaining = remaining.replace(/\bopen\b/g, ' ');
    } else if (/\bresolved\b/.test(remaining)) {
      statusSelect.value = 'resolved';
      remaining = remaining.replace(/\bresolved\b/g, ' ');
    }

    // 4. Site
    if (/\bsaddar\b/.test(remaining)) {
      siteSelect.value = 'site-saddar';
      remaining = remaining.replace(/\bsaddar(\s+branch)?\b/g, ' ');
    } else if (/\btariq\b/.test(remaining)) {
      siteSelect.value = 'site-tariq';
      remaining = remaining.replace(/\btariq(\s+road)?(\s+kiosk)?\b/g, ' ');
    }

    // 5. Camera
    if (/\bcash\s+counter\b/.test(remaining)) {
      cameraSelect.value = 'Cash counter';
      remaining = remaining.replace(/\bcash\s+counter(\s+camera)?\b/g, ' ');
    } else if (/\bentrance\b/.test(remaining)) {
      cameraSelect.value = 'Entrance';
      remaining = remaining.replace(/\bentrance(\s+camera)?\b/g, ' ');
    } else if (/\bstoreroom\b/.test(remaining)) {
      cameraSelect.value = 'Storeroom';
      remaining = remaining.replace(/\bstoreroom(\s+camera)?\b/g, ' ');
    } else if (/\bwebcam\b/.test(remaining)) {
      cameraSelect.value = 'Counter webcam';
      remaining = remaining.replace(/\b(counter\s+)?webcam\b/g, ' ');
    }

    // 6. Date / Time window
    if (/\b(last\s+week|past\s+week|7\s+days)\b/.test(remaining)) {
      dateSelect.value = 'last_week';
      remaining = remaining.replace(/\b(last\s+week|past\s+week|7\s+days)\b/g, ' ');
    } else if (/\btoday\b/.test(remaining)) {
      dateSelect.value = 'today';
      remaining = remaining.replace(/\btoday\b/g, ' ');
    }

    if (/\b(after\s+10\s*pm|after\s+22:?00|night)\b/.test(remaining)) {
      extraFilters.afterHour = 22;
      remaining = remaining.replace(/\b(after\s+10\s*pm|after\s+22:?00|night)\b/g, ' ');
    }

    // Clean stop words
    const cleaned = remaining
      .replace(/\b(at|in|on|or|and|the|alerts?|incidents?|cameras?)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length > 1) {
      extraFilters.keyword = cleaned;
    }
  }

  function resetFiltersSilent() {
    if (statusSelect) statusSelect.value = 'all';
    if (levelSelect) levelSelect.value = 'all';
    if (eventSelect) eventSelect.value = 'all';
    if (siteSelect) siteSelect.value = 'all';
    if (cameraSelect) cameraSelect.value = 'all';
    if (dateSelect) dateSelect.value = 'all';
    extraFilters.afterHour = null;
    extraFilters.keyword = '';
  }

  function renderFilterChips() {
    if (!chipsBar || !chipsList) return;
    chipsList.textContent = '';

    const activeChips = [];

    if (statusSelect && statusSelect.value !== 'all') {
      const label = statusSelect.options[statusSelect.selectedIndex]?.text || statusSelect.value;
      activeChips.push({
        category: 'Status',
        value: label,
        focusEl: statusSelect,
        onRemove: () => {
          statusSelect.value = 'all';
          renderPage();
        }
      });
    }

    if (levelSelect && levelSelect.value !== 'all') {
      activeChips.push({
        category: 'Level',
        value: levelSelect.value.toUpperCase(),
        focusEl: levelSelect,
        onRemove: () => {
          levelSelect.value = 'all';
          renderPage();
        }
      });
    }

    if (eventSelect && eventSelect.value !== 'all') {
      activeChips.push({
        category: 'Event',
        value: eventSelect.value,
        focusEl: eventSelect,
        onRemove: () => {
          eventSelect.value = 'all';
          renderPage();
        }
      });
    }

    if (siteSelect && siteSelect.value !== 'all') {
      const label = siteSelect.options[siteSelect.selectedIndex]?.text || siteSelect.value;
      activeChips.push({
        category: 'Site',
        value: label,
        focusEl: siteSelect,
        onRemove: () => {
          siteSelect.value = 'all';
          renderPage();
        }
      });
    }

    if (cameraSelect && cameraSelect.value !== 'all') {
      activeChips.push({
        category: 'Camera',
        value: cameraSelect.value,
        focusEl: cameraSelect,
        onRemove: () => {
          cameraSelect.value = 'all';
          renderPage();
        }
      });
    }

    if (dateSelect && dateSelect.value !== 'all') {
      const label = dateSelect.options[dateSelect.selectedIndex]?.text || dateSelect.value;
      activeChips.push({
        category: 'Window',
        value: label,
        focusEl: dateSelect,
        onRemove: () => {
          dateSelect.value = 'all';
          renderPage();
        }
      });
    }

    if (extraFilters.afterHour !== null) {
      activeChips.push({
        category: 'Time',
        value: `After ${extraFilters.afterHour}:00 (10 pm)`,
        focusEl: dateSelect,
        onRemove: () => {
          extraFilters.afterHour = null;
          renderPage();
        }
      });
    }

    if (extraFilters.keyword) {
      activeChips.push({
        category: 'Keyword',
        value: `"${extraFilters.keyword}"`,
        focusEl: nlInput,
        onRemove: () => {
          extraFilters.keyword = '';
          renderPage();
        }
      });
    }

    if (activeChips.length === 0) {
      chipsBar.hidden = true;
      return;
    }

    chipsBar.hidden = false;

    for (const chip of activeChips) {
      const pill = document.createElement('span');
      pill.className =
        'd-inline-flex align-items-center gap-1 px-2 py-1 rounded-pill bg-white border shadow-sm pc-small';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-link p-0 text-decoration-none text-dark pc-small';
      editBtn.title = `Click to edit ${chip.category} filter`;
      editBtn.innerHTML = `<span class="text-secondary">${chip.category}:</span> <strong class="text-primary">${chip.value}</strong>`;
      editBtn.addEventListener('click', () => {
        if (chip.focusEl) chip.focusEl.focus();
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn btn-link p-0 ms-1 text-secondary text-decoration-none';
      removeBtn.setAttribute('aria-label', `Remove ${chip.category}: ${chip.value} filter`);
      removeBtn.innerHTML = '<i class="bi bi-x-circle-fill" aria-hidden="true"></i>';
      removeBtn.addEventListener('click', chip.onRemove);

      pill.appendChild(editBtn);
      pill.appendChild(removeBtn);
      chipsList.appendChild(pill);
    }
  }

  function getFilteredAndSortedIncidents() {
    const state = store.getState();
    if (state.scenarioState === 'new_org') return [];

    const statusVal = statusSelect ? statusSelect.value : 'all';
    const levelVal = levelSelect ? levelSelect.value : 'all';
    const eventVal = eventSelect ? eventSelect.value : 'all';
    const siteVal = siteSelect ? siteSelect.value : 'all';
    const camVal = cameraSelect ? cameraSelect.value : 'all';
    const dateVal = dateSelect ? dateSelect.value : 'all';

    const filtered = state.incidents.filter((inc) => {
      // Status filter
      if (statusVal === 'open') {
        if (!OPEN_STATUSES.includes(inc.status)) return false;
      } else if (statusVal !== 'all' && inc.status !== statusVal) {
        return false;
      }

      // Level filter
      if (levelVal !== 'all' && inc.level !== levelVal) return false;

      // Event type filter
      if (eventVal !== 'all' && inc.eventType !== eventVal) return false;

      // Site filter
      if (siteVal !== 'all' && inc.siteId !== siteVal) return false;

      // Camera filter
      if (camVal !== 'all' && inc.camera !== camVal) return false;

      // Date window filter
      if (dateVal === 'today' && inc.date !== '2026-12-04') return false;
      if (dateVal === 'last_week' && inc.date < '2026-11-27') return false;
      if (dateVal === 'after_22') {
        const hr = Number((inc.time || '00:00').split(':')[0]);
        if (hr < 21) return false;
      }

      // Extra NL afterHour filter (include >= 21:00 or >= 22:00 late shift)
      if (extraFilters.afterHour !== null) {
        const hr = Number((inc.time || '00:00').split(':')[0]);
        if (hr < 21) return false;
      }

      // Free keyword filter
      if (extraFilters.keyword) {
        const hay = `${inc.id} ${inc.event} ${inc.eventType} ${inc.camera} ${inc.site} ${inc.ruleId} ${inc.assignee}`.toLowerCase();
        if (!hay.includes(extraFilters.keyword)) return false;
      }

      return true;
    });

    // Default Sort: Open first, then Highest Threat Level first, then Newest Date/Time first
    filtered.sort((a, b) => {
      const aOpen = OPEN_STATUSES.includes(a.status) ? 1 : 0;
      const bOpen = OPEN_STATUSES.includes(b.status) ? 1 : 0;
      if (aOpen !== bOpen) return bOpen - aOpen;

      const aRank = LEVEL_RANK[a.level] || 0;
      const bRank = LEVEL_RANK[b.level] || 0;
      if (aRank !== bRank) return bRank - aRank;

      const aDt = `${a.date || ''} ${a.time || ''}`;
      const bDt = `${b.date || ''} ${b.time || ''}`;
      return bDt.localeCompare(aDt);
    });

    return filtered;
  }

  function syncBulkBar(visibleIncidents) {
    const state = store.getState();
    const canAssign = permissions.can(state.role, 'incident.assign');

    if (!bulkBar) return;
    if (!canAssign || selectedIds.size === 0) {
      bulkBar.hidden = true;
    } else {
      bulkBar.hidden = false;
      if (bulkCountBadge) {
        bulkCountBadge.textContent = `${selectedIds.size} selected`;
      }
    }

    if (selectAllCheckbox) {
      const visibleIds = visibleIncidents.map((i) => i.id);
      const allSelected =
        visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
      selectAllCheckbox.checked = allSelected;
    }
  }

  function renderTableRows(incidents) {
    if (!tbody) return;
    tbody.textContent = '';

    const state = store.getState();
    const canAssign = permissions.can(state.role, 'incident.assign');
    const canAct = permissions.can(state.role, 'incident.act');

    for (const inc of incidents) {
      const tr = document.createElement('tr');
      if (inc.status === 'new' && inc.level === 'critical') {
        tr.className = 'table-danger bg-opacity-10';
      }

      // 1. Checkbox cell (Manager / Owner)
      if (canAssign) {
        const tdCheck = document.createElement('td');
        tdCheck.setAttribute('data-label', 'Select');
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'form-check-input';
        cb.checked = selectedIds.has(inc.id);
        cb.setAttribute('aria-label', `Select incident ${inc.id}`);
        cb.addEventListener('change', () => {
          if (cb.checked) selectedIds.add(inc.id);
          else selectedIds.delete(inc.id);
          syncBulkBar(incidents);
        });
        tdCheck.appendChild(cb);
        tr.appendChild(tdCheck);
      }

      // 2. Incident ID + Mini Scene Thumbnail
      const tdId = document.createElement('td');
      tdId.setAttribute('data-label', 'Incident');
      const idWrap = document.createElement('div');
      idWrap.className = 'd-flex align-items-center gap-2';

      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = 96;
      thumbCanvas.height = 54;
      thumbCanvas.className = 'rounded-2 border flex-shrink-0';
      thumbCanvas.style.width = '56px';
      thumbCanvas.style.height = '32px';
      thumbCanvas.style.background = '#0B1020';
      thumbCanvas.setAttribute('role', 'img');
      thumbCanvas.setAttribute('aria-label', `${inc.event} scene thumbnail`);
      drawSceneToCanvas(thumbCanvas, {
        preset: inc.scenePreset || 'entrance',
        showCaption: false
      });
      idWrap.appendChild(thumbCanvas);

      const idLink = document.createElement('a');
      idLink.href = `incident_detail.html?id=${encodeURIComponent(inc.id)}`;
      idLink.className = 'fw-bold text-decoration-none pc-tabular text-dark text-nowrap';
      idLink.textContent = inc.id;
      idWrap.appendChild(idLink);

      tdId.appendChild(idWrap);
      tr.appendChild(tdId);

      // 3. Event & Rule
      const tdEvent = document.createElement('td');
      tdEvent.setAttribute('data-label', 'Event & Rule');
      const evTitle = document.createElement('div');
      evTitle.className = 'fw-semibold text-dark';
      evTitle.textContent = inc.event;
      tdEvent.appendChild(evTitle);

      const evSub = document.createElement('div');
      evSub.className = 'pc-small pc-text-secondary pc-tabular d-flex flex-wrap align-items-center gap-1';
      evSub.innerHTML = `<code>${inc.ruleId || 'R-GEN-1'}</code> · ${inc.confidencePct || 85}%`;
      if (inc.legalHold) {
        const lh = document.createElement('span');
        lh.className = 'badge bg-danger-subtle text-danger border border-danger-subtle ms-1';
        lh.innerHTML = '<i class="bi bi-lock-fill me-1" aria-hidden="true"></i>Legal hold';
        evSub.appendChild(lh);
      }
      if (inc.falseAlarmReason) {
        const fa = document.createElement('span');
        fa.className = 'badge bg-secondary-subtle text-secondary ms-1';
        fa.textContent = `Reason: ${inc.falseAlarmReason}`;
        evSub.appendChild(fa);
      }
      tdEvent.appendChild(evSub);
      tr.appendChild(tdEvent);

      // 4. Camera & Site
      const tdCam = document.createElement('td');
      tdCam.setAttribute('data-label', 'Camera & Site');
      tdCam.innerHTML = `
        <div class="fw-medium text-dark">${inc.camera}</div>
        <div class="pc-small pc-text-secondary">${inc.site}</div>
      `;
      tr.appendChild(tdCam);

      // 5. Time (PKT)
      const tdTime = document.createElement('td');
      tdTime.setAttribute('data-label', 'Time (PKT)');
      tdTime.className = 'pc-tabular text-nowrap';
      tdTime.innerHTML = `
        <div class="fw-semibold text-dark">${inc.time}</div>
        <div class="pc-small pc-text-secondary">${inc.date}</div>
      `;
      tr.appendChild(tdTime);

      // 6. Threat Level
      const tdLevel = document.createElement('td');
      tdLevel.setAttribute('data-label', 'Level');
      tdLevel.appendChild(render.createThreatBadge(inc.level));
      tr.appendChild(tdLevel);

      // 7. Status & Assignee
      const tdStatus = document.createElement('td');
      tdStatus.setAttribute('data-label', 'Status');
      const stWrap = document.createElement('div');
      stWrap.className = 'd-flex flex-column align-items-start gap-1';
      stWrap.appendChild(render.createStatusBadge(inc.status, inc.acknowledgedBy));
      if (inc.assignee && inc.assignee !== 'Unassigned') {
        const asg = document.createElement('span');
        asg.className = 'pc-small pc-text-secondary';
        asg.textContent = `Assignee: ${inc.assignee}`;
        stWrap.appendChild(asg);
      }
      tdStatus.appendChild(stWrap);
      tr.appendChild(tdStatus);

      // 8. Actions
      const tdActions = document.createElement('td');
      tdActions.setAttribute('data-label', 'Actions');
      tdActions.className = 'text-end';
      const actGroup = document.createElement('div');
      actGroup.className = 'd-inline-flex flex-wrap justify-content-end gap-1';

      if (inc.status === 'new' && canAct) {
        const ackBtn = document.createElement('button');
        ackBtn.type = 'button';
        ackBtn.className = 'btn-pc py-1 px-2 pc-small';
        ackBtn.textContent = 'Acknowledge';
        ackBtn.addEventListener('click', () => {
          incidentState.transitionIncident(inc.id, 'acknowledged');
          toast.showToast({
            level: 'success',
            title: `${inc.id} acknowledged`,
            body: "Acknowledged. Escalation stopped. Open the clip to decide if it's real."
          });
        });
        actGroup.appendChild(ackBtn);
      }

      const openBtn = document.createElement('a');
      openBtn.href = `incident_detail.html?id=${encodeURIComponent(inc.id)}`;
      openBtn.className = 'btn-pc-tint py-1 px-2 pc-small';
      openBtn.textContent = 'Open →';
      actGroup.appendChild(openBtn);

      tdActions.appendChild(actGroup);
      tr.appendChild(tdActions);

      tbody.appendChild(tr);
    }
  }

  function renderPage() {
    const state = store.getState();
    const allIncidents = state.scenarioState === 'new_org' ? [] : state.incidents;
    const openCount = allIncidents.filter((i) => OPEN_STATUSES.includes(i.status)).length;

    if (openSummaryPill) openSummaryPill.textContent = `${openCount} Open`;
    if (totalSummaryPill) totalSummaryPill.textContent = `${allIncidents.length} Total (30d)`;

    renderFilterChips();

    if (isLoadingView) {
      if (loadingSkeleton) loadingSkeleton.hidden = false;
      if (tableWrapper) tableWrapper.hidden = true;
      if (emptyState) emptyState.hidden = true;
      return;
    }

    if (loadingSkeleton) loadingSkeleton.hidden = true;

    const filtered = getFilteredAndSortedIncidents();
    if (showingCountEl) showingCountEl.textContent = String(filtered.length);
    if (exportCountEl) exportCountEl.textContent = String(filtered.length);

    if (filtered.length === 0) {
      if (tableWrapper) tableWrapper.hidden = true;
      if (emptyState) emptyState.hidden = false;
      syncBulkBar([]);
      return;
    }

    if (tableWrapper) tableWrapper.hidden = false;
    if (emptyState) emptyState.hidden = true;

    renderTableRows(filtered);
    syncBulkBar(filtered);
  }

  // Export CSV
  function exportFilteredToCsv() {
    const rows = getFilteredAndSortedIncidents();
    const headers = [
      'Incident ID',
      'Date',
      'Time (PKT)',
      'Site',
      'Camera',
      'Event',
      'Event Type',
      'Rule ID',
      'Confidence (%)',
      'Threat Level',
      'Status',
      'Assignee',
      'False Alarm Reason',
      'SHA-256'
    ];

    const escapeCsv = (val) => {
      const str = String(val ?? '');
      if (/[",\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [headers.join(',')];
    for (const r of rows) {
      lines.push(
        [
          r.id,
          r.date,
          r.time,
          r.site,
          r.camera,
          r.event,
          r.eventType,
          r.ruleId,
          r.confidencePct,
          r.level,
          r.status,
          r.assignee,
          r.falseAlarmReason || '',
          r.sha256 || ''
        ]
          .map(escapeCsv)
          .join(',')
      );
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'perceptra-incidents-2026-12-04.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    toast.showToast({
      level: 'success',
      title: 'CSV exported',
      body: `Exported ${rows.length} incidents to perceptra-incidents-2026-12-04.csv.`
    });
  }

  function syncFiltersToUrl() {
    const valOrNull = (sel) => (sel && sel.value && sel.value !== 'all' ? sel.value : null);
    const qVal = (nlInput?.value || '').trim();
    urls.syncUrlState({
      status: valOrNull(statusSelect),
      level: valOrNull(levelSelect),
      type: valOrNull(eventSelect),
      site: valOrNull(siteSelect),
      camera: valOrNull(cameraSelect),
      window: valOrNull(dateSelect),
      q: qVal || null
    });
  }

  // Bind structured filter selects
  [statusSelect, levelSelect, eventSelect, siteSelect, cameraSelect, dateSelect].forEach((sel) => {
    if (sel) {
      sel.addEventListener('change', () => {
        selectedIds.clear();
        syncFiltersToUrl();
        renderPage();
      });
    }
  });

  // Bind NL search form
  if (nlForm && nlInput) {
    nlForm.addEventListener('submit', (e) => {
      e.preventDefault();
      parseNaturalLanguageQuery(nlInput.value);
      selectedIds.clear();
      syncFiltersToUrl();
      renderPage();
    });
  }

  // Bind canned NL preset buttons
  document.querySelectorAll('[data-nl-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const query = btn.getAttribute('data-nl-preset') || '';
      if (nlInput) nlInput.value = query;
      parseNaturalLanguageQuery(query);
      selectedIds.clear();
      syncFiltersToUrl();
      renderPage();
    });
  });

  function clearAllFilters() {
    resetFiltersSilent();
    if (nlInput) nlInput.value = '';
    selectedIds.clear();
    syncFiltersToUrl();
    renderPage();
  }

  if (clearChipsBtn) clearChipsBtn.addEventListener('click', clearAllFilters);
  if (resetAllBtn) resetAllBtn.addEventListener('click', clearAllFilters);
  if (emptyResetBtn) emptyResetBtn.addEventListener('click', clearAllFilters);

  // Select all checkbox
  if (selectAllCheckbox) {
    selectAllCheckbox.addEventListener('change', () => {
      const visible = getFilteredAndSortedIncidents();
      if (selectAllCheckbox.checked) {
        visible.forEach((i) => selectedIds.add(i.id));
      } else {
        visible.forEach((i) => selectedIds.delete(i.id));
      }
      renderPage();
    });
  }

  if (selectOpenBtn) {
    selectOpenBtn.addEventListener('click', () => {
      const visible = getFilteredAndSortedIncidents();
      selectedIds.clear();
      visible.filter((i) => OPEN_STATUSES.includes(i.status)).forEach((i) => selectedIds.add(i.id));
      renderPage();
    });
  }

  if (bulkClearBtn) {
    bulkClearBtn.addEventListener('click', () => {
      selectedIds.clear();
      renderPage();
    });
  }

  // Bulk Assign
  if (bulkAssignSelect) {
    bulkAssignSelect.addEventListener('change', () => {
      const assignee = bulkAssignSelect.value;
      if (!assignee || selectedIds.size === 0) return;

      const count = selectedIds.size;
      for (const id of selectedIds) {
        store.updateIncident(id, (inc) => ({
          ...inc,
          assignee,
          timeline: [
            ...(inc.timeline || []),
            {
              time: '21:44:20',
              text: `Assigned to ${assignee}`,
              actor: store.getCurrentMember().name
            }
          ]
        }));
      }
      bulkAssignSelect.value = '';
      selectedIds.clear();
      toast.showToast({
        level: 'info',
        title: 'Incidents assigned',
        body: `Assigned ${count} incident(s) to ${assignee}.`
      });
      renderPage();
    });
  }

  // Bulk False Alarm Modal
  if (bulkFalseAlarmBtn) {
    bulkFalseAlarmBtn.addEventListener('click', () => {
      if (selectedIds.size === 0) return;
      modal.openModal('inc-bulk-fa-dialog');
    });
  }

  if (bulkFaCloseBtn) {
    bulkFaCloseBtn.addEventListener('click', () => modal.closeModal('inc-bulk-fa-dialog'));
  }
  if (bulkFaCancelBtn) {
    bulkFaCancelBtn.addEventListener('click', () => modal.closeModal('inc-bulk-fa-dialog'));
  }

  if (bulkFaForm) {
    bulkFaForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const checkedRadio = bulkFaForm.querySelector('input[name="faReason"]:checked');
      const reason = checkedRadio ? checkedRadio.value : 'other';
      const note = bulkFaNote ? bulkFaNote.value.trim() : '';
      const count = selectedIds.size;

      for (const id of selectedIds) {
        incidentState.transitionIncident(id, 'false_alarm', { reason, note });
      }

      selectedIds.clear();
      if (bulkFaNote) bulkFaNote.value = '';
      modal.closeModal('inc-bulk-fa-dialog');

      toast.showToast({
        level: 'success',
        title: 'Bulk false alarms closed',
        body: `Marked ${count} incident(s) as false alarm (${reason}).`
      });
      renderPage();
    });
  }

  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', exportFilteredToCsv);
  }

  // Check URL query parameters (?q=..., ?status=..., ?level=..., ?type=..., ?site=..., ?camera=..., ?window=..., ?view=loading)
  const params = urls.currentParams();
  if (params.view === 'loading') {
    isLoadingView = true;
  }
  if (params.q) {
    if (nlInput) nlInput.value = params.q;
    parseNaturalLanguageQuery(params.q);
  }
  if (params.status && statusSelect) statusSelect.value = params.status;
  if (params.level && levelSelect) levelSelect.value = params.level;
  if (params.type && eventSelect) eventSelect.value = params.type;
  if (params.site && siteSelect) siteSelect.value = params.site;
  if (params.camera && cameraSelect) cameraSelect.value = params.camera;
  if (params.window && dateSelect) dateSelect.value = params.window;

  renderPage();
  store.subscribe(() => renderPage());
});
