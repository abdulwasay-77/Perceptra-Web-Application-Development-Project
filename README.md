# Perceptra — AI security for CCTV and webcams

Perceptra turns the cameras a shop already has (or any webcam) into a security guard that spots weapons, robberies, fights, after-hours intrusion, loitering and camera tampering, and alerts the owner within seconds with a verifiable 10-second clip.

**This repository holds the Phase 1 frontend** (no backend yet): every page of the specification as working HTML, CSS and plain JavaScript, built on the Night Scan design system (Specification v1.1, Chapter 12). The motion foundation (phase A0 of `docs/ANIMATION_GUIDE.md`) is in place; phases A1–A6 are not yet applied.

## Run it

No build step and no database.

```bash
python -m http.server 8000        # from the repository root
```

Open <http://localhost:8000/> — it forwards to the page index (`frontend/index.html`). Good starting points:

- Dashboard: `frontend/templates/monitoring/dashboard.html`
- Landing page: `frontend/templates/public/landing.html`
- Style guide: `frontend/templates/styleguide.html`

A local server is needed because shared partials (sidebar, top bar, alert bar…) are loaded with `fetch()`.

## Try the demo

Every page has a **Demo** button:

- **View as** Owner, Manager, Operator or Viewer (permissions follow Spec 11.4).
- **Send event**: critical robbery, high weapon, medium loitering, low tamper, camera or agent offline/online, clip ready.
- **Organisation state**: normal, new organisation, trial ending, subscription expired, plan limit reached.
- **Fast timers**: 10-second escalation, 15-second "Still watching?".
- **Reset demo**.

Shortcuts for links and tests: `?reset=1`, `?role=viewer`, `?state=new_org`, `?fast=1`. From the console: `perceptraDemo.trigger('critical_robbery')`.

Reduce motion: **Settings → Profile → Accessibility → Reduce motion**, or the operating-system setting.

The demo clock starts on **Friday 4 December 2026, 21:44 PKT** with Al-Noor Mobile & Electronics (Saddar branch) and a critical robbery (INC-0042) waiting to be acknowledged.

## Structure

```
frontend/
  index.html                    page index
  templates/                    35 pages + report, errors, emails, partials
  static/css/                   tokens · base · components · layout · pages · motion
  static/js/core/               clock, urls, store, dom, ui, permissions, actions, motion, …
  static/js/layouts/            app, ops, public, auth and bare shells + alert bar
  static/js/components/         scene, clip player, live canvas, zone and schedule editors, charts, webcam, …
  static/js/mock/               seed data, real-time simulator, demo toolbar
  static/js/pages/              one module per page
backend/                        Phase 2 (Django) goes here
tools/                          checks and the journey runner
docs/                           FLOWS, ROUTES, DECISIONS, PROGRESS, ANIMATION_GUIDE, PHASE2_CONVERSION
```

## Checks

```bash
python tools/check_inline_styles.py
python tools/check_colours.py
python tools/check_css_classes.py
node tools/journeys.mjs --base http://localhost:8000/frontend --width 1280,360
node tools/journeys.mjs --reduced
node tools/cls.mjs
```

The twelve journeys are described in `docs/FLOWS.md`. See `tools/README.md` for setup.

## Documentation

- `docs/PROGRESS.md` — what each phase changed and how it was verified
- `docs/DECISIONS.md` — where we chose between the spec, the guide and the old mockup
- `docs/ROUTES.md` — page → Django URL → view → permission
- `docs/PHASE2_CONVERSION.md` — turning these pages into Django templates
- `docs/ANIMATION_GUIDE.md` — motion rules (A0 done; A1–A6 next)

## Team

Abdul Wasay — University of Wah, Web Application Development Lab.
