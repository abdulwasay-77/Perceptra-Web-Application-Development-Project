#!/usr/bin/env node
/**
 * Measures Cumulative Layout Shift on the second view of each page
 * (the first view fills the partial cache), like Lighthouse CLS.
 *   node tools/cls.mjs --base http://localhost:8000/frontend --width 1280,360
 */
import { chromium } from 'playwright';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const BASE = (args.base || 'http://localhost:8000/frontend').replace(/\/$/, '');
const WIDTHS = String(args.width || '1280,360').split(',').map(Number);
const PAGES = (args.pages || 'monitoring/dashboard.html,incidents/incident_list.html,public/landing.html,incidents/incident_detail.html?id=INC-0042,settings/profile.html').split(',');
const LIMIT = 0.05;

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
let failed = 0;
for (const width of WIDTHS) {
  const context = await browser.newContext({ viewport: { width, height: width > 500 ? 900 : 780 } });
  await context.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/templates/monitoring/dashboard.html?reset=1`, { waitUntil: 'networkidle' });
  for (const p of PAGES) {
    await page.goto(`${BASE}/templates/${p}`, { waitUntil: 'networkidle' });
    await page.goto(`${BASE}/templates/${p}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    const cls = await page.evaluate(() => window.__cls);
    const ok = cls < LIMIT;
    if (!ok) failed += 1;
    console.log(`${ok ? '✓' : '✗'} CLS ${cls.toFixed(3)} @${width} ${p}`);
  }
  await context.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
