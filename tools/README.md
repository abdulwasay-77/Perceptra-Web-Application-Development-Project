# Perceptra — Automated Quality Tools (`tools/`)

This directory contains zero-dependency Python 3 verification scripts (using the Python standard library only) run from the repository root:

- `python tools/check_links.py` — Parses every HTML file under `frontend/templates/`; verifies that relative `href` and `src` targets exist, that every `data-url` route name exists in `frontend/static/js/core/urls.js`, and that no `<a href="#">` lacks `data-url` or a documented handler attribute.
- `python tools/check_css_classes.py [--undefined-only]` — Cross-references every `pc-*` class used in `frontend/templates/` and `frontend/static/js/` against selectors defined in `frontend/static/css/*.css`. In full mode, also enforces zero stock Bootstrap `btn btn-*` variants, zero static `style=""` attributes, zero `<style>` blocks in templates, and zero off-token hex colours outside `tokens.css`.
- `python tools/check_copy.py` — Scans product HTML templates and JS modules for prohibited prototype/mockup wording (`Phase 1`, `Phase 2`, `mockup`, `demo`, `simulate`, `preview state`, `developer hub`, `style guide`), allowing only code comments, the Django-admin placeholder sentence, and the required checkout notice (`"Simulated — no money is charged"`).
