/**
 * Perceptra Phase 1 — Public Pricing Page Controller (F-21, Spec FR-BL-01)
 * Renders the 4 plan cards and full feature comparison matrix dynamically from data.PLANS.
 */

import { boot } from '../../app.js';

const PLAN_NOTES = {
  trial: 'Evaluate threat detection and alert latency on up to 2 cameras or 1 webcam.',
  starter: 'Built for single-storefront electronics, pharmacies, and minimarts.',
  business: 'Multi-branch monitoring, live 4-way grid, and 500 monthly AI summaries.',
  enterprise: 'Custom SLA, dedicated model tuning, 90-day archive, and 50+ cameras.'
};

boot(({ data, resolveRootPath }) => {
  const grid = document.getElementById('pr-plans-grid');
  const compareBody = document.getElementById('pr-compare-body');
  const plans = Array.isArray(data.PLANS) ? data.PLANS : [];

  if (grid && plans.length) {
    const signupBase = resolveRootPath('templates/accounts/signup.html');
    const billingHref = resolveRootPath('templates/settings/billing.html');

    grid.innerHTML = plans.map((plan) => {
      const cardCls = plan.recommended ? 'pc-pricing-card pc-pricing-card-featured' : 'pc-pricing-card';
      const ctaHref = plan.id === 'enterprise'
        ? `${billingHref}?tier=enterprise`
        : `${signupBase}?plan=${encodeURIComponent(plan.id)}`;
      const ctaLabel = plan.id === 'trial'
        ? 'Start 14-day free trial'
        : plan.id === 'enterprise'
          ? 'Simulate Enterprise inquiry'
          : `Choose ${plan.name}`;

      return `
        <div class="col-md-6 col-xl-3">
          <article class="${cardCls}">
            <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
              <h3 class="h5 fw-bold mb-0">${plan.name}</h3>
              <span class="badge ${plan.recommended ? 'text-bg-primary' : 'text-bg-light text-dark border'}">${plan.badge}</span>
            </div>
            <div class="pc-pricing-price mb-2">${plan.priceDisplay}</div>
            <p class="small text-secondary mb-3">${PLAN_NOTES[plan.id] || ''}</p>
            <ul class="list-unstyled small d-grid gap-2 mb-4">
              <li><i class="bi bi-check-circle-fill text-success me-2" aria-hidden="true"></i><strong>${plan.sites}</strong> ${plan.sites === 1 ? 'branch site' : 'branch sites'}</li>
              <li><i class="bi bi-check-circle-fill text-success me-2" aria-hidden="true"></i>Up to <strong>${plan.cameras}</strong> CCTV cameras</li>
              <li><i class="bi bi-check-circle-fill text-success me-2" aria-hidden="true"></i><strong>${plan.liveStreams}</strong> simultaneous live streams</li>
              <li><i class="bi bi-check-circle-fill text-success me-2" aria-hidden="true"></i><strong>${plan.browserWebcams}</strong> browser webcam feeds</li>
              <li><i class="bi bi-check-circle-fill text-success me-2" aria-hidden="true"></i><strong>${plan.retentionDays}-day</strong> clip retention</li>
              <li><i class="bi bi-check-circle-fill text-success me-2" aria-hidden="true"></i><strong>${plan.aiSummariesPerMonth}</strong> AI summaries / month</li>
            </ul>
            <a href="${ctaHref}" class="btn ${plan.recommended ? 'btn-primary' : 'btn-outline-primary'} mt-auto w-100 d-inline-flex align-items-center justify-content-center" style="min-height: 44px;">
              ${ctaLabel}
            </a>
          </article>
        </div>
      `;
    }).join('');
  }

  if (compareBody && plans.length) {
    const byId = Object.fromEntries(plans.map((p) => [p.id, p]));
    const rows = [
      { label: 'Monthly price', get: (p) => p.priceDisplay },
      { label: 'Sites / branches', get: (p) => String(p.sites) },
      { label: 'Max RTSP / CCTV cameras', get: (p) => String(p.cameras) },
      { label: 'Concurrent live streams', get: (p) => String(p.liveStreams) },
      { label: 'Browser webcams', get: (p) => String(p.browserWebcams) },
      { label: 'Evidence clip retention', get: (p) => `${p.retentionDays} days (+ Legal Hold)` },
      { label: 'Monthly AI incident summaries', get: (p) => String(p.aiSummariesPerMonth) },
      { label: 'SHA-256 chain of custody & share links', get: () => 'Included' },
      { label: 'Edge local processing', get: () => '100% local video (only 10s alert clips uploaded)' }
    ];

    const cols = ['trial', 'starter', 'business', 'enterprise'];
    compareBody.innerHTML = rows.map((row) => `
      <tr>
        <th scope="row" class="fw-semibold">${row.label}</th>
        ${cols.map((cid) => {
          const p = byId[cid] || {};
          return `<td data-label="${p.name || cid}">${row.get(p)}</td>`;
        }).join('')}
      </tr>
    `).join('');
  }
});
