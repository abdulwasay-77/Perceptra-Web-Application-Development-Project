/**
 * Alert sounds (Web Audio API, no files) and browser notifications.
 * Critical: repeats every 10 s until acknowledged. High: once. Medium/low: never.
 */
import * as store from './store.js';

let ctx = null;
let loop = null;
const listeners = new Set();

function audio(fromGesture = false) {
  if (!ctx && !fromGesture && !navigator.userActivation?.hasBeenActive) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// Browsers only allow audio after a user gesture: unlock on the first one.
['pointerdown', 'keydown'].forEach((type) => window.addEventListener(type, () => audio(true), { once: true, capture: true }));

function tone(freqs, gap = 0.18) {
  const ac = audio();
  if (!ac || ac.state !== 'running') return;
  freqs.forEach((f, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const t = ac.currentTime + i * gap;
    osc.type = 'sine';
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + gap * 0.95);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + gap);
  });
}

const soundOn = () => store.get('prefs').sound !== false;

/** Play the sound for a level (respects the per-browser mute). */
export function play(level) {
  if (!soundOn()) return;
  if (level === 'critical') tone([880, 660, 880, 660]);
  else if (level === 'high') tone([740, 560]);
}

/** Start the 10-second repeat for a critical incident. */
export function startCriticalLoop(incidentId) {
  if (loop?.id === incidentId) return;
  stopCriticalLoop();
  play('critical');
  loop = { id: incidentId, timer: setInterval(() => { play('critical'); listeners.forEach((fn) => fn(incidentId)); }, 10000) };
}

export function stopCriticalLoop() {
  if (loop) clearInterval(loop.timer);
  loop = null;
}

export function criticalLoopId() {
  return loop?.id || null;
}

/** Called on every 10-second repeat (the alert pill pulses once with it). */
export function onRepeat(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function requestPermission() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
}

/** Browser notification (Spec 12.7). */
export function browserNotify({ title, body, href, tag }) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (store.get('prefs').browser === false) return;
  try {
    const n = new Notification(title, { body, tag, icon: document.querySelector('link[rel="icon"]')?.href });
    n.onclick = () => { window.focus(); if (href) location.href = href; };
  } catch { /* some browsers only allow notifications from a service worker */ }
}
