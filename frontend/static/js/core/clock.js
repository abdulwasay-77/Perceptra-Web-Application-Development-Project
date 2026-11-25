/**
 * Demo clock. The demo world starts on Friday 4 December 2026, 21:44:00 PKT
 * and then runs in real time, so every page shows consistent times.
 * All formatting uses the organisation time zone (Asia/Karachi, 24-hour).
 */

export const DEMO_EPOCH = Date.parse('2026-12-04T21:44:00+05:00');
export const TIME_ZONE = 'Asia/Karachi';
const KEY = 'perceptra.clock.start';

function readStart() {
  try {
    const saved = Number(localStorage.getItem(KEY));
    if (saved > 0) return saved;
    const now = Date.now();
    localStorage.setItem(KEY, String(now));
    return now;
  } catch {
    return Date.now();
  }
}

let start = readStart();

/** Current demo time as a Date. */
export function now() {
  return new Date(DEMO_EPOCH + (Date.now() - start));
}

/** Current demo time in milliseconds. */
export function nowMs() {
  return DEMO_EPOCH + (Date.now() - start);
}

/** Restart the demo clock at 21:44:00. */
export function reset() {
  start = Date.now();
  try { localStorage.setItem(KEY, String(start)); } catch { /* storage unavailable */ }
}

const parts = (value, opts) => new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, ...opts }).format(toDate(value));

export function toDate(value) {
  if (value instanceof Date) return value;
  if (typeof value === 'number') return new Date(value);
  return new Date(value);
}

/** "21:42:07" */
export function time(value = now()) {
  return parts(value, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
}

/** "21:42" */
export function hm(value = now()) {
  return parts(value, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}

/** "4 Dec 2026" */
export function date(value = now()) {
  return parts(value, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "Fri 4 Dec" */
export function shortDay(value = now()) {
  return parts(value, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "Friday, 4 December" */
export function longDay(value = now()) {
  return parts(value, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** "4 Dec 2026, 21:42" */
export function dateTime(value) {
  return `${date(value)}, ${hm(value)}`;
}

/** ISO string with +05:00 offset, the shape used by the real-time messages (Spec 12.11). */
export function iso(value = now()) {
  const d = toDate(value);
  const local = new Date(d.getTime() + 5 * 3600 * 1000);
  return `${local.toISOString().slice(0, 19)}+05:00`;
}

/** Is the value on the same demo day as now? */
export function isToday(value) {
  return date(value) === date(now());
}

/** "2:57" countdown from seconds. */
export function countdown(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** "3 min ago" / "2 h ago" / date. */
export function ago(value) {
  const diff = Math.max(0, nowMs() - toDate(value).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  return date(value);
}

/** Greeting for the current demo hour. */
export function greeting() {
  const h = Number(parts(now(), { hour: '2-digit', hourCycle: 'h23' }));
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
