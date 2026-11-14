# Perceptra — Phase 1.5 Master Prompt: Frontend Repair, Restructure and Complete Flow

> **Attached:**
> 1. `Perceptra_Frontend_Audit_Report.pdf` — the audit of the current Phase 1 frontend (58 findings, each with an ID such as `BLK-01` or `NAV-03`).
> 2. `Perceptra_Project_Specification_v1.1.docx` — the product specification (reference for behaviour, wording, design system and sample data).
>
> **This is a repair round, not new development.** Phase 1 development is finished. The only milestones in this round are **R0–R10** below. Ignore the implementation plan and schedule in spec Chapters 15 and 19.
>
> **This prompt:** repair the existing frontend, reorganise the repository into `frontend/` and `backend/`, remove the mockup layer, and wire every page into complete, working user journeys. Still **no backend**. Animations come afterwards from a separate guide (`docs/ANIMATION_GUIDE.md`); do not start them here.

---

## 0. Your Role and How to Use This Prompt

You are a senior frontend engineer working inside the existing repository. The pages already exist and look close to the approved Night Scan design. Your job is to make them **correct, connected and organised**: a person must be able to land on the website, sign up or log in, use every feature their role allows, and log out, without dead ends, wrong objects, leaking demo controls or console errors.

**Source of truth, in this order:**

1. **This prompt** decides scope, structure, architecture, workflow and the order of work.
2. **The audit report** decides *what is broken*. Every finding ID must be closed by the end (Appendix A maps each ID to a milestone).
3. **The specification v1.1** decides product behaviour, wording, rules, design system and sample data (Chapter 12, Sections 5.2, 6.6, 11.4, Appendices B, C, F).
4. **The existing code** is the reference for the Night Scan tokens and component styles already in `perceptra.css` (colours, buttons, typography); keep them unless this prompt changes them.

If two sources disagree, follow the higher one and record the conflict in `docs/DECISIONS.md`. If something is genuinely unclear and a wrong guess would be expensive, **ask me**. Otherwise choose the option most consistent with the spec, write it down, and continue.

Work milestone by milestone (Section 6) **without waiting for my approval between milestones**. You verify your own work: a milestone is finished only when its audit IDs are re-tested, its acceptance checks pass, the tools pass and you have taken screenshots at 1280 px and 360 px that show the fixes. Then commit, merge into `main`, write the milestone report in `docs/PROGRESS.md`, and continue with the next milestone. I approve git actions when Antigravity asks for permission; that is my only review step. Stop and ask me only if a check still fails after three attempts, or if a wrong guess would be expensive or hard to undo.

---

## 1. Why This Round Exists (read the audit first)

The current build loads 44 pages with zero console errors, but it does not work as a product:

- **The front door is broken.** `toast.show()` does not exist, so log-in, 2FA, sign-up, accept-invitation, email-acknowledge and several public actions crash (BLK-01).
- **Threat badges have no colour.** 245 class references point at 28 CSS classes that were never written (`pc-threat-*`, `pc-device-*`, `pc-pill*` …) (BLK-02).
- **Demo alerts multiply and leak.** Every page visit creates another `INC-0043`, and tenant alerts pop up on the landing page and the police evidence portal (BLK-03, STATE-01).
- **URL parameters corrupt global state.** Opening `share_portal.html?state=expired` switches the whole workspace into "subscription expired" (BLK-04).
- **Navigation is unreliable.** No session or guards, identity tied to role, wrong camera opened from camera detail, ops pages wearing the tenant's chrome, dead-end menu items, no phone menu on the public site (NAV-01 … NAV-14).
- **The mockup layer is part of the product.** Reviewer hub, style guide, dev toolbar, "Simulate…" buttons, printed demo PINs (MOCK-01 … MOCK-05).
- **Phase 2 is not ready.** Only 3 of 40 pages use `<template>` lists; most markup is built as HTML strings in JavaScript (ARCH-01), and the repository has no frontend/backend separation (ARCH-02).

Read the whole audit report before planning. Reproduce each Blocker and High finding yourself before fixing it.

---

## 2. Scope

### 2.1 In scope

- Restructure the repository into `frontend/`, `backend/` (placeholder), `docs/` and `tools/` (Section 4).
- Remove every mockup artifact listed in Section 5.12, while **keeping the mock data** and the simulated real-time stream.
- Fix all 58 audit findings.
- Replace role switching with **demo log-ins**, add a session, guards, log-out and role-based landing.
- Introduce a URL map, a demo clock, a versioned store with users and memberships, spec-shaped real-time messages and a checked incident state machine.
- Convert every repeated item to `<template>` + `data-field` so pages become Django templates with little rework.
- Wire and test **twelve end-to-end user journeys** (Section 7).
- Add three small Python checking scripts in `tools/` (standard library only).
- Update README and all `docs/` files.

### 2.2 Out of scope (do NOT do in this round)

- Any Django code, server, database, API, real authentication, real WebSockets, real email, real AI or payments. `backend/` gets only a README.
- **Animations and motion polish.** Keep the transitions that already exist; do not add new ones. The animation guide is the next round.
- New pages or features that are not in the spec or this prompt.
- Node.js tooling of any kind (npm, bundlers, transpilers, Sass, Tailwind, React, Vue, Svelte, jQuery).

---

## 3. Non-Negotiable Rules

These are the full rules for this round:

1. **HTML5, CSS3, Bootstrap 5.3 and plain JavaScript** (native ES modules). No build step.
2. **Self-hosted vendor files only** (`frontend/static/vendor/`, pinned in `VERSIONS.md`). No CDN links.
3. **Serve from `frontend/`:** `python -m http.server 8000 -d frontend`, open `http://localhost:8000/`. Every link must also work under a sub-path (GitHub Pages), so links are relative and built through the URL map (Section 5.3).
4. **Styles live in the stylesheet files** (Section 4.3). No `style="…"` attributes and no page `<style>` blocks. The only exception is a value JavaScript sets at run time (a progress width, a CSS custom property).
5. **No inline event handlers.** Attach listeners in JavaScript.
6. **Never put data into `innerHTML`.** Repeated items come from `<template>` clones filled with `textContent`. If a string of markup is unavoidable (static icon markup only), it contains no data.
7. **Every CSS class used must exist** in the stylesheets (`tools/check_css_classes.py` enforces it).
8. **Buttons use only the Night Scan kinds:** `btn-pc`, `btn-pc-tint`, `btn-pc-confirm`, `btn-pc-danger`, `btn-pc-on`, `btn-pc-on-ghost`, plus `pc-link-button` for inline text actions. No stock Bootstrap `btn btn-*` variants (the toast/modal `btn-close` is allowed).
9. **Colours come from tokens.** CSS uses `var(--pc-…)`; canvas code reads colours through `core/tokens.js`.
10. **URL parameters never change global state.** A page reads only its own documented parameters (Section 5.3).
11. **Mock data only.** No external network requests; the only `fetch()` calls load local partials.
12. **Browser storage goes through `core/store.js` and `core/session.js`**, every read and write wrapped in `try/catch`.
13. **Privacy:** no photos of people; camera views stay drawn placeholders; fictional `.example` emails only.
14. **No prototype wording in the product UI:** never "Phase 1", "Phase 2" (except the Django-admin placeholder, Section 5.12), "mockup", "demo", "simulate", "preview state", "developer hub" or "style guide". The one exception required by the spec: the checkout notice **"Simulated — no money is charged"**.
15. **Targets:** latest two versions of Chrome, Edge, Firefox and Safari; layouts at 360, 768 and 1280+ px.
16. **Phase 2 readiness:** lists use `<template>`, single values use `data-field`, links use named routes, every page is listed in `docs/ROUTES.md`.

---

## 4. Target Repository Structure

### 4.1 Tree (create exactly this)

```
perceptra/
├── README.md                     how to run, demo accounts, journeys, structure
├── CONTRIBUTING.md               branches, commits, PRs, code style, the tools
├── .editorconfig  .gitignore
├── .github/                      pull_request_template.md, ISSUE_TEMPLATE/{feature,bug,page}.md
├── docs/
│   ├── ROUTES.md                 route name ↔ file ↔ Django URL ↔ view ↔ layout ↔ permission
│   ├── DECISIONS.md              keep D-01…D-05, add D-06 onwards
│   ├── PHASE2_CONVERSION.md      how every frontend convention maps to Django
│   ├── STATES.md                 every screen state and how a developer reaches it
│   ├── FLOWS.md                  the twelve journeys as checklists (Section 7)
│   ├── ANIMATION_GUIDE.md        added by me after this round
│   ├── prompts/                  this prompt
│   └── audits/2026-11-14-frontend-audit.pdf
├── tools/                        Python 3 standard library only
│   ├── README.md
│   ├── check_links.py
│   ├── check_css_classes.py
│   └── check_copy.py
├── frontend/                     everything the browser needs
│   ├── index.html                redirect to templates/public/landing.html
│   ├── templates/
│   │   ├── partials/             app_sidebar.html  app_topbar.html  alert_bar.html  app_bottom_nav.html
│   │   │                         ops_sidebar.html  ops_topbar.html  ops_bottom_nav.html
│   │   │                         public_nav.html  public_footer.html  bare_header.html  settings_nav.html
│   │   ├── public/               landing  pricing  share_portal  verify  email_ack
│   │   ├── accounts/             signup  verify_email  login  password_reset_request  password_reset_sent
│   │   │                         password_reset_confirm  password_reset_done  accept_invite  lockout
│   │   ├── monitoring/           dashboard  camera_wall  live_view  live_grid
│   │   ├── incidents/            incident_list  incident_detail  report
│   │   ├── sites/                site_list  site_new  site_detail  discovery  camera_new  camera_detail
│   │   ├── webcam/               broadcast
│   │   ├── analytics/            analytics
│   │   ├── settings/             profile  notifications  organisation  team  billing  audit
│   │   ├── ops/                  platform  ai_usage  model_lab  labelling  django_admin
│   │   ├── emails/               alert  clip_ready  verify_email  invite  daily_digest  password_reset (.html + .txt)
│   │   └── errors/               404  500
│   └── static/
│       ├── css/                  tokens.css  base.css  components.css  layout.css  pages.css  motion.css
│       ├── js/
│       │   ├── app.js            boot(): loads partials, picks the layout shell, runs the page
│       │   ├── core/             include  urls  session  store  selectors  clock  flash  toast  render
│       │   │                     format  permissions  incident-state  modal  validate  notify  tokens
│       │   ├── layouts/          app-shell.js  ops-shell.js  public-shell.js  bare-shell.js  print-shell.js
│       │   ├── mock/             data.js  realtime.js  demo.js (console-only, behind a dev flag)
│       │   ├── components/       scene  live-canvas  clip-player  zone-editor  schedule-editor
│       │   │                     charts  sha256-verify  webcam  pin-gate
│       │   └── pages/
│       │       ├── public/       landing.js  pricing.js  share-portal.js  verify.js  email-ack.js
│       │       ├── accounts/     _shared.js  signup.js  verify-email.js  login.js  password-reset.js
│       │       │                 accept-invite.js  lockout.js
│       │       ├── monitoring/   dashboard.js  camera-wall.js  live-view.js  live-grid.js
│       │       ├── incidents/    incident-list.js  incident-detail.js  incident-report.js
│       │       ├── sites/        site-list.js  site-new.js  site-detail.js  discovery.js  camera-new.js  camera-detail.js
│       │       ├── webcam/       broadcast.js
│       │       ├── analytics/    analytics.js
│       │       ├── settings/     _common.js  profile.js  notifications.js  organisation.js  team.js  billing.js  audit.js
│       │       ├── ops/          _common.js  platform.js  ai-usage.js  model-lab.js  labelling.js  django-admin.js
│       │       └── errors/       error-page.js
│       ├── img/                  logo.svg  favicon.svg  demo/evidence-sample.jpg
│       ├── fonts/                Inter, Space Grotesk (.woff2) + licences
│       └── vendor/               bootstrap/  bootstrap-icons/  chartjs/  VERSIONS.md
└── backend/
    └── README.md                 Phase 2 Django lives here (Section 4.5)
```

Because `templates/` and `static/` move **together**, every existing relative path such as `../../static/css/…` keeps working after the move.

### 4.2 Move map

| Current | New |
|---|---|
| `templates/` | `frontend/templates/` |
| `static/` | `frontend/static/` |
| `index.html` (reviewer hub) | **deleted**; new `frontend/index.html` redirect |
| `templates/styleguide.html`, `static/js/pages/styleguide.js`, `static/js/pages/hub.js` | **deleted** |
| `templates/partials/dev_toolbar.html` | **deleted** |
| `templates/partials/sidebar.html` / `topbar.html` / `bottom_nav.html` | `partials/app_sidebar.html` / `app_topbar.html` / `app_bottom_nav.html` |
| `static/js/pages/dashboard.js`, `camera-wall.js`, `live-view.js`, `live-grid.js` | `pages/monitoring/…` |
| `incident-list.js`, `incident-detail.js`, `incident-report.js` | `pages/incidents/…` |
| `site-list.js`, `site-new.js`, `site-detail.js`, `discovery.js`, `camera-new.js`, `camera-detail.js` | `pages/sites/…` |
| `webcam-broadcast.js` | `pages/webcam/broadcast.js` |
| `analytics.js` | `pages/analytics/analytics.js` |
| `settings-common.js`, `settings-profile.js` … `settings-audit.js` | `pages/settings/_common.js`, `profile.js` … `audit.js` |
| `ops-common.js`, `ops-platform.js`, `ops-ai-usage.js`, `ops-model-lab.js`, `ops-labelling.js`, `ops-django-admin.js` | `pages/ops/_common.js`, `platform.js`, `ai-usage.js`, `model-lab.js`, `labelling.js`, `django-admin.js` |
| `public-landing.js`, `public-pricing.js`, `share-portal.js`, `public-verify.js`, `email-ack.js` | `pages/public/landing.js`, `pricing.js`, `share-portal.js`, `verify.js`, `email-ack.js` |
| `accounts.js` | split into `pages/accounts/*.js` (R4) |
| `error-page.js` | `pages/errors/error-page.js` |
| `static/css/perceptra.css` | split into the six files in 4.3 (R8) |
| `docs/screenshots/`, `docs/BACKLOG.md` | **deleted** (add `docs/screenshots/` to `.gitignore`) |

Use `git mv` so history follows the files. After moving a page module one folder deeper, update its imports (`'../app.js'` → `'../../app.js'`, `'../components/…'` → `'../../components/…'`) and the page's `<script type="module" src>`.

### 4.3 Stylesheets

Every page links, in this order: Bootstrap CSS, Bootstrap Icons, then `tokens.css`, `base.css`, `components.css`, `layout.css`, `pages.css`, `motion.css`.

| File | Contains |
|---|---|
| `tokens.css` | `@font-face`, all `--pc-*` tokens already in `perceptra.css` (spec 12.2), Bootstrap variable mapping |
| `base.css` | element defaults, typography scale, utilities (`pc-tabular`, `pc-eyebrow`, `pc-small`, text colours), focus ring, skip link |
| `components.css` | buttons (all states), badges and chips, cards, tables and stacked tables, forms and validation, tabs, dialogs, toasts, skeletons, progress, empty and not-found states, breadcrumbs, page header |
| `layout.css` | app shell, ops shell, public shell, bare shell, sidebar, top bars, alert bar, bottom navs, settings nav, content widths, responsive rules |
| `pages.css` | one banner-delimited section per page (`/* ===== page: incident detail ===== */`), including the print report (`@media print`) |
| `motion.css` | only the shared reduced-motion reset for now; the animation guide fills it later |

### 4.4 `frontend/index.html`

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Perceptra</title>
  <meta http-equiv="refresh" content="0; url=templates/public/landing.html">
  <link rel="icon" href="static/img/favicon.svg">
</head>
<body>
  <a href="templates/public/landing.html">Continue to Perceptra</a>
</body>
</html>
```

### 4.5 `backend/README.md`

Write a short README that says: the Django project for Phase 2 is created here (`manage.py`, the `perceptra/` settings package and the apps from spec 14.1); Django reads the frontend in place, without copying it:

```python
# backend/perceptra/settings/base.py (Phase 2)
FRONTEND_DIR = BASE_DIR.parent / "frontend"
TEMPLATES[0]["DIRS"] = [FRONTEND_DIR / "templates"]
STATICFILES_DIRS = [FRONTEND_DIR / "static"]
```

and that `agent/`, `engine/` and `training/` (spec 14.1, v1.1 changes) become siblings of `backend/` at the repository root when they start. Record this layout as decision **D-06** in `docs/DECISIONS.md` (it adapts spec 14.1, which puts Django at the root).

---

## 5. Architecture Specifications

These are the building blocks every milestone uses. Implement them exactly; Phase 2 replaces several of them one-for-one.

### 5.1 Layouts and boot

Each page's `<body>` declares `data-root`, `data-layout`, `data-nav` and `data-perm` (as today). `data-layout` is one of `public`, `bare`, `app`, `ops`, `print`.

`app.js` exports `boot(pageInit)`. It loads partials, then imports `layouts/<layout>-shell.js` and calls its `mount()`, then calls `pageInit(ctx)` **only if the shell allows the page to render**.

| Shell | Requires | Does | Never does |
|---|---|---|---|
| `public-shell` | nothing | public nav (with phone menu), footer, flash messages, swaps "Log in / Start free trial" for "Open dashboard" when a session exists | realtime, alert bar, sounds |
| `bare-shell` | nothing | bare header (logo only), flash messages | realtime, alert bar, sounds, app chrome |
| `app-shell` | session with a member role in the current organisation | sidebar, top bar, bottom nav, branch switcher, notifications, plan card, alert bar, escalation ticker, realtime stream, sounds, browser notifications, page permission check, flash | run for platform admins (redirect to ops home) |
| `ops-shell` | session of a staff user | ops sidebar, ops top bar, ops bottom nav, flash | alert bar, tenant realtime, branch switcher |
| `print-shell` | session + page permission | nothing visible; a small "Back to incident" link hidden in print | any chrome |

Guards: no session → redirect to `accounts:login` with `?next=<current route and query>`. Platform admin on an `app` page → redirect to `ops:platform` with a flash. Member on an `ops` page → redirect to `monitoring:dashboard` with the flash "That page is for Perceptra staff." Member without the page permission → the 403 card inside the app shell (5.9).

### 5.2 Session and demo accounts (`core/session.js`)

```js
getSession()                       // → { userId, orgId, remember, startedAt } | null
login(email, password, { remember })  // → { ok, needs2fa?, error? }
verifyTwoFactor(code)              // → { ok, error? }
switchOrganisation(orgId)          // → { ok }
logout()                           // clears session, flash "You've been logged out."
currentUser() / currentMembership() / currentRole()
requireSession({ staff = false })  // used by the shells
homeRoute()                        // members → 'monitoring:dashboard', staff → 'ops:platform'
```

- Store the session under `perceptra.session` in `sessionStorage`, or `localStorage` when "Keep me signed in on this device" is ticked.
- One demo password for every account: `DEMO_PASSWORD = 'Perceptra#2026'` (constant in `session.js`). 2FA demo code `482910` for users with `twoFactorEnabled`. **Never print either in the UI**; they are listed in README only.
- Failed log-ins: count per email; on the 5th failure within 15 minutes go to `accounts:lockout`, which counts down 15 minutes of demo time (30 seconds with fast timers).
- After a successful log-in, go to `?next=` if it is a known route the user may open, else `homeRoute()`.

**Demo accounts (README only):**

| Email | Who | Role | 2FA | Lands on |
|---|---|---|---|---|
| `hina@alnoor.example` | Hina Khan | Owner (Al-Noor Mobile & Electronics), Manager (Al-Noor Distribution Warehouse) | yes | dashboard |
| `ali@alnoor.example` | Ali Raza | Manager | yes | dashboard |
| `bilal@alnoor.example` | Bilal Ahmed | Operator (night guard) | no | dashboard |
| `sana@alnoor.example` | Sana Iqbal | Viewer (accountant) | no | dashboard |
| `usman@perceptra.example` | Usman Tariq | Platform admin (staff) | yes | ops platform |

### 5.3 Named routes and URL parameters (`core/urls.js`)

One table of route names that mirror the Django URL names Phase 2 will use:

| Route name | File (under `templates/`) | Params | Future Django URL |
|---|---|---|---|
| `public:landing` | `public/landing.html` | — | `/` |
| `public:pricing` | `public/pricing.html` | — | `/pricing/` |
| `public:share` | `public/share_portal.html` | `token` | `/e/<token>/` |
| `public:verify` | `public/verify.html` | — | `/verify/` |
| `public:email_ack` | `public/email_ack.html` | `token` | `/a/<token>/` |
| `accounts:signup` | `accounts/signup.html` | `plan` | `/accounts/signup/` |
| `accounts:verify_email` | `accounts/verify_email.html` | `token` | `/accounts/verify/<token>/` |
| `accounts:login` | `accounts/login.html` | `next` | `/accounts/login/` |
| `accounts:password_reset` | `accounts/password_reset_request.html` | — | `/accounts/password-reset/` |
| `accounts:password_reset_sent` | `accounts/password_reset_sent.html` | — | `/accounts/password-reset/done/` |
| `accounts:password_reset_confirm` | `accounts/password_reset_confirm.html` | `token` | `/accounts/reset/<uidb64>/<token>/` |
| `accounts:password_reset_done` | `accounts/password_reset_done.html` | — | `/accounts/reset/done/` |
| `accounts:invite` | `accounts/accept_invite.html` | `token` | `/accounts/invite/<token>/` |
| `accounts:lockout` | `accounts/lockout.html` | — | (django-axes) |
| `monitoring:dashboard` | `monitoring/dashboard.html` | — | `/app/` |
| `monitoring:wall` | `monitoring/camera_wall.html` | — | `/app/cameras/` |
| `monitoring:live` | `monitoring/live_view.html` | `id` (camera) | `/app/cameras/<id>/live/` |
| `monitoring:grid` | `monitoring/live_grid.html` | — | `/app/cameras/grid/` |
| `incidents:list` | `incidents/incident_list.html` | `q`, filters | `/app/incidents/` |
| `incidents:detail` | `incidents/incident_detail.html` | `id` (INC number) | `/app/incidents/<number>/` |
| `incidents:report` | `incidents/report.html` | `id` | `/app/incidents/<number>/report/` |
| `sites:list` | `sites/site_list.html` | — | `/app/sites/` |
| `sites:new` | `sites/site_new.html` | — | `/app/sites/new/` |
| `sites:detail` | `sites/site_detail.html` | `id`, `pair` | `/app/sites/<id>/` |
| `sites:discover` | `sites/discovery.html` | `site` | `/app/sites/<id>/discover/` |
| `sites:camera_new` | `sites/camera_new.html` | `site`, prefill fields | `/app/sites/<id>/cameras/new/` |
| `sites:camera_detail` | `sites/camera_detail.html` | `id`, hash tab | `/app/cameras/<id>/` |
| `webcam:broadcast` | `webcam/broadcast.html` | `id` (camera) | `/app/cameras/<id>/webcam/` |
| `analytics:index` | `analytics/analytics.html` | `period` | `/app/analytics/` |
| `settings:profile` … `settings:audit` | `settings/<name>.html` | — | `/app/settings/<name>/` |
| `ops:platform` | `ops/platform.html` | hash `orgs` / `health` | `/ops/` |
| `ops:usage` | `ops/ai_usage.html` | — | `/ops/usage/` |
| `ops:models` | `ops/model_lab.html` | `kind` | `/ops/models/` |
| `ops:labelling` | `ops/labelling.html` | `clip` | `/ops/labelling/` |
| `ops:admin` | `ops/django_admin.html` | — | `/admin/` |
| `errors:404` / `errors:500` | `errors/404.html` / `500.html` | — | handlers |

API: `url(name, params = {}, { hash } = {})` returns a page-relative URL built from `data-root`; `go(name, params)` navigates; `currentParams()` reads the query string.

**In HTML**, links are written as named routes and resolved by `include.js` after partials load:

```html
<a href="#" data-url="incidents:detail" data-url-id="INC-0042">INC-0042</a>
<a href="#" data-url="sites:camera_detail" data-url-id="cam-2" data-url-hash="zones">Draw zones</a>
```

`data-href` and hand-written relative hrefs between pages are removed. In Phase 2 each becomes `{% url 'incidents:detail' incident.number %}`.

**Parameter rules (closes BLK-04, NAV-03, NAV-10):**

- `id` is always the page's own object. `site` is used only by pages that create something under a site. `token` only by token pages. `next` only by log-in.
- A missing or unknown `id` shows the **not-found state** inside the shell ("We couldn't find that incident." + a button back to the list). Never fall back silently to `INC-0042`, `cam-2` or `site-saddar`.
- Developer-only screen states use `?view=<state>` and are read only by that page; they are never linked from the UI and are listed in `docs/STATES.md`.
- `?role=`, `?state=`, `?fast=`, `?limit=`, `?plan=` (except on sign-up) and `?site=` (except as above) no longer do anything global.
- List filters, tabs and the analytics period are written back to the query string with `history.replaceState`, so refresh and Back keep the view.

### 5.4 Store v2 (`core/store.js`) and data model (`mock/data.js`)

- Storage key `perceptra.store` with `schemaVersion: 2` and a `seedVersion` string exported by `data.js`. If either differs from what is saved, rebuild from the seed (no partial merges).
- **Immutable updates:** actions build new objects; after each commit the state is deep-frozen, so accidental mutation throws. `getState()` returns the frozen state.
- `subscribe(selectorFn, listener)` calls the listener only when the selected slice changes (compare with a cheap structural check). Pages subscribe to the slices they show and update only those regions (closes STATE-08).
- Keep the cross-tab `storage` listener.
- Export `resetToSeed()` (used by the console helper only).

**Data model changes in `data.js`:**

- Split `MEMBERS` into `USERS` (`id`, `name`, `email`, `initials`, `twoFactorEnabled`, `isStaff`, notification preferences) and `MEMBERSHIPS` (`userId`, `orgId`, `role`, `status`, `lastLogin`, alert-email settings). Hina has two memberships (Owner of `org-alnoor`, Manager of `org-alnoor-wh`). Usman is `isStaff: true` with no membership; his email becomes `usman@perceptra.example`.
- `ORGANISATIONS` replaces `ORGANISATION` and `USER_ORGANISATIONS`. Each has `subscription: { planId, status: 'trialing' | 'active' | 'expired', trialEndsAt, currentPeriodEnd }`. The warehouse organisation has no sites yet.
- Every site, camera, incident, share link, audit entry, invite, payment and notification log carries `orgId`. Selectors scope everything to `session.orgId`, like Django returning 404 outside the user's organisation.
- `counters: { incident: 43, alert: 9813, camera: 7, audit: … }` — every new id comes from a counter (closes BLK-03, STATE-09).
- `demo: { clockStartedAt: null, fastTimers: false, scriptedAlertFired: false, soundUnlocked: false }`.
- Tokens: share links get `token` (`ev_9c0e8f4a2d7b` active with PIN `4826`; `ev_4b7a1e2f9081` expired; add one revoked); email-acknowledge tokens (`ack_0042_hina` valid 24 h from 21:42:07, one used, one expired); invites get `token`; one verify-email token and one password-reset token, each with an expired twin.
- Sample-data fixes: INC-0040 timeline gains "21:41 Storeroom stream restored" and the Storeroom health bar shows a short reconnecting block at 21:40 (keeps decision D-02 consistent); the agent-offline sample uses `eventType: 'agent_offline'` and no tamper rule.
- Remove `scenarioState`. The old dev-toolbar states become real data: *new organisation* = an organisation with no sites; *trial ending* = `trialing` with `trialEndsAt` within 3 days; *expired* = `status: 'expired'`; *plan limit reached* = usage ≥ plan limit (derived, never stored).

### 5.5 Demo clock (`core/clock.js`)

- Demo time starts at **Friday 4 December 2026, 21:44:00 PKT** the first time a session starts (`demo.clockStartedAt = Date.now()`), and then advances in real time.
- `now()` returns a `Date`; `nowIso()`; formatting stays in `format.js` (Asia/Karachi, 24-hour).
- Everything that stamps a time uses `clock.now()`: new alerts, timeline entries, notes, audit entries, escalation, share-link expiry, lockout, pairing-code countdown, "Still watching?" timer (closes STATE-04).
- Fast timers (`demo.fastTimers`, set from the console helper) shorten: escalation 3 min → 10 s, live-view limit 15 min → 15 s, pairing code 15 min → 30 s, lockout 15 min → 30 s, scripted alert 20 s → 8 s.

### 5.6 Simulated real time (`mock/realtime.js`) — spec 12.11 shapes

`on(type, handler)` returns an unsubscribe function. `start()` is called **only by `app-shell`**. Messages use exactly the spec shapes:

```js
{ type: 'alert.new', alert: { id: 9813, incident: 'INC-0043', event_type: 'loitering', threat_level: 'medium',
  camera: 'Entrance', camera_id: 'cam-1', site: 'Saddar branch', detected_at: '2026-12-04T21:44:20+05:00',
  confidence: 0.78, snapshot_url: '#', rule: 'R-LOI-1' } }
{ type: 'incident.updated', incident: 'INC-0042', status: 'acknowledged', by: 'Hina Khan', at: '2026-12-04T21:44:31+05:00' }
{ type: 'evidence.ready', incident: 'INC-0042', kind: 'clip', url: '#' }
{ type: 'camera.status', camera_id: 'cam-4', status: 'offline', since: '2026-12-04T20:15:00+05:00' }
```

- `ingestAlert(alert)` in the store applies BR-14: the alert joins an open incident on the same camera (status new, acknowledged or investigating) or opens a new incident numbered from the counter; then `alert.new` is emitted.
- **Scripted scenario:** once per organisation per session, 20 s after the first member-app page loads (8 s with fast timers), emit the medium "Loitering in front aisle" alert on Entrance. Store `scriptedAlertFired` so navigation never repeats it.
- Every incident transition emits `incident.updated`; clip-ready emits `evidence.ready`; camera and agent changes emit `camera.status`.
- Pages subscribe to the events they display (dashboard feed and tiles, incident list, camera wall, live view recent alerts, notification dropdown). New items are prepended once; do not re-render the whole page.

### 5.7 Incident state machine (`core/incident-state.js`)

```js
ACTIONS = {
  acknowledge:  { from: ['new'],                                 to: 'acknowledged', perm: 'incident.handle' },
  investigate:  { from: ['acknowledged'],                        to: 'investigating', perm: 'incident.handle' },
  confirm:      { from: ['acknowledged', 'investigating'],       to: 'confirmed',     perm: 'incident.handle' },
  false_alarm:  { from: ['new', 'acknowledged', 'investigating'], to: 'false_alarm', perm: 'incident.handle', requires: 'reason' },
  resolve:      { from: ['confirmed', 'false_alarm'],            to: 'resolved',      perm: 'incident.handle', requires: 'note (confirmed only)' },
  reopen:       { from: ['resolved'],                            to: 'investigating', perm: 'incident.assign', within: '7 days of resolvedAt' },
}
availableActions(incident, user)  // only valid actions for status AND role
transition(incidentId, action, { reason, note })  // → { ok: true, incident } | { ok: false, error }
```

- Refused transitions return `{ ok: false, error: "This change isn't allowed from the current status." }` (spec 12.11) and change nothing.
- Every success writes a timeline entry with actor and demo time, an audit entry, updates `acknowledgedBy/At` when leaving `new`, stops escalation, and emits `incident.updated`.
- Adding the first note to an acknowledged incident moves it to investigating (spec 6.6).
- Status texts exactly: "New", "Acknowledged by Hina", "Investigating", "Confirmed", "False alarm", "Resolved" (closes SPEC-04).
- The alert bar, dashboard, incident list, incident detail and email-acknowledge page all call `transition()`; nothing else changes incident status.

### 5.8 Escalation and the alert bar

- Each critical or high incident in `new` has `escalation: { dueAt, count }`; `dueAt` = detected time + escalation minutes of its site (3 by default). INC-0042 detected 21:42:07 is therefore due at 21:45:07 — at demo start the bar shows **1:07**.
- One ticker in `app-shell` (1 s) checks all incidents of the organisation: when due, add the timeline entry "Escalated to owners and managers (email)", toast, `count + 1`, next `dueAt` + 3 min, stop after 3. State lives in the store, so the countdown is the same on every page and after a refresh (closes STATE-02).
- The bar shows the most serious unacknowledged **critical or high** incident (medium and low use toasts and feeds only — "calm by default"; record as D-08). Critical uses `aria-live="assertive"`, high `polite`.
- **Accessibility (A11Y-01):** the announced region contains only pill, event, camera and time, and is updated only when the incident changes. The countdown sits in a separate `<span aria-live="off">`; a visually hidden polite region announces "Escalates in 1 minute" and "Escalated" only.
- After Acknowledge: the bar turns green with "Acknowledged. Escalation stopped. Open the clip to decide if it's real." for 8 seconds (stored as `ui.lastAck { incidentId, at }`, so it survives navigation), then shows the next incident or hides.
- Phone (< 992 px): full-width red card with **Acknowledge** and **Watch clip** side by side, 44 px each.

### 5.9 Permissions (`core/permissions.js`)

One canonical vocabulary (closes STATE-10). Use only these names in `data-perm`, `data-perm-fallback` and code:

| Permission | Owner | Manager | Operator | Viewer | Staff |
|---|---|---|---|---|---|
| `dashboard.view`, `incident.view`, `analytics.view` | ✓ | ✓ | ✓ | ✓ | — |
| `live.view`, `clip.play` | ✓ | ✓ | ✓ | — | — |
| `incident.handle` (acknowledge, notes, status) | ✓ | ✓ | ✓ | — | — |
| `incident.assign` (assign, bulk close, reopen) | ✓ | ✓ | — | — | — |
| `ai.summary` (AI summary, PDF report) | ✓ | ✓ | ✓ | — | — |
| `evidence.share` | ✓ | ✓ | — | — | — |
| `evidence.legal_hold` | ✓ | — | — | — | — |
| `site.manage`, `site.arm`, `team.manage` | ✓ | ✓ | — | — | — |
| `billing.manage`, `org.manage`, `audit.view` | ✓ | — | — | — | — |
| `analytics.export` | ✓ | ✓ | — | ✓ | — |
| `ops.access` | — | — | — | — | ✓ |

Page permissions: dashboard, camera wall, sites list, site detail, camera detail → `dashboard.view` (edit controls need `site.manage`); live view, live grid → `live.view`; incident list and detail → `incident.view`; report → `ai.summary`; new site, discovery, add camera, webcam page → `site.manage`; analytics → `analytics.view`; profile and notifications → any member; organisation → `org.manage`; team → `team.manage`; billing → `billing.manage`; audit → `audit.view`; all ops pages → `ops.access`.

The 403 card: title "You don't have access to this page", body "Your role (Operator) can't open Billing. Ask an owner if you need it.", one button **Back to dashboard**. No role-switch button.

### 5.10 Toasts and flash messages (`core/toast.js`, `core/flash.js`)

- One API: `showToast({ level, title, body, action: { label, route, params }, duration })`. Levels: `success`, `info`, `warning`, `error` for interface feedback; `critical`, `high`, `medium`, `low` for alerts only. Replace all 22 `toast.show(…)` calls (closes BLK-01).
- `flash(level, title, body)` saves to `sessionStorage`; every shell shows pending flashes after mounting. Use it whenever a message comes right before a navigation (closes NAV-11).

### 5.11 Rendering conventions (Phase 2 readiness)

- **Repeated items:** an in-page `<template id="…-tpl">` whose markup is the final markup; fill with `render.renderList(container, template, items, customise)`.
- **Text values:** `data-field="path"` (dot paths into the item, e.g. `data-field="camera"`, `data-field="site.name"`).
- **Attribute values:** `data-bind-href="url"`, `data-bind-aria-label="label"`, `data-bind-datetime="iso"` (attribute name after `data-bind-`).
- **Badges and other components:** `<span data-slot="threat-badge" data-slot-field="level"></span>`, filled by `render.createThreatBadge()` etc. In Phase 2 these become template tags such as `{% threat_badge incident.level %}` (spec 14.1 `core/templatetags/threat.py`).
- **Escaping:** values always go in with `textContent` or `setAttribute`. `escapeHtml()` stays for the rare static-markup case.
- Document every convention and its Django equivalent in `docs/PHASE2_CONVERSION.md`.

### 5.12 What the mockup layer becomes

| Removed | Replacement |
|---|---|
| Reviewer hub `index.html`, `hub.js` | redirect to landing (4.4) |
| Style guide page and links | none (components are documented in `components.css` comments) |
| Dev toolbar | demo log-ins (5.2) + console helper (below) |
| Role switch in 403 card | "Back to dashboard" only |
| `?role/?state/?fast/?site/?limit` overrides | session, data, console helper |
| In-page demo controls (MOCK-03) | removed; states reachable by `?view=`, tokens or console helper; listed in `docs/STATES.md` |
| Printed and pre-filled demo PIN, 2FA code, demo user list | README "Demo accounts" only |
| "Phase 1", "mockup", "simulate" wording | product wording; Django-admin card text: "Django admin opens here when the server is running." |
| `docs/screenshots/`, `docs/BACKLOG.md` | screenshots go in each milestone's walkthrough, not in the repository |

**Console helper `mock/demo.js`** (deleted in Phase 2): `app.js` imports it dynamically only when `localStorage.getItem('perceptra.dev') === '1'`. It exposes `window.perceptraDemo` and prints its help with `console.table`:

```js
perceptraDemo.trigger('critical_robbery' | 'high_weapon' | 'medium_loitering' | 'low_tamper'
                      | 'camera_offline' | 'agent_offline' | 'clip_ready')
perceptraDemo.subscription('active' | 'trial_ending' | 'expired')
perceptraDemo.fastTimers(true | false)
perceptraDemo.sound(true | false)
perceptraDemo.loginAs('bilal@alnoor.example')   // skips password and 2FA
perceptraDemo.reset()                            // resetToSeed() + logout
```

No visible UI, no floating button.

---

## 6. Milestones

Each milestone: one branch (`fix/R3-unbreak`), small Conventional Commits (`fix(auth): use showToast in login flow`), the checks in Section 8, screenshots at 1280 and 360 px in the milestone walkthrough, a report in `docs/PROGRESS.md`, then merge into `main` and continue. Each task lists the audit IDs it closes.

### R0 — Safety and baseline

1. Make sure `main` is clean and pushed. Tag the current state `v0.1.0-mockup` if that tag does not exist.
2. Reproduce BLK-01 … BLK-04 locally and note the steps in the R0 report.
3. Write your plan for R1–R10 (task list with branches) and the risks you see at the top of `docs/PROGRESS.md`, then continue with R1.

### R1 — Restructure (ARCH-02; prepares ARCH-04)

1. `git mv templates frontend/templates`, `git mv static frontend/static`; keep `index.html` for now.
2. Rename the three app partials (4.2) and update every `data-include`.
3. Move page modules into area folders (4.2), fix their imports and each page's `<script src>`.
4. Create `backend/README.md` (4.5), `tools/README.md`, `docs/prompts/` (put this prompt there) and `docs/audits/` (put the audit PDF there).
5. Update README run instructions to `python -m http.server 8000 -d frontend`.
6. **Acceptance:** every page opens at its new location with zero console errors; `git log --follow` works on moved files; no other behaviour changed.

### R2 — Remove the mockup layer (MOCK-01…05, BLK-04, DS-06; part of SEC-03)

1. Delete the hub, style guide, their JS, the dev toolbar partial and the dev-toolbar code in `app.js`. Replace `frontend/index.html` (4.4).
2. Remove every link to them: app top bar "Developer Hub", phone More sheet "Night Scan Style Guide" and "Developer Hub", public nav "Style Guide", footer "Night Scan Design System" and "Phase 1 Developer Hub", bare header "Hub", 404 "Developer Hub".
3. Remove `applyUrlQueryOverrides()` from the store.
4. Remove in-page demo controls (full list in the audit, MOCK-03): login demo users, "Simulate wrong login", printed 2FA code; verify-email "Simulate clicking…" and preview links; password-reset-sent "Open mock reset link"; lockout "Fast-forward"; share-portal PIN hint, pre-filled PIN and preview links; email-ack and accept-invite state links; incident list "Preview loading state"; incident detail incident switcher; live view "Simulate Stream Limit"; camera detail "Simulate: …" dropdown; webcam "Simulate state" group, "Phase 1 Local Preview" badge and "Synthetic demo feed" option; sites "Simulate heartbeat"; verify "Simulate tampered file"; profile "Enter any 6 digits … Phase 1"; pricing "Phase 1 Prototype Notice".
5. Keep each removed state reachable for developers (by `?view=`, token, or later the console helper) and list it in a first version of `docs/STATES.md`.
6. Rewrite prototype wording (rule 14). Footer bottom line: "© 2026 Perceptra · Karachi" (a neutral university credit line is fine; no "Phase 1" or "mockup").
7. Delete `docs/screenshots/` and `docs/BACKLOG.md`; add `docs/screenshots/` to `.gitignore`.
8. **Acceptance:** `grep -ri -E "mockup|developer hub|style ?guide|phase 1|simulate" frontend/templates frontend/static/js` returns only the checkout notice and code comments; visiting `share_portal.html?view=expired` and then the dashboard no longer changes the dashboard.

### R3 — Unbreak (BLK-01, BLK-02, BLK-03, NAV-11, STATE-01 first part, DS-04, DOC-02 first part)

1. **Toast API:** implement 5.10; replace all `toast.show(` calls; add `core/flash.js`; convert every "toast then redirect" to `flash()` + redirect.
2. **Badge classes:** define the canonical classes from Appendix B in CSS; migrate markup and JS (`pc-device-night-online` → `pc-device-online on-night`; old `pc-badge-critical…` → `pc-threat-…`; device states out of `pc-status-*`; `pc-dialog-head/foot` → `pc-dialog-header/footer`); map each `pc-pill--*` use to a semantic variant (`--success`, `--info`, `--neutral`, `--warning`, `--danger`) by meaning, never by threat level.
3. **Semantic colours (DS-04):** "Verified", "Armed" and other positive states use success or cyan tints; threat classes only for threat levels.
4. **Duplicate incidents (quick fix):** move the incident counter and a `scriptedAlertFired` flag into the store; start realtime only when `data-layout="app"`. (R5 completes the real-time rework.)
5. Write `tools/check_css_classes.py` (Section 8.2) and `tools/check_links.py` (first version: file targets exist).
6. **Acceptance:** log in as Bilal reaches the dashboard; after visiting ten pages there is exactly one INC-0043; badges show their colours on dashboard, incident list, toasts, camera wall and ops pages; no toast appears on public or bare pages; `check_css_classes.py --undefined-only` passes.

### R4 — Session, routing and guards (NAV-01, NAV-02, NAV-03, NAV-05, NAV-08, NAV-09, NAV-10, SPEC-02)

1. Implement `core/session.js` (5.2) and split `MEMBERS` into `USERS` + `MEMBERSHIPS` (5.4) so identity comes from the user, not the role.
2. Split `accounts.js` into the modules in 4.1 (`_shared.js` keeps password-rule and field helpers).
3. **Log in:** generic error "Email or password is incorrect."; 2FA step with copy "Enter the 6-digit code from your authenticator app."; lockout after 5 failures; remember-me; `?next=` handling; role-based landing; flash "Welcome back, Hina."
4. **Log out:** every "Log out" item calls `session.logout()` and goes to log-in with the flash.
5. Implement guards in the shells (5.1) and the 403 card (5.9). Add the not-found state (5.3).
6. Implement `core/urls.js` (5.3); replace every `data-href`, raw page href and JS-built page URL with named routes; standardise parameters; remove fallbacks to default ids; write list filters and tabs to the URL with `replaceState`.
7. **Camera links (NAV-03):** live view, webcam page and camera detail all use `id`; the webcam page loads the camera from `id` and shows not-found for non-webcam cameras.
8. **Menus (NAV-05):** avatar menu = Profile, Notifications, Switch organisation (submenu listing the user's memberships; switching calls `session.switchOrganisation()` and reloads the dashboard with a flash), Log out. Remove "Tenant dashboard" from the ops sidebar.
9. **Public CTAs (NAV-08):** landing primary "Start free trial" → `accounts:signup`; secondary "See how it works" → `#how-it-works`; "Try webcam mode" → `#camera-modes`; remove "Explore live demo". Pricing plan buttons → `accounts:signup?plan=<id>` (logged out) or `settings:billing` (owner logged in). Footer: Product (Overview, Pricing, How it works), Evidence (Verify a file), Account (Log in, Start free trial). No dashboard, webcam, share-portal or email-ack links on public pages.
10. **Acceptance:** J11 and J12 pass (Section 7); from camera 1 detail, Open live view and Broadcast open camera 1; opening `incident_detail.html?id=INC-9999` shows not-found; a logged-out visit to `monitoring/dashboard.html` returns there after log-in.

### R5 — Store v2, clock, real time, incident state (STATE-01…10, completes BLK-03/BLK-04)

1. Store v2 with immutable updates, deep freeze, slice subscriptions, schema and seed versions, `orgId` scoping, counters (5.4).
2. `core/clock.js` and replace every `new Date()` used for product timestamps (5.5).
3. `core/selectors.js`: `openIncidents(state, scope)`, `openIncidentCount`, `alertsToday`, `camerasOnline`, `planUsage`, `onboardingProgress`, `mostSeriousUnacknowledged` … Use them in the sidebar badge, incident-list header, dashboard tiles, banner sentence and plan card so the numbers always agree (STATE-06). "Open" means status new, acknowledged, investigating or confirmed.
4. Real time with spec shapes, `ingestAlert`, scripted alert once, page subscriptions (5.6).
5. Incident state machine (5.7) and escalation + alert bar (5.8).
6. Canonical permission vocabulary (5.9): update every `data-perm`, `data-perm-fallback` and code check; update `docs/ROUTES.md`.
7. Subscription states from organisation data; remove `scenarioState` (5.4).
8. Sample-data fixes (5.4) and the console helper `mock/demo.js` (5.12).
9. **Acceptance:** J3 and J4 pass; escalation countdown identical across pages and after refresh; times in new timeline entries continue from 21:44; `perceptraDemo.trigger('critical_robbery')` makes the bar, badge, feed, list, bell and toast agree immediately; typing a note while an alert arrives keeps the text.

### R6 — Layout shells and chrome (NAV-04, NAV-06, NAV-07, NAV-12, NAV-13, NAV-14, ARCH-03, A11Y-01, A11Y-04)

1. `layouts/*-shell.js` (5.1); `app.js` only loads partials and picks the shell.
2. **Ops chrome:** new `ops_topbar.html` ("Platform administration" label, a health chip linking to `ops:platform#health`, avatar menu with name, "Platform admin", Log out) and `ops_bottom_nav.html` (Platform, Model Lab, Labelling, AI usage, More → Organisations, Health, Django admin, Log out). Ops pages never include the alert bar. Ops sidebar highlights Organisations/Health by hash; the labelling count comes from data.
3. **Public nav:** Bootstrap collapse menu for < 768 px with a 44 px toggle (`aria-controls`, `aria-expanded`); links Product, Pricing, Verify evidence, Log in, Start free trial.
4. **Bare header:** logo only. The "Verified chain of custody" badge appears only on an unlocked share portal and a matched verify result.
5. **App bottom nav:** map `data-nav` to items; Sites, Settings, Webcam and Live grid pages mark **More** as active; More sheet lists Sites, Live grid, Settings, Team (perm), Billing (perm), Log out.
6. **Notifications:** bell dropdown rendered from the store (last 8 alerts, unread dot, "Mark all read", "View all incidents"); phone bell opens the same list in a sheet; labels update with counts.
7. **Branch switcher:** items rendered from the organisation's sites with live online counts; "Add new site" for `site.manage`. With **All sites** selected the Armed control opens a small menu listing each site with its own Arm/Disarm instead of toggling one site.
8. **Alert bar accessibility** (5.8) and dynamic aria-labels for counts; canvases get `role="img"` and `aria-label` "Cash counter camera, 21:42:07".
9. **Acceptance:** platform admin never sees tenant data; at 360 px every page has exactly one active bottom item; public phone menu works with keyboard; NVDA/VoiceOver (or Chrome's accessibility tree) shows the alert announced once.

### R7 — Phase 2 readiness (ARCH-01, SEC-01)

Convert every repeated item to `<template>` + `data-field` (5.11) and remove data from `innerHTML`. Do it page by page, one commit per page:

| Page | Repeated items to convert |
|---|---|
| Dashboard | camera tiles, feed items, open-incidents rows, sites rows, onboarding steps |
| Camera wall / live view / live grid | tiles, recent alerts, camera picker rows, grid tiles |
| Incident list | filter chips, table rows, phone cards, bulk-action summary |
| Incident detail | action buttons, notes, timeline entries, snapshot strip, detection facts, assignee options, share-link rows |
| Report (print) | timeline rows, snapshot grid, fingerprint rows |
| Sites list / site detail | site cards and camera chips, cameras table, per-camera fps rows, schedule range rows |
| Discovery / add camera | discovered devices, brand presets |
| Camera detail | zones list, points table rows, detector cards, health segments, health events |
| Analytics | data tables under charts, NL-search chips |
| Settings | sessions, memberships, team members, invites, plan cards, usage meters, downgrade checklist, payments, audit rows |
| Public | pricing cards and comparison rows, share-portal snapshots and fingerprints |
| Ops | organisations, failed jobs, failed notifications, AI usage rows, model versions, disagreements, confusion-matrix cells, labelling queue |
| Partials | notification items, branch switcher items |

**Acceptance:** `grep -n "innerHTML" -r frontend/static/js` shows no template literal containing `${`; `incident_list.html?q=<img id=pwned src=x>` renders the text literally; every list page has at least one `<template>`; `docs/PHASE2_CONVERSION.md` lists each template with its future `{% for %}`.

### R8 — Design-system compliance and CSS split (DS-01, DS-02, DS-03, DS-05, DS-06, ARCH-04, ARCH-05, part of A11Y-03)

1. Split `perceptra.css` into the six files (4.3); move the three page `<style>` blocks (report, discovery, incident list) into `pages.css`; update every page head.
2. Replace the 122 stock buttons using this mapping, keeping **one primary button per card or bar**:

| Stock class | Replace with |
|---|---|
| `btn btn-primary` | `btn-pc` (the main action) or `btn-pc-tint` |
| `btn btn-outline-primary`, `btn-outline-secondary`, `btn-warning`, `btn-outline-warning`, `btn-dark` (light surface) | `btn-pc-tint` |
| `btn btn-outline-success` | `btn-pc-confirm` |
| `btn btn-danger`, `btn-outline-danger` | `btn-pc-danger` |
| `btn btn-outline-light`, `btn-dark` (on night or gradient) | `btn-pc-on-ghost` / `btn-pc-on` |
| `btn btn-link` | `pc-link-button` (indigo text, 44 px target, focus ring) |
| `btn-sm` on any of the above | remove; size comes from the design system (44 px) |

3. Replace the 118 inline styles with classes; only JavaScript-set dynamic values remain.
4. `core/tokens.js` exports the token values for canvas and Chart.js (read once with `getComputedStyle`); replace the off-token hex colours (#E2E8F0, #F1F5F9, #F8FAFC, #334155, #CBD5E1, #475569, #06B6D4, #F59E0B …).
5. One page-header pattern (eyebrow, `h1.pc-page-title`, sub-text, actions, optional breadcrumb) on every app and ops page; style `.pc-breadcrumb`.
6. Delete `.btn-perceptra`, the `sg-toast-stack` container, duplicate `.pc-table-stack` and `dialog::backdrop` blocks, and `ensureSkipLink()` (every page already has its skip link).
7. Widen or shorten the incident-list date filter so its text is never cut.
8. **Acceptance:** `tools/check_css_classes.py` passes in full mode (no undefined classes, no stock buttons, no `style=` attributes, no page `<style>`, no off-token hex outside `tokens.css`); visual check of every page at 1280 and 360 px.

### R9 — Spec conformance, copy and security (SPEC-01…04, SEC-02, SEC-03, SEC-04, A11Y-02, A11Y-03)

1. **Sign-up (SPEC-01):** fields first name, last name, email, password, organisation name, business type (Retail shop, Mobile & electronics, Pharmacy or clinic, Warehouse, Office, Other); selected plan chip from `?plan=`; four live password hints (10+ characters, not a common password, not all numbers, not similar to the email); duplicate email error exactly "An account with this email already exists. Log in or reset your password." Submit (600–900 ms loading) creates user, organisation (`trialing`, 14 days from the demo date), owner membership and session, then goes to the dashboard in the new-organisation state with a banner "Verify your email: we sent a link to …. Resend".
2. **Verify email:** `accounts:verify_email?token=` shows verified (link to dashboard) or expired (Resend). The `emails/verify_email.html` button links there with the demo token.
3. **Password reset:** request → sent ("If an account exists for that email, we sent a link.") → `emails/password_reset.html/.txt` (new) links to confirm with a token → confirm (four rule hints, match check, "expired or used link" state) → done → log in.
4. **Accept invitation (SPEC-03):** reads the invite by `token`; shows organisation and **the invited role**; new user sets name and password, existing user just joins; expired after 7 days with the copy "This invitation has expired. Ask the person who invited you to send a new one."; success logs in as the new member and lands on the dashboard. `emails/invite.html` links there.
5. **Share evidence (SEC-02, SEC-03):** the success panel shows link and PIN **once** with the exact copy "Copy this link now. For security, it won't be shown again. Send the PIN separately, for example by phone."; the links list shows recipient, created, expires, views, status and Revoke only. The portal opens by `token`: empty PIN field, PIN 4826 for the demo link, 5 wrong attempts lock it for 15 minutes; expired and revoked tokens show their messages.
6. **Email acknowledge (SEC-04):** `public:email_ack?token=` resolves recipient and incident; the Acknowledge button submits a form (no action on page load); done shows "Acknowledged by Hina · 21:44:31"; reuse shows "already used" with who and when; after 24 h shows expired. `emails/alert.html` Acknowledge button links with the demo token.
7. Exact status texts everywhere (SPEC-04).
8. Labels for the zone points table ("Point 3, x %") and the share-link field (A11Y-02); remaining touch targets ≥ 44 px (A11Y-03).
9. **Acceptance:** J1, J2, J5, J6 and J7 pass.

### R10 — Complete journeys, docs and release (DOC-01, DOC-02; verifies everything)

1. Create `docs/FLOWS.md` from Section 7 and wire anything still missing.
2. Run all twelve journeys at 1280 px and 360 px in Chrome and at least one of Firefox or Safari; fix what fails.
3. Finish `tools/check_links.py` (route names exist, targets exist, no `href="#"` without `data-url` or a handler) and add `tools/check_copy.py` (rule 14 words, allow-list for the checkout notice). All three tools pass.
4. Rewrite `README.md`: what Perceptra is, how to run, demo accounts table, the twelve journeys (links to FLOWS.md), console helper, folder structure, tools, Phase 2 plan.
5. Update `docs/ROUTES.md` (route name, file, Django URL, view, layout, permission), `docs/PHASE2_CONVERSION.md`, `docs/STATES.md`, `docs/DECISIONS.md` (D-06 frontend/backend layout, D-07 users and memberships, D-08 alert bar levels, D-09 console helper replaces dev toolbar, D-10 `?view=` states, D-11 demo clock and fast timers, D-12 Django-admin placeholder copy).
6. When every check passes, merge, tag `v0.2.0-frontend`, and **stop**: give me the final report (all 58 audit IDs closed, twelve journeys passed, screenshots).

---

## 7. The Twelve User Journeys (copy into `docs/FLOWS.md` as checklists)

Every journey must work at 1280 px and 360 px with **zero console errors**, no dead links, correct names and times, and the same numbers on every screen.

**J1 · Visitor starts a trial.** Landing (phone menu works) → Pricing → "Start Business trial" → sign-up shows the plan chip → fill the form (try `hina@alnoor.example` first to see the duplicate error) → submit → dashboard of the new organisation: onboarding checklist "Welcome to Perceptra. Four steps to your first alert: create a site, connect a camera (webcam or agent), draw zones, check your alert email.", verify-email banner, plan card "Trial · 14 days left", no alert bar, no simulated alerts.

**J2 · New owner completes onboarding.** Checklist step 1 → New site (unique-name check) → site detail opens the pairing modal with K7Q4-M2XD and a 15-minute countdown → step 2 → Add camera → choose "This device's webcam" → webcam page asks for the camera and shows "Sending · 8 fps" (or choose CCTV → presets build the RTSP URL → camera detail → Test connection success) → step 3 Zones tab → draw a cash-counter zone (self-intersection shows the exact error) → Save → step 4 Notifications → Send test email → checklist shows 4/4 and can be dismissed.

**J3 · Owner handles a critical alert.** Log in as Hina (2FA) → dashboard with the red bar for INC-0042 counting down from 1:07 → Acknowledge on the bar → green confirmation → Open clip → incident detail (clip player keyboard works) → Investigate → add a note → Confirm → Generate AI summary (loading, label, allowance counter) → Report (PDF) opens the print page → Share evidence (3 days, PIN 4826, recipient) → link shown once → Resolve with a note. Dashboard, incident list, bell and sidebar badge all reflect each step, and the timeline lists every step with actor and demo time.

**J4 · Escalation.** Log in as Ali, leave INC-0042 unacknowledged, move between pages: the countdown never resets; at 21:45:07 the timeline gets "Escalated to owners and managers (email)" and a toast; it repeats every 3 minutes up to 3 times (10 s with fast timers).

**J5 · Police receive evidence.** Open the share link from J3 (or `ev_9c0e8f4a2d7b`) on a phone → empty PIN gate → wrong PIN five times → locked → correct PIN later → facts, clip, snapshots, Download report, fingerprints, "How to verify these files" → Verify page → drop `static/img/demo/evidence-sample.jpg` → "Matches INC-0042 clip, captured 21:42:07"; drop any other file → the exact failure copy. Expired and revoked tokens show their messages. No app chrome, no tenant toasts.

**J6 · Acknowledge from email.** Open `emails/alert.html` (subject line in the file) → Acknowledge → one-tap page with facts and snapshot → Acknowledge → "Acknowledged by Hina · …" → open the same link again → already used → expired token shows the expired message.

**J7 · Manager invites a teammate.** Log in as Ali → Settings → Team → Invite (Owner role not offered to managers) → pending invite appears with Resend/Cancel → open `emails/invite.html` → accept page shows the organisation and the invited role → set name and password → lands on the dashboard as the new member with that role's permissions.

**J8 · Night guard watches cameras.** Log in as Bilal → Cameras → wall refreshes snapshots every 30 s, offline camera shows "No signal" → click a tile → live view of **that** camera with overlay toggles and "640×360 · 8 fps · 1 of 4 streams" → "Still watching?" after 15 minutes (15 s fast) with Keep watching / Stop → Live grid within the plan's stream limit; one more tile shows the limit message → topbar shows a read-only Armed chip.

**J9 · Viewer reviews and exports.** Log in as Sana → dashboard without action buttons → incident list without acknowledge or bulk close → incident detail shows snapshots only (no clip playback or downloads) → Analytics: period 30 days, every chart's "Show data" table, Export CSV downloads a real file → typing the live-view URL shows the 403 card.

**J10 · Owner changes plan.** Log in as Hina → Billing → usage meters → change to Starter → downgrade asks which cameras to disable first → checkout dialog "Simulated — no money is charged" → payment history gains a row → plan card and limits update → Add camera now shows "Your Starter plan allows 4 cameras. Upgrade to add more, or disable a camera first."

**J11 · Platform admin.** Log in as Usman (2FA) → lands on the Platform page with ops chrome only → Model Lab tabs, shadow comparison, upload dialog shows a SHA-256 → Labelling with keys 1–6 → Django admin placeholder → Log out → log-in page with the flash.

**J12 · Sessions, errors and switching.** Logged out, open the dashboard URL → log-in → returns to the dashboard; open an unknown incident → not-found state; open a missing page → 404 with a link to the landing page (or dashboard when logged in); Hina switches to Al-Noor Distribution Warehouse → empty Manager workspace, no Billing → switch back; Log out from the phone More sheet.

---

## 8. Quality Gates

### 8.1 Definition of done for every milestone

- [ ] The listed audit IDs are fixed and re-tested the way the audit found them.
- [ ] Zero console errors and warnings on every page touched, at 1280 and 360 px.
- [ ] The tools that exist so far pass.
- [ ] Rules in Section 3 hold for every file touched.
- [ ] Design system: tokens only, correct button kinds, threat badges never gradient, one primary button per card or bar.
- [ ] Accessibility: visible labels, keyboard reachable, visible focus, dialogs trap and return focus, colour never the only signal, reduced motion respected.
- [ ] Responsive at 360, 768 and 1280 px, no horizontal page scroll, touch targets ≥ 44 px.
- [ ] Docs updated (ROUTES, STATES, DECISIONS, PHASE2_CONVERSION as relevant).
- [ ] Screenshots at 1280 and 360 px of every changed page in the milestone walkthrough, checklist ticked in `docs/PROGRESS.md`, branch merged into `main`.

### 8.2 The three tools (Python 3 standard library; run from the repository root)

- `python tools/check_links.py` — parses every HTML file under `frontend/templates`; checks that relative `href`/`src` targets exist, that every `data-url` name exists in the route table of `core/urls.js` (read with a regular expression), and that no `<a href="#">` lacks `data-url` or a documented handler attribute. Exit code 1 on any problem.
- `python tools/check_css_classes.py [--undefined-only]` — collects classes from HTML `class` attributes and from JS (`className`, `classList.*`, `class="…"` in templates) and compares them with selectors in `frontend/static/css/*.css` (ignoring Bootstrap and Bootstrap Icons names by prefix list). Full mode also fails on stock `btn btn-*` buttons, `style="` attributes, `<style>` blocks in templates, and hex colours outside `tokens.css` (canvas and chart code must use `tokens.js`).
- `python tools/check_copy.py` — fails if product templates or JS strings contain the words in rule 14 (case-insensitive), except the allow-listed checkout notice and code comments.

---

## 9. Git and GitHub Workflow

- One branch per milestone from an up-to-date `main`: `chore/R1-restructure`, `chore/R2-remove-mockup`, `fix/R3-unbreak`, `feat/R4-session-routing`, `refactor/R5-store-realtime`, `feat/R6-layout-shells`, `refactor/R7-templates`, `style/R8-design-system`, `fix/R9-spec-security`, `docs/R10-journeys-release`.
- Conventional Commits, 72-character summary, imperative mood, one logical change per commit, push every 1–3 commits. Scopes: `structure`, `auth`, `routing`, `store`, `realtime`, `incidents`, `layout`, `dashboard`, `cameras`, `sites`, `settings`, `public`, `ops`, `css`, `a11y`, `docs`, `tools`.
- Reference audit IDs in commit bodies (`Closes-audit: NAV-03`).
- Never commit straight to `main`, never force-push, never rewrite published history, never fake authorship or `Co-authored-by` lines.
- When a milestone's checks pass, merge its branch into `main` yourself (I approve git commands when Antigravity asks), then start the next milestone's branch from the updated `main`. A GitHub pull request is optional; if you open one, include the screenshots.

---

## 10. Never Do These

- Add a backend, database, real API or any network call other than local partials.
- Use npm, Node, bundlers, frameworks, jQuery, Tailwind, Sass or CDNs.
- Leave any visible demo control, demo credential, prototype wording or floating developer button in the product UI.
- Let a URL parameter change global state.
- Put data into `innerHTML`, or build list markup as template strings.
- Fall back silently to a default incident, camera or site when an id is missing.
- Change an incident's status anywhere except through `transition()`.
- Use stock Bootstrap button variants, inline styles, page `<style>` blocks or colours outside the tokens.
- Use the gradient on threat levels, statuses or the alert bar; make the brand colour red, orange, yellow or green; use threat colours for non-threat meanings.
- Add animations beyond what already exists (that is the next round).
- Mention or build anything for Telegram.

---

## 11. Your First Actions (in order)

1. Read this prompt, the audit report (all 58 findings), and spec Chapter 12, Sections 6.6 and 11.4, Appendices B, C and F.
2. Do **R0**: tag, reproduce the four Blockers, and write your plan for R1–R10 with risks in `docs/PROGRESS.md`.
3. Do R1 → R10 in order. Finish and verify each milestone (Section 8) before starting the next; do not wait for my approval between milestones.
4. After `v0.2.0-frontend` is tagged, stop. The animation guide (`docs/ANIMATION_GUIDE.md`) is the next round.

---

## Appendix A — Audit finding → milestone

| ID | Milestone | | ID | Milestone | | ID | Milestone |
|---|---|---|---|---|---|---|---|
| BLK-01 | R3 | | STATE-01 | R3, R6 | | MOCK-01 | R2 |
| BLK-02 | R3 | | STATE-02 | R5 | | MOCK-02 | R2 |
| BLK-03 | R3, R5 | | STATE-03 | R5 | | MOCK-03 | R2 |
| BLK-04 | R2, R5 | | STATE-04 | R5 | | MOCK-04 | R2 |
| NAV-01 | R4 | | STATE-05 | R5 | | MOCK-05 | R2 |
| NAV-02 | R4 | | STATE-06 | R5 | | SEC-01 | R7 |
| NAV-03 | R4 | | STATE-07 | R5 | | SEC-02 | R9 |
| NAV-04 | R6 | | STATE-08 | R5 | | SEC-03 | R2, R9 |
| NAV-05 | R4 | | STATE-09 | R5 | | SEC-04 | R9 |
| NAV-06 | R6 | | STATE-10 | R5 | | A11Y-01 | R6 |
| NAV-07 | R6 | | DS-01 | R8 | | A11Y-02 | R9 |
| NAV-08 | R4 | | DS-02 | R8 | | A11Y-03 | R8, R9 |
| NAV-09 | R4 | | DS-03 | R8 | | A11Y-04 | R6 |
| NAV-10 | R4 | | DS-04 | R3 | | SPEC-01 | R9 |
| NAV-11 | R3 | | DS-05 | R8 | | SPEC-02 | R4 |
| NAV-12 | R6 | | DS-06 | R2, R8 | | SPEC-03 | R9 |
| NAV-13 | R6 | | ARCH-01 | R7 | | SPEC-04 | R5, R9 |
| NAV-14 | R6 | | ARCH-02 | R1 | | DOC-01 | R10 |
| | | | ARCH-03 | R6 | | DOC-02 | R3, R10 |
| | | | ARCH-04 | R1, R8 | | | |
| | | | ARCH-05 | R8 | | | |

## Appendix B — Canonical badge and helper classes (define in `components.css`)

| Class | Look |
|---|---|
| `.pc-badge` | base: Inter 600 12 px, pill, icon/glyph + word |
| `.pc-threat-critical` / `-high` / `-medium` / `-low` | `#B42318` on `#FEE4E2` / `#C4320A` on `#FFEAD5` / `#B54708` on `#FEF0C7` / `#475467` on `#F2F4F7`; `--solid` variant for the alert-bar pill |
| `.pc-status-new` / `-acknowledged` / `-investigating` / `-confirmed` / `-false-alarm` / `-resolved` | indigo tint / success tint / cyan tint / critical tint / low tint / success tint |
| `.pc-device-online` / `-offline` / `-reconnecting` / `-tampered` / `-disabled` | green / red / amber / amber / grey tints, each with a word |
| `.on-night` (modifier on device badges) | online `rgba(2,122,72,.35)` + `#A7F3D0`; offline `rgba(180,35,24,.35)` + `#FECDCA`; reconnecting/tampered `rgba(181,71,8,.35)` + `#FEDF89` |
| `.pc-pill` + `--success` / `--info` / `--neutral` / `--warning` / `--danger` | ops and system states (model active, shadow, retired, job failed …) |
| `.pc-badge-neutral` | grey tint for counts and labels |
| `.pc-dot-pulse` | small status dot (static now; the animation guide adds the pulse) |
| `.pc-breadcrumb`, `.pc-page-header` | page header pattern (R8) |
| `.pc-camera-caption`, `.pc-camera-overlay-top` | caption strip and top overlay on camera tiles |
| `.pc-dialog-header`, `.pc-dialog-body`, `.pc-dialog-footer` | dialog regions (replace `-head`/`-foot`) |
| `.pc-hash` | monospace fingerprint text, wraps safely |
| `.pc-link-button` | inline text action, indigo, 44 px target, focus ring |
| `.pc-not-found`, `.pc-access-denied` | in-shell not-found and 403 cards |

## Appendix C — `docs/STATES.md` starter list

| Page | State | How to reach it |
|---|---|---|
| Dashboard | new organisation | sign up, or switch Hina to the warehouse organisation |
| Dashboard | trial ending / expired | `perceptraDemo.subscription('trial_ending' \| 'expired')` |
| Dashboard | plan limit reached | change plan to Starter in Billing |
| Incident list | loading skeleton | `?view=loading` |
| Live view | stream limit / still watching | open one more stream than the plan allows / fast timers |
| Camera detail | test success, auth failure, unreachable | Test connection with the presets documented in STATES.md (e.g. password `wrong` → auth failure, IP `192.168.1.64` → unreachable) |
| Webcam page | HTTPS required / permission denied / webcam limit | open over plain HTTP from another host / deny permission / add a second webcam on Starter |
| Verify email | verified / expired | token `ve_ok_demo` / `ve_expired_demo` |
| Password reset confirm | valid / expired or used | token `pr_ok_demo` / `pr_used_demo` |
| Accept invitation | valid / expired / used | invite tokens in `data.js` |
| Share portal | PIN gate / unlocked / expired / revoked / locked | tokens in `data.js`; five wrong PINs |
| Email acknowledge | confirm / done / used / expired | ack tokens in `data.js` |
| Log in | 2FA step / lockout | Hina or Ali / five wrong passwords |
| Errors | 404 / 500 | open a missing page / `errors/500.html` |
