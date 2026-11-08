## Summary

- **Task ID:** `F-XX`
- **Milestone:** `MX`
- **Spec References:** Chapter 12 (Section 12.x), Chapter 3 (`FR-XX-XX`)

### What Changed
- 

---

## Screenshots

| Desktop (1280 px) | Phone (360 px) |
|---|---|
| <!-- Attach desktop screenshot --> | <!-- Attach phone screenshot --> |

---

## Quality Gates Checklist (Section 12)

- [ ] **Matches the design system:** Night Scan tokens only, correct button kinds (`.btn-pc`, `.btn-pc-tint`, `.btn-pc-confirm`, `.btn-pc-danger`, `.btn-pc-on`), threat badges never use gradients, at most one primary button per card/bar.
- [ ] **Matches the spec:** Exact UX copy (Section 7.3), states, role permissions (Section 7.1), and incident state transitions (Section 7.2).
- [ ] **Responsive:** Verified at `360 px`, `768 px`, and `1280 px` with no horizontal page scroll and touch targets `>= 44 px`.
- [ ] **Accessible:** Semantic landmarks and ordered headings, visible `<label>` on every input, `3px solid #A5B4FC` focus ring, `aria-live` regions for alerts, WCAG AA contrast (`>= 4.5:1`), never colour alone, reduced motion respected.
- [ ] **Clean execution:** Zero console errors, no dead links, valid HTML5, no inline `style=` or `onclick=`.
- [ ] **Sub-path & local server ready:** Tested with `python -m http.server 8000` using relative links only (`data-root`).
- [ ] **Phase 2 ready:** Repeating lists use `<template>`, dynamic values use `data-field`, `docs/ROUTES.md` and `docs/PHASE2_CONVERSION.md` updated.

Closes #
