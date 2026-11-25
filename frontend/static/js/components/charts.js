/**
 * Chart.js 4 wrapper using Night Scan tokens. Every chart has an accessible
 * data table ("Show data"). Charts update in place when data changes.
 */
import { h } from '../core/dom.js';

const charts = new Map();
const settings = { animate: false, firstDuration: 500, updateDuration: 300 };
export function setChartMotion(next) { Object.assign(settings, next); }

export function token(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export const palette = () => [token('--pc-chart-1'), token('--pc-chart-2'), token('--pc-chart-3'), token('--pc-chart-4'), token('--pc-chart-5')];
export const levelColours = () => ({ critical: token('--pc-critical'), high: token('--pc-high'), medium: token('--pc-medium'), low: token('--pc-low') });

function defaults() {
  const C = window.Chart;
  if (!C || C._pcDefaults) return;
  C._pcDefaults = true;
  C.defaults.font.family = token('--pc-font-ui');
  C.defaults.font.size = 12;
  C.defaults.color = token('--pc-ink-secondary');
  C.defaults.borderColor = token('--pc-chart-grid');
  C.defaults.plugins.legend.display = false;
  C.defaults.maintainAspectRatio = false;
  C.defaults.resizeDelay = 100;
}

/**
 * Create or update a chart.
 * @param {HTMLCanvasElement} canvas
 * @param {{type: string, labels: string[], datasets: Array, options?: object}} cfg
 */
export function chart(canvas, cfg) {
  if (!window.Chart) return null;
  defaults();
  const existing = charts.get(canvas);
  if (existing) {
    existing.data.labels = cfg.labels;
    cfg.datasets.forEach((d, i) => {
      if (existing.data.datasets[i]) Object.assign(existing.data.datasets[i], d);
      else existing.data.datasets.push(d);
    });
    existing.data.datasets.length = cfg.datasets.length;
    existing.update(settings.animate ? undefined : 'none');
    return existing;
  }
  const instance = new window.Chart(canvas, {
    type: cfg.type,
    data: { labels: cfg.labels, datasets: cfg.datasets },
    options: {
      animation: settings.animate ? { duration: settings.firstDuration, easing: 'easeOutQuart' } : false,
      transitions: { active: { animation: { duration: 0 } }, resize: { animation: { duration: 0 } } },
      scales: cfg.type === 'doughnut' ? undefined : {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true } },
        y: { beginAtZero: true, ticks: { precision: 0 } }
      },
      ...cfg.options
    }
  });
  if (settings.animate) instance.options.animation = { duration: settings.updateDuration, easing: 'easeOutQuart' };
  charts.set(canvas, instance);
  return instance;
}

/** Render the accessible table for a chart. */
export function dataTable(table, headers, rows) {
  table.replaceChildren(
    h('thead', {}, h('tr', {}, headers.map((x) => h('th', { scope: 'col', text: x })))),
    h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c, i) => (i === 0 ? h('th', { scope: 'row', text: String(c) }) : h('td', { class: 'is-num', text: String(c) })))))));
}
