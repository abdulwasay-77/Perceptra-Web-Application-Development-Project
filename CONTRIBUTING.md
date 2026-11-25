# Contributing

## Branches and commits

- One branch per task: `fix/…`, `feat/…`, `docs/…`. Merge into `main` when the checks pass.
- Conventional Commits: `feat(dashboard): …`, `fix(alert-bar): …`, `feat(motion): …`, `docs: …`.

## Design rules (Night Scan, Spec 12.2)

- Colours only from `frontend/static/css/tokens.css`. The brand gradient marks the brand and the main action; it never appears on threat or status badges.
- Threat and status always show **icon + word + colour**.
- Buttons: `btn-pc` (one per card or bar), `btn-pc-tint`, `btn-pc-confirm`, `btn-pc-danger`, `btn-pc-on` / `btn-pc-on-ghost` on colour. Every control is at least 44 px tall on phones.
- Keep copy short: a heading, one line if needed, then the controls. Required wording comes from Spec Table 133.
- No inline styles. Dynamic values are CSS custom properties set from JavaScript.
- Data is inserted as text (`core/dom.js` `h()`), never with `innerHTML`.
- Motion follows `docs/ANIMATION_GUIDE.md`: tokens only, transform and opacity, off unless motion is allowed.

## Before a pull request

```bash
python tools/check_inline_styles.py && python tools/check_colours.py && python tools/check_css_classes.py
node tools/journeys.mjs --width 1280,360
```

Check the page at 360 px and 1280 px, with the keyboard only, and with Reduce motion on.
