/**
 * Perceptra Phase 1 — Public Landing Page Controller (F-21, Spec 12.4)
 * Drives the interactive Night Scan hero threat preview canvas,
 * overlay visibility switches on threat cards, and dynamic pricing teaser cards.
 */

import { boot } from '../../app.js';
import { drawSceneToCanvas, renderAllStaticScenes } from '../../components/scene.js';

const HERO_PRESETS = {
  cash_counter_robbery: {
    preset: 'cash_counter_robbery',
    levelText: 'CRITICAL · 81%',
    levelClass: 'badge text-bg-danger',
    camLabel: 'Saddar branch · Cash counter',
    ruleLabel: 'Rule R-ROB-2 · 21:42:07 PKT',
    caption: 'LIVE DETECTION · Cash counter · Pistol + hands-up detected'
  },
  entrance_weapon: {
    preset: 'entrance_weapon',
    levelText: 'CRITICAL · 76%',
    levelClass: 'badge text-bg-danger',
    camLabel: 'Saddar branch · Front entrance',
    ruleLabel: 'Rule R-WPN-1 · 19:04:51 PKT',
    caption: 'LIVE DETECTION · Front entrance · Firearm silhouette detected'
  },
  webcam: {
    preset: 'webcam',
    levelText: 'ARMED · READY',
    levelClass: 'badge text-bg-primary',
    camLabel: 'Reception counter · Browser webcam',
    ruleLabel: 'Rule R-ROB-1 · Local HTTPS tab',
    caption: 'WEBCAM MODE · Zero-install POS counter guard'
  }
};

boot(({ data, session, urls }) => {
  const heroCanvas = document.getElementById('ld-hero-canvas');
  const heroLevelBadge = document.getElementById('ld-hero-level-badge');
  const heroCamLabel = document.getElementById('ld-hero-cam-label');
  const heroRuleLabel = document.getElementById('ld-hero-rule-label');
  const heroTabs = Array.from(document.querySelectorAll('[data-hero-preset]'));
  const skelToggle = document.getElementById('ld-ov-skeletons');
  const boxToggle = document.getElementById('ld-ov-boxes');
  const zoneToggle = document.getElementById('ld-ov-zones');
  const examplesGrid = document.getElementById('ld-examples-grid');
  const pricingGrid = document.getElementById('ld-pricing-grid');

  let activePresetKey = 'cash_counter_robbery';
  let phase = 0;
  let rafId = null;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function renderHeroFrame() {
    if (!heroCanvas) return;
    const cfg = HERO_PRESETS[activePresetKey] || HERO_PRESETS.cash_counter_robbery;
    drawSceneToCanvas(heroCanvas, {
      preset: cfg.preset,
      caption: cfg.caption,
      showCaption: true,
      showSkeletons: true,
      showBoxes: true,
      showZones: true,
      phase
    });
  }

  function applyHeroPreset(key) {
    activePresetKey = key;
    const cfg = HERO_PRESETS[key] || HERO_PRESETS.cash_counter_robbery;
    if (heroLevelBadge) {
      heroLevelBadge.textContent = cfg.levelText;
      heroLevelBadge.className = cfg.levelClass;
    }
    if (heroCamLabel) heroCamLabel.textContent = cfg.camLabel;
    if (heroRuleLabel) heroRuleLabel.textContent = cfg.ruleLabel;

    heroTabs.forEach((btn) => {
      const selected = btn.getAttribute('data-hero-preset') === key;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });

    renderHeroFrame();
  }

  heroTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-hero-preset');
      if (key) applyHeroPreset(key);
    });
  });

  if (!reducedMotion && heroCanvas) {
    let lastTs = 0;
    const tick = (ts) => {
      if (ts - lastTs >= 90) {
        phase = (phase + 0.08) % (Math.PI * 2);
        renderHeroFrame();
        lastTs = ts;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('pagehide', () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    });
  }

  function redrawExampleCards() {
    if (!examplesGrid) return;
    const showSkeletons = skelToggle ? skelToggle.checked : true;
    const showBoxes = boxToggle ? boxToggle.checked : true;
    const showZones = zoneToggle ? zoneToggle.checked : true;
    examplesGrid.querySelectorAll('canvas[data-scene-preset]').forEach((cv) => {
      drawSceneToCanvas(cv, {
        preset: cv.dataset.scenePreset || 'cash_counter_robbery',
        caption: cv.dataset.sceneCaption || '',
        showCaption: true,
        showSkeletons,
        showBoxes,
        showZones,
        phase: 0.4
      });
    });
  }

  [skelToggle, boxToggle, zoneToggle].forEach((input) => {
    if (input) input.addEventListener('change', redrawExampleCards);
  });

  function renderPricingTeaser() {
    if (!pricingGrid || !Array.isArray(data.PLANS)) return;
    const isOwnerLoggedIn = Boolean(session.getSession() && session.currentRole() === 'owner');
    pricingGrid.innerHTML = data.PLANS.map((plan) => {
      const featuredCls = plan.recommended ? 'pc-pricing-card pc-pricing-card-featured' : 'pc-pricing-card';
      const ctaHref = isOwnerLoggedIn
        ? urls.url('settings:billing')
        : plan.id === 'enterprise'
          ? urls.url('public:pricing', {}, { hash: 'enterprise' })
          : urls.url('accounts:signup', { plan: plan.id });
      const ctaLabel = isOwnerLoggedIn
        ? 'Manage plan in Billing'
        : plan.id === 'enterprise'
          ? 'View enterprise details'
          : `Start with ${plan.name}`;
      return `
        <div class="col-md-6 col-xl-3">
          <div class="${featuredCls}">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <h3 class="h5 fw-bold mb-0">${plan.name}</h3>
              <span class="badge ${plan.recommended ? 'text-bg-primary' : 'text-bg-light text-dark border'}">${plan.badge}</span>
            </div>
            <div class="pc-pricing-price mb-3">${plan.priceDisplay}</div>
            <ul class="list-unstyled small text-secondary d-grid gap-1 mb-4">
              <li><i class="bi bi-building me-2 text-primary" aria-hidden="true"></i>${plan.sites} ${plan.sites === 1 ? 'site' : 'sites'}</li>
              <li><i class="bi bi-camera-video me-2 text-primary" aria-hidden="true"></i>Up to ${plan.cameras} cameras</li>
              <li><i class="bi bi-clock-history me-2 text-primary" aria-hidden="true"></i>${plan.retentionDays}-day clip retention</li>
              <li><i class="bi bi-stars me-2 text-primary" aria-hidden="true"></i>${plan.aiSummariesPerMonth} AI summaries / mo</li>
            </ul>
            <a href="${ctaHref}" class="btn ${plan.recommended ? 'btn-primary' : 'btn-outline-primary'} mt-auto w-100">${ctaLabel}</a>
          </div>
        </div>
      `;
    }).join('');
  }

  applyHeroPreset('cash_counter_robbery');
  renderAllStaticScenes(examplesGrid || document);
  redrawExampleCards();
  renderPricingTeaser();
});
