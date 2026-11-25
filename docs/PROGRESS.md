# Progress

## Phase 1.5 — Fix round (`fix/phase-1.5-rebuild` → `main`, tag `v0.2.0-frontend`)

**Why.** The Phase 1 mockup loaded without console errors, but it was broken where people look:

- Threat badges had no colour: templates used `pc-threat-*` while the stylesheet defined `pc-badge-*`. Status columns were cut off in tables.
- Pages declared their permission with `data-perm` on `<body>`, so the permission helper hid the whole page for roles without it (for example an Operator opening any site page saw a blank screen).
- Platform pages opened as the customer owner and always showed 403 from the page index.
- The landing page used a navy-and-blue scheme outside Night Scan.
- Most screens opened with long explanatory paragraphs.
- One 3,000-line stylesheet; no motion tokens; no way to animate only new items.

**What changed.**

- New structure: `frontend/` (templates, static), `backend/` (Phase 2), `tools/`, `docs/`. Root `index.html` forwards to the page index.
- Six stylesheets (`tokens`, `base`, `components`, `layout`, `pages`, `motion`); `tokens.css` is the only file with colour literals. Threat, status and device badges are attribute-driven (`data-level`, `data-status`, `data-state`) and always show icon + word + colour.
- Core modules: `clock` (demo time, PKT formatting), `urls` (single route table), `store` (slice subscriptions + cross-tab sync), `dom` (text-only `h()` builder), `ui` (badges), `permissions` (Spec 11.4 matrix), `actions` (state machine, audit), `dialog` (native `<dialog>`), `toast`, `notify`, `validate`.
- Layout shells for app, ops, public, auth and bare pages; one alert-bar controller with the escalation countdown (BR-16), green acknowledged state, 10-second critical sound and screen-reader announcements.
- Spec-shaped real-time simulator (`alert.new`, `incident.updated`, `evidence.ready`, `camera.status`), BR-14 joining and suppression, and `perceptraDemo.trigger(name)`.
- All 35 pages rebuilt with short copy, plus the printable report, 404/500, five emails, the style guide and the page index. Landing page now uses the Night Scan hero gradient.
- Phone layouts per Spec 12.9: night top bar, bottom menu with More sheet, red alert card with two buttons, incident actions as a sticky bottom bar, stacked tables.
- Tools: `check_inline_styles.py`, `check_colours.py`, `check_css_classes.py` (also validates Bootstrap Icons names) and `journeys.mjs` (the twelve journeys of `docs/FLOWS.md`).

**Verified.**

- 44 HTML entry pages × 1280 px and 360 px: no console errors, no failed requests, no horizontal scrolling.
- Three tools pass.
- Journeys J1–J12: 24/24 at 1280 and 360 px; 24/24 again with `prefers-reduced-motion: reduce`.
- Role checks: Viewer sees snapshots only and no action buttons; Operator gets "no access" on configuration pages; staff pages open as the platform admin.

## A0 — Motion foundation (`feat/A0-motion-foundation` → `main`)

- Motion tokens in `tokens.css` (durations, easings, distances, stagger) and every keyframe of the guide's appendix in `motion.css`. The live-dot pulse, skeleton shimmer, discovery radar and loading spinner moved there (`pc-live-dot`, `pc-shimmer`, `pc-radar-rotate`, `pc-spin`) and only run when motion is allowed.
- `core/motion.js`: `motionAllowed`, `onMotionChange`, `token`, `enter`, `exit`, `pop`, `highlight`, `stagger`, `countUp`, `flip`, `expand`/`collapse`, `once`, `whenVisible`. Every helper resolves at once in reduced mode.
- **Profile → Accessibility → Reduce motion**: saved with the user's preferences, mirrored to `localStorage['perceptra.motion']` and `<html data-motion="reduce">`; other tabs follow.
- Stable shell: `core/include-cache.js` (classic script) paints cached partials and the last alert-bar state before the first paint; placeholders reserve their space; page modules use `blocking="render"` so pages paint complete.
- Verified: CLS 0.000 on dashboard, incidents, incident detail, landing and profile at 1280 and 360 px (`tools/cls.mjs`); toggling Reduce motion stops the pulse at once and on the next page; helpers resolve in 1 ms in reduced mode; tools pass.

## Stopped here

Work stopped after A0 at the owner's request. Phases A1–A6 of `docs/ANIMATION_GUIDE.md` (page transitions, feedback micro-interactions, alert choreography, data, camera/evidence and public-site motion) are not implemented. The foundation they need (tokens, helpers, reduced mode, stable shell, component hooks) is in place.
