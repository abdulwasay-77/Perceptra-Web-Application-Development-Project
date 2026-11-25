# Perceptra — Animation Guide (Night Scan Motion)

> **For:** Antigravity, after the Phase 1.5 fix round is merged and tagged `v0.2.0-frontend`.
> **Save as:** `docs/ANIMATION_GUIDE.md`.
> **Read with:** `docs/prompts/PHASE1.5_FIX_MASTER_PROMPT.md` (structure, rules, journeys) and spec Section 12.2 plus `tokens.css` and `components.css` (Night Scan design system).
>
> This guide adds motion in **seven separate phases (A0–A6)**. Do them in order. Each phase is one branch. When its acceptance checks pass (screen recordings, reduced-motion check, tools, journeys), merge it into `main`, add a report to `docs/PROGRESS.md`, and continue with the next phase without waiting for my approval. I approve git actions when Antigravity asks. Stop and ask me only if a check still fails after three attempts.

---

## 0. Before You Start

1. Confirm that `main` contains the Phase 1.5 work: `frontend/` and `backend/` folders, layout shells in `static/js/layouts/`, `core/clock.js`, `core/urls.js`, the spec-shaped real-time stream, slice subscriptions in the store, and the six stylesheets (`tokens`, `base`, `components`, `layout`, `pages`, `motion`). If any of these is missing, **stop and tell me**; this guide depends on them.
2. Run the three tools in `tools/` and the twelve journeys in `docs/FLOWS.md` once, so you know the baseline is green.
3. Read Sections 1–3 of this guide completely before writing any code.

---

## 1. What Motion Is For in Perceptra

Perceptra is a security product watched by tired people at night. Motion must make the product **easier to read and faster to act on**, never more decorative. Every animation in this guide has one of four jobs:

| Job | Meaning | Example |
|---|---|---|
| **Orient** | Show where something came from or went | content fades up after navigation; the active menu pill moves to the new item |
| **Confirm** | Show that an action worked | Acknowledge turns the red bar green; Copy turns into a check |
| **Alert** | Pull attention to something that needs a decision | a critical alert bar slides in and its pill pulses three times |
| **Show progress or life** | Show that something is running | hashing progress, discovery radar, the live dot on a camera |

If an animation does none of these, do not add it.

### 1.1 Six rules

1. **Calm by default, urgent only when it matters.** The attention budget follows the threat level: critical gets attention motion, high gets one short emphasis, medium and low get none beyond the normal list insertion. This mirrors "low alerts never make a sound".
2. **Motion never carries meaning alone.** Every animated state also has its text, icon and colour (the "never colour alone" rule extends to motion). Screen-reader announcements do not change.
3. **Fast and short.** Interface transitions are 120–280 ms. Nothing that blocks the user lasts longer than 400 ms. Only ambient loops run longer, and they are subtle and pausable.
4. **Transform and opacity only.** Animate `transform` and `opacity` (plus the button `background-position` and `box-shadow` already in the design system, and colour transitions). Height changes use the grid `0fr → 1fr` technique in Section 3.4. Never animate `top`, `left`, `width`, `margin` or `padding` on large elements.
5. **Reduced motion is a first-class mode**, not an afterthought (Section 2.3).
6. **No flashing.** Never more than 3 flashes per second (WCAG 2.3.1). Anything that moves for more than 5 seconds next to other content must stop when off-screen, when the tab is hidden, and in reduced-motion mode (WCAG 2.2.2).

### 1.2 Never do these

- Animate threat badges, status badges or the alert bar with the brand gradient, or animate the gradient on them.
- Shake anything except a wrong PIN or wrong 2FA code (and never in reduced mode).
- Typewriter effects for AI summaries or any text people must read.
- Confetti, bouncing logos, parallax backgrounds, cursor effects, scroll-jacking.
- Entrance animations that replay on every navigation or every store update.
- Animation libraries (GSAP, Anime.js, Motion One, Lottie, animate.css). Use CSS, the Web Animations API (`element.animate`) and the View Transitions API only.
- Delay a user's action to finish an animation. Clicks always work immediately.

---

## 2. Motion Tokens and Modes

### 2.1 Tokens (add to `frontend/static/css/tokens.css`)

```css
:root {
  /* durations */
  --pc-dur-instant: 80ms;    /* colour changes, pressed states            */
  --pc-dur-fast: 140ms;      /* hover, small fades, exits                 */
  --pc-dur-base: 200ms;      /* most enters: dropdowns, toasts, chips     */
  --pc-dur-moderate: 260ms;  /* dialogs, sheets, page content, list grow  */
  --pc-dur-slow: 400ms;      /* count-ups, colour morph of the alert bar  */
  --pc-dur-ambient: 2400ms;  /* live dot, slow loops (decorative)         */

  /* easings */
  --pc-ease-standard: cubic-bezier(0.2, 0, 0, 1);    /* move within the screen          */
  --pc-ease-enter: cubic-bezier(0, 0, 0.2, 1);       /* appear: fast start, soft landing */
  --pc-ease-exit: cubic-bezier(0.4, 0, 1, 1);        /* leave: soft start, fast end     */
  --pc-ease-emphasis: cubic-bezier(0.2, 0.9, 0.3, 1.2); /* tiny overshoot: badges only   */
  --pc-ease-linear: linear;                          /* progress, countdown, playhead   */

  /* distances */
  --pc-shift-xs: 2px;
  --pc-shift-sm: 4px;
  --pc-shift-md: 8px;
  --pc-shift-lg: 16px;

  /* choreography */
  --pc-stagger: 40ms;        /* between siblings; at most 6 staggered items */
}
```

The existing button transitions in `components.css` (background-position 0.45 s, transform 0.15 s, box-shadow 0.2 s) stay exactly as they are.

### 2.2 Presets (the only entrance/exit vocabulary)

| Preset | From | To | Duration / easing | Use |
|---|---|---|---|---|
| `fade` | opacity 0 | 1 | base / enter | content swaps, overlays |
| `fade-up` | opacity 0, translateY(var(--pc-shift-md)) | 1, 0 | moderate / enter | page content, cards, sections |
| `fade-down` | opacity 0, translateY(calc(-1 * var(--pc-shift-sm))) | 1, 0 | base / enter | dropdowns, error messages, timeline entries |
| `scale-in` | opacity 0, scale(0.96) | 1, 1 | moderate / enter | dialogs, result cards |
| `slide-in-end` | opacity 0, translateX(var(--pc-shift-lg)) | 1, 0 | base / enter | toasts on desktop |
| `slide-up` | translateY(100%) | 0 | moderate / enter | phone sheets, bulk-action bar, phone toasts |
| `pop` | scale(1) → scale(1.18) → scale(1) | — | 240 ms / emphasis | count badges, status badge change |
| `highlight` | background tint (level colour at 100 %) | transparent | 1600 ms / standard | newly inserted rows and feed items |
| exits | reverse of the preset | — | fast / exit | everything that leaves |

### 2.3 Reduced motion

Two switches, either one turns reduced mode on:

1. The operating-system setting `prefers-reduced-motion: reduce`.
2. An in-app setting **Profile → Accessibility → "Reduce motion"** (per user, stored with the user's preferences). When on, the app shell sets `<html data-motion="reduce">`.

In reduced mode:

- No translation, scaling, rotation, shaking or slides. Entrances become a `fade` of at most 120 ms, or nothing.
- No ambient loops (live dot, radar rings, scan lines, shimmer): they render as static.
- Count-ups jump to the final value.
- Colour transitions (for example the alert bar turning green) remain, because colour change is not motion.
- View transitions are off (instant navigation).
- Chart.js uses `animation: false`.

Write every motion rule so that it is **off unless motion is allowed**:

```css
/* motion.css — pattern used for every animated rule */
@media (prefers-reduced-motion: no-preference) {
  :root:not([data-motion="reduce"]) .pc-toast { animation: pc-slide-in-end var(--pc-dur-base) var(--pc-ease-enter) both; }
}
```

### 2.4 Where things live

| File | Holds |
|---|---|
| `static/css/tokens.css` | the tokens in 2.1 |
| `static/css/motion.css` | every `@keyframes`, every animation and transition rule added by this guide, the reduced-motion reset, view-transition rules. Existing `@keyframes pc-pulse`, `pc-shimmer` and the discovery radar move here. |
| `static/js/core/motion.js` | the helpers in 3.1; the only module that calls `element.animate()` |
| page modules | call `motion.*` helpers; never hard-code durations or easings in JS |

---

## 3. Shared Building Blocks

### 3.1 `core/motion.js`

```js
// All durations and easings come from CSS custom properties.
export function motionAllowed() { /* false if prefers-reduced-motion or html[data-motion="reduce"] */ }
export function onMotionChange(callback) { /* media query + data-motion observer */ }
export function token(name) { /* reads --pc-dur-* / --pc-ease-* from :root, returns ms or string */ }

export function enter(el, preset = 'fade-up', { delay = 0 } = {}) { /* returns a Promise */ }
export function exit(el, preset = 'fade', { remove = true } = {}) { /* animates, then removes or hides */ }
export function pop(el) { /* count badge / status badge emphasis */ }
export function highlight(el, level = 'info') { /* level → tint colour token */ }
export function stagger(elements, preset = 'fade-up') { /* max 6 elements staggered; rest appear together */ }
export function countUp(el, from, to, { duration } = {}) { /* tabular numbers; jumps when reduced */ }
export function flip(container, mutate) { /* measure, run mutate(), animate moved children (FLIP) */ }
export function collapse(el) / expand(el) { /* grid 0fr ↔ 1fr helpers, Section 3.4 */ }
export function once(key) { /* true the first time per session for a key (sessionStorage) */ }
export function whenVisible(el, { onShow, onHide }) { /* IntersectionObserver + visibilitychange */ }
```

Rules for the helpers:

- When motion is not allowed, every helper resolves immediately and leaves the element in its final state.
- Every returned animation is cancelled if the element is removed or re-rendered.
- `enter()` never runs on elements that were already on screen. Pages pass only **inserted** elements (the slice subscriptions from the fix round make this possible).
- Use `requestAnimationFrame` to batch reads before writes in `flip()`; never interleave layout reads and writes in loops.

### 3.2 Stable shell (no partial "pop-in")

Today the sidebar, top bar and alert bar arrive by `fetch()` after the page renders, so the frame visibly snaps in. Motion makes this worse. Fix it first (A0):

1. **Reserve the space.** Style the placeholders before they load: `[data-include$="app_sidebar.html"]` gets the night background and 248 px width on desktop; `[data-include$="app_topbar.html"]` gets the top-bar height and white background; the bottom-nav placeholder gets its height on phones. No layout shift when the real partials replace them.
2. **Partial cache.** Add a small classic (non-module) script `static/js/core/include-cache.js`, loaded with a normal `<script>` tag as the **first child after the last placeholder** on each page. It synchronously replaces placeholders with partial HTML kept in `sessionStorage` (keyed by path and the seed/asset version). `include.js` still fetches any partial that was not cached and refreshes the cache. From the second page view onward the frame is present on the very first paint.
3. Because `include-cache.js` runs during parsing (before the first render), it also sets `<html data-motion="reduce">` from the saved user preference and registers the `pagereveal` listener that skips view transitions in reduced mode (A1). Module scripts run too late for both jobs.
4. Document in `docs/PHASE2_CONVERSION.md` that `include-cache.js` disappears in Phase 2, because Django renders `{% include %}` on the server; its `data-motion` job moves into `base.html` (`<html data-motion="{{ user.prefs.motion }}">`).

The partial cache inserts same-origin static template markup, never data, so it is an allowed exception to the `innerHTML` rule. Say so in a comment.

### 3.3 First-time entrances only

Entrance choreography (dashboard tiles, landing hero, auth cards) runs **once per session per page** (`motion.once('enter:dashboard')`). Coming back to a page shows it immediately. Nobody wants to watch the same tiles fly in twenty times a night.

### 3.4 Animating height safely

```css
.pc-expand { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--pc-dur-moderate) var(--pc-ease-standard); }
.pc-expand > * { overflow: hidden; min-height: 0; }
.pc-expand.is-open { grid-template-rows: 1fr; }
```

Use it for: alert bar show/hide, new feed items, error messages, "Show data" tables, accordions, the bulk-action bar on phones, banners. In reduced mode the transition is `none`.

### 3.5 Dialogs, dropdowns and sheets with `@starting-style`

```css
@media (prefers-reduced-motion: no-preference) {
  :root:not([data-motion="reduce"]) dialog.pc-dialog {
    transition: opacity var(--pc-dur-fast) var(--pc-ease-exit),
                transform var(--pc-dur-fast) var(--pc-ease-exit),
                overlay var(--pc-dur-fast) allow-discrete,
                display var(--pc-dur-fast) allow-discrete;
    opacity: 0; transform: scale(0.96) translateY(var(--pc-shift-md));
  }
  :root:not([data-motion="reduce"]) dialog.pc-dialog[open] {
    opacity: 1; transform: none;
    transition-duration: var(--pc-dur-moderate); transition-timing-function: var(--pc-ease-enter);
    @starting-style { opacity: 0; transform: scale(0.96) translateY(var(--pc-shift-md)); }
  }
  /* backdrop: same pattern on dialog::backdrop with opacity only */
}
```

Browsers without `@starting-style` simply open and close without animation. That is acceptable.

### 3.6 Performance budget

- 60 fps on a mid-range laptop and a mid-range Android phone (test with Chrome DevTools CPU 4× slowdown).
- At most **two** ambient loops visible at once on any screen.
- Canvas loops (live view, camera wall, landing hero, clip player) stop when off-screen or when the tab is hidden (`motion.whenVisible`). The landing hero currently keeps running until `pagehide`; fix it in A6.
- `will-change` only during an animation, removed afterwards.
- No animation runs on elements outside the viewport.

---

## 4. The Seven Phases

Each phase lists: goal, files, the specification of every animation (trigger · properties · duration · easing · reduced-mode fallback), and acceptance checks. Commit one logical animation per commit (`feat(motion): add toast enter and exit`).

---

### A0 — Motion foundation

**Goal:** tokens, helpers, reduced-motion mode and a stable shell, with no visible new animation yet except the shell no longer popping in.

**Files:** `tokens.css`, `motion.css`, `core/motion.js`, `core/include-cache.js`, `layouts/*-shell.js`, `templates/settings/profile.html`, `pages/settings/profile.js`, every page head/body (one script tag).

**Tasks**

1. Add the tokens (2.1) and the preset keyframes (2.2) to `motion.css`; move `pc-pulse`, `pc-shimmer` and the discovery radar keyframes there and rename them to the `pc-` kebab-case convention (`pc-radar-rotate`). Replace the radar's off-token blue with `--pc-sidebar-accent` / `--pc-scan-cyan`.
2. Write `core/motion.js` (3.1) with full reduced-mode handling.
3. Add the reduced-motion base to `motion.css`:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-iteration-count: 1 !important; scroll-behavior: auto !important; }
}
:root[data-motion="reduce"] *, :root[data-motion="reduce"] *::before, :root[data-motion="reduce"] *::after {
  animation: none !important; transition-property: color, background-color, border-color, opacity !important;
}
```

4. Profile → new **Accessibility** card with a "Reduce motion" switch (label, helper text "Turns off movement such as slides, pulses and count-ups. Colours still change."). Save it with the user's preferences and mirror it to `localStorage['perceptra.motion']` so `include-cache.js` can apply it before the first render (3.2); the app shell keeps it in sync when it changes.
5. Stable shell (3.2): placeholder sizing CSS and `include-cache.js`.
6. Make every existing CSS animation honour both switches.

**Acceptance**

- [ ] From the second page view onward, the sidebar, top bar and bottom nav are present on first paint (record a performance trace: no layout shift from the shell; Lighthouse CLS in DevTools < 0.05 on dashboard, incident list and landing).
- [ ] Toggling "Reduce motion" in Profile stops the existing pulse and shimmer immediately on the open page and on every page after navigation.
- [ ] `motion.js` helpers resolve instantly in reduced mode (unit-check from the console).
- [ ] Tools and all twelve journeys still pass.

---

### A1 — Navigation and page transitions

**Goal:** moving between pages and opening menus feels continuous; the user always sees where they are.

**1. Page-to-page (cross-document View Transitions).** In `motion.css`:

```css
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
}
/* The in-app "Reduce motion" switch cannot be expressed in CSS for this at-rule:
   core/motion.js listens for `pagereveal` and calls event.viewTransition?.skipTransition()
   when html[data-motion="reduce"] is set. */

/* App and ops: the frame stays still, only the content changes */
.pc-sidebar        { view-transition-name: pc-sidebar; }
.pc-topbar         { view-transition-name: pc-topbar; }
.pc-alert-bar      { view-transition-name: pc-alert-bar; }
.pc-bottom-nav     { view-transition-name: pc-bottom-nav; }
#main-content      { view-transition-name: pc-content; }

::view-transition-group(pc-sidebar), ::view-transition-group(pc-topbar),
::view-transition-group(pc-alert-bar), ::view-transition-group(pc-bottom-nav) { animation: none; }
::view-transition-old(root), ::view-transition-new(root) { animation: none; }
::view-transition-old(pc-content) { animation: pc-fade-out var(--pc-dur-fast) var(--pc-ease-exit) both; }
::view-transition-new(pc-content) { animation: pc-fade-up var(--pc-dur-moderate) var(--pc-ease-enter) both; }
```

- Public pages: whole-page cross-fade, 180 ms (`root` gets `pc-fade` in/out); the public nav and footer keep still.
- Bare pages (share portal, verify, email acknowledge) and the print report: **no** page transition.
- Browsers without cross-document view transitions navigate normally. As a fallback, the content region fades in (`fade`, 160 ms) once partials are ready, but only on normal navigations (not on back/forward cache restores: check `pageshow` `event.persisted`).

**2. Active menu indicator moves to the new item.** Add `<span class="pc-nav-indicator" aria-hidden="true"></span>` inside each sidebar link, bottom-nav item and settings tab. Only the active one is visible and gets `view-transition-name: pc-nav-indicator` (sidebar), `pc-bottom-indicator` (phone), `pc-settings-indicator` (settings tabs). The indicator carries the gradient fill and glow that `.active` has today. During navigation the indicator glides from the old item to the new one (`::view-transition-group(pc-nav-indicator)`: 260 ms, standard easing). Reduced: no indicator movement.

**3. In-page tabs and segmented controls** (camera detail tabs, Model Lab tabs, analytics period, grid 2×2/3×3, camera-mode toggle on landing): one indicator element per tab list, positioned with CSS variables `--x` and `--w` set from JS; `transition: transform var(--pc-dur-moderate) var(--pc-ease-standard), width var(--pc-dur-moderate) var(--pc-ease-standard)` (width is allowed here: a 2 px bar). Tab panels cross-fade (`fade`, 140 ms). Reduced: instant.

**4. Dropdowns** (bell, avatar, branch switcher, Armed per-site menu): `fade-down` 160 ms on open, fade 100 ms on close, with `@starting-style` and `allow-discrete` (3.5). The chevron of the branch switcher rotates 180° while open (140 ms).

**5. Phone sheets** (More sheet, notifications sheet): `slide-up` 260 ms enter, 180 ms exit; backdrop fades to 40 % night. Sheet has a 4 px grab handle; swipe-down to close is optional and must have a close button anyway.

**6. Public phone menu:** collapse with the grid technique (3.4), 240 ms; the menu items fade in with 30 ms stagger; the toggle icon cross-fades between list and close (120 ms).

**7. In-page anchors** (ops `#health`, landing `#how-it-works`): `scroll-behavior: smooth` only when motion is allowed; focus moves to the target heading.

**Acceptance**

- [ ] Sidebar, top bar, alert bar and bottom nav never flicker between app pages; only the content area animates.
- [ ] The active indicator visibly travels between menu items in Chrome/Edge/Safari; Firefox navigates normally with no errors.
- [ ] Back and forward keep working, and bfcache restores show no entrance animation.
- [ ] All menus and sheets open and close by keyboard with focus handled as before.
- [ ] Reduced mode: navigation is instant, menus appear without movement.

---

### A2 — Feedback and micro-interactions

**Goal:** every action gives an immediate, readable confirmation.

| Element | Trigger | Animation | Reduced |
|---|---|---|---|
| Primary/secondary buttons | hover / press | unchanged (existing button transitions) | colour only (already specified) |
| Button loading (`.is-loading`) | fake submit 600–900 ms | label opacity → 0.6, spinner `bi-arrow-repeat` rotates 800 ms linear; button width locked to its pre-loading width (no jump) | spinner static, text "Saving…" |
| Copy buttons (share link, SHA-256, pairing code) | click | icon cross-fades to check (`scale(0.8) → 1`, 160 ms, emphasis), label "Copied" for 1.6 s, then back | icon swaps instantly |
| Toasts | appear | desktop `slide-in-end` 200 ms; phone `slide-up` from the bottom 220 ms; others in the stack move with `flip()` 200 ms | fade 120 ms |
| Toast timer | while visible | 2 px progress line `scaleX(1 → 0)` linear over the toast duration; **pauses on hover and focus** (WCAG 2.2.1) | no line; same timing |
| Toast dismiss | close / timeout | fade + `translateX(var(--pc-shift-lg))`, 140 ms exit | fade 100 ms |
| Dialogs | open / close | `scale-in` 260 ms / reverse 140 ms; backdrop fade (3.5) | fade only |
| Danger confirm (delete site, revoke agent) | name typed correctly | Delete button colour transitions from disabled to `btn-pc-danger` (140 ms) | same (colour) |
| Field error | validation fails | border colour 140 ms; message expands (3.4) and `fade-down` | colour + message, no movement |
| Wrong PIN / wrong 2FA code | submit | input shakes: `translateX` 0 → −6 → 6 → −4 → 4 → 0 px, 320 ms total, once; attempts text cross-fades | no shake; message only |
| Password rule hints | typing | each rule's icon morphs circle → check with colour change 140 ms; met rules do not move | colour/icon swap |
| Switches (detectors, channels) | toggle | Bootstrap knob transition 150 ms; the card's status word cross-fades | instant |
| Sliders (sensitivity) | drag | value bubble follows the thumb; no easing while dragging | same |
| Skeleton → content | data ready | skeleton fades out 120 ms while content `fade` 160 ms | instant swap |
| Clickable cards (site cards, camera tiles, plan cards, threat examples) | hover / focus-visible | `translateY(-2px)` + card shadow, 200 ms standard | shadow only |
| Non-clickable cards | — | never move | — |
| Bulk select (incident list) | first checkbox ticked | action bar `slide-up` 220 ms (sticky bottom on phones, inline on desktop); count `pop` | appears instantly |
| Empty states | first render | icon and text `fade-up` once | static |
| Focus ring | focus | **no animation** — appears instantly | — |

**Acceptance**

- [ ] Every button that submits shows loading and then success or error, never a frozen screen.
- [ ] Toasts never cover the bottom nav on phones; toast timers pause on hover and keyboard focus.
- [ ] Dialogs still trap focus and return it on close; Escape closes them immediately (the exit animation does not delay focus return).
- [ ] Reduced mode verified for every row of the table.

---

### A3 — Real-time alert choreography (the most important phase)

**Goal:** when danger appears, every part of the screen tells the same story within the same second, with the intensity set by the threat level, and acknowledging it visibly calms everything down.

**Attention budget by level**

| Level | Alert bar | Pill pulse | Bell | Badge | Feed / list item | Camera tile | Sound (existing) |
|---|---|---|---|---|---|---|---|
| Critical | expands in | ring pulse × 3, then once with every 10 s sound repeat | wiggle × 2 | pop | grow-in + red highlight 1.6 s | red border pulse × 2, then steady red | every 10 s until acknowledged |
| High | expands in | ring pulse × 1 | wiggle × 1 | pop | grow-in + orange highlight 1.6 s | orange border pulse × 1, then steady | once |
| Medium | — (toast only) | — | — | count changes, no pop | grow-in + amber tint 1.6 s | steady amber border | none |
| Low | — (toast only) | — | — | count changes | fade-in + grey tint 1.2 s | none | none |

**Sequence on `alert.new` (critical), all started in the same animation frame**

1. **Alert bar** (hidden → shown): the bar's wrapper expands with the grid technique (240 ms, standard easing) so content below moves down smoothly; the bar's content fades in (160 ms, 60 ms delay). If the bar is already showing a less serious alert, the content cross-fades (160 ms) and the pill `pop`s.
2. **Pill ring:** `::after` ring on the CRITICAL pill, `scale(1) → scale(1.7)`, opacity 0.55 → 0, 1.2 s, `--pc-ease-enter`, 3 iterations, then stops. On each 10-second sound repeat, one more iteration. Flat red only, never the gradient.
3. **Incidents count** (sidebar and bottom nav): number changes and the badge `pop`s (240 ms emphasis).
4. **Bell:** icon rotates −12° → 12° → −8° → 8° → 0 (500 ms) twice; the unread dot scales in from 0 (200 ms, emphasis).
5. **Toast:** critical variant (A2) with a 4 px solid red edge.
6. **Dashboard feed:** the new item is inserted at the top inside a `.pc-expand` wrapper that opens (240 ms), then `highlight(el, 'critical')` fades the red tint to transparent over 1.6 s.
7. **Incident list:** new row fades in (160 ms) with the same highlight; existing rows do not jump (insert happens inside a single frame, then highlight).
8. **Camera tile** of that camera: `box-shadow: 0 0 0 2px var(--pc-critical)` pulse to 6 px spread and back, 900 ms × 2, then the steady red border already specified for alerting tiles.
9. **KPI tiles:** `countUp()` from old to new value (400 ms).
10. **Live view** of that camera, if open: an "Alert" chip slides into the overlay top bar (`fade-down`, 200 ms).

**Escalation countdown**

- A 3 px bar along the bottom of the alert bar shows time left: `transform: scaleX(remaining / total)`, `transform-origin: left`, updated every second with a 1 s linear transition (so it moves smoothly). White at 60 % opacity on red.
- In the last 30 seconds the countdown text becomes bold. No blinking.
- When an escalation happens, an "Escalated 1/3" chip `pop`s into the bar and a toast appears. **No flash of the bar background.**

**Acknowledge**

1. Acknowledge button shows its loading state for 300 ms (A2).
2. The bar's background colour transitions red → success green over 400 ms; text cross-fades to "Acknowledged. Escalation stopped. Open the clip to decide if it's real."; the pill ring and the escalation bar stop immediately; sound stops immediately.
3. The incident's status badge cross-fades and `pop`s everywhere it is visible (dashboard row, feed item, incident list, detail header).
4. After 8 seconds the bar collapses (grid technique, 240 ms) or cross-fades to the next most serious alert.

**Other real-time events**

| Event | Animation |
|---|---|
| `incident.updated` (any status, from this tab or another) | status badge cross-fade + `pop`; new timeline entry `fade-down` with indigo highlight |
| `camera.status` offline | tile overlay "No signal" fades in (300 ms) over a static dimmed frame (filter `grayscale(1) brightness(0.6)` transitioned 300 ms); online again: reverse |
| Agent offline | site card status dot changes colour (200 ms); the agent-offline banner expands (3.4) |
| `evidence.ready` | clip player placeholder shimmer stops; the first frame cross-fades in (200 ms); "Clip ready" toast |

**Implementation notes**

- One handler per event in the app shell decides the level's budget and calls `motion` helpers; pages only animate the elements they insert.
- Batch all DOM work for one event in a single `requestAnimationFrame`.
- Animations are never the only signal: the alert bar text, `aria-live` announcements, badges and sounds behave exactly as after the fix round.

**Reduced mode:** the bar appears and collapses instantly; no ring, wiggle, pop or border pulse; highlight tints still fade (colour); the countdown shows numbers only; acknowledge still changes colour.

**Acceptance**

- [ ] `perceptraDemo.trigger('critical_robbery')` on the dashboard: bar, pill, bell, badge, toast, feed, tile and KPI all react in the same second, and the ring stops after three pulses.
- [ ] `trigger('medium_loitering')`: no bar, no pulse, no wiggle; only the toast, the feed insertion with amber tint and the count change.
- [ ] Acknowledge from the bar, from the dashboard row and from the incident page all produce the same calm-down sequence; navigating mid-sequence does not replay it.
- [ ] No element flashes more than 3 times per second (check the ring and border pulses with a screen recording).
- [ ] With "Reduce motion" on, every event still shows its text, colour and sound.

---

### A4 — Dashboard and data

**Goal:** numbers and charts feel alive on first view and change smoothly, without replaying.

| Element | Animation | Reduced |
|---|---|---|
| Dashboard first view (once per session) | welcome banner `fade-up`; four KPI tiles `stagger` `fade-up`; feed and camera grid `fade` 200 ms after the tiles | static |
| KPI numbers | first view: `countUp` from 0 (600 ms, enter easing); later changes: old → new (400 ms) | final value |
| Welcome banner radar rings | three faint rings (opacity ≤ 0.12, `--pc-on-gradient`) slowly expanding `scale(0.9 → 1.05)` 6 s alternate, plus one sweep line rotating 12 s linear; paused off-screen and when the tab is hidden | static rings, no sweep |
| Armed button | icon cross-fade (shield-lock ↔ shield-slash) 140 ms; background tint transitions cyan ↔ grey 200 ms; label cross-fade | colour only |
| Plan card usage bar | `transform: scaleX()` from 0 on the first view (400 ms), then transitions to new values | static |
| Chart.js charts (analytics, ops, dashboard) | first render: 500 ms `easeOutQuart`, bars grow from the axis, lines draw left to right; data change (period): 300 ms; no animation on resize | `animation: false` |
| "Show data" table | expands (3.4), rows `fade` together | instant |
| Incident filters | chips enter with `scale(0.9) → 1` + fade (160 ms); removal reverses, siblings `flip()` (200 ms) | instant |
| Filter results | table body cross-fade (120 ms); no per-row stagger beyond 6 rows | instant |
| Sort header | arrow icon rotates 180° (140 ms) | swap |
| NL search "Parse into filter chips" | button loading 600 ms, then chips `stagger` in | instant |
| Schedule editor | painted hours fill with an 80 ms colour transition; "Next change" summary cross-fades | colour only |
| Zone editor | new point: dot grows from 0 to its radius over 120 ms (canvas); self-intersection: the crossing edge blinks red twice (2 Hz) then stays dashed red with the exact error text; save: zones glow once (300 ms) | static red edge |
| Audit log "Verify chain" | rows receive a check mark one after another (20 ms stagger, at most the first 30 visible rows), then the "Verified" badge `pop`s | badge only |
| Billing | selected plan card: border colour + check icon `pop`; usage meters animate to new values after a plan change | colour only |
| Team | new invite row inserts with `.pc-expand` + indigo highlight; revoked/cancelled row fades out then collapses | instant |

**Acceptance**

- [ ] Returning to the dashboard in the same session shows it instantly (no replay).
- [ ] Changing the analytics period animates the existing charts; it does not destroy and redraw them.
- [ ] The radar loop stops when scrolled out of view and when the tab is hidden (check in the Performance panel).

---

### A5 — Camera and evidence surfaces

**Goal:** camera views feel live, evidence feels trustworthy, and waiting states show progress.

| Element | Animation | Reduced |
|---|---|---|
| Live dot (`.pc-dot-pulse`) on live tiles and "Sending · 8 fps" chip | opacity 1 ↔ 0.4, `--pc-dur-ambient`, ease-in-out, infinite; no scale | static dot |
| Camera wall snapshot refresh (30 s) | draw the new frame on an offscreen canvas, cross-fade over 300 ms | instant swap |
| Camera wall grid 2×2 ↔ 3×3 | tiles `flip()` to their new positions (260 ms) | instant |
| Live view start | "Connecting…" skeleton → canvas fade (200 ms) | instant |
| Overlay toggles (skeletons, boxes, zones) | layer alpha ramps over 150 ms in the canvas draw loop | instant |
| "Still watching?" dialog | A2 dialog; behind it the canvas desaturates (`filter: grayscale(0.6)`, 300 ms) and a "Paused" chip fades in | colour change only |
| Live grid tile add/remove | `scale-in` / fade-out + `flip()` of the others (200 ms); over-limit tile fades in with its message | instant |
| Clip player | playhead moves linearly with playback (it is playback, not decoration); event markers `stagger` in on load (60 ms); play/pause icon cross-fade (120 ms) | markers static |
| Snapshot strip → large view | same-document `document.startViewTransition()` from the thumbnail to the dialog image (260 ms); fallback: dialog `scale-in` | dialog without movement |
| AI summary | Generate → button loading → three skeleton lines with shimmer (900–1200 ms) → summary paragraph and its "AI-generated…" label `fade` together (200 ms); allowance counter counts down by one | instant text |
| Share evidence created | success panel expands (3.4) with `fade-down`; Copy morph (A2) | instant |
| Share link revoked | status badge cross-fade; the row's opacity transitions to 0.6 | colour/opacity only |
| Discovery "Find cameras" | radar sweep rotates (1.6 s linear) while scanning (max 3 s); found devices `stagger` `fade-up` (80 ms); "Add" button on each appears with them | text "Scanning… 2 of 3 found" |
| Pairing code dialog | the eight characters `stagger` in (30 ms); a countdown ring (SVG `stroke-dashoffset`, linear over 15 min, 30 s fast) around the timer; last 60 s the ring transitions to amber; expired: code fades to 40 % and an "Expired" chip `pop`s | numbers only |
| Test connection | button loading; result card `fade-down`; success snapshot cross-fades in; errors fade in with icon (no shake) | instant |
| Webcam page | permission granted → preview `fade` (240 ms); Stop → preview fades to night (200 ms) with "Stopped" | instant |
| Verify drop zone | drag over: dashed indigo border + tint + `scale(1.01)` (140 ms); hashing progress `scaleX`; match: result card `scale-in` and a check icon drawn (SVG `stroke-dashoffset`, 400 ms); no match: card `fade` with the cross icon (no shake) | colour + icon |
| Share portal PIN gate | wrong PIN: shake (A2); correct PIN: gate card fades up and out (200 ms), evidence sections `stagger` `fade-up` (60 ms, max 6); locked: lock icon cross-fades to locked | instant |
| Email acknowledge | button loading → done panel cross-fade with check-draw | instant |
| Model Lab (desktop) | tab indicator (A1); confusion-matrix cells fade in by row (10 ms stagger, total ≤ 300 ms); F1 bars via Chart.js (A4); Activate / Roll back dialogs (A2) | instant |
| Labelling queue | key 1–6: the matching label button flashes its tint once (150 ms); next clip slides in from the end (`slide-in-end`, 220 ms); progress bar `scaleX` | cross-fade only |
| Print report | **no animation**; `@media print` disables all transitions and animations | — |

**Acceptance**

- [ ] With four live tiles open, the page stays at 60 fps (Performance panel, CPU 4× slowdown).
- [ ] Every canvas loop pauses when scrolled off-screen and when the tab is hidden, and resumes correctly.
- [ ] Share portal and verify pages (bare layout) contain no app chrome animations and no tenant toasts.
- [ ] Print preview of the report shows no animation artifacts.

---

### A6 — Public site, accounts and onboarding

**Goal:** a first visitor sees a confident, calm product; sign-up and onboarding feel guided.

| Element | Animation | Reduced |
|---|---|---|
| Landing hero (each visit) | eyebrow, headline, sub-text, CTAs `stagger` `fade-up` (60 ms); the hero camera scene draws its detection box after 600 ms with a single scan-line sweep (900 ms) | static scene with box |
| Landing hero canvas loop | keep the existing subtle movement, but pause when off-screen or tab hidden (today it only stops on `pagehide`) | static frame |
| Scroll reveals (landing and pricing sections) | sections `fade-up` 16 px, 320 ms, when 15 % visible, once; children `stagger` (max 6). Content is visible by default: hidden starting states apply only when `html.pc-motion-ready` is set by JS, so a script failure never hides content. Never applied to content above the fold at load | no reveal |
| "How it works" steps | connector line `scaleX(0 → 1)` (600 ms) as the section enters; step numbers `pop` in sequence | static |
| Threat example cards | hover lift (A2); threat badges never animate | shadow only |
| Camera modes (webcam / CCTV) | segmented control indicator (A1); content cross-fade (160 ms) | instant |
| Pricing cards | hover lift; "Most popular" ribbon static | shadow only |
| FAQ accordion (`details`/`summary`) | content expands (3.4); chevron rotates 180° (160 ms) | instant |
| Auth cards (log in, sign up, reset, invite) | card `fade-up` once per visit (240 ms) | static |
| Log in → 2FA step | credentials panel exits left (`translateX(-16px)` + fade, 160 ms), 2FA panel enters from the right (220 ms); "Back" reverses | cross-fade |
| Lockout | countdown ring (SVG, linear) around the remaining time | numbers only |
| Sign-up → dashboard | flash toast (A2); onboarding card `fade-up` | static |
| Onboarding checklist | completing a step: its circle fills with the brand gradient (allowed: progress) and the check is drawn (300 ms); the progress bar `scaleX` advances (400 ms); completed text transitions to muted; 4/4: "You're all set" message fades in, the card collapses (3.4) after 1.2 s | instant |
| Verify-email banner | expands once (3.4); dismiss collapses | instant |
| 404 / 500 pages | content `fade-up` once | static |

**Acceptance**

- [ ] Disabling JavaScript in DevTools: every landing section is still visible.
- [ ] Lighthouse (DevTools) on the landing page: CLS < 0.05, no long tasks from animation.
- [ ] Journeys J1 and J2 at 360 px feel continuous: no jumps, no replays, no hidden content.

---

## 5. Final QA for Motion (after A6)

Run this once at the end and put the results in the A6 walkthrough and `docs/PROGRESS.md`.

1. **Twelve journeys** from `docs/FLOWS.md` at 1280 and 360 px with motion on, then again with "Reduce motion" on. Both must be fully usable.
2. **Screen recordings** (GIF or MP4, under 20 s each): critical alert sequence and acknowledge; navigation between three app pages; toast stack; share portal unlock; onboarding completion.
3. **Flash check:** step through the critical sequence frame by frame; no element changes luminance sharply more than 3 times in any one second.
4. **Performance:** Chrome Performance panel with CPU 4× slowdown on dashboard (alert sequence), camera wall, live grid and landing; no dropped-frame streaks; no layout shifts caused by animation.
5. **Browsers:** Chrome, Edge, Safari, Firefox (latest two). Firefox and any browser without view transitions or `@starting-style` must work with no errors and simply less motion.
6. **Accessibility:** keyboard-only pass of menus, dialogs, sheets and the alert bar; screen-reader check that each alert is announced once; focus is never lost during or after an animation.
7. **Inventory:** create `docs/MOTION_INVENTORY.md`, a table of every animation shipped (element, trigger, properties, duration token, easing token, reduced fallback, phase). It must match the tables in this guide; record any deviation in `docs/DECISIONS.md`.
8. Tools in `tools/` still pass (no inline styles, no off-token colours, no undefined classes). Extend `check_css_classes.py` to fail on literal durations (`\d+ms`, `\d*\.?\d+s`) or `cubic-bezier(` outside `tokens.css` and `motion.css`.

---

## 6. Git Workflow for This Guide

- Branches: `feat/A0-motion-foundation`, `feat/A1-navigation-motion`, `feat/A2-feedback-motion`, `feat/A3-alert-choreography`, `feat/A4-data-motion`, `feat/A5-camera-evidence-motion`, `feat/A6-public-onboarding-motion`.
- Conventional Commits with scope `motion` (`feat(motion): add alert bar expand and ring pulse`), one animation per commit.
- Each phase's walkthrough includes: the acceptance checklist ticked, short screen recordings at 1280 and 360 px, a note on reduced-mode behaviour, and confirmation that the tools and the twelve journeys still pass. Then merge into `main` and continue.
- After A6 and the final QA pass, tag `v0.3.0-motion` and stop with a final report.

---

## Appendix — Keyframes to add in `motion.css`

```css
@keyframes pc-fade       { from { opacity: 0; } to { opacity: 1; } }
@keyframes pc-fade-out   { from { opacity: 1; } to { opacity: 0; } }
@keyframes pc-fade-up    { from { opacity: 0; transform: translateY(var(--pc-shift-md)); } to { opacity: 1; transform: none; } }
@keyframes pc-fade-down  { from { opacity: 0; transform: translateY(calc(-1 * var(--pc-shift-sm))); } to { opacity: 1; transform: none; } }
@keyframes pc-scale-in   { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: none; } }
@keyframes pc-slide-in-end { from { opacity: 0; transform: translateX(var(--pc-shift-lg)); } to { opacity: 1; transform: none; } }
@keyframes pc-slide-up   { from { transform: translateY(100%); } to { transform: none; } }
@keyframes pc-pop        { 0% { transform: scale(1); } 45% { transform: scale(1.18); } 100% { transform: scale(1); } }
@keyframes pc-ring       { from { transform: scale(1); opacity: 0.55; } to { transform: scale(1.7); opacity: 0; } }
@keyframes pc-wiggle     { 0%,100% { transform: rotate(0); } 20% { transform: rotate(-12deg); } 40% { transform: rotate(12deg); } 60% { transform: rotate(-8deg); } 80% { transform: rotate(8deg); } }
@keyframes pc-shake      { 0%,100% { transform: none; } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
@keyframes pc-live-dot   { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
@keyframes pc-spin       { to { transform: rotate(360deg); } }
@keyframes pc-radar-rotate { to { transform: rotate(360deg); } }
@keyframes pc-shimmer    { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
```
