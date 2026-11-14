/**
 * Perceptra — Toast Notification System (Section 5.10)
 * Renders accessible Night Scan toasts in #pc-toast-container.
 * Levels:
 * - Interface feedback: 'success', 'info', 'warning', 'error'
 * - Alerts only: 'critical', 'high', 'medium', 'low'
 */

const LEVEL_META = {
  critical: { glyph: '⬣', label: 'CRITICAL', badgeCls: 'pc-threat-critical', toastCls: 'is-critical' },
  high: { glyph: '▲', label: 'HIGH', badgeCls: 'pc-threat-high', toastCls: 'is-high' },
  medium: { glyph: '◆', label: 'MEDIUM', badgeCls: 'pc-threat-medium', toastCls: '' },
  low: { glyph: '●', label: 'LOW', badgeCls: 'pc-threat-low', toastCls: '' },
  success: { glyph: '✓', label: 'SUCCESS', badgeCls: 'pc-pill--success', toastCls: 'is-success' },
  info: { glyph: '●', label: 'INFO', badgeCls: 'pc-pill--info', toastCls: '' },
  warning: { glyph: '▲', label: 'WARNING', badgeCls: 'pc-pill--warning', toastCls: '' },
  error: { glyph: '✕', label: 'ERROR', badgeCls: 'pc-pill--danger', toastCls: 'is-critical' }
};

function ensureToastContainer() {
  let stack = document.getElementById('pc-toast-container');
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
 * @param {{
 *   level?: 'success'|'info'|'warning'|'error'|'critical'|'high'|'medium'|'low',
 *   title: string,
 *   body?: string,
 *   action?: { label: string, href?: string, route?: string, params?: object },
 *   linkHref?: string,
 *   linkText?: string,
 *   duration?: number,
 *   durationMs?: number
 * }} opts
 */
export function showToast(opts = {}) {
  const stack = ensureToastContainer();
  const levelKey = String(opts.level || 'info').toLowerCase();
  const meta = LEVEL_META[levelKey] || LEVEL_META.info;

  const toast = document.createElement('div');
  toast.className = `pc-toast ${meta.toastCls}`.trim();
  const isUrgent = levelKey === 'critical' || levelKey === 'error';
  toast.setAttribute('role', isUrgent ? 'alert' : 'status');
  toast.setAttribute('aria-live', isUrgent ? 'assertive' : 'polite');

  const content = document.createElement('div');
  content.className = 'flex-grow-1';

  const headerRow = document.createElement('div');
  headerRow.className = 'd-flex align-items-center gap-2 mb-1';

  const badge = document.createElement('span');
  badge.className = `pc-badge ${meta.badgeCls}`;
  badge.textContent = `${meta.glyph} ${meta.label}`;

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

  const actionHref = opts.action?.href || opts.linkHref;
  const actionLabel = opts.action?.label || opts.linkText;
  if (actionHref) {
    const linkEl = document.createElement('a');
    linkEl.href = actionHref;
    linkEl.className = 'pc-small fw-semibold d-inline-block mt-1';
    linkEl.textContent = actionLabel || 'Open incident →';
    content.appendChild(linkEl);
  } else if (opts.action?.route) {
    const linkEl = document.createElement('a');
    linkEl.href = '#';
    linkEl.dataset.url = opts.action.route;
    if (opts.action.params) {
      Object.entries(opts.action.params).forEach(([k, v]) => {
        linkEl.setAttribute(`data-url-${k}`, String(v));
      });
    }
    linkEl.className = 'pc-small fw-semibold d-inline-block mt-1';
    linkEl.textContent = actionLabel || 'Open →';
    content.appendChild(linkEl);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.addEventListener('click', () => toast.remove());

  toast.append(content, closeBtn);
  stack.appendChild(toast);

  const timeout = opts.duration ?? opts.durationMs ?? (levelKey === 'critical' ? 9000 : 5000);
  if (timeout > 0) {
    window.setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, timeout);
  }

  return toast;
}
