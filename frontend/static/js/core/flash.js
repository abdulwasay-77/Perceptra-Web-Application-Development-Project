/**
 * Perceptra — Cross-Navigation Flash Message Queue (Section 5.10, NAV-11)
 * Persists one-time feedback messages in sessionStorage across page redirects
 * and displays them as Night Scan toasts after the next shell mounts.
 */

import { showToast } from './toast.js';

const FLASH_STORAGE_KEY = 'perceptra.flashes';

/**
 * Queue a flash message to be displayed on the next page load.
 * @param {'success'|'info'|'warning'|'error'} level
 * @param {string} title
 * @param {string} [body='']
 */
export function flash(level, title, body = '') {
  try {
    const raw = sessionStorage.getItem(FLASH_STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.push({
      level: level || 'info',
      title: title || '',
      body: body || ''
    });
    sessionStorage.setItem(FLASH_STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn('[Perceptra flash.js] Unable to store flash message:', err);
  }
}

/**
 * Consume and display all queued flash messages.
 */
export function consumeFlashes() {
  try {
    const raw = sessionStorage.getItem(FLASH_STORAGE_KEY);
    if (!raw) return;
    sessionStorage.removeItem(FLASH_STORAGE_KEY);
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return;
    list.forEach((item) => {
      if (item && item.title) {
        showToast({
          level: item.level || 'info',
          title: item.title,
          body: item.body || ''
        });
      }
    });
  } catch (err) {
    console.warn('[Perceptra flash.js] Unable to consume flash messages:', err);
  }
}
