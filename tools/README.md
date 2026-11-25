# Tools

Run from the repository root.

| Command | Checks |
|---|---|
| `python tools/check_inline_styles.py` | No `style=""` attributes or `<style>` blocks in pages and partials (emails excluded). |
| `python tools/check_colours.py` | No colour literals outside `frontend/static/css/tokens.css` (CSS, HTML and JS strings). |
| `python tools/check_css_classes.py` | Every class used in HTML or JS is defined in our CSS or Bootstrap; every `icon('name')` exists in Bootstrap Icons. |
| `node tools/journeys.mjs` | The twelve journeys in `docs/FLOWS.md` in headless Chrome. |
| `node tools/cls.mjs` | Layout shift (CLS) on the second view of key pages; must stay under 0.05. |

## Journeys

```bash
python -m http.server 8000                 # terminal 1, repository root
npm i -D playwright && npx playwright install chromium   # once
node tools/journeys.mjs --base http://localhost:8000/frontend --width 1280,360
node tools/journeys.mjs --reduced          # same journeys with Reduce motion on
node tools/journeys.mjs --only J3,J4 --debug
```

Set `CHROME=/path/to/chrome` to use an installed browser instead of Playwright's.
