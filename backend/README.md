# Perceptra — Backend (`backend/`)

The Django 5.2 project for **Phase 2** lives in this directory (`manage.py`, the `perceptra/` settings package, and the Django apps defined in Specification v1.1 Section 14.1: `core`, `accounts`, `sites`, `monitoring`, `alerts`, `incidents`, `analytics`, `billing`, `audit`, `modellab`, `edge`, and `webcam`).

## Frontend Integration (No File Duplication)

Django reads the templates and static assets from `../frontend/` directly in place without copying them:

```python
# backend/perceptra/settings/base.py (Phase 2)
FRONTEND_DIR = BASE_DIR.parent / "frontend"
TEMPLATES[0]["DIRS"] = [FRONTEND_DIR / "templates"]
STATICFILES_DIRS = [FRONTEND_DIR / "static"]
```

## Sibling Packages at Repository Root

When edge detection and model training development begin (Specification v1.1 Section 14.1), their packages live as siblings of `backend/` and `frontend/` at the repository root:

- `agent/` — Perceptra Edge Agent (`perceptra_agent`) for shop PCs
- `engine/` — Shared detection pipeline (`perceptra_engine`) used by both the agent and the webcam worker
- `training/` — PerceptraNet and YOLO26 training notebooks, scripts, and evaluation tools
