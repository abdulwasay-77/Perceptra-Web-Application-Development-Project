/**
 * Perceptra Phase 1 — Toast Notification System (F-06)
 * Renders accessible Night Scan toasts in #pc-toast-container.
 */

const LEVEL_META = {
  critical: { glyph: '⬣', badgeCls: 'pc-threat-critical', toastCls: 'is-critical' },
  high: { glyph: '▲', badgeCls: 'pc-threat-high', toastCls: 'is-high' },
  medium: { glyph: '◆', badgeCls: 'pc-threat-medium', toastCls: '' },
  low: { glyph: '●', badgeCls: 'pc-threat-low', toastCls: '' },
  success: { glyph: '✓', badgeCls: 'pc-device-online', toastCls: 'is-success' },
  info: { glyph: '●', badgeCls: 'pc-status-investigating', toastCls: '' }
};

function ensureToastContainer() {
  let stack = document.getElementById('pc-toast-container') || document.getElementById('sg-toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'pc-toast-container';
    stack.className = 'pc-toast-stack';
    stack.setAttribute('aria-live', 'polite');
    document.body.appendChild(stack);
  }
  return stack;
}

/**
 * Spawn a toast notification in the bottom-right stack.
 * @param {{ level?: string, title: string, body?: string, linkHref?: string, linkText?: string, durationMs?: number }} opts
 */
export function showToast(opts = {}) {
  const stack = ensureToastContainer();
  const levelKey = String(opts.level || 'info').toLowerCase();
  const meta = LEVEL_META[levelKey] || LEVEL_META.info;

  const toast = document.createElement('div');
  toast.className = `pc-toast ${meta.toastCls}`.trim();
  toast.setAttribute('role', levelKey === 'critical' ? 'alert' : 'status');
  toast.setAttribute('aria-live', levelKey === 'critical' ? 'assertive' : 'polite');

  const content = document.createElement('div');
  content.className = 'flex-grow-1';

  const headerRow = document.createElement('div');
  headerRow.className = 'd-flex align-items-center gap-2 mb-1';

  const badge = document.createElement('span');
  badge.className = `pc-badge ${meta.badgeCls}`;
  badge.textContent = `${meta.glyph} ${levelKey.toUpperCase()}`;

  const titleEl = document.createElement('strong');
  titleEl.className = 'pc-small text-dark';
  titleEl.textContent = opts.title || 'Perceptra Notification';

  headerRow.append(badge, titleEl);
  content.appendChild(headerRow);

  if (opts.body) {
    const bodyEl = document.createElement('div');
    bodyEl.className = 'pc-small pc-text-secondary pc-tabular';
    bodyEl.textContent = opts.body;
    content.appendChild(bodyEl);
  }

  if (opts.linkHref) {
    const linkEl = document.createElement('a');
    linkEl.href = opts.linkHref;
    linkEl.className = 'pc-small fw-semibold d-inline-block mt-1';
    linkEl.textContent = opts.linkText || 'Open incident →';
    content.appendChild(linkEl);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.addEventListener('click', () => toast.remove());

  toast.append(content, closeBtn);
  stack.appendChild(toast);

  const timeout = opts.durationMs ?? (levelKey === 'critical' ? 9000 : 5000);
  if (timeout > 0) {
    window.setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, timeout);
  }

  return toast;
}
