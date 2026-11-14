/**
 * Perceptra Phase 1 — Shared Ops Console Helpers (M8: F-24, F-25)
 * Reusable dialog light-dismiss, focusgroup tab management, currency formatting,
 * and client-side blob downloads without duplicating logic across Ops pages.
 */

export const USD_TO_PKR_RATE = 279;

/**
 * Safely escape untrusted or mock string values for HTML template interpolation.
 * @param {*} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Format PKR amount cleanly with en-PK grouping.
 * @param {number} amount
 * @returns {string}
 */
export function formatPkr(amount) {
  return `PKR ${Math.round(Number(amount) || 0).toLocaleString('en-PK')}`;
}

/**
 * Format USD amount to 2 decimal places.
 * @param {number} amount
 * @returns {string}
 */
export function formatUsd(amount) {
  return `$${(Number(amount) || 0).toFixed(2)}`;
}

/**
 * Trigger a browser download from an in-memory string payload.
 * @param {string} filename
 * @param {string|Uint8Array} content
 * @param {string} mimeType
 */
export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Compute standard IEEE 802.3 CRC-32 checksum over a byte array.
 * @param {Uint8Array} bytes
 * @returns {number}
 */
function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Build a genuine uncompressed (STORE) ZIP archive in memory.
 * @param {Array<{ name: string, data: string|Uint8Array }>} files
 * @returns {Uint8Array}
 */
export function createStoredZip(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  files.forEach((file) => {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = typeof file.data === 'string' ? encoder.encode(file.data) : file.data;
    const sum = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, sum, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, sum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  });

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const allParts = [...localParts, ...centralParts, eocd];
  const totalLength = allParts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(totalLength);
  let cursor = 0;
  allParts.forEach((part) => {
    out.set(part, cursor);
    cursor += part.length;
  });
  return out;
}

/**
 * Attach modern <dialog> behavior:
 * - Light-dismiss polyfill when `closedby="any"` is unsupported
 * - Wired `[data-close-dialog]` controls
 * - Single `close` listener that reads and resets `dialog.returnValue`
 * @param {HTMLDialogElement|null} dialog
 * @param {(returnValue: string) => void} [onClose]
 */
export function bindLightDialog(dialog, onClose) {
  if (!dialog) return;

  dialog.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.getAttribute('value') || 'cancel';
      if (dialog.open) {
        dialog.close(value);
      }
    });
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (!inside) {
        dialog.close('dismiss');
      }
    });
  }

  dialog.addEventListener('close', () => {
    const result = dialog.returnValue || '';
    dialog.returnValue = '';
    if (typeof onClose === 'function') {
      onClose(result);
    }
  });
}

/**
 * Wire accessible `<div focusgroup="tablist nomemory">` tabs with
 * `hidden="until-found"` panels, `beforematch` find-in-page activation,
 * and roving arrow/Home/End fallback when focusgroup is unavailable.
 * @param {HTMLElement|null} tablistEl
 * @param {(tabKey: string) => void} [onChange]
 * @returns {{ activate: (tabKey: string, focusTab?: boolean) => void }}
 */
export function setupFocusgroupTabs(tablistEl, onChange) {
  if (!tablistEl) {
    return { activate() {} };
  }

  const tabs = Array.from(tablistEl.querySelectorAll('[role="tab"]'));
  const panelsByKey = new Map();

  tabs.forEach((tab) => {
    const key = tab.dataset.tab;
    const panel = document.querySelector(`[role="tabpanel"][data-tab-panel="${key}"]`);
    if (key && panel) {
      panelsByKey.set(key, panel);
    }
  });

  function activate(targetKey, moveFocus = false) {
    tabs.forEach((tab) => {
      const key = tab.dataset.tab;
      const isSelected = key === targetKey;
      tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      tab.tabIndex = isSelected ? 0 : -1;
      if (isSelected && moveFocus) {
        tab.focus();
      }
      const panel = panelsByKey.get(key);
      if (panel) {
        if (isSelected) {
          panel.removeAttribute('hidden');
        } else {
          panel.setAttribute('hidden', 'until-found');
        }
      }
    });

    if (typeof onChange === 'function') {
      onChange(targetKey);
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      activate(tab.dataset.tab, false);
    });

    tab.addEventListener('keydown', (event) => {
      if ('focusGroup' in HTMLElement.prototype && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        return;
      }
      let nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;

      if (nextIndex !== null) {
        event.preventDefault();
        activate(tabs[nextIndex].dataset.tab, true);
      }
    });
  });

  panelsByKey.forEach((panel, key) => {
    panel.addEventListener('beforematch', () => {
      activate(key, false);
    });
  });

  return { activate };
}

/**
 * Toggle a paired accessible Chart.js raw data table button cleanly.
 * @param {HTMLButtonElement|null} buttonEl
 * @param {HTMLElement|null} tableWrapEl
 */
export function bindChartTableToggle(buttonEl, tableWrapEl) {
  if (!buttonEl || !tableWrapEl) return;
  buttonEl.addEventListener('click', () => {
    const expanded = buttonEl.getAttribute('aria-expanded') === 'true';
    const next = !expanded;
    buttonEl.setAttribute('aria-expanded', next ? 'true' : 'false');
    buttonEl.textContent = next ? 'Hide data' : 'Show data';
    tableWrapEl.hidden = !next;
  });
}
