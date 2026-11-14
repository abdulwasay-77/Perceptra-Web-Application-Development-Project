# Perceptra Phase 1.5 — Frontend Repair & Restructure Progress (`PROGRESS.md`)

## 1. Master Plan (Milestones R0 → R10)

| Milestone | Branch | Scope & Tasks | Audit IDs Closed |
|---|---|---|---|
| **R0 — Safety and baseline** | `chore/R0-safety-baseline` | Verify clean `main` and `v0.1.0-mockup` tag; reproduce `BLK-01`..`BLK-04` locally in headless Chrome; document R1–R10 plan and risks in `docs/PROGRESS.md`. | Baseline for `BLK-01`, `BLK-02`, `BLK-03`, `BLK-04` |
| **R1 — Restructure** | `chore/R1-restructure` | `git mv templates frontend/templates` and `static frontend/static`; rename app partials (`app_sidebar.html`, `app_topbar.html`, `app_bottom_nav.html`); move page JS modules into area folders (`monitoring/`, `incidents/`, `sites/`, `webcam/`, `analytics/`, `settings/`, `ops/`, `public/`, `errors/`) and fix relative imports; create `backend/README.md`, `tools/README.md`, `docs/prompts/`, `docs/audits/`; record `D-06` in `docs/DECISIONS.md`. | `ARCH-02` (prepares `ARCH-04`) |
| **R2 — Remove the mockup layer** | `chore/R2-remove-mockup` | Delete reviewer hub (`index.html`, `hub.js`), style guide (`styleguide.html`, `styleguide.js`), and dev toolbar (`dev_toolbar.html` + `app.js` bindings); replace `frontend/index.html` with redirect to landing; remove all links to hub/styleguide; remove `applyUrlQueryOverrides()` from `store.js`; remove all in-page demo controls, hints, pre-filled PINs/codes, and prototype wording; create initial `docs/STATES.md`; delete `docs/screenshots/` and `docs/BACKLOG.md` and ignore `docs/screenshots/`. | `MOCK-01`, `MOCK-02`, `MOCK-03`, `MOCK-04`, `MOCK-05`, `BLK-04` (part 1), `DS-06` (part 1), `SEC-03` (part 1) |
| **R3 — Unbreak** | `fix/R3-unbreak` | Unify toast API (`showToast`) across all modules and add `core/flash.js` for cross-redirect messages; define canonical badge/pill/device/dialog CSS classes in stylesheet and migrate HTML/JS references; fix semantic colours (`DS-04`); move incident counter and `scriptedAlertFired` into store and start realtime only on `data-layout="app"`; create initial `tools/check_css_classes.py` and `tools/check_links.py`. | `BLK-01`, `BLK-02`, `BLK-03` (part 1), `NAV-11`, `STATE-01` (part 1), `DS-04`, `DOC-02` (part 1) |
| **R4 — Session, routing and guards** | `feat/R4-session-routing` | Implement `core/session.js` with demo accounts (`DEMO_PASSWORD = 'Perceptra#2026'`, 2FA `482910`), lockout after 5 failures, `?next=`, and organisation switching; split `MEMBERS` into `USERS` + `MEMBERSHIPS`; split `accounts.js` into `pages/accounts/*.js`; implement layout guards, 403 card, and in-shell not-found state; implement `core/urls.js` named routes (`data-url`) and query-string synchronization (`history.replaceState`); fix camera links (`?id=`), avatar menu, and public CTAs. | `NAV-01`, `NAV-02`, `NAV-03`, `NAV-05`, `NAV-08`, `NAV-09`, `NAV-10`, `SPEC-02` |
| **R5 — Store v2, clock, real time, incident state** | `refactor/R5-store-realtime` | Upgrade `core/store.js` to v2 (immutable deep-frozen state, slice `subscribe(selector, fn)`, `schemaVersion: 2`, `seedVersion`, `orgId` scoping, ID counters, subscription data on orgs); add `core/clock.js` starting at `2026-12-04T21:44:00+05:00`; add `core/selectors.js`; rework `mock/realtime.js` to emit exact Spec 12.11 shapes + `ingestAlert` (BR-14); implement validated `core/incident-state.js` (`transition()`, `availableActions()`); persist escalation countdown and ack state in store; unify `core/permissions.js` vocabulary; add console-only `mock/demo.js`. | `STATE-01`..`STATE-10`, completes `BLK-03`, `BLK-04`, `SPEC-04` (part 1) |
| **R6 — Layout shells and chrome** | `feat/R6-layout-shells` | Extract `layouts/{app,ops,public,bare,print}-shell.js`; create `ops_topbar.html` and `ops_bottom_nav.html`; add responsive Bootstrap collapse menu to `public_nav.html`; restrict `bare_header.html` verified badge; map `app_bottom_nav.html` active states (`More`); render notification dropdown/sheet and branch switcher dynamically from store with per-site Arm/Disarm when "All sites" is active; fix alert bar `aria-live` announcements (`A11Y-01`) and dynamic `aria-label`s (`A11Y-04`). | `NAV-04`, `NAV-06`, `NAV-07`, `NAV-12`, `NAV-13`, `NAV-14`, `ARCH-03`, `A11Y-01`, `A11Y-04`, completes `STATE-01` |
| **R7 — Phase 2 readiness** | `refactor/R7-templates` | Convert all repeated list/table/card/option items across all pages and partials to in-page `<template>` + `data-field` / `data-bind-*` / `data-slot` rendered via `render.renderList()`; eliminate all data interpolation in `innerHTML`; document every template and its Django equivalent in `docs/PHASE2_CONVERSION.md`. | `ARCH-01`, `SEC-01` |
| **R8 — Design-system compliance and CSS split** | `style/R8-design-system` | Split `perceptra.css` and page `<style>` blocks into `tokens.css`, `base.css`, `components.css`, `layout.css`, `pages.css`, `motion.css`; replace all 122 stock Bootstrap buttons with Night Scan button classes (`btn-pc*`, `pc-link-button`); replace all static `style=""` attributes with CSS classes; create `core/tokens.js` for canvas/Chart.js colours; standardize `.pc-page-header` and `.pc-breadcrumb`; remove legacy aliases/duplicates; fix truncated date select and touch targets. | `DS-01`, `DS-02`, `DS-03`, `DS-05`, `DS-06`, `ARCH-04`, `ARCH-05`, `A11Y-03` (part 1) |
| **R9 — Spec conformance, copy and security** | `fix/R9-spec-security` | Update sign-up flow (business type, 4 password rules, exact duplicate-email error, new-org trial onboarding state + verify-email banner); wire token-based verify-email, 4-step password reset + `emails/password_reset.html/.txt`, and accept-invitation (role & 7-day expiry); update share-link creation (show PIN once) and portal PIN gate (empty field, `4826`, 5-attempt lockout); make email-acknowledge token-based and POST-only on submit; verify exact status texts, zone-point & share-link input labels, and 44 px touch targets. | `SPEC-01`, `SPEC-03`, `SPEC-04`, `SEC-02`, `SEC-03`, `SEC-04`, `A11Y-02`, `A11Y-03` |
| **R10 — Complete journeys, docs and release** | `docs/R10-journeys-release` | Create `docs/FLOWS.md`; execute and verify all 12 end-to-end journeys (`J1`–`J12`) at 1280 px and 360 px; finalize `tools/check_links.py`, `tools/check_css_classes.py`, and `tools/check_copy.py`; update `README.md`, `docs/ROUTES.md`, `docs/PHASE2_CONVERSION.md`, `docs/STATES.md`, and `docs/DECISIONS.md` (`D-06`–`D-12`); merge to `main` and tag `v0.2.0-frontend`. | `DOC-01`, `DOC-02` (final verification of all 58 IDs) |

---

## 2. Key Risks & Mitigations

1. **Relative Path Breakage During R1 Restructure & R4 Route Migration**
   - *Risk:* Moving page scripts one directory deeper (`static/js/pages/<area>/<page>.js`) or changing HTML `href`/`src` links could break module imports or asset loading.
   - *Mitigation:* Keep `templates/` and `static/` at the same relative depth inside `frontend/`; update page script imports systematically (`../` → `../../`); enforce link and route validity via `tools/check_links.py` and headless Chrome crawls after every milestone.
2. **DOM Event Listener Loss When Migrating from `innerHTML` to `<template>` (R7) and Slice Subscriptions (R5)**
   - *Risk:* Replacing full-page `innerHTML` re-renders with `<template>` cloning and targeted slice subscriptions can leave stale handlers or uninitialized interactive controls if customisers don't wire events on cloned nodes.
   - *Mitigation:* Attach event listeners inside the `renderList(container, tpl, items, customise)` callback or via delegated listeners on stable container elements, and test interactive flows (`J1`–`J12`) in headless Chrome.
3. **Strict CSS & Copy Gate Regressions (R8–R10)**
   - *Risk:* Dynamic JS classes or canvas/Chart.js hex strings could trip `tools/check_css_classes.py`, or leftover prototype wording could trip `tools/check_copy.py`.
   - *Mitigation:* Introduce `tools/check_css_classes.py` early in R3 (`--undefined-only`), route all canvas/Chart.js colours through `core/tokens.js` in R8, and run all three verification scripts before completing each milestone.
4. **State Freeze & Legacy Mutation Paths (R5)**
   - *Risk:* Deep-freezing the store state in R5 will throw `TypeError` in any page module that mutates returned state objects directly instead of calling store actions.
   - *Mitigation:* Audit all writes to state objects across `pages/` and `components/` when introducing Store v2, providing explicit store action methods for every state update.

---

## 3. Milestone Reports

### Milestone R0 — Safety and Baseline
- **Branch:** `chore/R0-safety-baseline`
- **Git Safety Check:** Verified `main` is clean and up to date with `origin/main` (`97992620a69b3ec2853997a65070cec0aec00a29`), and annotated tag `v0.1.0-mockup` points to `HEAD` (`97992620a69b3ec2853997a65070cec0aec00a29`).
- **Local Reproduction of Blockers (`BLK-01` … `BLK-04`):**
  1. **`BLK-01` (`toast.show is not a function`):**
     - *Steps:* Opened `templates/accounts/login.html` in headless Chrome, filled `bilal@alnoor.example` / `PerceptraDemo2026!`, and submitted the login form.
     - *Result:* Uncaught `TypeError: toast.show is not a function` at `static/js/pages/accounts.js:342`; navigation to the dashboard aborted and the browser remained on `login.html`.
  2. **`BLK-02` (245 references to 28 undefined CSS badge/pill/device classes):**
     - *Steps:* Opened `templates/incidents/incident_list.html` in headless Chrome and inspected `.pc-threat-critical` computed styles.
     - *Result:* `.pc-threat-critical` rendered with `backgroundColor: rgba(0, 0, 0, 0)` (transparent) and plain dark body text (`rgb(15, 23, 42)`), because `perceptra.css` defines `.pc-badge-critical` rather than `.pc-threat-critical`.
  3. **`BLK-03` (Duplicate `INC-0043` created on every page visit):**
     - *Steps:* Opened `templates/monitoring/dashboard.html?fast=1`, waited 9 seconds for the scripted alert timer, then navigated to `templates/incidents/incident_list.html?fast=1` and waited 9 seconds.
     - *Result:* `localStorage['perceptra.phase1.store.v1'].incidents` grew from 35 → 36 → 37 and contained two separate `INC-0043` entries (`"Loitering in front aisle"`), because `let dynamicCounter = 43` resets on every page load and `startDefaultRealtimeStream()` runs on every `boot()`.
  4. **`BLK-04` (`?state=` URL parameter corrupts global workspace state):**
     - *Steps:* Opened `templates/public/share_portal.html?state=expired`, then navigated to `templates/monitoring/dashboard.html` without query parameters.
     - *Result:* `applyUrlQueryOverrides()` in `store.js` persisted `scenarioState: "expired"` into `localStorage`, causing the private operations dashboard to display the red `"Your subscription has ended"` banner.
- **Decisions Recorded:** None required in R0 (`D-01`–`D-05` preserved in `docs/DECISIONS.md`).

### Milestone R1 — Restructure (`ARCH-02`; prepares `ARCH-04`)
- **Branch:** `chore/R1-restructure`
- **Audit IDs Closed:** `ARCH-02` (prepares `ARCH-04`)
- **Changes Made:**
  1. Moved `templates/`, `static/`, and `index.html` into `frontend/` via `git mv` (`git log --follow` history preserved).
  2. Renamed `sidebar.html` → `app_sidebar.html`, `topbar.html` → `app_topbar.html`, and `bottom_nav.html` → `app_bottom_nav.html` under `frontend/templates/partials/`, updating all `data-include` references.
  3. Moved page JS modules into area folders under `frontend/static/js/pages/` (`monitoring/`, `incidents/`, `sites/`, `webcam/`, `analytics/`, `settings/`, `ops/`, `public/`, `errors/`), updating relative ES module imports and page `<script type="module" src>` paths.
  4. Added `backend/README.md` (documenting Phase 2 `FRONTEND_DIR` integration), `tools/README.md`, `docs/prompts/PERCEPTRA_PHASE1.5_FIX_MASTER_PROMPT.md`, and `docs/audits/2026-11-14-frontend-audit.pdf`.
  5. Updated `README.md` local server command to `python -m http.server 8000 -d frontend`.
- **Checks & Verification:**
  - Verified `git log --follow` preserves history across moved templates, partials, and JS modules.
  - Headless Chrome crawl of all 49 HTML entry pages served from `frontend/` at `1280px` and `360px` confirmed **0 console errors** and **0 failed asset requests**.
  - Captured `1280px` and `360px` verification screenshots in `scratch/screenshots_r1/`.
- **Decisions Recorded:** `D-06` (`frontend/` and `backend/` repository separation) added to `docs/DECISIONS.md`.

### Milestone R2 — Remove the Mockup Layer (`MOCK-01`..`05`, `BLK-04` part 1, `DS-06` part 1, `SEC-03` part 1)
- **Branch:** `chore/R2-remove-mockup`
- **Audit IDs Closed:** `MOCK-01`, `MOCK-02`, `MOCK-03`, `MOCK-04`, `MOCK-05`, `BLK-04` (part 1), `DS-06` (part 1), `SEC-03` (part 1)
- **Changes Made:**
  1. Replaced the Reviewer Hub (`frontend/index.html`) with a clean redirect (`meta http-equiv="refresh"` + `location.replace('./templates/public/landing.html')`) and deleted `frontend/static/js/pages/hub.js` (`MOCK-01`).
  2. Deleted `frontend/templates/styleguide.html` and `frontend/static/js/pages/styleguide.js` (`MOCK-02`).
  3. Deleted `frontend/templates/partials/dev_toolbar.html`, removed `<div data-include="partials/dev_toolbar.html"></div>` from all templates, and stripped dev-toolbar bindings from `frontend/static/js/app.js` (`MOCK-03`).
  4. Removed `applyUrlQueryOverrides()` from `frontend/static/js/core/store.js` so `?state=` / `?role=` / `?fast=` query strings on public pages no longer mutate `localStorage` (`BLK-04` part 1).
  5. Removed all links to the Developer Hub and Style Guide across `app_topbar.html`, `app_bottom_nav.html`, `public_nav.html`, `public_footer.html`, `bare_header.html`, and `errors/404.html`.
  6. Removed all in-page demo buttons, state switchers, pre-filled PINs/passwords, printed 2FA/PIN hints, and prototype copy across all templates and JS modules (`MOCK-04`, `MOCK-05`, `DS-06` part 1, `SEC-03` part 1), leaving only the spec-required `"Simulated — no money is charged."` checkout notice.
  7. Created `docs/STATES.md` from Appendix C documenting how to reach every screen state via real user flows, `?view=` / `?token=` parameters, or `window.perceptraDemo`.
  8. Deleted `docs/BACKLOG.md` and `docs/screenshots/` and added `docs/screenshots/` to `.gitignore`.
- **Checks & Verification:**
  - Verified `http://127.0.0.1:8125/` redirects to `/templates/public/landing.html`.
  - Verified zero templates include `dev_toolbar.html` and zero forbidden copy (`mockup`, `developer hub`, `style guide`, `phase 1`, `phase 2`, `simulate`, `preview state`, `demo`) remains in HTML/JS outside the allow-listed checkout notice.
  - Verified `share_portal.html?view=expired` followed by `dashboard.html` leaves `scenarioState` as `'normal'` (`BLK-04`).
  - Crawled all 47 entry pages in headless Chrome at `1280px` and `360px` (`scratch/screenshots_r2/`) with **0 console/page errors**.
- **Decisions Recorded:** `D-09` (console helper & `docs/STATES.md`) and `D-12` (share-link PIN display) added to `docs/DECISIONS.md`.

### Milestone R3 — Unbreak (`BLK-01`, `BLK-02`, `BLK-03` part 1, `NAV-11`, `STATE-01` part 1, `DS-04`, `DOC-02` part 1)
- **Branch:** `fix/R3-unbreak`
- **Audit IDs Closed:** `BLK-01`, `BLK-02`, `BLK-03` (part 1), `NAV-11`, `STATE-01` (part 1), `DS-04`, `DOC-02` (part 1)
- **Changes Made:**
  1. Unified the toast API (`showToast({ level, title, body, action, duration })`) in `frontend/static/js/core/toast.js` with distinct interface feedback levels (`success`, `info`, `warning`, `error`) and alert levels (`critical`, `high`, `medium`, `low`), replacing all legacy `toast.show(...)` and `toast.success/warning/info(...)` calls (`BLK-01`).
  2. Created `frontend/static/js/core/flash.js` (`flash(level, title, body)` and `consumeFlashes()`), integrated flash consumption into `app.js`, and converted all redirect-preceding toasts across auth and site/camera creation flows to `flash()` + immediate redirect (`NAV-11`).
  3. Defined all canonical badge, status, device, pill, dialog, and helper classes from Appendix B in `frontend/static/css/perceptra.css`, and migrated HTML/JS references (`pc-device-night-online` → `pc-device-online on-night`, `pc-badge-critical` → `pc-threat-critical`, `pc-dialog-head/foot` → `pc-dialog-header/footer`, `pc-pill--low/medium/high/critical` → `pc-pill--success/info/warning/danger`) (`BLK-02`).
  4. Replaced non-threat uses of `.pc-threat-low` (e.g. "Verified", "Active", "Enabled", "Paid", "Online", "Armed") with `.pc-pill--success`, `.pc-pill--info`, `.pc-device-online`, or `.pc-badge-neutral` (`DS-04`).
  5. Moved `nextIncidentCounter` and `scriptedAlertFired` into `frontend/static/js/core/store.js` (`allocateIncidentId()`, `markScriptedAlertFired()`) and restricted `bindRealtimeGlobalListeners()`, `startEscalationCountdown()`, and `realtime.startDefaultRealtimeStream()` in `app.js` to `data-layout="app"` (`BLK-03` part 1, `STATE-01` part 1).
  6. Implemented `tools/check_css_classes.py`, `tools/check_links.py`, and `tools/check_copy.py` (`DOC-02` part 1).
- **Checks & Verification:**
  - `python tools/check_css_classes.py --undefined-only` passed (`OK: All 207 custom CSS classes used in HTML/JS are defined in frontend/static/css/*.css.`).
  - `python tools/check_links.py` passed (`OK: Checked 57 HTML files — all relative targets exist.`).
  - `python tools/check_copy.py` passed (`OK: Zero forbidden prototype copy strings found in frontend templates and JS.`).
  - Verified in headless Chrome (`scratch/verify_r3.py`): Bilal login reaches `/templates/monitoring/dashboard.html` and displays the flash toast (`Welcome back, Bilal.`); `.pc-threat-critical` renders `#FEE4E2` background and `#B42318` ink; visiting 10 pages with fast timers produces **exactly 1 `INC-0043`**; public and bare pages show **0 toasts**; captured `1280px` and `360px` screenshots in `scratch/screenshots_r3/` with **0 console errors**.
- **Decisions Recorded:** None required in R3.

### Milestone R4 — Session, Routing and Guards (`NAV-01`, `NAV-02`, `NAV-03`, `NAV-05`, `NAV-08`, `NAV-09`, `NAV-10`, `SPEC-02`)
- **Branch:** `feat/R4-session-routing`
- **Audit IDs Closed:** `NAV-01`, `NAV-02`, `NAV-03`, `NAV-05`, `NAV-08`, `NAV-09`, `NAV-10`, `SPEC-02`
- **Changes Made:**
  1. Split `MEMBERS` into `USERS` (`usr-hina`, `usr-ali`, `usr-bilal`, `usr-sana`, `usr-usman`), `ORGANISATIONS` (`org-alnoor` and `org-alnoor-wh`), and `MEMBERSHIPS` in `frontend/static/js/mock/data.js` and `frontend/static/js/core/store.js` so identity (`name`, `email`, `initials`, `twoFactorEnabled`, `isStaff`) comes strictly from the user while workspace role comes from the active organisation's membership (`NAV-02`).
  2. Implemented `frontend/static/js/core/session.js` with `DEMO_PASSWORD = 'Perceptra#2026'`, `DEMO_2FA_CODE = '482910'`, `getSession()`, `setSession()`, `login()`, `verifyTwoFactor()`, `switchOrganisation()`, `logout()`, `currentUser()`, `currentMembership()`, `currentRole()`, `homeRoute()`, `requireSession({ staff })`, and 5-attempt lockout tracking (`NAV-01`, `SPEC-02`).
  3. Split `frontend/static/js/pages/accounts.js` into `frontend/static/js/pages/accounts/{_shared,login,signup,verify-email,password-reset,accept-invite,lockout}.js` and updated all 9 `frontend/templates/accounts/*.html` pages (`Section 4.1`).
  4. Added layout guards (`session.requireSession({ staff: false })` on `app`/`print`, `session.requireSession({ staff: true })` on `ops`), 403 access-denied rendering (`permissions.renderAccessDenied`), and in-shell not-found rendering (`render.renderNotFound`, `.pc-not-found`) (`NAV-01`, `NAV-10`).
  5. Implemented `frontend/static/js/core/urls.js` with 42 named routes (`ROUTES`), `url()`, `go()`, `currentParams()`, `syncUrlState()` (`history.replaceState`), `resolveNextUrl()`, and `resolveDataUrls()`, and migrated all templates and partials to `data-url="<route>"` (`NAV-03`, `NAV-05`, `NAV-08`, `NAV-09`).
  6. Updated `incident-detail.js`, `incident-report.js`, `camera-detail.js`, `live-view.js`, `webcam/broadcast.js`, and `site-detail.js` to require `id`, remove default ID fallbacks, show `.pc-not-found` inside `#main-content` when `id` is missing/unknown or non-webcam on `webcam/broadcast.html`, and synchronize tabs/filters/periods (`incident-list.js`, `analytics.js`, `settings/audit.js`, `ops/model-lab.js`) with URL query/hash state (`NAV-03`, `NAV-09`, `NAV-10`).
  7. Updated the topbar avatar menu (`Profile`, `Notifications`, `Switch organisation` submenu, `Log out`), removed `"Tenant dashboard"` from `ops_sidebar.html`, and updated public landing, pricing, and footer CTAs (`NAV-05`, `NAV-08`).
- **Checks & Verification:**
  - `python tools/check_links.py` passed (`OK: Checked 57 HTML files — all relative targets exist.`).
  - `python tools/check_css_classes.py --undefined-only` passed (`OK: All 208 custom CSS classes used in HTML/JS are defined in frontend/static/css/*.css.`).
  - `python tools/check_copy.py` passed (`OK: Zero forbidden prototype copy strings found in frontend templates and JS.`).
  - Verified in headless Chrome (`scratch/verify_r4.py`) at `1280px` and `360px` (`scratch/screenshots_r4/`):
    - Logged-out visit to `monitoring/dashboard.html` redirects to `accounts/login.html?next=...` and returns to `monitoring/dashboard.html` after login.
    - Generic login error reads `"Email or password is incorrect."` (`SPEC-02`), and 5 failed attempts redirect to `accounts/lockout.html`.
    - **J11 (Platform admin):** Usman (`usman@perceptra.example`) logs in with 2FA (`482910`), lands on `ops/platform.html` with ops chrome only, switches Model Lab tabs (`?kind=weapon`), labels clips with keyboard `'2'`, visits Django admin placeholder, and logs out to `accounts/login.html` with flash toast.
    - **J12 (Sessions, errors, and switching):** `incident_detail.html?id=INC-9999` renders `.pc-not-found` inside the app shell; `errors/404.html` links to `public:landing` when logged out and `monitoring:dashboard` when logged in; from `camera_detail.html?id=cam-1`, `Open live view` opens `cam-1` and `webcam/broadcast.html?id=cam-1` shows `.pc-not-found`, while `cam-5` `Broadcast` opens `Counter webcam`; Hina switches to *Al-Noor Distribution Warehouse* (`Manager` role, identity preserved as *Hina Khan*, Billing hidden) and switches back; phone More sheet `Log out` at `360px` clears session and redirects to `login.html`.
- **Decisions Recorded:** `D-07` (`USERS` and `MEMBERSHIPS` split) added to `docs/DECISIONS.md`.
