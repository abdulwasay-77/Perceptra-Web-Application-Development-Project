# Contributing to Perceptra (Phase 1 Frontend Mockup)

Welcome to **Perceptra**. Phase 1 delivers the complete, clickable, responsive, accessible frontend mockup (34 custom pages + email/print/error templates) using **HTML5, CSS3, Bootstrap 5.3, and plain JavaScript (ES Modules)** with zero backend or Node build steps.

---

## 1. Non-Negotiable Technical Rules

1. **Course Stack Only (C-01):** HTML5, CSS3, Bootstrap 5.3, and plain JavaScript (`<script type="module">`). No npm, bundlers, Sass, Tailwind, React, Vue, Angular, Svelte, or jQuery.
2. **Self-Hosted Assets Only:** Every third-party library (`Bootstrap 5.3`, `Bootstrap Icons`, `Chart.js 4`) and font (`Inter`, `Space Grotesk` `.woff2`) lives in `static/vendor/` or `static/fonts/`. **Never commit CDN links.**
3. **Night Scan Design System:**
   - Use CSS custom properties declared in `static/css/perceptra.css` (`--pc-*`).
   - Use the Night Scan gradient (`--pc-grad`, `--pc-grad-hero`, `--pc-grad-button`) **only** for brand elements and primary actions (`.btn-pc`), **never** for threat badges, status badges, or the critical alert bar.
   - Every button must use one of the five coloured button classes (`.btn-pc`, `.btn-pc-tint`, `.btn-pc-confirm`, `.btn-pc-danger`, `.btn-pc-on`) and be at least `44 px` tall. No plain grey buttons.
   - Never rely on colour alone: threat levels (`⬣ Critical`, `▲ High`, `◆ Medium`, `● Low`) and statuses always pair an icon/glyph, a word, and a colour.
4. **No Inline Styles or Event Handlers:** Do not write `style="..."` in HTML (except dynamic values set by JS such as progress widths) or `onclick="..."`. Attach all listeners in modular JS under `static/js/`.
5. **Relative Links Only:** Every page sets `<html data-root="...">` and uses relative paths so the mockup runs both via `python -m http.server 8000` and under a GitHub Pages repository sub-path.
6. **Privacy by Design:** Never use photos of real people. All camera scenes are drawn using `static/js/components/scene.js` (stick-figure skeletons, bounding boxes, and zone polygons).

---

## 2. Branching Strategy

- Default branch: `main`.
- Create one branch per task from an up-to-date `main`:
  - Features & pages: `feat/F-07-dashboard`, `feat/F-12-incident-detail`
  - Bug fixes: `fix/F-07-kpi-wrap`
  - Documentation: `docs/F-30-readme-screenshots`
  - Setup & vendor chores: `chore/F-01-vendor-files`
- Keep each page's code isolated (`templates/<app>/<page>.html`, `static/js/pages/<page>.js`, and clearly bannered sections in `static/css/perceptra.css`) to avoid merge conflicts.

---

## 3. Conventional Commits

Format every commit message as:

```text
type(scope): summary in the imperative mood, max 72 characters

Optional short body explaining what and why.

Refs #F-XX
```

- **Allowed `type` values:** `feat`, `fix`, `style`, `refactor`, `docs`, `chore`, `test`, `a11y`
- **Allowed `scope` values:** `tokens`, `layout`, `dashboard`, `incidents`, `sites`, `cameras`, `webcam`, `analytics`, `settings`, `public`, `ops`, `emails`, `mock`, `docs`
- **Granularity:** Aim for **3 to 10 logical commits per task** so every commit leaves the mockup working.

---

## 4. Quality Gates (Definition of Done)

Before opening a Pull Request or merging a task branch, verify every item in `.github/pull_request_template.md`:

1. **Design system compliance:** Only `--pc-*` tokens, valid button classes, flat threat badges.
2. **Spec compliance:** Exact UX copy (Section 7.3), role matrix enforcement (Section 7.1), and incident state machine rules (Section 7.2).
3. **Responsive:** Tested at `360 px`, `768 px`, and `1280 px` with no horizontal overflow.
4. **Accessible:** Semantic landmarks, ordered headings, `<label>` + `aria-describedby` on inputs, `3px solid #A5B4FC` focus ring, `aria-live` alert regions, WCAG AA contrast (`>= 4.5:1`), keyboard-navigable controls, and `prefers-reduced-motion` support.
5. **Phase 2 Ready:** Lists use `<template>` with `data-field` attributes; routes and conversion notes are updated in `docs/ROUTES.md` and `docs/PHASE2_CONVERSION.md`.
