## Summary

What changed and why (one or two lines). Spec references: Section 12.x, FR-XX-XX.

## Screenshots

| Desktop (1280 px) | Phone (360 px) |
|---|---|
| | |

## Checks

- [ ] `python tools/check_inline_styles.py`, `check_colours.py`, `check_css_classes.py` pass
- [ ] `node tools/journeys.mjs` passes at 1280 and 360 px (and with `--reduced` for motion work)
- [ ] Night Scan tokens only; threat colours never decorative; one primary button per card
- [ ] Every state shows text, icon and colour; keyboard and screen reader checked
- [ ] Copy is short; no paragraph where a label will do
- [ ] `docs/ROUTES.md` / `docs/PHASE2_CONVERSION.md` updated if pages or routes changed
