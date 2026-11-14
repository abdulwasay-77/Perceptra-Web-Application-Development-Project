/**
 * Perceptra Phase 1 — Shared Settings Navigation & Light-Dismiss Dialog Helper (F-19, F-20)
 * File: static/js/pages/settings-common.js
 *
 * Highlights active settings sub-navigation tab from body[data-settings-tab]
 * and provides fallback backdrop light-dismiss for <dialog> on older browsers.
 */

/**
 * Highlight active settings sub-nav link and set aria-current="page".
 * Re-run safe on store updates.
 * @param {string} activeTab
 */
export function syncSettingsSubnav(activeTab) {
  const tabKey = activeTab || document.body?.dataset?.settingsTab;
  if (!tabKey) return;

  document.querySelectorAll('.pc-settings-nav [data-settings-tab]').forEach((link) => {
    const isCurrent = link.dataset.settingsTab === tabKey;
    link.classList.toggle('active', isCurrent);
    if (isCurrent) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

/**
 * Wire close/cancel buttons and closedby fallback for native <dialog> elements.
 * Reads and resets dialog.returnValue on close cleanly.
 * @param {HTMLDialogElement} dialog
 * @param {(returnValue: string) => void} [onClose]
 */
export function bindDialog(dialog, onClose) {
  if (!dialog || dialog.dataset.boundDialog === 'true') return;
  dialog.dataset.boundDialog = 'true';

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        dialog.close('cancel');
      }
    });
  }

  dialog.addEventListener('close', () => {
    const val = dialog.returnValue || '';
    dialog.returnValue = '';
    if (typeof onClose === 'function') {
      onClose(val);
    }
  });
}
