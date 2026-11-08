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

2. **Start a local HTTP server from the repository root:**
   ```bash
   python -m http.server 8000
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

## Page Inventory (34 Custom Pages + Extra Templates)

See [`docs/ROUTES.md`](docs/ROUTES.md) for the complete mapping to Phase 2 Django URLs, views, and permissions.

| Area | Pages (`templates/...`) |
|---|---|
| **Public Website (2)** | `public/landing.html`, `public/pricing.html` |
| **Accounts (5 + 3 sub-screens + lockout)** | `accounts/signup.html`, `accounts/verify_email.html`, `accounts/login.html`, `accounts/password_reset_request.html`, `accounts/password_reset_sent.html`, `accounts/password_reset_confirm.html`, `accounts/password_reset_done.html`, `accounts/accept_invite.html`, `accounts/lockout.html` |
| **Member App (14)** | `monitoring/dashboard.html`, `monitoring/camera_wall.html`, `monitoring/live_view.html`, `monitoring/live_grid.html`, `incidents/incident_list.html`, `incidents/incident_detail.html`, `sites/site_list.html`, `sites/site_new.html`, `sites/site_detail.html`, `sites/discovery.html`, `sites/camera_new.html`, `sites/camera_detail.html`, `webcam/broadcast.html`, `analytics/analytics.html` |
| **Settings (6)** | `settings/profile.html`, `settings/notifications.html`, `settings/organisation.html`, `settings/team.html`, `settings/billing.html`, `settings/audit.html` |
| **Public Links (3)** | `public/share_portal.html`, `public/verify.html`, `public/email_ack.html` |
| **Platform Admin (4 + admin placeholder)** | `ops/platform.html`, `ops/ai_usage.html`, `ops/model_lab.html`, `ops/labelling.html` |
| **Extra Templates** | `styleguide.html`, `incidents/report.html` (A4 print), `emails/{alert,clip_ready,verify_email,invite,daily_digest}.{html,txt}`, `errors/{404,500}.html` |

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
