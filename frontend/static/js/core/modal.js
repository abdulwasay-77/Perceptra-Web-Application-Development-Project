/**
 * Perceptra Phase 1 — Native <dialog> Modal Helper (F-05)
 * Follows modern-web-guidance "dialog" rules:
 * - Opens via dialog.showModal()
 * - Reads dialog.returnValue in close listener and resets dialog.returnValue = ''
 * - Supports closedby="any" light-dismiss progressive enhancement
 */

/**
 * Open a native <dialog> as a modal.
 * @param {string|HTMLDialogElement} idOrEl
 * @returns {HTMLDialogElement|null}
 */
export function openModal(idOrEl) {
  const dialog = typeof idOrEl === 'string' ? document.getElementById(idOrEl) : idOrEl;
  if (!dialog || typeof dialog.showModal !== 'function') return null;
  if (!dialog.open) {
    dialog.showModal();
  }
  return dialog;
}

/**
 * Close a native <dialog> with an optional returnValue.
 * @param {string|HTMLDialogElement} idOrEl
 * @param {string} [returnValue='']
 */
export function closeModal(idOrEl, returnValue = '') {
  const dialog = typeof idOrEl === 'string' ? document.getElementById(idOrEl) : idOrEl;
  if (!dialog || !dialog.open) return;
  dialog.close(returnValue);
}

/**
 * Listen for dialog close, pass the returnValue to callback, and reset dialog.returnValue = ''.
 * @param {string|HTMLDialogElement} idOrEl
 * @param {(returnValue: string, dialog: HTMLDialogElement) => void} callback
 */
export function onModalClose(idOrEl, callback) {
  const dialog = typeof idOrEl === 'string' ? document.getElementById(idOrEl) : idOrEl;
  if (!dialog) return;

  dialog.addEventListener('close', () => {
    const choice = dialog.returnValue || '';
    dialog.returnValue = '';
    if (typeof callback === 'function') {
      callback(choice, dialog);
    }
  });
}

/**
 * Wire [data-modal-open="<dialogId>"] and [data-modal-close] buttons inside rootEl.
 * @param {ParentNode} [rootEl=document]
 */
export function bindModalTriggers(rootEl = document) {
  rootEl.querySelectorAll('[data-modal-open]').forEach((btn) => {
    if (btn.dataset.modalBound === 'true') return;
    btn.dataset.modalBound = 'true';
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-modal-open');
      openModal(targetId);
    });
  });

  rootEl.querySelectorAll('[data-modal-close]').forEach((btn) => {
    if (btn.dataset.modalBound === 'true') return;
    btn.dataset.modalBound = 'true';
    btn.addEventListener('click', () => {
      const dialog = btn.closest('dialog');
      if (dialog) {
        closeModal(dialog, btn.getAttribute('data-modal-close') || 'cancel');
      }
    });
  });
}
