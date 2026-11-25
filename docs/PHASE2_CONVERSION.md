# Converting the frontend to Django (Phase 2)

The Phase 1 frontend is plain HTML, CSS and ES modules. Each mechanism maps to one Django feature.

| Phase 1 | Phase 2 | How |
|---|---|---|
| `frontend/templates/**.html` | Django templates | Move to `backend/templates/`. Replace the page boilerplate with `{% extends "base_app.html" %}` (or `base_public`, `base_auth`, `base_bare`, `base_ops`) and put the `<main>` content in `{% block content %}`. |
| `<div data-include="partials/x.html">` | `{% include "partials/x.html" %}` | Server-side include. Delete `core/include.js`. |
| `core/include-cache.js` (added in motion phase A0) | — | Not needed once the server renders partials. Its `data-motion` job moves into `base.html`: `<html data-motion="{{ user.prefs.motion }}">`. |
| `body[data-page-perm="x"]` | `OrgPermissionMixin.permission = "x"` | The view refuses with 403 instead of the page rendering a "no access" card. |
| `data-perm="x"` on elements | `{% if perms_x %}` | Hide controls on the server; keep the attribute out of production markup. |
| `data-route="name"` and `core/urls.js` | `{% url "name" %}` | Route names are listed in `docs/ROUTES.md`. |
| `mock/data.js`, `core/store.js` | Models + view context | Views pass initial data (`json_script` where JS needs it). Delete both files. |
| `core/actions.js` | `POST /app/incidents/<n>/action/` etc. | Each action already returns `{ok, error}` in the shape of Spec 12.11; swap the body for `fetch()` with `X-CSRFToken`. |
| `mock/realtime.js` | `/ws/alerts/` WebSocket | Replace with the client in Spec 12.11. The message shapes are identical (`alert.new`, `incident.updated`, `evidence.ready`, `camera.status`). |
| `mock/demo.js`, `mock/scenarios.js` | — | Delete (demo toolbar only). |
| `core/clock.js` | Server time | Keep `time()`, `date()` formatting helpers; `now()` becomes `new Date()`. |
| Canvas scenes (`components/scene.js`) | Real snapshots and `<video>` | `ClipPlayer` keeps its markers and keyboard controls and plays the protected evidence URL. |

Kept as they are: `core/dom.js`, `core/ui.js`, `core/validate.js`, `core/dialog.js`, `core/toast.js`, `core/notify.js`, `core/motion.js`, `components/*` (zone editor, schedule editor, charts, webcam, sha256), all six stylesheets and `motion.css`.
