/**
 * Perceptra Phase 1 — Billing, Quotas & Simulated Checkout Controller (F-20)
 * File: static/js/pages/settings-billing.js
 */

import { boot } from '../../app.js';
import { bindDialog, syncSettingsSubnav } from './_common.js';

boot(({ store, data, toast }) => {
  const mainEl = document.getElementById('main-content');
  const statusPill = document.getElementById('billing-status-pill');
  const scenarioAlert = document.getElementById('billing-scenario-alert');
  const scenarioTitle = document.getElementById('billing-scenario-title');
  const scenarioCopy = document.getElementById('billing-scenario-copy');
  const quickRenewBtn = document.getElementById('btn-billing-quick-renew');

  const planNameEl = document.getElementById('billing-plan-name');
  const planPriceEl = document.getElementById('billing-plan-price');
  const planMetaEl = document.getElementById('billing-plan-meta');
  const metersGrid = document.getElementById('billing-meters-grid');
  const plansGrid = document.getElementById('billing-plans-grid');
  const invoicesTbody = document.getElementById('billing-invoices-tbody');

  const checkoutDialog = document.getElementById('checkout-dialog');
  const checkoutForm = document.getElementById('checkout-form');
  const cancelCheckoutBtn = document.getElementById('btn-cancel-checkout');
  const checkoutTargetLabel = document.getElementById('checkout-target-plan-label');
  const checkoutPriceLabel = document.getElementById('checkout-target-price-label');
  const checkoutRefInput = document.getElementById('checkout-account-ref');

  const downgradeDialog = document.getElementById('downgrade-dialog');
  const downgradeForm = document.getElementById('downgrade-form');
  const cancelDowngradeBtn = document.getElementById('btn-cancel-downgrade');
  const downgradeCopy = document.getElementById('downgrade-copy');
  const downgradeCameraList = document.getElementById('downgrade-camera-list');
  const downgradeErr = document.getElementById('downgrade-err');

  const receiptDialog = document.getElementById('receipt-dialog');

  let pendingTargetPlan = null;
  let requiredDisableCount = 0;

  function openCheckoutForPlan(plan) {
    pendingTargetPlan = plan;
    if (checkoutTargetLabel) checkoutTargetLabel.textContent = plan.name;
    if (checkoutPriceLabel) checkoutPriceLabel.textContent = plan.priceDisplay;
    checkoutDialog?.showModal();
  }

  function handlePlanSelect(plan) {
    const state = store.getState();
    const org = state.organisation || {};
    if (plan.id === org.planId && state.scenarioState === 'normal') return;

    if (plan.id === 'enterprise') {
      toast.showToast({
        level: 'info',
        title: 'Enterprise Sales Request Logged',
        body: 'Perceptra enterprise specialist team in Karachi will contact you within 1 business day.'
      });
      return;
    }

    const activeCameras = (state.cameras || []).filter((c) => c.status !== 'offline');
    const maxCams = typeof plan.cameras === 'number' ? plan.cameras : 99;
    const excessCount = activeCameras.length - maxCams;

    if (excessCount > 0) {
      pendingTargetPlan = plan;
      requiredDisableCount = excessCount;
      if (downgradeCopy) {
        downgradeCopy.textContent = `You currently have ${activeCameras.length} active cameras, while ${plan.name} includes up to ${maxCams}. Select at least ${excessCount} camera${excessCount > 1 ? 's' : ''} to disable before downgrading.`;
      }
      if (downgradeCameraList) {
        downgradeCameraList.replaceChildren();
        activeCameras.forEach((cam) => {
          const lbl = document.createElement('label');
          lbl.className = 'p-2 px-3 rounded-3 border d-flex align-items-center justify-content-between gap-2 cursor-pointer';
          const left = document.createElement('div');
          left.className = 'd-flex align-items-center gap-2';
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.value = cam.id;
          cb.className = 'form-check-input mt-0';
          const nameSpan = document.createElement('span');
          nameSpan.className = 'fw-semibold pc-small';
          nameSpan.textContent = `${cam.name} (${cam.siteName})`;
          left.append(cb, nameSpan);

          const typeSpan = document.createElement('span');
          typeSpan.className = 'pc-badge pc-badge-neutral';
          typeSpan.textContent = cam.sourceType === 'browser_webcam' ? 'Webcam' : 'RTSP';
          lbl.append(left, typeSpan);
          downgradeCameraList.appendChild(lbl);
        });
      }
      if (downgradeErr) downgradeErr.hidden = true;
      downgradeDialog?.showModal();
      return;
    }

    openCheckoutForPlan(plan);
  }

  function renderMeters(state) {
    if (!metersGrid) return;
    metersGrid.replaceChildren();
    const org = state.organisation || {};
    const camerasTotal = (state.cameras || []).filter((c) => c.status !== 'offline').length;
    const webcamsCount = (state.cameras || []).filter((c) => c.sourceType === 'browser_webcam' && c.status !== 'offline').length;

    const meters = [
      { label: 'Branch Sites', used: state.sites?.length || org.sitesUsed || 0, limit: org.sitesLimit || 3 },
      { label: 'CCTV & IP Cameras', used: camerasTotal, limit: org.camerasLimit || 12 },
      { label: 'Browser Webcams', used: webcamsCount, limit: org.webcamsLimit || 2 },
      { label: 'Concurrent Live Streams', used: Math.min(camerasTotal, 2), limit: org.liveStreamsLimit || 4 },
      { label: 'AI Summaries (This Month)', used: org.aiSummariesUsed || 142, limit: org.aiSummariesLimit || 500 }
    ];

    meters.forEach((m) => {
      const col = document.createElement('div');
      col.className = 'col-12 col-md-6';
      const box = document.createElement('div');
      box.className = 'p-3 rounded-3 bg-light border h-100';

      const top = document.createElement('div');
      top.className = 'd-flex justify-content-between align-items-center mb-2';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'fw-semibold pc-small';
      nameSpan.textContent = m.label;

      const limitText = m.limit >= 9999 ? 'Unlimited' : String(m.limit);
      const countSpan = document.createElement('span');
      countSpan.className = 'pc-tabular fw-bold pc-small';
      countSpan.textContent = `${m.used} / ${limitText}`;
      top.append(nameSpan, countSpan);

      const pct = m.limit >= 9999 ? 15 : Math.min(100, Math.round((m.used / Math.max(1, m.limit)) * 100));
      const track = document.createElement('div');
      track.className = 'pc-progress';
      const bar = document.createElement('div');
      bar.className = `pc-progress-bar ${pct >= 90 ? 'bg-danger' : pct >= 75 ? 'bg-warning' : ''}`.trim();
      bar.style.width = `${pct}%`;
      bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-valuenow', String(pct));
      bar.setAttribute('aria-valuemin', '0');
      bar.setAttribute('aria-valuemax', '100');
      bar.setAttribute('aria-label', `${m.label} usage`);
      track.appendChild(bar);

      box.append(top, track);
      col.appendChild(box);
      metersGrid.appendChild(col);
    });
  }

  function renderPlans(state) {
    if (!plansGrid) return;
    plansGrid.replaceChildren();
    const org = state.organisation || {};
    const plans = data.PLANS || [];

    plans.forEach((plan) => {
      const isCurrent = org.planId === plan.id && state.scenarioState !== 'expired';
      const col = document.createElement('div');
      col.className = 'col-12 col-md-6 col-xl-3';

      const card = document.createElement('div');
      card.className = `pc-card h-100 d-flex flex-column justify-content-between ${plan.recommended ? 'border-primary' : ''}`.trim();

      const body = document.createElement('div');
      const hdr = document.createElement('div');
      hdr.className = 'd-flex align-items-center justify-content-between gap-2 mb-2';
      const title = document.createElement('h3');
      title.className = 'h5 mb-0';
      title.textContent = plan.name;
      const badge = document.createElement('span');
      badge.className = `pc-badge ${isCurrent ? 'pc-threat-low' : 'pc-badge-neutral'}`;
      badge.textContent = isCurrent ? 'Current Plan' : plan.badge;
      hdr.append(title, badge);

      const price = document.createElement('div');
      price.className = 'fs-4 fw-bold pc-tabular mb-3';
      price.textContent = plan.priceDisplay;

      const list = document.createElement('ul');
      list.className = 'list-unstyled pc-small pc-text-secondary d-grid gap-1 mb-4';
      [
        `Sites: ${plan.sites}`,
        `Cameras: ${plan.cameras} · Webcams: ${plan.browserWebcams}`,
        `Live streams: ${plan.liveStreams}`,
        `Clip retention: ${plan.retentionDays} days`,
        `AI summaries: ${plan.aiSummariesPerMonth}`
      ].forEach((txt) => {
        const li = document.createElement('li');
        li.textContent = `• ${txt}`;
        list.appendChild(li);
      });

      body.append(hdr, price, list);

      const btn = document.createElement('button');
      btn.type = 'button';
      if (isCurrent) {
        btn.className = 'btn-pc-tint w-100 justify-content-center';
        btn.disabled = true;
        btn.textContent = 'Active Plan';
      } else {
        btn.className = plan.recommended ? 'btn-pc w-100 justify-content-center' : 'btn-pc-tint w-100 justify-content-center';
        btn.textContent = plan.id === 'enterprise' ? 'Contact Sales' : `Switch to ${plan.name}`;
        btn.addEventListener('click', () => handlePlanSelect(plan));
      }

      card.append(body, btn);
      col.appendChild(card);
      plansGrid.appendChild(col);
    });
  }

  function renderInvoices(state) {
    if (!invoicesTbody) return;
    invoicesTbody.replaceChildren();
    const payments = state.payments || [];

    payments.forEach((inv) => {
      const tr = document.createElement('tr');

      const tdId = document.createElement('td');
      tdId.setAttribute('data-label', 'Invoice');
      tdId.className = 'pc-tabular fw-semibold';
      tdId.textContent = inv.id;

      const tdDate = document.createElement('td');
      tdDate.setAttribute('data-label', 'Date');
      tdDate.className = 'pc-tabular pc-small';
      tdDate.textContent = inv.date;

      const tdPlan = document.createElement('td');
      tdPlan.setAttribute('data-label', 'Plan / Description');
      tdPlan.textContent = inv.plan;

      const tdAmount = document.createElement('td');
      tdAmount.setAttribute('data-label', 'Amount');
      tdAmount.className = 'pc-tabular fw-bold';
      tdAmount.textContent = inv.amountPkr;

      const tdMethod = document.createElement('td');
      tdMethod.setAttribute('data-label', 'Payment Method');
      tdMethod.className = 'pc-small pc-text-secondary';
      tdMethod.textContent = inv.method;

      const tdStatus = document.createElement('td');
      tdStatus.setAttribute('data-label', 'Status');
      const sBadge = document.createElement('span');
      sBadge.className = 'pc-badge pc-threat-low';
      sBadge.textContent = 'Paid';
      tdStatus.appendChild(sBadge);

      const tdAction = document.createElement('td');
      tdAction.setAttribute('data-label', 'Receipt');
      tdAction.className = 'text-end';
      const recBtn = document.createElement('button');
      recBtn.type = 'button';
      recBtn.className = 'btn-pc-tint btn-sm';
      recBtn.textContent = 'View Receipt';
      recBtn.addEventListener('click', () => {
        document.getElementById('rec-id').textContent = inv.id;
        document.getElementById('rec-date').textContent = inv.date;
        document.getElementById('rec-plan').textContent = inv.plan;
        document.getElementById('rec-amount').textContent = inv.amountPkr;
        document.getElementById('rec-method').textContent = inv.method;
        document.getElementById('rec-org').textContent = store.getState().organisation?.name || 'Organisation';
        receiptDialog?.showModal();
      });
      tdAction.appendChild(recBtn);

      tr.append(tdId, tdDate, tdPlan, tdAmount, tdMethod, tdStatus, tdAction);
      invoicesTbody.appendChild(tr);
    });
  }

  function renderBilling() {
    syncSettingsSubnav('billing');
    if (mainEl?.dataset?.showing403 === 'true') return;

    const state = store.getState();
    const org = state.organisation || {};
    const activePlan = (data.PLANS || []).find((p) => p.id === org.planId) || data.PLANS[2];

    if (planNameEl) planNameEl.textContent = org.planName || activePlan.name;
    if (planPriceEl) planPriceEl.textContent = activePlan.priceDisplay;
    if (planMetaEl) {
      planMetaEl.textContent = `Clip retention: ${org.retentionDays || 30} days · Up to ${org.sitesLimit} sites & ${org.camerasLimit} cameras.`;
    }
    if (statusPill) {
      const isExpired = state.scenarioState === 'expired';
      statusPill.className = `pc-badge ${isExpired ? 'pc-threat-critical' : 'pc-threat-low'}`;
      statusPill.textContent = isExpired ? `${org.planName} Plan · Expired` : `${org.planName} Plan · Active`;
    }

    if (scenarioAlert) {
      if (state.scenarioState === 'expired' || state.scenarioState === 'trial_ending' || state.scenarioState === 'limit_reached') {
        scenarioAlert.hidden = false;
        if (scenarioTitle) {
          scenarioTitle.textContent =
            state.scenarioState === 'expired'
              ? 'Subscription expired'
              : state.scenarioState === 'trial_ending'
                ? '14-day free trial ending in 2 days'
                : 'Plan camera quota reached';
        }
        if (scenarioCopy) {
          scenarioCopy.textContent =
            state.scenarioState === 'expired'
              ? data.UX_COPY.subscriptionExpired
              : 'Select an active plan below using simulated PayFast/JazzCash/Easypaisa checkout to restore full quotas.';
        }
      } else {
        scenarioAlert.hidden = true;
      }
    }

    renderMeters(state);
    renderPlans(state);
    renderInvoices(state);
  }

  if (checkoutDialog) {
    bindDialog(checkoutDialog);
    cancelCheckoutBtn?.addEventListener('click', () => checkoutDialog.close('cancel'));
    checkoutForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!pendingTargetPlan) return;
      const chosenMethod = document.querySelector('input[name="payMethod"]:checked')?.value || 'PayFast Pakistan';
      const refSuffix = (checkoutRefInput?.value.trim() || '4821').slice(-4);
      const methodSummary = chosenMethod.includes('••••') ? chosenMethod : `${chosenMethod} •••• ${refSuffix}`;

      store.changeOrganisationPlan(pendingTargetPlan, { paymentMethod: methodSummary });
      checkoutDialog.close('confirm');
      toast.showToast({
        level: 'success',
        title: `Switched to ${pendingTargetPlan.name} Plan`,
        body: 'Simulated checkout approved — quotas updated immediately.'
      });
    });
  }

  if (downgradeDialog) {
    bindDialog(downgradeDialog);
    cancelDowngradeBtn?.addEventListener('click', () => downgradeDialog.close('cancel'));
    downgradeForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const checkedIds = Array.from(
        downgradeCameraList?.querySelectorAll('input[type="checkbox"]:checked') || []
      ).map((cb) => cb.value);

      if (checkedIds.length < requiredDisableCount) {
        if (downgradeErr) {
          downgradeErr.textContent = `Please select at least ${requiredDisableCount} camera${requiredDisableCount > 1 ? 's' : ''} to disable.`;
          downgradeErr.hidden = false;
        }
        return;
      }

      store.changeOrganisationPlan(pendingTargetPlan, {
        disabledCameraIds: checkedIds,
        paymentMethod: 'Plan Adjustment'
      });
      downgradeDialog.close('confirm');
      toast.showToast({
        level: 'info',
        title: `Downgraded to ${pendingTargetPlan.name} Plan`,
        body: `${checkedIds.length} excess camera(s) paused cleanly.`
      });
    });
  }

  if (receiptDialog) bindDialog(receiptDialog);

  if (quickRenewBtn) {
    quickRenewBtn.addEventListener('click', () => {
      const biz = (data.PLANS || []).find((p) => p.id === 'business');
      if (biz) openCheckoutForPlan(biz);
    });
  }

  renderBilling();
  store.subscribe(renderBilling);
});
