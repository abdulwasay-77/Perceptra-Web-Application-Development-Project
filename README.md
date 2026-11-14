# Perceptra — AI-Powered Security & Threat Detection (Phase 1 Frontend Mockup)

**Perceptra** turns the CCTV cameras a business already owns (or a simple browser webcam) into a real-time AI security guard. It detects suspicious events—visible weapons, fights, robberies, after-hours intrusions, loitering, and camera tampering—and alerts the owner within seconds on the dashboard, via browser notifications, and by **email** with an annotated snapshot and a 10-second evidence clip.

> **Current Phase:** **Phase 1 — Static Frontend Mockup (No Backend)**
> Built with **HTML5, CSS3, Bootstrap 5.3, and plain JavaScript (ES Modules)** following the approved **Night Scan** design system (Specification v1.1, Chapter 12). Every page is structured so it converts directly into Phase 2 Django 5.2 templates with minimal rework.

---

## Quick Start (How to Run Locally)

No build tools, Node.js, or database are required. All third-party libraries (`Bootstrap 5.3`, `Bootstrap Icons`, `Chart.js 4`) and fonts (`Inter`, `Space Grotesk`) are self-hosted in `static/`.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/abdulwasay-77/Perceptra-Web-Application-Development-Project.git
   cd Perceptra-Web-Application-Development-Project
   ```

2. **Start a local HTTP server from the `frontend/` directory:**
   ```bash
   python -m http.server 8000 -d frontend
   ```

3. **Open in your browser:**
   - **Mockup Reviewer Hub:** [http://localhost:8000/](http://localhost:8000/) (`index.html`)
   - **Living Style Guide:** [http://localhost:8000/templates/styleguide.html](http://localhost:8000/templates/styleguide.html)
   - **Operations Dashboard:** [http://localhost:8000/templates/monitoring/dashboard.html](http://localhost:8000/templates/monitoring/dashboard.html)

> **Why `http.server`?** Shared partials (`sidebar`, `topbar`, `alert_bar`, `bottom_nav`, `dev_toolbar`) are loaded dynamically via `fetch()` in `static/js/core/include.js`, which requires serving over `http://` or `https://` rather than `file://`.

---

## Interactive Mockup Controls (Dev Toolbar)

Every page includes a floating **Mockup** button in the bottom-left corner (`partials/dev_toolbar.html`) that lets reviewers test:
- **Role Switcher (`View as`):** Owner (*Hina Khan*), Manager (*Ali Raza*), Operator (*Bilal Ahmed*), Viewer (*Sana Iqbal*), and Platform Administrator—enforcing the exact permission matrix from Specification Section 11.4.
- **Real-Time Alert Triggers:** Emit simulated WebSocket events (`Critical robbery`, `High weapon`, `Medium loitering`, `Low tamper`, `Camera offline`, `Agent offline`, `Clip ready`) with Web Audio API sounds, browser notifications, and the 3-minute escalation countdown.
- **Organisation States:** Switch between normal operation (*Al-Noor Mobile & Electronics*), *New organisation (empty)*, *Trial ending*, *Subscription expired*, and *Plan limit reached*.
- **Fast Timers (`?fast=1`):** Compresses long timers (15-min live-view prompt → `15 s`; 3-min escalation → `10 s`; 15-min pairing code → `30 s`).
- **Reset Demo:** Clears `localStorage` state back to the default *Friday 4 December 2026, 21:44 PKT* snapshot.

---

## Page Inventory (35 Main Pages + Extra Templates)

See [`docs/ROUTES.md`](docs/ROUTES.md) for the complete mapping of all 49 HTML entry pages (plus 10 shared partials in `templates/partials/`) to Phase 2 Django URLs, views, and permissions.

| Area | Pages (`templates/...`) |
|---|---|
| **Public Website (2)** | `public/landing.html`, `public/pricing.html` |
| **Accounts (5 + 3 sub-screens + lockout)** | `accounts/signup.html`, `accounts/verify_email.html`, `accounts/login.html`, `accounts/password_reset_request.html`, `accounts/password_reset_sent.html`, `accounts/password_reset_confirm.html`, `accounts/password_reset_done.html`, `accounts/accept_invite.html`, `accounts/lockout.html` |
| **Member App (14)** | `monitoring/dashboard.html`, `monitoring/camera_wall.html`, `monitoring/live_view.html`, `monitoring/live_grid.html`, `incidents/incident_list.html`, `incidents/incident_detail.html`, `sites/site_list.html`, `sites/site_new.html`, `sites/site_detail.html`, `sites/discovery.html`, `sites/camera_new.html`, `sites/camera_detail.html`, `webcam/broadcast.html`, `analytics/analytics.html` |
| **Settings (6)** | `settings/profile.html`, `settings/notifications.html`, `settings/organisation.html`, `settings/team.html`, `settings/billing.html`, `settings/audit.html` |
| **Public Links (3)** | `public/share_portal.html`, `public/verify.html`, `public/email_ack.html` |
| **Platform Admin (5)** | `ops/platform.html`, `ops/ai_usage.html`, `ops/model_lab.html`, `ops/labelling.html`, `ops/django_admin.html` |
| **Extra Templates** | `styleguide.html`, `incidents/report.html` (A4 print), `emails/{alert,clip_ready,verify_email,invite,daily_digest}.{html,txt}`, `errors/{404,500}.html` |

---

## Screenshots (Desktop & Mobile)

Captured across key flows in `docs/screenshots/` at `1280×1080` desktop and `360×800` mobile viewports (72 screenshots total across the mockup suite):

| Flow | Desktop (`1280px`) | Mobile (`360px`) |
|---|---|---|
| **Public Landing** | ![Landing desktop](docs/screenshots/landing-desktop.png) | ![Landing phone](docs/screenshots/landing-phone.png) |
| **Operations Dashboard** | ![Dashboard desktop](docs/screenshots/dashboard-desktop.png) | ![Dashboard phone](docs/screenshots/dashboard-phone.png) |
| **Live Camera View** | ![Live view desktop](docs/screenshots/live-view-desktop.png) | ![Live view phone](docs/screenshots/live-view-phone.png) |
| **Incident Detail & Chain of Custody** | ![Incident detail desktop](docs/screenshots/incident-detail-desktop.png) | ![Incident detail phone](docs/screenshots/incident-detail-phone.png) |
| **Analytics & Trends** | ![Analytics desktop](docs/screenshots/analytics-desktop.png) | ![Analytics phone](docs/screenshots/analytics-phone.png) |
| **Platform Model Lab (Ops)** | ![Model lab desktop](docs/screenshots/model-lab-desktop.png) | ![Model lab phone](docs/screenshots/model-lab-phone.png) |
| **Transactional Alert Email** | ![Alert email desktop](docs/screenshots/email-alert-desktop.png) | ![Alert email phone](docs/screenshots/email-alert-phone.png) |

---

## GitHub Pages Static Deployment

Every HTML page and partial loader (`body[data-root]` in `static/js/core/include.js`) uses relative paths rather than root-leading `/...` paths, so the mockup works identically whether hosted at `/` or under a repository sub-path such as `https://<username>.github.io/<repo>/`:

1. Open your GitHub repository → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
4. Once built, open `https://<username>.github.io/<repo>/` to launch the **Mockup Reviewer Hub** (`index.html`).

---

## QA Verification (Milestone M9)

All 59 HTML files (49 pages + 10 partials) and 59 ES modules have passed automated QA verification:
- **Zero broken links or missing local assets** across all templates (`0` static issues).
- **Sub-path compatible** (`/subpath-demo/`) with `0` console errors and `0` Perceptra asset HTTP errors across all 49 routes.
- **Responsive & accessible at `360px`, `768px`, and `1280px`**: `0px` horizontal overflow across all 49×3 page-viewport checks and `>= 44px` interactive touch targets on mobile.

---

## Repository Documentation

- [`CONTRIBUTING.md`](CONTRIBUTING.md) — Branch naming, Conventional Commits, Night Scan design rules, and quality gates.
- [`docs/BACKLOG.md`](docs/BACKLOG.md) — Milestones `M0`–`M9` (`F-00` to `F-30`) with status and acceptance criteria.
- [`docs/ROUTES.md`](docs/ROUTES.md) — Mockup file ↔ Django URL ↔ View ↔ Permission mapping.
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — Architectural assumptions and specification harmonisations.
- [`docs/PHASE2_CONVERSION.md`](docs/PHASE2_CONVERSION.md) — Step-by-step guide for converting Phase 1 templates into Phase 2 Django MVT templates.
- [`static/vendor/VERSIONS.md`](static/vendor/VERSIONS.md) — Pinned versions and licences of self-hosted vendor libraries and fonts.

---

## Recommended GitHub Branch Protection

When collaborating with teammates on GitHub (`Settings → Branches → Add branch protection rule` for `main`), we recommend enabling:
- **Require a pull request before merging** (with at least 1 review when working in a team).
- **Do not allow force pushes** or deletions on `main`.

---

## Team

- **Abdul Wasay** ([@abdulwasay-77](https://github.com/abdulwasay-77)) — University of Wah, 5th Semester, Web Application Development Lab.
