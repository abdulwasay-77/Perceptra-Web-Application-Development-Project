/**
 * Perceptra Phase 1 — Platform Operations Page (F-24, FR-AD-01, FR-AD-05..06)
 * Displays cluster KPIs, alerts/hour Chart.js view + data table,
 * customer organisations table, failed jobs & notifications retry queue,
 * and the Django Admin integration placeholder card.
 */

import { boot } from '../../app.js';
import {
  renderNightScanChart,
  renderAccessibleChartTable,
  BRAND_CATEGORICAL_PALETTE
} from '../../components/charts.js';
import {
  escapeHtml,
  bindLightDialog,
  bindChartTableToggle
} from './_common.js';

const ALERTS_PER_HOUR = [
  { hour: '00:00', alerts: 38, escalations: 9 },
  { hour: '02:00', alerts: 49, escalations: 13 },
  { hour: '04:00', alerts: 42, escalations: 11 },
  { hour: '06:00', alerts: 21, escalations: 4 },
  { hour: '08:00', alerts: 18, escalations: 3 },
  { hour: '10:00', alerts: 24, escalations: 6 },
  { hour: '12:00', alerts: 29, escalations: 7 },
  { hour: '14:00', alerts: 31, escalations: 8 },
  { hour: '16:00', alerts: 35, escalations: 9 },
  { hour: '18:00', alerts: 44, escalations: 12 },
  { hour: '20:00', alerts: 56, escalations: 16 },
  { hour: '22:00', alerts: 64, escalations: 19 }
];

const INITIAL_FAILED_JOBS = [
  {
    id: 'JOB-8821',
    queue: 'media-transcode',
    org: 'Al-Noor Mobile & Electronics',
    detail: 'FFmpeg clip packaging timed out on Saddar Back Alley (retrying worker-02)',
    attempts: '2 / 3',
    failedAt: '6 min ago',
    status: 'failed'
  },
  {
    id: 'JOB-8819',
    queue: 'snapshot-sync',
    org: 'Khyber Pharmacy Chain',
    detail: 'Object storage put timeout for Peshawar Warehouse Bay 3 keyframe',
    attempts: '1 / 3',
    failedAt: '19 min ago',
    status: 'failed'
  },
  {
    id: 'JOB-8814',
    queue: 'rule-eval',
    org: 'Mehran Supermart',
    detail: 'Temporary Redis socket reset while updating zone polygons',
    attempts: '1 / 3',
    failedAt: '42 min ago',
    status: 'failed'
  }
];

const INITIAL_FAILED_NOTIFICATIONS = [
  {
    id: 'NTF-410',
    channel: 'Email (SMTP)',
    recipient: 'owner@chenab.example',
    subject: 'Nightly Summary Digest · Chenab Jewellers',
    error: '421 4.7.0 Deferred — upstream MX greylisting',
    failedAt: '11 min ago',
    status: 'failed'
  },
  {
    id: 'NTF-408',
    channel: 'Email (Alert)',
    recipient: 'security@khyber.example',
    subject: '[CRITICAL] Weapon gesture alert · Peshawar Main',
    error: 'TLS handshake timeout on backup relay',
    failedAt: '27 min ago',
    status: 'failed'
  }
];

boot(({ data, toast }) => {
  const orgs = data.PLATFORM_ORGS || [];
  let failedJobs = INITIAL_FAILED_JOBS.map((j) => ({ ...j }));
  let failedNotifications = INITIAL_FAILED_NOTIFICATIONS.map((n) => ({ ...n }));
  let searchQuery = '';
  let planFilter = 'all';

  const kpiOrgs = document.getElementById('kpi-orgs-count');
  const kpiOrgsMeta = document.getElementById('kpi-orgs-meta');
  const kpiAgents = document.getElementById('kpi-agents-count');
  const kpiAgentsMeta = document.getElementById('kpi-agents-meta');
  const kpiCameras = document.getElementById('kpi-cameras-count');
  const kpiCamerasMeta = document.getElementById('kpi-cameras-meta');
  const kpiAlerts = document.getElementById('kpi-alerts-count');
  const kpiAlertsMeta = document.getElementById('kpi-alerts-meta');

  const orgsBody = document.getElementById('ops-orgs-tbody');
  const orgSearchInput = document.getElementById('ops-org-search');
  const orgPlanSelect = document.getElementById('ops-org-plan');
  const failedJobsList = document.getElementById('ops-failed-jobs-list');
  const failedNotifList = document.getElementById('ops-failed-notif-list');
  const retryAllBtn = document.getElementById('ops-retry-all-btn');
  const healthBadge = document.getElementById('ops-health-badge');

  const orgDialog = document.getElementById('ops-org-dialog');
  const orgDialogTitle = document.getElementById('ops-org-dialog-title');
  const orgDialogBody = document.getElementById('ops-org-dialog-body');
  bindLightDialog(orgDialog);

  function renderKpis() {
    const activeCount = orgs.filter((o) => o.status === 'active').length;
    const trialCount = orgs.length - activeCount;
    const camsOnline = orgs.reduce((sum, o) => sum + (o.camerasOnline || 0), 0);
    const camsTotal = orgs.reduce((sum, o) => sum + (o.camerasTotal || 0), 0);
    const incidents30d = orgs.reduce((sum, o) => sum + (o.incidents30d || 0), 0);
    const totalSites = orgs.reduce((sum, o) => sum + (o.sites || 0), 0);

    if (kpiOrgs) kpiOrgs.textContent = String(orgs.length);
    if (kpiOrgsMeta) kpiOrgsMeta.textContent = `${activeCount} active · ${trialCount} trial`;
    if (kpiAgents) kpiAgents.textContent = `${totalSites} / ${totalSites}`;
    if (kpiAgentsMeta) kpiAgentsMeta.textContent = '1 degraded tunnel (Saddar)';
    if (kpiCameras) kpiCameras.textContent = `${camsOnline} / ${camsTotal}`;
    if (kpiCamerasMeta) kpiCamerasMeta.textContent = `${camsTotal - camsOnline} offline across sites`;
    if (kpiAlerts) kpiAlerts.textContent = '64 / hr';
    if (kpiAlertsMeta) kpiAlertsMeta.textContent = `${incidents30d} alerts logged in 30d`;
  }

  function renderAlertsChart() {
    const canvas = document.getElementById('ops-alerts-chart');
    if (canvas) {
      renderNightScanChart(canvas, {
        type: 'line',
        data: {
          labels: ALERTS_PER_HOUR.map((row) => row.hour),
          datasets: [
            {
              label: 'Total Alerts / hr',
              data: ALERTS_PER_HOUR.map((row) => row.alerts),
              borderColor: BRAND_CATEGORICAL_PALETTE[0],
              backgroundColor: 'rgba(79, 70, 229, 0.12)',
              borderWidth: 2.5,
              tension: 0.35,
              fill: true,
              pointRadius: 3
            },
            {
              label: 'AI Escalations / hr',
              data: ALERTS_PER_HOUR.map((row) => row.escalations),
              borderColor: BRAND_CATEGORICAL_PALETTE[2],
              backgroundColor: 'transparent',
              borderWidth: 2,
              borderDash: [4, 4],
              tension: 0.35,
              pointRadius: 3
            }
          ]
        },
        options: {
          plugins: {
            legend: { position: 'bottom' }
          },
          scales: {
            y: {
              beginAtZero: true,
              title: { display: true, text: 'Events per hour' }
            }
          }
        }
      });
    }

    renderAccessibleChartTable(
      'ops-alerts-table',
      ['Window (PKT)', 'Total Alerts / hr', 'AI Escalations / hr'],
      ALERTS_PER_HOUR.map((r) => [r.hour, String(r.alerts), String(r.escalations)])
    );

    bindChartTableToggle(
      document.getElementById('ops-alerts-table-toggle'),
      document.getElementById('ops-alerts-table-wrap')
    );
  }

  function renderOrgsTable() {
    if (!orgsBody) return;
    const query = searchQuery.trim().toLowerCase();
    const filtered = orgs.filter((org) => {
      const matchesPlan = planFilter === 'all' || org.plan.toLowerCase() === planFilter;
      const matchesSearch =
        !query ||
        org.name.toLowerCase().includes(query) ||
        org.city.toLowerCase().includes(query);
      return matchesPlan && matchesSearch;
    });

    if (filtered.length === 0) {
      orgsBody.innerHTML =
        '<tr><td colspan="8" class="text-center text-secondary py-4">No matching customer organisations.</td></tr>';
      return;
    }

    orgsBody.innerHTML = filtered
      .map((org) => {
        const statusClass = org.status === 'active' ? 'pc-pill--success' : 'pc-pill--info';
        const consentBadge = org.trainingOptIn
          ? '<span class="pc-pill pc-pill--success">Opted-in</span>'
          : '<span class="pc-pill pc-pill--neutral">Opt-out</span>';
        const camsHealth =
          org.camerasOnline < org.camerasTotal
            ? `<span class="text-warning fw-semibold">${org.camerasOnline}/${org.camerasTotal}</span>`
            : `<span class="text-success fw-semibold">${org.camerasOnline}/${org.camerasTotal}</span>`;
        return `
          <tr>
            <td>
              <div class="fw-semibold text-dark">${escapeHtml(org.name)}</div>
              <div class="small text-secondary">${escapeHtml(org.city)} · ${org.sites} site${org.sites === 1 ? '' : 's'}</div>
            </td>
            <td><span class="pc-pill pc-pill--neutral">${escapeHtml(org.plan)}</span></td>
            <td>${camsHealth} online</td>
            <td>${org.incidents30d}</td>
            <td>${org.aiCalls30d}</td>
            <td>${consentBadge}</td>
            <td><span class="pc-pill ${statusClass} text-capitalize">${escapeHtml(org.status)}</span></td>
            <td class="text-end">
              <button
                type="button"
                class="btn btn-sm btn-outline-secondary"
                data-inspect-org="${escapeHtml(org.id)}"
              >
                Inspect
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    orgsBody.querySelectorAll('[data-inspect-org]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const org = orgs.find((o) => o.id === btn.dataset.inspectOrg);
        if (!org || !orgDialog) return;
        if (orgDialogTitle) orgDialogTitle.textContent = org.name;
        if (orgDialogBody) {
          orgDialogBody.innerHTML = `
            <dl class="row mb-0 g-2 small">
              <dt class="col-5 text-secondary">Tenant ID</dt>
              <dd class="col-7 font-monospace mb-0">${escapeHtml(org.id)}</dd>
              <dt class="col-5 text-secondary">Primary City</dt>
              <dd class="col-7 mb-0">${escapeHtml(org.city)}</dd>
              <dt class="col-5 text-secondary">Plan Tier</dt>
              <dd class="col-7 mb-0">${escapeHtml(org.plan)} (${escapeHtml(org.status)})</dd>
              <dt class="col-5 text-secondary">Cameras Online</dt>
              <dd class="col-7 mb-0">${org.camerasOnline} of ${org.camerasTotal} cameras streaming</dd>
              <dt class="col-5 text-secondary">30-Day AI Calls</dt>
              <dd class="col-7 mb-0">${org.aiCalls30d} escalations (${org.incidents30d} incidents)</dd>
              <dt class="col-5 text-secondary">Training Opt-In</dt>
              <dd class="col-7 mb-0">${org.trainingOptIn ? 'Yes — anonymised clips allowed in Model Lab' : 'No — strict tenant isolation'}</dd>
            </dl>
            <div class="alert alert-light border mt-3 mb-0 small">
              <i class="bi bi-shield-lock me-1"></i>
              Direct tenant data impersonation requires a signed support ticket in Django Admin.
            </div>
          `;
        }
        orgDialog.showModal();
      });
    });
  }

  function updateHealthSummary() {
    const remainingJobs = failedJobs.filter((j) => j.status === 'failed').length;
    const remainingNotifs = failedNotifications.filter((n) => n.status === 'failed').length;
    const totalPending = remainingJobs + remainingNotifs;
    if (healthBadge) {
      healthBadge.className = `pc-pill ${totalPending > 0 ? 'pc-pill--warning' : 'pc-pill--success'}`;
      healthBadge.textContent =
        totalPending > 0 ? `${totalPending} requiring attention` : 'All queues healthy';
    }
    if (retryAllBtn) {
      retryAllBtn.disabled = totalPending === 0;
    }
  }

  function renderHealthQueues() {
    if (failedJobsList) {
      failedJobsList.innerHTML = failedJobs
        .map((job) => {
          const isRetried = job.status === 'queued';
          return `
            <div class="list-group-item d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 py-3">
              <div>
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <span class="font-monospace fw-semibold small">${escapeHtml(job.id)}</span>
                  <span class="pc-pill pc-pill--neutral">${escapeHtml(job.queue)}</span>
                  <span class="pc-pill ${isRetried ? 'pc-pill--success' : 'pc-pill--danger'}">
                    ${isRetried ? 'Re-queued' : `Failed (${escapeHtml(job.attempts)})`}
                  </span>
                </div>
                <div class="small fw-semibold text-dark">${escapeHtml(job.org)}</div>
                <div class="small text-secondary">${escapeHtml(job.detail)} · ${escapeHtml(job.failedAt)}</div>
              </div>
              <button
                type="button"
                class="btn btn-sm ${isRetried ? 'btn-outline-success' : 'btn-outline-primary'} flex-shrink-0"
                data-retry-job="${escapeHtml(job.id)}"
                ${isRetried ? 'disabled' : ''}
              >
                <i class="bi ${isRetried ? 'bi-check2' : 'bi-arrow-repeat'} me-1"></i>
                ${isRetried ? 'Queued' : 'Retry job'}
              </button>
            </div>
          `;
        })
        .join('');

      failedJobsList.querySelectorAll('[data-retry-job]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const job = failedJobs.find((j) => j.id === btn.dataset.retryJob);
          if (!job || job.status === 'queued') return;
          job.status = 'queued';
          renderHealthQueues();
          toast.showToast({ level: 'success', title: `${job.id} dispatched back to ${job.queue}.` });
        });
      });
    }

    if (failedNotifList) {
      failedNotifList.innerHTML = failedNotifications
        .map((item) => {
          const isRetried = item.status === 'queued';
          return `
            <div class="list-group-item d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 py-3">
              <div>
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <span class="font-monospace fw-semibold small">${escapeHtml(item.id)}</span>
                  <span class="pc-pill pc-pill--neutral">${escapeHtml(item.channel)}</span>
                  <span class="pc-pill ${isRetried ? 'pc-pill--success' : 'pc-pill--warning'}">
                    ${isRetried ? 'Retry sent' : 'Bounced / Deferred'}
                  </span>
                </div>
                <div class="small fw-semibold text-dark">${escapeHtml(item.subject)}</div>
                <div class="small text-secondary">${escapeHtml(item.recipient)} · ${escapeHtml(item.error)}</div>
              </div>
              <button
                type="button"
                class="btn btn-sm ${isRetried ? 'btn-outline-success' : 'btn-outline-primary'} flex-shrink-0"
                data-retry-notif="${escapeHtml(item.id)}"
                ${isRetried ? 'disabled' : ''}
              >
                <i class="bi ${isRetried ? 'bi-check2' : 'bi-send'} me-1"></i>
                ${isRetried ? 'Resent' : 'Retry delivery'}
              </button>
            </div>
          `;
        })
        .join('');

      failedNotifList.querySelectorAll('[data-retry-notif]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = failedNotifications.find((n) => n.id === btn.dataset.retryNotif);
          if (!item || item.status === 'queued') return;
          item.status = 'queued';
          renderHealthQueues();
          toast.showToast({ level: 'success', title: `Resent ${item.id} to ${item.recipient}.` });
        });
      });
    }

    updateHealthSummary();
  }

  orgSearchInput?.addEventListener('input', () => {
    searchQuery = orgSearchInput.value;
    renderOrgsTable();
  });

  orgPlanSelect?.addEventListener('change', () => {
    planFilter = orgPlanSelect.value;
    renderOrgsTable();
  });

  retryAllBtn?.addEventListener('click', () => {
    failedJobs.forEach((j) => {
      j.status = 'queued';
    });
    failedNotifications.forEach((n) => {
      n.status = 'queued';
    });
    renderHealthQueues();
    toast.showToast({
      level: 'success',
      title: 'All failed background jobs and email notifications queued for retry.'
    });
  });

  renderKpis();
  renderAlertsChart();
  renderOrgsTable();
  renderHealthQueues();
});
