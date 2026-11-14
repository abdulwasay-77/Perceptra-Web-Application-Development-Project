/**
 * Perceptra Phase 1 — Reusable Chart.js Night Scan Wrapper (F-18 / M8)
 * File: static/js/components/charts.js
 *
 * Design tokens & guidelines enforced:
 * - Categorical palette: indigo (#4F46E5), cyan (#0E7490), slate (#475467)
 * - Threat palette (only for threat-level chart):
 *   critical (#F04438), high (#F79009), medium (#F59E0B), low (#12B76A)
 * - Respects prefers-reduced-motion (disables Chart.js transitions when reduced)
 * - Builds paired accessible HTML tables and binds "Show data" toggle controls
 */

export const BRAND_CATEGORICAL_PALETTE = [
  '#4F46E5', // Night indigo
  '#0E7490', // Cyber cyan
  '#475467', // Slate
  '#6366F1', // Soft indigo
  '#0891B2', // Bright cyan
  '#64748B'  // Muted slate
];

export const THREAT_COLORS = {
  critical: '#F04438',
  high: '#F79009',
  medium: '#F59E0B',
  low: '#12B76A'
};

const chartRegistry = new Map();

/**
 * Detect whether the user requested reduced motion.
 * @returns {boolean}
 */
export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Destroy an existing Chart.js instance bound to a canvas id if present.
 * @param {string} canvasId
 */
export function destroyChart(canvasId) {
  const existing = chartRegistry.get(canvasId);
  if (existing) {
    existing.destroy();
    chartRegistry.delete(canvasId);
  }
}

/**
 * Render or update a Chart.js instance with Night Scan defaults.
 * @param {HTMLCanvasElement|string} canvasOrId
 * @param {object} config Chart.js config ({ type, data, options })
 * @returns {object|null} Chart instance
 */
export function renderNightScanChart(canvasOrId, config) {
  const canvas =
    typeof canvasOrId === 'string' ? document.getElementById(canvasOrId) : canvasOrId;
  if (!canvas || typeof window.Chart !== 'function') {
    return null;
  }

  const canvasId = canvas.id || `pc-chart-${Math.random().toString(36).slice(2, 8)}`;
  destroyChart(canvasId);

  const reduced = prefersReducedMotion();
  const baseFont = "'Inter', system-ui, -apple-system, sans-serif";

  const mergedOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: reduced ? false : { duration: 350 },
    plugins: {
      legend: {
        labels: {
          color: '#344054',
          font: { family: baseFont, size: 12, weight: '600' },
          boxWidth: 12,
          padding: 14
        }
      },
      tooltip: {
        backgroundColor: '#0B1020',
        titleColor: '#F9FAFB',
        bodyColor: '#E5E7EB',
        borderColor: 'rgba(255, 255, 255, 0.14)',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        titleFont: { family: baseFont, size: 12, weight: '700' },
        bodyFont: { family: baseFont, size: 12 }
      },
      ...(config.options?.plugins || {})
    },
    ...(config.options || {})
  };

  if (config.type !== 'doughnut' && config.type !== 'pie') {
    const existingScales = config.options?.scales || {};
    mergedOptions.scales = {
      x: {
        grid: { display: false },
        ticks: {
          color: '#475467',
          font: { family: baseFont, size: 11 }
        },
        ...(existingScales.x || {})
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(15, 23, 42, 0.06)' },
        ticks: {
          precision: 0,
          color: '#475467',
          font: { family: baseFont, size: 11 }
        },
        ...(existingScales.y || {})
      }
    };
  }

  const chart = new window.Chart(canvas.getContext('2d'), {
    type: config.type,
    data: config.data,
    options: mergedOptions
  });

  chartRegistry.set(canvasId, chart);
  return chart;
}

/**
 * Populate an accessible fallback data table paired with a chart.
 * Uses pure DOM nodes (textContent) without innerHTML.
 * @param {HTMLTableElement|string} tableOrId
 * @param {string[]} headers
 * @param {Array<Array<string|number>>} rows
 */
export function renderAccessibleChartTable(tableOrId, headers, rows) {
  const table =
    typeof tableOrId === 'string' ? document.getElementById(tableOrId) : tableOrId;
  if (!table) return;

  const thead = table.querySelector('thead') || table.createTHead();
  const tbody = table.querySelector('tbody') || table.createTBody();

  thead.replaceChildren();
  const headRow = document.createElement('tr');
  headers.forEach((headerText) => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = headerText;
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);

  tbody.replaceChildren();
  if (!rows.length) {
    const emptyTr = document.createElement('tr');
    const emptyTd = document.createElement('td');
    emptyTd.colSpan = headers.length;
    emptyTd.className = 'text-center pc-text-secondary';
    emptyTd.textContent = 'No events match the selected filters.';
    emptyTr.appendChild(emptyTd);
    tbody.appendChild(emptyTr);
    return;
  }

  rows.forEach((cells) => {
    const tr = document.createElement('tr');
    cells.forEach((cellVal, idx) => {
      const td = document.createElement('td');
      td.setAttribute('data-label', headers[idx] || '');
      if (idx > 0) td.className = 'pc-tabular';
      td.textContent = String(cellVal);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

/**
 * Wire all "Show data" toggle buttons (`[data-chart-table-toggle]`) once per page.
 * @param {ParentNode} [root=document]
 */
export function bindChartDataToggles(root = document) {
  root.querySelectorAll('[data-chart-table-toggle]').forEach((btn) => {
    if (btn.dataset.bound === 'true') return;
    btn.dataset.bound = 'true';

    btn.addEventListener('click', () => {
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;

      const isExpanded = btn.getAttribute('aria-expanded') === 'true';
      const nextExpanded = !isExpanded;
      btn.setAttribute('aria-expanded', String(nextExpanded));
      panel.hidden = !nextExpanded;

      const labelSpan = btn.querySelector('[data-toggle-label]');
      if (labelSpan) {
        labelSpan.textContent = nextExpanded ? 'Hide data' : 'Show data';
      }
    });
  });
}
