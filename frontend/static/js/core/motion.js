/**
 * Motion helpers (docs/ANIMATION_GUIDE.md 3.1). The only module that calls
 * element.animate(). Durations and easings come from CSS custom properties.
 * When motion is not allowed every helper resolves at once and leaves the
 * element in its final state.
 */

const root = document.documentElement;
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
const running = new WeakMap();

/** False if the OS asks for reduced motion or html[data-motion="reduce"] is set. */
export function motionAllowed() {
  return !mq.matches && root.dataset.motion !== 'reduce';
}

/** Call back whenever either reduced-motion switch changes. Returns an unsubscribe function. */
export function onMotionChange(callback) {
  const fire = () => callback(motionAllowed());
  mq.addEventListener('change', fire);
  const mo = new MutationObserver(fire);
  mo.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  return () => { mq.removeEventListener('change', fire); mo.disconnect(); };
}

/** Read a token: durations return milliseconds (number), everything else a string. */
export function token(name) {
  const raw = getComputedStyle(root).getPropertyValue(name.startsWith('--') ? name : `--pc-${name}`).trim();
  if (/^-?[\d.]+ms$/.test(raw)) return parseFloat(raw);
  if (/^-?[\d.]+s$/.test(raw)) return parseFloat(raw) * 1000;
  return raw;
}

const shift = (n) => token(`--pc-shift-${n}`);
const PRESETS = {
  fade: () => ({ frames: [{ opacity: 0 }, { opacity: 1 }], dur: 'dur-base', ease: 'ease-enter' }),
  'fade-up': () => ({ frames: [{ opacity: 0, transform: `translateY(${shift('md')})` }, { opacity: 1, transform: 'none' }], dur: 'dur-moderate', ease: 'ease-enter' }),
  'fade-down': () => ({ frames: [{ opacity: 0, transform: `translateY(calc(-1 * ${shift('sm')}))` }, { opacity: 1, transform: 'none' }], dur: 'dur-base', ease: 'ease-enter' }),
  'scale-in': () => ({ frames: [{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], dur: 'dur-moderate', ease: 'ease-enter' }),
  'slide-in-end': () => ({ frames: [{ opacity: 0, transform: `translateX(${shift('lg')})` }, { opacity: 1, transform: 'none' }], dur: 'dur-base', ease: 'ease-enter' }),
  'slide-up': () => ({ frames: [{ transform: 'translateY(100%)' }, { transform: 'none' }], dur: 'dur-moderate', ease: 'ease-enter' }),
  'slide-out-end': () => ({ frames: [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${shift('lg')})` }], dur: 'dur-fast', ease: 'ease-exit' })
};

function play(el, frames, { duration, easing, delay = 0, fill = 'backwards', composite } = {}) {
  if (!el?.isConnected || !el.animate) return Promise.resolve();
  running.get(el)?.cancel();
  const anim = el.animate(frames, { duration, easing, delay, fill, composite });
  running.set(el, anim);
  return anim.finished.then(() => { if (running.get(el) === anim) running.delete(el); }, () => {});
}

/**
 * Animate an element that was just inserted. Never call it on elements that were already on screen.
 * @returns {Promise<void>}
 */
export function enter(el, preset = 'fade-up', { delay = 0, duration } = {}) {
  if (!motionAllowed() || !el) return Promise.resolve();
  const p = PRESETS[preset]();
  return play(el, p.frames, { duration: duration ?? token(p.dur), easing: token(p.ease), delay });
}

/**
 * Animate an element out, then remove it (or hide it with remove: false).
 * In reduced mode it fades for at most 100 ms (fade is not motion) or goes at once.
 */
export function exit(el, preset = 'fade', { remove = true, duration } = {}) {
  if (!el) return Promise.resolve();
  const done = () => { if (remove) el.remove(); else el.hidden = true; };
  if (!el.isConnected) { done(); return Promise.resolve(); }
  let frames;
  if (!motionAllowed()) frames = [{ opacity: 1 }, { opacity: 0 }];
  else frames = [...PRESETS[preset]().frames].reverse();
  const ms = motionAllowed() ? (duration ?? token('dur-fast')) : token('dur-instant');
  return play(el, frames, { duration: ms, easing: token('ease-exit'), fill: 'forwards' }).then(done);
}

/** Count badge / status badge emphasis: scale 1 → 1.18 → 1. */
export function pop(el) {
  if (!motionAllowed() || !el) return Promise.resolve();
  return play(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: 0.45 }, { transform: 'scale(1)' }], { duration: token('dur-pop'), easing: token('ease-emphasis') });
}

const TINT = { critical: '--pc-critical-tint', high: '--pc-high-tint', medium: '--pc-medium-tint', low: '--pc-low-tint', info: '--pc-indigo-tint', success: '--pc-success-tint' };

/** Fade a level-coloured tint to transparent. Colour change, so it also runs in reduced mode. */
export function highlight(el, level = 'info', { duration } = {}) {
  if (!el?.animate) return Promise.resolve();
  const colour = token(TINT[level] || TINT.info);
  const ms = duration ?? token(level === 'low' ? 'dur-highlight-low' : 'dur-highlight');
  const anim = el.animate([{ backgroundColor: colour }, { backgroundColor: 'transparent' }], { duration: ms, easing: token('ease-standard') });
  return anim.finished.catch(() => {});
}

/** Stagger an entrance; at most 6 items are staggered, the rest appear together. */
export function stagger(elements, preset = 'fade-up', { step } = {}) {
  const list = Array.from(elements || []).filter(Boolean);
  if (!motionAllowed()) return Promise.resolve();
  const gap = step ?? token('stagger');
  return Promise.all(list.map((el, i) => enter(el, preset, { delay: Math.min(i, 6) * gap })));
}

/** Count a number up (tabular figures). Jumps to the final value when reduced. */
export function countUp(el, from, to, { duration, format = (n) => String(Math.round(n)) } = {}) {
  if (!el) return Promise.resolve();
  if (!motionAllowed() || from === to) { el.textContent = format(to); return Promise.resolve(); }
  const ms = duration ?? token('dur-slow');
  const start = performance.now();
  const ease = (t) => 1 - (1 - t) ** 3;
  el.dataset.counting = 'true';
  return new Promise((resolve) => {
    const frame = (now) => {
      if (!el.isConnected) { resolve(); return; }
      const t = Math.min(1, (now - start) / ms);
      el.textContent = format(from + (to - from) * ease(t));
      if (t < 1) requestAnimationFrame(frame);
      else { delete el.dataset.counting; resolve(); }
    };
    requestAnimationFrame(frame);
  });
}

/**
 * FLIP: measure children, run mutate(), then animate moved children from their
 * old position. Reads are batched before writes.
 */
export function flip(container, mutate, { duration, selector = ':scope > *' } = {}) {
  if (!container) { mutate?.(); return Promise.resolve(); }
  if (!motionAllowed()) { mutate(); return Promise.resolve(); }
  const before = new Map(Array.from(container.querySelectorAll(selector)).map((el) => [el, el.getBoundingClientRect()]));
  mutate();
  const after = Array.from(container.querySelectorAll(selector)).map((el) => [el, el.getBoundingClientRect()]);
  const ms = duration ?? token('dur-base');
  return Promise.all(after.map(([el, r]) => {
    const old = before.get(el);
    if (!old) return null;
    const dx = old.left - r.left;
    const dy = old.top - r.top;
    if (!dx && !dy) return null;
    return play(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: ms, easing: token('ease-standard') });
  }));
}

/** Grid 0fr ↔ 1fr helpers (Section 3.4). The element must have class pc-expand. */
export function expand(el) {
  if (!el) return;
  el.hidden = false;
  if (!motionAllowed()) { el.classList.add('is-open'); return; }
  requestAnimationFrame(() => el.classList.add('is-open'));
}

export function collapse(el, { hideAfter = false } = {}) {
  if (!el) return Promise.resolve();
  el.classList.remove('is-open');
  if (!hideAfter) return Promise.resolve();
  if (!motionAllowed()) { el.hidden = true; return Promise.resolve(); }
  return new Promise((resolve) => setTimeout(() => { if (!el.classList.contains('is-open')) el.hidden = true; resolve(); }, token('dur-moderate')));
}

/** True the first time per session for a key (entrance choreography runs once). */
export function once(key) {
  try {
    const k = `perceptra.once.${key}`;
    if (sessionStorage.getItem(k)) return false;
    sessionStorage.setItem(k, '1');
    return true;
  } catch {
    return true;
  }
}

/**
 * Run onShow / onHide when an element enters or leaves the viewport and when
 * the tab is shown or hidden. Returns a function that stops watching.
 */
export function whenVisible(el, { onShow, onHide, threshold = 0 } = {}) {
  if (!el) return () => {};
  let inView = true;
  let shown = null;
  const update = () => {
    const visible = inView && document.visibilityState === 'visible';
    if (visible === shown) return;
    shown = visible;
    el.classList.toggle('is-offscreen', !visible);
    if (visible) onShow?.(); else onHide?.();
  };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); }, { threshold }) : null;
  io?.observe(el);
  document.addEventListener('visibilitychange', update);
  update();
  return () => { io?.disconnect(); document.removeEventListener('visibilitychange', update); };
}

/** Cancel any running helper animation on an element. */
export function cancel(el) {
  running.get(el)?.cancel();
  running.delete(el);
}

/* Skip cross-document view transitions in reduced mode (also done early by include-cache.js). */
window.addEventListener('pagereveal', (event) => {
  if (!motionAllowed()) event.viewTransition?.skipTransition();
});
