# Architecture & Specification Decisions (`DECISIONS.md`)

This document records assumptions, clarifications, and resolutions where `PERCEPTRA_PHASE1_MASTER_PROMPT (Frontend-Development).md` and `Perceptra_Project_Specification_v1.1.docx` differ slightly, following Section 0 Rule 3 of the Master Prompt.

---

## D-01: Sidebar Plan Card — Business Plan vs. Starter Plan Wireframe
- **Context:** Master Prompt Section 7 and Spec Appendix B Table 158 state that *Al-Noor Mobile & Electronics* is on the **Business plan** (3 sites, 12 cameras, 4 live streams, 30 days retention). However, Wireframe Figures 21–24 display `"Starter plan · Active · 3 of 4 cameras used"` in the sidebar plan card to visually illustrate a near-full usage bar and the `"Upgrade plan"` button.
- **Decision:** In `static/js/mock/data.js`, the organisation's default plan is **Business plan** (matching Section 7 text), while the sidebar plan card dynamically binds to the active plan in `store.js`. When the user selects the **"Plan limit reached"** preset in the Mockup Dev Toolbar, the demo switches the plan context to **Starter (4 of 4 cameras used)** so reviewers can inspect both the Business plan state and the exact Starter plan limit state shown in the wireframes.

## D-02: Saddar Cameras Count (`3 / 3` Online vs. `Back door` Offline & `Counter webcam`)
- **Context:** Master Prompt Section 7 lists Saddar branch with `3 / 3` cameras online (Entrance, Cash counter, Storeroom) plus a 4th CCTV channel (`Back door`, offline since `20:15`) and a 5th browser webcam (`Counter webcam`). Meanwhile, `INC-0040` is `"Camera offline · Storeroom · 21:40 · Medium · Acknowledged · Bilal"`.
- **Decision:**
  - On the Dashboard KPI tile (`Cameras online`), we display `3 / 3` active CCTV cameras online (`Agent online · 38% CPU`) as shown in Figure 21, while the Camera Wall (`monitoring/camera_wall.html`, Figure 23) and Site Detail (`sites/site_detail.html`) display all configured camera slots including `Back door (Offline since 20:15)` and `Counter webcam (Browser webcam)`.
  - For `INC-0040` (`Storeroom` offline at `21:40`), the incident timeline notes that `Storeroom` reconnected at `21:41` after Bilal acknowledged the alert, which also explains the amber `reconnecting` block in the 24-hour health bar (Figure 24).

## D-03: Button Class Naming (`.btn-pc*` vs. `.btn-perceptra`)
- **Context:** Spec Section 12.2 prose briefly mentions `.btn-perceptra, .btn-tint, .btn-confirm, .btn-danger, .btn-on-colour`, whereas Master Prompt Section 6.4 explicitly specifies `.btn-pc`, `.btn-pc-tint`, `.btn-pc-confirm`, `.btn-pc-danger`, and `.btn-pc-on`.
- **Decision:** Per Section 0 Rule 3 ("If the specification and this prompt disagree, follow this prompt"), we use `.btn-pc`, `.btn-pc-tint`, `.btn-pc-confirm`, `.btn-pc-danger`, and `.btn-pc-on` as the canonical classes, and alias `.btn-perceptra` to `.btn-pc` in `static/css/perceptra.css` for compatibility.

## D-04: Alert Sound Generation Without Audio Files
- **Context:** Spec Section 12.11 sample snippet references `new Audio("/static/sounds/alert.mp3")`, while Master Prompt Section 9.1 specifies: *"Sound (generated with the Web Audio API; no audio files): critical: repeats every 10 s until acknowledged; high: once; medium and low: never."*
- **Decision:** Implement `static/js/core/notify.js` using the browser's native **Web Audio API** (`AudioContext` + `OscillatorNode` + `GainNode`) to synthesize distinct, clean two-tone security chimes for High and Critical alerts, requiring zero external `.mp3` assets.

## D-05: Issue Tracking & Branch Workflow (Solo Developer Setup)
- **Context:** GitHub CLI (`gh`) is not installed on the local development machine, and the project is currently being developed by a single developer (`abdulwasay-77`).
- **Decision:** Per Master Prompt Section 10.2 ("If `gh` is not available, write the same into `docs/BACKLOG.md`"), all 31 tasks (`F-00` to `F-30`), milestones (`M0`–`M9`), labels, and acceptance criteria are tracked in `docs/BACKLOG.md`. Task branches (`feat/F-xx-...`) and atomic Conventional Commits are used and merged into `main` as milestones progress.

## D-06: Repository Separation into `frontend/` and `backend/`
- **Context:** Specification v1.1 Section 14.1 places `manage.py`, `templates/`, and `static/` directly at the repository root, which caused Phase 1 static files to occupy the root where Phase 2 adds Django apps (`ARCH-02`).
- **Decision:** Following Phase 1.5 Master Prompt Section 4, all browser-served files move into `frontend/` (`frontend/templates/` and `frontend/static/`, preserving their relative `../../static/` paths), while `backend/` is reserved for the Phase 2 Django project (`TEMPLATES[0]["DIRS"] = [FRONTEND_DIR / "templates"]` and `STATICFILES_DIRS = [FRONTEND_DIR / "static"]`). `agent/`, `engine/`, and `training/` remain siblings at the repository root.

## D-07: Splitting `MEMBERS` into `USERS` and `MEMBERSHIPS`
- **Context:** In the Phase 1 mockup, `getCurrentMember()` looked up the first record in `MEMBERS` matching `currentRole` rather than `currentUserId` (`NAV-02`). Changing roles or switching organisations mutated the operator's identity (e.g., logging in as Hina and switching to a Manager workspace changed the displayed identity to Ali Raza).
- **Decision:** Split the seed data into `USERS` (`usr-hina`, `usr-ali`, `usr-bilal`, `usr-sana`, `usr-usman`), `ORGANISATIONS` (`org-alnoor` and `org-alnoor-wh`), and `MEMBERSHIPS` (`userId`, `orgId`, `role`, `siteIds`). `core/session.js` and `core/store.js` resolve identity (`name`, `email`, `initials`, `twoFactorEnabled`, `isStaff`) strictly from `USERS` by `userId`, and resolve the workspace role (`owner`, `manager`, `operator`, `viewer`) from `MEMBERSHIPS` for `(userId, orgId)`. When Hina switches to *Al-Noor Distribution Warehouse* (`org-alnoor-wh`), her identity remains *Hina Khan* while her active workspace role becomes *Manager*.

## D-09: Moving Demo Helpers Out of the UI into `window.perceptraDemo` and `docs/STATES.md`
- **Context:** The Phase 1 mockup shipped with a 58-button Reviewer Hub (`index.html`), a Design System Style Guide (`templates/styleguide.html`), an in-page floating Dev Toolbar (`templates/partials/dev_toolbar.html`), URL query overrides (`?role=`, `?state=`, `?fast=`), and 40+ in-page simulation buttons and printed hints (`MOCK-01`..`MOCK-05`, `BLK-04`).
- **Decision:** Remove all mockup chrome, simulation buttons, printed hints, and global URL query overrides so every page renders as a clean product interface. Document all non-default screen states in `docs/STATES.md` (reachable via real user flows, scoped `?view=` / `?token=` parameters, or the opt-in `window.perceptraDemo` console helper enabled only when `localStorage.getItem('perceptra.dev') === '1'`).

## D-12: One-Time Share-Link PIN Display and Empty Portal PIN Field
- **Context:** In the Phase 1 mockup, the Share Portal (`templates/public/share_portal.html`) printed `(Phase 1 demo PIN: 4826)` above the PIN input, pre-filled `value="4826"`, and accepted the 6-digit TOTP code `482910` as a fallback PIN (`MOCK-05`, `SEC-02`, `SEC-03`).
- **Decision:** Remove all printed PIN hints, pre-filled PIN values, and the `482910` fallback from `share_portal.html` and `pin-gate.js`. Display the generated 4-digit PIN once when an operator creates a share link in `incident_detail.html`, and document the seeded sample PIN (`4826` for `sh_42_active`) in `docs/STATES.md`.
