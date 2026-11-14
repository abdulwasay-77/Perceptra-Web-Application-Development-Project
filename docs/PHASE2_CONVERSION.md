# Phase 2 Django Conversion Guide (`PHASE2_CONVERSION.md`)

Phase 1 is engineered so that every HTML file in `templates/` and every JavaScript module in `static/js/` converts into **Phase 2 Django 5.2 MVT templates and static assets** with minimal rework.

---

## 1. Structural Mapping

| Phase 1 Mockup Mechanism | Phase 2 Django Equivalent | Conversion Steps |
|---|---|---|
| `<body data-root="../.." data-layout="app" data-nav="dashboard" data-perm="dashboard.view">` | `{% extends "base_app.html" %}` | Replace outer boilerplate with `{% extends %}` and `{% block title %}`, `{% block content %}`, `{% block scripts %}`. Permission check moves to `OrgPermissionMixin.permission = "dashboard.view"` (and `data-layout="ops"` / `ops.view` moves to `StaffRequiredMixin` or `django.contrib.admin` on `/ops/admin/`). |
| `<div data-include="partials/sidebar.html"></div>` | `{% include "partials/sidebar.html" %}` | Replace each `[data-include]` placeholder with a server-rendered `{% include %}` tag and remove `static/js/core/include.js`. |
| `<template id="incident-row-tpl">...</template>` + `render.js` | `{% for incident in incidents %}...{% endfor %}` | Unwrap the `<template>` tag into a Django `{% for %}` loop. Keep the inner HTML markup unchanged. |
| `<span data-field="incident.code">INC-0042</span>` | `<span>{{ incident.code }}</span>` | Replace sample text inside `[data-field]` elements with the corresponding Django context variable. |
| Relative links (`href="../incidents/incident_detail.html?id=INC-0042"`) | `href="{% url 'incidents:detail' incident.code %}"` | Replace relative `.html` hrefs with named `{% url %}` tags matching `docs/ROUTES.md`. |
| `templates/emails/{alert,clip_ready,verify_email,invite,daily_digest}.{html,txt}` | Django `EmailMultiAlternatives` templates | Replace static sample values in both HTML and plain-text `.txt` templates with Django `{{ ... }}` context variables and `{% url %}` links. Inline styles in the HTML emails are already production-safe for major mail clients. |
| `static/js/mock/data.js` & `static/js/core/store.js` | PostgreSQL models + Django View `get_context_data()` | Delete `mock/data.js` and `core/store.js`; server views supply initial state via template context and JSON endpoints. |
| `static/js/mock/realtime.js` | `AlertStreamConsumer` WebSocket (`/ws/alerts/`) | Replace `mock/realtime.js` with a 40-line WebSocket wrapper connecting to `wss://${location.host}/ws/alerts/` that emits the exact same `alert.new`, `incident.updated`, `evidence.ready`, and `camera.status` events. |
| `partials/dev_toolbar.html` | *(Removed)* | Remove the `[data-include="partials/dev_toolbar.html"]` element from base templates. |

---

## 2. JavaScript Modules Kept Unchanged in Phase 2

The following modules in `static/js/` are written as production-ready, framework-free ES modules and carry over directly into Phase 2:

- **`components/zone-editor.js`**: Reads initial normalised polygon coordinates (`0`–`1`) from a `<script id="zones-data" type="application/json">` tag (or `json_script` filter) and submits updated polygons via `fetch()` POST with `X-CSRFToken`.
- **`components/schedule-editor.js`**: Reads and serialises the 7-day × 24-hour arming grid JSON for `ArmingSchedule`.
- **`components/clip-player.js`**: Replaces the simulated canvas playback with a `<video>` element pointed at the protected evidence URL (`/app/evidence/<id>/`) while keeping the detection marker overlay bar and keyboard shortcuts.
- **`components/sha256-verify.js`**: Keeps the exact Web Crypto `crypto.subtle.digest("SHA-256", buffer)` implementation and posts only the 64-character hex digest to `/verify/check/` (Spec Section 11.6).
- **`components/webcam.js`**: Keeps the `getUserMedia` capture and `640×360` canvas frame loop, adding `ws.send(jpegBlob)` over `/ws/webcam/<camera_id>/` at 8 fps (Spec Section 6.11).
- **`components/charts.js`**: Reads aggregated `DailyStat` arrays from `{{ chart_data|json_script:"chart-data" }}` and renders the identical Chart.js canvases and accessible data tables.
- **`core/notify.js` & `core/toast.js`**: Keep Web Audio API alert chimes, Browser Notifications, and toast feedback.
- **`core/validate.js` & `pages/error-page.js`**: Keep client-side blur/submit validation alongside Django Form server-side error rendering, plus error page reload/recovery handlers for `handler404` / `handler500`.
- **Platform Admin modules (`pages/ops-common.js`, `pages/ops-platform.js`, `pages/ops-ai-usage.js`, `pages/ops-model-lab.js`, `pages/ops-labelling.js`, `pages/ops-django-admin.js`)**: Wire Chart.js telemetry, dual-canvas model threshold & ROI calibration sliders, keyboard-driven bounding-box labelling (`1`–`6`, `Enter`, `S`, `Ctrl+Z`), and Django Admin shell behaviour; in Phase 2 swap mock JSON reads for `/ops/*` API endpoints while keeping `ops/django_admin.html` replaced by `django.contrib.admin`.
