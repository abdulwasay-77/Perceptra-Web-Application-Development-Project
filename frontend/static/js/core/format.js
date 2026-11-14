/**
 * Perceptra Phase 1 — Date, Time, Currency & Digest Formatting Utilities (F-05)
 * Uses 24-hour Asia/Karachi (PKT, UTC+05:00) conventions.
 */

const KARACHI_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Karachi',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false
});

const KARACHI_DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Karachi',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false
});

/**
 * Format an ISO timestamp or Date as 24-hour HH:MM:SS in Asia/Karachi.
 * @param {string|Date} value
 * @returns {string}
 */
export function formatTime24(value) {
  if (!value) return '—';
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(String(value))) return String(value);
  const dt = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return KARACHI_TIME_FORMAT.format(dt);
}

/**
 * Format an ISO timestamp or Date as "04 Dec 2026, 21:42:07 PKT".
 * @param {string|Date} value
 * @returns {string}
 */
export function formatDateTimeKarachi(value) {
  if (!value) return '—';
  const dt = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return `${KARACHI_DATE_TIME_FORMAT.format(dt)} PKT`;
}

/**
 * Format seconds into M:SS or MM:SS tabular countdown string.
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

/**
 * Format a Pakistani Rupee amount (e.g., 7500 -> "Rs 7,500").
 * @param {number|string} amount
 * @returns {string}
 */
export function formatPkr(amount) {
  if (amount === null || amount === undefined || amount === '') return 'Custom';
  const num = Number(amount);
  if (Number.isNaN(num)) return String(amount);
  return `Rs ${num.toLocaleString('en-PK')}`;
}

/**
 * Truncate a 64-character SHA-256 hex digest to "9c0e…41b2".
 * @param {string} hash
 * @returns {string}
 */
export function formatShortSha256(hash) {
  if (!hash) return '—';
  const clean = String(hash).trim();
  if (clean.length <= 12) return clean;
  return `${clean.slice(0, 4)}…${clean.slice(-4)}`;
}

/**
 * Escape HTML special characters for safe interpolation inside templates.
 * @param {string|number} value
 * @returns {string}
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

