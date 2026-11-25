/**
 * Native <dialog> helpers. showModal() gives focus trapping and Escape for free;
 * focus returns to the opener on close.
 */
import { h, icon, $$ } from './dom.js';

export function open(dialog, opener = document.activeElement) {
  if (!dialog || dialog.open) return;
  dialog._opener = opener;
  dialog.showModal();
  const first = dialog.querySelector('[autofocus]') || dialog.querySelector('input:not([type=hidden]), select, textarea, button:not(.pc-close)');
  first?.focus();
}

export function close(dialog, value = '') {
  if (!dialog?.open) return;
  dialog.close(value);
}

/** Wire [data-dialog-open="id"] and [data-dialog-close] buttons, backdrop click and focus return. */
export function bind(root = document) {
  $$('[data-dialog-open]', root).forEach((btn) => {
    if (btn._pcBound) return;
    btn._pcBound = true;
    btn.addEventListener('click', () => open(document.getElementById(btn.dataset.dialogOpen), btn));
  });
  $$('dialog.pc-dialog, dialog.pc-sheet', root).forEach(prepare);
}

export function prepare(dialog) {
  if (dialog._pcPrepared) return;
  dialog._pcPrepared = true;
  dialog.addEventListener('click', (e) => {
    if (e.target.closest('[data-dialog-close]')) { close(dialog); return; }
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) close(dialog);
    }
  });
  dialog.addEventListener('close', () => {
    const opener = dialog._opener;
    if (opener && document.contains(opener)) opener.focus();
  });
}

/** Build a dialog element: title, body nodes, footer buttons. Appended to <body>. */
export function create({ id, title, body = [], foot = [], wide = false, label }) {
  const titleId = `${id}-title`;
  const dialog = h('dialog', { class: ['pc-dialog', wide && 'is-wide'], id, 'aria-labelledby': titleId },
    h('div', { class: 'pc-dialog-head' },
      h('h2', { id: titleId, class: 'pc-section-title', text: title }),
      h('button', { class: 'pc-close', type: 'button', 'aria-label': label || 'Close', 'data-dialog-close': '' }, icon('x-lg'))),
    h('div', { class: 'pc-dialog-body' }, body),
    foot.length ? h('div', { class: 'pc-dialog-foot' }, foot) : null);
  document.body.append(dialog);
  prepare(dialog);
  return dialog;
}

/** Promise-based confirm dialog. Resolves true when confirmed. */
export function confirm({ title, text, confirmLabel = 'Confirm', tone = 'btn-pc', typeToConfirm }) {
  return new Promise((resolve) => {
    const id = `pc-confirm-${Date.now()}`;
    const input = typeToConfirm ? h('input', { class: 'pc-input', id: `${id}-input`, autocomplete: 'off', 'aria-describedby': `${id}-hint` }) : null;
    const ok = h('button', { class: tone, type: 'button', text: confirmLabel, disabled: Boolean(typeToConfirm) });
    const cancel = h('button', { class: 'btn-pc-tint', type: 'button', text: 'Cancel', 'data-dialog-close': '' });
    const body = [h('p', { class: 'pc-secondary', text })];
    if (input) {
      body.push(h('div', { class: 'pc-field mt-3 mb-0' },
        h('label', { class: 'pc-label', for: input.id, text: `Type “${typeToConfirm}” to confirm` }),
        input,
        h('span', { class: 'pc-help', id: `${id}-hint`, text: 'This can’t be undone.' })));
      input.addEventListener('input', () => { ok.disabled = input.value.trim() !== typeToConfirm; });
    }
    const dialog = create({ id, title, body, foot: [cancel, ok] });
    let result = false;
    ok.addEventListener('click', () => { result = true; close(dialog); });
    dialog.addEventListener('close', () => { resolve(result); setTimeout(() => dialog.remove(), 400); }, { once: true });
    open(dialog);
  });
}
