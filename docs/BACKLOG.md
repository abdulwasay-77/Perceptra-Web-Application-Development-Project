# Perceptra — Phase 1 Backlog (Milestones M0–M9)

This document tracks all **31 tasks (`F-00` to `F-30`)** across **10 milestones (`M0` to `M9`)** for the Phase 1 Frontend Mockup, including labels, size estimates (`S` ≈ 0.5d, `M` ≈ 1d, `L` ≈ 2d), specification references, and acceptance criteria.

## Labels Catalogue
- `phase-1` · `design-system` · `layout` · `page` · `component` · `accessibility` · `responsive` · `docs` · `good first issue` · `help wanted` · `bug`

---

## Milestone M0: Setup

| Task | Status | Size | Labels | Deliverable & Acceptance Criteria |
|---|---|---|---|---|
| **F-00** | Done | S | `phase-1`, `docs` | Repo structure, `README.md` with run steps, `CONTRIBUTING.md`, `.editorconfig`, `.gitignore`, `.github/` templates, `docs/*`, `BACKLOG.md`. `python -m http.server 8000` serves `index.html`. |
| **F-01** | Pending | S | `phase-1`, `design-system` | Vendor files (`Bootstrap 5.3.x`, `Bootstrap Icons 1.11.x`, `Chart.js 4.x`) and fonts (`Inter`, `Space Grotesk` `.woff2`) self-hosted in `static/vendor/` and `static/fonts/`; `VERSIONS.md`; SIL Open Font Licences. |

## Milestone M1: Design System ("Night Scan")

| Task | Status | Size | Labels | Deliverable & Acceptance Criteria |
|---|---|---|---|---|
| **F-02** | Pending | M | `phase-1`, `design-system`, `accessibility` | `static/css/perceptra.css`: Night Scan CSS variables, Bootstrap 5.3 mapping, base typography (`Inter` + `Space Grotesk`, `tabular-nums`), all 5 button kinds (`.btn-pc`, `.btn-pc-tint`, `.btn-pc-confirm`, `.btn-pc-danger`, `.btn-pc-on`) with normal/hover/pressed/focus/disabled states, threat & status badges, cards, tables, forms, tabs, modals, toasts, skeleton loaders, `#A5B4FC` focus styles, `prefers-reduced-motion`. (Spec 12.2, 12.13) |
| **F-03** | Pending | S | `phase-1`, `design-system`, `page` | `templates/styleguide.html`: living style guide displaying every colour token swatch, typography scale, static + interactive button states, threat/status/device badges, cards, tables, forms with validation states, alerts, toasts, modals, tabs, empty state, and loading skeletons at 1280 px and 360 px. |

## Milestone M2: Layout & Core Infrastructure

| Task | Status | Size | Labels | Deliverable & Acceptance Criteria |
|---|---|---|---|---|
| **F-04** | Pending | M | `phase-1`, `layout`, `responsive` | `static/js/core/include.js`, `app`, `ops`, `public`, and `bare` page skeletons, shared partials (`sidebar.html` with branch switcher & plan card, `ops_sidebar.html`, `topbar.html` with AI search, Armed chip, bell dropdown & avatar menu, `bottom_nav.html` for phones, `public_nav.html`, `public_footer.html`, `bare_header.html`), active nav highlighting, skip-to-content link. (Spec 12.9, 12.13) |
| **F-05** | Pending | M | `phase-1`, `component` | `static/js/mock/data.js` (complete Al-Noor Mobile & Electronics dataset from Spec Appendix B & C), `store.js` (`localStorage` wrapper with `try/catch` + Reset demo), `render.js` (`<template>` cloner & `data-field` binder), `format.js` (`Asia/Karachi` 24-hour times), `permissions.js` (Spec 11.4 Table 122 role matrix + 403 access-denied view), `incident-state.js` (Spec 6.6 transitions), `validate.js`, `modal.js`. |
| **F-06** | Pending | M | `phase-1`, `component`, `accessibility` | `static/js/mock/realtime.js` event simulator (Spec 12.11 JSON payloads), `partials/alert_bar.html` (all states + 3-min / 10s escalation countdown), `toast.js`, `notify.js` (Web Audio API tones + Browser Notifications), `partials/dev_toolbar.html` (role switcher, event triggers, state presets, sound/fast-timer toggles, Reset demo), and root `index.html` reviewer hub. |

## Milestone M3: Dashboard & Cameras

| Task | Status | Size | Labels | Deliverable & Acceptance Criteria |
|---|---|---|---|---|
| **F-07** | Pending | L | `phase-1`, `page`, `responsive` | `templates/monitoring/dashboard.html` + `pages/dashboard.js`: Night Scan welcome banner ("Good evening, Hina", armed status, radar rings), 4 KPI tiles, live alert feed with scene thumbnails, dark camera grid preview, open incidents table with CSV export, sites card with Arm/Disarm, plus new-organisation onboarding checklist, trial banner, expired subscription banner, and Viewer role variant. (Spec 12.4, 12.5 Fig. 21, FR-LV-01..10) |
| **F-08** | Pending | M | `phase-1`, `component`, `page` | `static/js/components/scene.js` stick-figure/bounding-box/zone canvas & SVG renderer + `templates/monitoring/camera_wall.html` (dark surface, 2×2 / 3×3 selector, 30s snapshot refresh, red alerting border, webcam badge, offline "No signal" state). (Spec 12.5 Fig. 23, FR-LV-04) |
| **F-09** | Pending | M | `phase-1`, `component`, `page` | `templates/monitoring/live_view.html` (`components/live-canvas.js` at ~8 fps, Skeletons/Boxes/Zones toggles, 15-min "Still watching?" modal, concurrent stream limit state, recent camera alerts, viewer access-denied state) + `templates/monitoring/live_grid.html` (2×2 / 3×3 camera picker respecting plan stream limit). (Spec 12.5 Fig. 23, FR-LV-05..10) |
| **F-10** | Pending | S | `phase-1`, `component`, `page` | `templates/webcam/broadcast.html` + `components/webcam.js`: real `navigator.mediaDevices.getUserMedia` camera preview, front/rear camera selector, `requestVideoFrameCallback` FPS counter, Start/Stop, "Sending · 8 fps" status, 5-min hidden-tab auto-stop, HTTPS warning, permission-denied state, and webcam plan-limit state. (Spec 6.11, FR-ST-19..22) |

## Milestone M4: Incidents & Evidence

| Task | Status | Size | Labels | Deliverable & Acceptance Criteria |
|---|---|---|---|---|
| **F-11** | Pending | M | `phase-1`, `page`, `responsive` | `templates/incidents/incident_list.html`: filters (status, threat level, event type, site, camera, date range), natural-language AI search box turning queries into editable filter chips, desktop table / phone stacked cards, bulk select & close false alarms (Manager+), client-side CSV export. (Spec FR-IN-01, FR-IN-18, FR-RP-04, FR-RP-07) |
| **F-12** | Pending | L | `phase-1`, `page`, `component` | `templates/incidents/incident_detail.html` + `components/clip-player.js`: header badges, 10s canvas clip player (`21:42:02`–`21:42:12`) with red/amber event markers and keyboard controls, snapshot strip with SHA-256 prefixes, "What was detected" facts table, state-machine Action buttons (`incident-state.js`), False-alarm reason modal, notes, member assignment, AI summary generator with monthly allowance counter, live timeline, legal hold toggle (Owner). (Spec 12.5 Fig. 22, FR-IN-02..15) |
| **F-13** | Pending | M | `phase-1`, `page`, `component` | Share evidence modal (expiry 1–30 days, optional 4–6 digit PIN, recipient note, one-time link copy box, existing share links list with view counts and Revoke) + `templates/incidents/report.html` A4 `@media print` incident report template. (Spec FR-IN-08, FR-IN-12, FR-IN-16, Appendix C.4) |

## Milestone M5: Sites, Agents & Camera Setup

| Task | Status | Size | Labels | Deliverable & Acceptance Criteria |
|---|---|---|---|---|
| **F-14** | Pending | M | `phase-1`, `page` | `templates/sites/site_list.html`, `site_new.html` (unique name check, plan site-limit state), `site_detail.html` (agent health card refreshing every 15s, Generate pairing code modal `K7Q4-M2XD` with 15-min countdown, Download/Revoke agent, cameras table, Arm/Disarm now, escalation minutes, type-name delete confirmation). (Spec FR-ST-01..05, FR-ST-13) |
| **F-15** | Pending | M | `phase-1`, `component`, `accessibility` | `static/js/components/schedule-editor.js`: 7-day × 24-hour arming grid with drag-to-paint, overnight wrap display (`22:30` to `10:30`), half-hour "Fine" toggle, keyboard-accessible range list alternative, and "Next change" summary. (Spec FR-ST-13) |
| **F-16** | Pending | M | `phase-1`, `page` | `templates/sites/discovery.html` (ONVIF scan animation + discovered devices list with Add prefill) + `templates/sites/camera_new.html` (source cards: CCTV via agent vs Browser webcam; Hikvision/Dahua/Tapo/Generic presets with live RTSP URL preview; validation; camera & webcam limit states). (Spec FR-ST-06..08, FR-ST-19, FR-ST-21) |
| **F-17** | Pending | L | `phase-1`, `page`, `component` | `templates/sites/camera_detail.html`: Connection tab (encrypted password placeholder, Test connection -> loading -> snapshot success or auth/unreachable error), Zones tab (`components/zone-editor.js` polygon canvas, 5 zone kinds, self-intersection check, editable keyboard percentage table, desktop-only notice on phone), Detectors tab (8 detectors with mode & sensitivity sliders), Health tab (24-hour uptime bar & events). (Spec 12.5 Fig. 24, FR-ST-09..18) |

## Milestone M6: Analytics & Settings

| Task | Status | Size | Labels | Deliverable & Acceptance Criteria |
|---|---|---|---|---|
| **F-18** | Pending | M | `phase-1`, `page`, `component` | `templates/analytics/analytics.html` + `components/charts.js`: period selector (7/30/90d, custom), 5 Chart.js charts (event type, threat level, camera, hour of day, weekday) with accessible data tables and "Show data" toggles, false-alarm rate table, median ack/resolve times, camera uptime, client-side CSV export, monthly PDF toast, NL search box. (Spec FR-RP-01..08) |
| **F-19** | Pending | M | `phase-1`, `page` | `templates/settings/profile.html` (name, email, password change, TOTP 2FA QR + 6-digit confirm, org switcher, active sessions), `notifications.html` (alert email verification, channel toggles, min threat level, quiet hours, daily digest, Send test email toast, browser notification permission, sound toggle), `organisation.html` (Owner only: profile, training-data opt-in, delete org danger zone). (Spec FR-AC-11..14, FR-AL-08..09, FR-ML-11) |
| **F-20** | Pending | M | `phase-1`, `page` | `templates/settings/team.html` (members table, invite modal with role rules, role change, deactivate, last-owner protection, pending invites), `billing.html` (Owner only: current plan, 5 usage meters, change plan with downgrade camera check, simulated card/wallet checkout modal, invoice history), `audit.html` (Owner only: filterable table, hash-chain verified badge, CSV export). (Spec FR-AC-08..10, FR-BL-01..09, FR-AD-02..04) |

## Milestone M7: Public Website, Accounts & Public Links

| Task | Status | Size | Labels | Deliverable & Acceptance Criteria |
|---|---|---|---|---|
| **F-21** | Pending | M | `phase-1`, `page`, `public` | `templates/public/landing.html` (Hero "See danger the moment it starts.", 3-step how it works, threat examples, CCTV vs Webcam modes, privacy promise, pricing teaser, FAQ) + `templates/public/pricing.html` (4 plan cards from mock data, comparison table, FAQ, simulated checkout notice). (Spec 12.4, FR-BL-01) |
| **F-22** | Pending | M | `phase-1`, `page`, `public` | `templates/accounts/signup.html` (live password rule hints, existing email check for `hina@alnoor.example`), `verify_email.html` (`?state=verified|expired`), `login.html` (error, 5-attempt lockout, `?2fa=1` TOTP step), `password_reset_request.html`, `password_reset_sent.html`, `password_reset_confirm.html`, `password_reset_done.html`, `accept_invite.html`, `lockout.html`. (Spec FR-AC-01..06, FR-AC-08, FR-AC-13..14) |
| **F-23** | Pending | M | `phase-1`, `page`, `component` | `templates/public/share_portal.html` (`components/pin-gate.js` with PIN `4826`, 5-attempt lockout, incident facts, clip player, snapshots, report/clip download, SHA-256 table, expired/revoked states, 360 px mobile layout), `templates/public/verify.html` (`components/sha256-verify.js` real Web Crypto SHA-256 hasher + `static/img/demo/evidence-sample.jpg`), `templates/public/email_ack.html` (one-tap confirm/done/already-used/expired states). (Spec 12.5 Fig. 26, FR-AL-07, FR-IN-12..14) |

## Milestone M8: Platform Administration & Emails

| Task | Status | Size | Labels | Deliverable & Acceptance Criteria |
|---|---|---|---|---|
| **F-24** | Pending | M | `phase-1`, `page`, `ops` | Ops layout + `templates/ops/platform.html` (organisations, active agents, cameras online, alerts/hour Chart.js, failed jobs & notifications) + `templates/ops/ai_usage.html` (calls, tokens, PKR/USD cost per org & month, Gemini/Groq split) + Django admin placeholder card. (Spec FR-AD-01, FR-AD-05..06) |
| **F-25** | Pending | L | `phase-1`, `page`, `ops` | `templates/ops/model_lab.html` (Pose/Weapon/Action tabs, versions table, upload modal computing real SHA-256, model card viewer, Activate/Rollback confirmations, shadow comparison 97.9% agreement, −6/+2 alert delta, confusion matrix, F1 bars, disagreements list with Label links, per-camera shadow picker) + `templates/ops/labelling.html` (clip player, keyboard shortcuts `1`–`6`, consent badge, Export ZIP). (Spec 12.5 Fig. 25, FR-ML-01..10) |
| **F-26** | Pending | M | `phase-1`, `emails`, `page` | `templates/emails/{alert,clip_ready,verify_email,invite,daily_digest}.{html,txt}` (table-based inline-styled HTML emails + plain text) + `templates/errors/404.html` & `500.html`. (Spec 12.5 Fig. 26, 12.7) |

## Milestone M9: Quality Assurance & Handover

| Task | Status | Size | Labels | Deliverable & Acceptance Criteria |
|---|---|---|---|---|
| **F-27** | Pending | M | `phase-1`, `accessibility` | Full accessibility & keyboard walk-through across all 34 pages and extra templates (landmarks, labels, contrast, focus trapping, `aria-live`, reduced motion). |
| **F-28** | Pending | M | `phase-1`, `responsive` | Responsive pass at `360 px`, `768 px`, and `1280 px`; verify zero horizontal scroll and `>= 44 px` touch targets. |
| **F-29** | Pending | S | `phase-1`, `test` | Automated dead-link checker, HTML validation, zero console errors verification, sub-path compatibility check. |
| **F-30** | Pending | S | `phase-1`, `docs` | Final `README.md` with desktop & mobile screenshots, complete `docs/ROUTES.md` & `docs/PHASE2_CONVERSION.md`, GitHub Pages instructions, tag `v0.1.0-mockup`. |
