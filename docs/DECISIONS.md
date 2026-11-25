# Decisions

Where the specification, the animation guide and the Phase 1 mockup disagreed or left a gap, this is what we chose and why.

## Phase 1.5 fix round

**D-01 · Rebuilt rather than patched.** The Phase 1 mockup used class names that no stylesheet defined (threat badges rendered without colour), hid whole pages for some roles, used a different colour scheme on the landing page and carried long explanatory copy on every screen. Fixing it piece by piece would have touched every file anyway, so pages, styles and scripts were rewritten on the same data and the same URLs. The mock dataset, the scene renderer and the page list were kept.

**D-02 · `frontend/` and `backend/`.** All Phase 1 files live in `frontend/`. `backend/` is reserved for Phase 2. The repository root `index.html` redirects to `frontend/index.html` so GitHub Pages keeps working.

**D-03 · Six stylesheets.** `tokens` (the only file with colour literals), `base`, `components`, `layout`, `pages`, `motion`. Bootstrap 5.3 is used for the grid and utilities and customised only through CSS variables (Spec 12.2).

**D-04 · Minimal copy.** Every page keeps the spec's required text (Table 133 UX copy, labels, error messages) and drops marketing or explanatory paragraphs. Rule of thumb: a heading, one short line if needed, then the controls.

**D-05 · Landing page uses the Night Scan hero gradient.** The old landing page used a navy-and-blue palette not in the spec. The hero now uses the Hero gradient with white text and `btn-pc-on` buttons, like the dashboard welcome banner.

**D-06 · Page permission attribute.** Pages declare their permission with `body[data-page-perm]`. `data-perm` is only for elements inside the page. (The old mockup put `data-perm` on `<body>`, so a role without it got a blank page.)

**D-07 · Spec-shaped real-time stream.** `mock/realtime.js` sends the four messages from Spec 12.11 (`alert.new`, `incident.updated`, `evidence.ready`, `camera.status`) plus two demo extensions, `agent.status` and `incident.escalated`. Messages reach every open tab through a `BroadcastChannel`; the store syncs across tabs the same way.

**D-08 · Store with slice subscriptions.** `core/store.js` keeps the demo data in `localStorage` and pages subscribe to the slices they render (`store.subscribe('incidents', fn)`), so later phases can animate only inserted elements.

**D-09 · Demo clock.** `core/clock.js` starts the demo at Friday 4 December 2026, 21:44:00 PKT and then runs in real time, so INC-0042 counts down to its first escalation at 21:45:07 (BR-16, 3 minutes). Fast timers (Demo menu or `?fast=1`) use 10-second escalations, a 15-second "Still watching?" and a 30-second pairing code.

**D-10 · The demo robbery uses the Counter webcam.** BR-14 joins alerts for the same camera and type within 5 minutes. INC-0042 is a robbery on the Cash counter at 21:42, so a demo robbery on that camera would join INC-0042 instead of opening a new incident. `perceptraDemo.trigger('critical_robbery')` therefore raises it on the Counter webcam. Triggering the same event twice within 60 seconds is suppressed and the Demo menu says so.

**D-11 · Low alerts show an in-app toast.** BR-15 limits low alerts to "the dashboard"; we read in-app toasts as part of the dashboard. Low alerts never make a sound, never send a browser notification and never send email.

**D-12 · Schedules are hourly.** The schedule editor paints whole hours (7 × 24). The Saddar sample schedule is therefore 22:00–10:00 ("Armed until 10:00") instead of 22:30–10:30. Half-hour precision can be added in Phase 2 without changing the data shape (`grid` of booleans).

**D-13 · Hikvision stream path.** Spec FR-ST-08 writes `/Streams/Channels/102`; real Hikvision recorders use `/Streaming/Channels/102`, which is what the preset builds.

**D-14 · Staff identity on ops pages.** Platform pages always act as the platform administrator (Usman Tariq), separate from the customer role switcher, so the page index never lands on a 403. The Demo menu on ops pages can switch to "Customer owner (no access)" to show the 403 state.

**D-15 · Trial ending keeps the Business plan.** The "Trial ending" demo state keeps Al-Noor's data and plan and only changes the subscription status, so the banner can be reviewed without emptying the dashboard.

**D-16 · Component hooks.** Components and pages expose small `set…Hooks()` functions (for example `setDetailHooks`) so motion can be added in later phases without rewriting page logic.

## Motion phases

Decisions taken while applying `docs/ANIMATION_GUIDE.md` are recorded in `docs/PROGRESS.md` (per phase) and summarised in `docs/MOTION_INVENTORY.md`.
