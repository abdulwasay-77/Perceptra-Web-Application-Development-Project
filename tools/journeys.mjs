#!/usr/bin/env node
/**
 * Runs the twelve journeys in docs/FLOWS.md in headless Chrome.
 *
 *   python -m http.server 8000            (from the repository root)
 *   node tools/journeys.mjs --base http://localhost:8000/frontend --width 1280,360 [--reduced] [--only J3]
 *
 * Needs Playwright: npm i -D playwright && npx playwright install chromium
 * (or set CHROME=/path/to/chrome to use an installed browser).
 */
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const BASE = (args.base || 'http://localhost:8000/frontend').replace(/\/$/, '');
const WIDTHS = String(args.width || '1280,360').split(',').map(Number);
const REDUCED = Boolean(args.reduced);
const ONLY = args.only ? String(args.only).split(',') : null;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE = path.join(HERE, '../frontend/static/img/demo/evidence-sample.jpg');

const T = (p) => `${BASE}/templates/${p}`;
const results = [];

function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function text(page, sel) {
  return (await page.locator(sel).first().textContent({ timeout: 5000 }))?.trim() || '';
}

async function open(page, url) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, { timeout: 8000 });
}

async function setReduced(page) {
  if (!REDUCED) return;
  await page.evaluate(() => {
    window.perceptraDemo?.store.update('prefs', (p) => ({ ...p, reduceMotion: true }));
    window.perceptraDemo?.store.flush();
  });
}

async function toastSaying(page, words) {
  await page.locator('.pc-toast', { hasText: words }).first().waitFor({ timeout: 6000 });
}

const JOURNEYS = {
  async J1(page) {
    await open(page, T('public/landing.html?reset=1'));
    await setReduced(page);
    await page.locator('.pc-hero a', { hasText: 'Start free trial' }).click();
    await page.waitForURL(/signup/);
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await page.fill('#s-name', 'Zara Malik');
    await page.fill('#s-email', 'zara@example.pk');
    await page.fill('#s-pass', 'Night-guard-2026');
    expect(await page.locator('.pc-rule[data-met="true"]').count() === 3, 'password rules not all met');
    await page.fill('#s-org', 'Malik Pharmacy');
    await page.check('input[name="terms"]');
    await page.click('[data-signup-form] button[type="submit"]');
    await page.waitForURL(/dashboard/);
    await page.locator('[data-onboarding]:not([hidden])').waitFor();
    await toastSaying(page, 'trial has started');
  },

  async J2(page) {
    await open(page, T('accounts/login.html?reset=1'));
    await setReduced(page);
    await page.fill('#l-email', 'hina@alnoor.example');
    await page.fill('#l-pass', 'secret-pass');
    await page.click('[data-login-form] button[type="submit"]');
    await page.locator('[data-step="2fa"]:not([hidden])').waitFor();
    await page.fill('#l-otp', '111111');
    await page.click('[data-otp-form] button[type="submit"]');
    await page.locator('#l-otp[aria-invalid="true"]').waitFor();
    await page.fill('#l-otp', '246810');
    await page.click('[data-otp-form] button[type="submit"]');
    await page.waitForURL(/dashboard/);
    await page.waitForFunction(() => document.querySelector('[data-dash-greeting]')?.textContent.includes('Hina'));
  },

  async J3(page) {
    await open(page, T('monitoring/dashboard.html?reset=1'));
    await setReduced(page);
    await page.evaluate(() => window.perceptraDemo.trigger('critical_robbery'));
    await page.locator('[data-alert-bar]:not([hidden])').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-alert-title]')?.textContent.includes('Counter webcam'));
    await toastSaying(page, 'Possible robbery');
    await page.locator('[data-feed] [data-id="INC-0043"]').waitFor();
    await page.click('[data-alert-ack]');
    await page.waitForFunction(() => document.querySelector('[data-alert-bar]')?.dataset.state === 'acknowledged');
    const status = await page.evaluate(() => window.perceptraDemo.store.incident('INC-0043').status);
    expect(status === 'acknowledged', `status is ${status}`);
  },

  async J4(page) {
    await open(page, T('incidents/incident_detail.html?id=INC-0042&reset=1'));
    await setReduced(page);
    const act = async (label) => { await page.locator('[data-actions] button', { hasText: label }).click(); };
    await act('Acknowledge');
    await page.locator('[data-actions] button', { hasText: 'Investigate' }).waitFor();
    await act('Investigate');
    await page.fill('#note-text', 'Called the counter; checking the clip.');
    await page.press('#note-text', 'Enter');
    await page.locator('[data-notes] li', { hasText: 'checking the clip' }).waitFor();
    await act('Confirm');
    await page.locator('[data-actions] button', { hasText: 'Resolve' }).waitFor();
    await act('Resolve');
    await page.fill('#resolve-note', 'Police informed; suspect left before arrival.');
    await page.click('[data-resolve-form] button[type="submit"]');
    await page.waitForFunction(() => window.perceptraDemo.store.incident('INC-0042').status === 'resolved');
    expect((await page.locator('[data-timeline] li').count()) >= 8, 'timeline did not grow');
  },

  async J5(page) {
    await open(page, T('incidents/incident_list.html?reset=1'));
    await setReduced(page);
    await page.fill('#nl-q', 'weapon at cash counter after 21:00');
    await page.click('[data-nl-submit]');
    await page.locator('[data-chips] .pc-filter-chip').first().waitFor();
    const chips = await page.locator('[data-chips] .pc-filter-chip').count();
    expect(chips >= 2, 'expected at least two chips');
    await page.locator('[data-chips] .pc-filter-chip button').first().click();
    expect((await page.locator('[data-chips] .pc-filter-chip').count()) === chips - 1, 'chip not removed');
    await page.locator('[data-chips] .pc-link', { hasText: 'Clear all' }).click().catch(() => {});
    await page.selectOption('#f-status', 'open');
    const boxes = page.locator('[data-rows] [data-select]:not([disabled])');
    const isPhone = page.viewportSize().width < 768;
    if (isPhone) {
      // Phones show cards without checkboxes; bulk close is a desktop task here.
      expect((await page.locator('[data-rows] tr').count()) > 0, 'no open incidents listed');
      return;
    }
    await boxes.nth(0).check();
    await boxes.nth(1).check();
    await page.locator('[data-bulk]:not([hidden])').waitFor();
    await page.click('[data-bulk-close]');
    await toastSaying(page, 'closed');
  },

  async J6(page) {
    await open(page, T('incidents/incident_detail.html?id=INC-0041&reset=1'));
    await setReduced(page);
    await page.locator('[data-dialog-open="share-dialog"]').click();
    await page.fill('#share-to', 'Preedy Police Station');
    await page.fill('#share-pin', '2468');
    await page.click('[data-share-form] button[type="submit"]');
    await page.locator('[data-share-result].is-open').waitFor();
    const link = await text(page, '[data-share-url]');
    expect(link.includes('share_portal.html?t='), `bad link ${link}`);
    await page.goto(link, { waitUntil: 'networkidle' });
    await page.locator('[data-gate]:not([hidden])').waitFor();
    await page.fill('#pin', '1111');
    await page.click('[data-pin-form] button[type="submit"]');
    await page.locator('#pin[aria-invalid="true"]').waitFor();
    await page.fill('#pin', '2468');
    await page.click('[data-pin-form] button[type="submit"]');
    await page.locator('[data-evidence]:not([hidden])').waitFor();
    expect((await page.locator('[data-ev-hashes] li').count()) >= 1, 'no fingerprints');
  },

  async J7(page) {
    await open(page, T('public/verify.html?reset=1'));
    await setReduced(page);
    await page.setInputFiles('[data-file]', SAMPLE);
    await page.locator('[data-result="match"]').waitFor();
  },

  async J8(page) {
    await open(page, T('sites/site_new.html?reset=1'));
    await setReduced(page);
    await page.fill('#site-name', 'Clifton outlet');
    await page.fill('#site-address', 'Block 5, Clifton, Karachi');
    await page.click('[data-site-form] button[type="submit"]');
    await page.waitForURL(/site_detail/);
    await page.locator('#pair-dialog[open]').waitFor();
    expect((await text(page, '[data-pair-code]')).length >= 8, 'no pairing code');
    await page.locator('#pair-dialog .pc-dialog-foot [data-dialog-close]').click();
    await page.locator('[data-discover]').click();
    await page.waitForURL(/discovery/);
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await page.click('[data-scan]');
    await page.locator('[data-found] a', { hasText: 'Add' }).first().waitFor({ timeout: 8000 });
    await page.locator('[data-found] a', { hasText: 'Add' }).first().click();
    await page.waitForURL(/camera_new/);
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    expect((await page.inputValue('#cam-host')).startsWith('192.168.'), 'host not prefilled');
    await page.click('[data-camera-form] button[type="submit"]');
    await page.waitForURL(/camera_detail/);
  },

  async J9(page) {
    await open(page, T('sites/camera_detail.html?id=cam-1&tab=zones&reset=1'));
    await setReduced(page);
    if (page.viewportSize().width < 992) {
      await page.locator('#panel-zones .pc-notice', { hasText: 'larger screen' }).waitFor();
    } else {
      await page.locator('.pc-zone-side button', { hasText: 'New zone' }).click();
      const canvas = page.locator('.pc-zone-canvas');
      const box = await canvas.boundingBox();
      for (const [x, y] of [[0.1, 0.1], [0.3, 0.1], [0.3, 0.3], [0.1, 0.3]]) await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
      await page.locator('.pc-zone-side button', { hasText: 'Finish zone' }).click();
      await page.locator('.pc-zone-side button', { hasText: 'Save zones' }).click();
      await toastSaying(page, 'Zones saved');
    }
    await page.click('#tab-detectors');
    await page.locator('[data-det-form] button[type="submit"]').click();
    await toastSaying(page, 'Detectors saved');
    await open(page, T('sites/site_detail.html?id=site-saddar'));
    await page.locator('.pc-sched-form button', { hasText: 'Apply' }).click();
    await page.click('[data-save-schedule]');
    await toastSaying(page, 'Schedule saved');
  },

  async J10(page) {
    await open(page, T('monitoring/camera_wall.html?reset=1&role=operator'));
    await setReduced(page);
    await page.locator('[data-wall] a[data-id="cam-2"]').click();
    await page.waitForURL(/live_view/);
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await page.locator('[data-layer="skeletons"]').uncheck();
    await page.locator('a', { hasText: 'Live grid' }).first().click();
    await page.waitForURL(/live_grid/);
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    expect((await page.locator('[data-live-grid] canvas').count()) >= 2, 'live grid empty');
    await open(page, T('monitoring/live_view.html?id=cam-2&role=viewer'));
    await page.locator('.pc-denied').waitFor();
  },

  async J11(page) {
    await open(page, T('settings/team.html?reset=1'));
    await setReduced(page);
    await page.click('[data-dialog-open="invite-dialog"]');
    await page.fill('#inv-email', 'nadia@alnoor.example');
    await page.click('[data-invite-form] button[type="submit"]');
    await page.locator('[data-invites] li', { hasText: 'nadia@alnoor.example' }).waitFor();
    await open(page, T('settings/notifications.html'));
    await page.locator('#n-digest').uncheck();
    await page.click('[data-notif-form] button[type="submit"]');
    await toastSaying(page, 'Alert settings saved');
    await open(page, T('settings/billing.html'));
    await page.locator('[data-plan="starter"] [data-choose]').click();
    await toastSaying(page, 'Too much in use');
    await open(page, T('settings/audit.html'));
    await page.click('[data-verify]');
    await page.locator('[data-chain-badge] .pc-status').waitFor({ timeout: 8000 });
  },

  async J12(page) {
    await open(page, T('public/email_ack.html?incident=INC-0042&reset=1'));
    await setReduced(page);
    await page.click('[data-ack-form] button[type="submit"]');
    await page.locator('[data-state="done"]:not([hidden])').waitFor();
    await open(page, T('ops/model_lab.html'));
    if (page.viewportSize().width >= 992) {
      await page.locator('[data-versions] button', { hasText: 'Activate' }).click();
      await page.locator('dialog[open] button', { hasText: 'Activate' }).click();
      await page.waitForFunction(() => window.perceptraDemo.store.get('ops').models.action[0].status === 'active');
    } else {
      await page.locator('.pc-notice', { hasText: 'larger screen' }).first().waitFor();
    }
    await open(page, T('ops/labelling.html'));
    await page.keyboard.press('1');
    await page.waitForFunction(() => window.perceptraDemo.store.get('ops').queue.filter((c) => c.label).length === 1);
  }
};

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
for (const width of WIDTHS) {
  for (const [name, fn] of Object.entries(JOURNEYS)) {
    if (ONLY && !ONLY.includes(name)) continue;
    const context = await browser.newContext({ viewport: { width, height: width > 500 ? 900 : 780 }, reducedMotion: REDUCED ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    const started = Date.now();
    let error = null;
    try {
      await fn(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 0) throw new Error(`horizontal overflow ${overflow}px`);
      if (errors.length) throw new Error(`console: ${errors[0]}`);
    } catch (e) {
      error = e.message.split('\n')[0];
      if (args.debug) console.log(e.message.split('\n').slice(0, 6).join('\n'));
      if (args.debug) console.log(`   at ${page.url()}\n   ${(await page.evaluate(() => (() => { const out = []; let el = document.querySelector('.pc-denied'); while (el) { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); out.push(el.tagName + '.' + el.className + ' ' + cs.display + ' ' + cs.visibility + ' ' + cs.opacity + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); el = el.parentElement; } return out.join(' | '); })()).catch(() => ''))}`);
    }
    results.push({ name, width, ok: !error, ms: Date.now() - started, error });
    console.log(`${error ? '✗' : '✓'} ${name} @${width}${REDUCED ? ' (reduced)' : ''} ${Date.now() - started}ms${error ? ` — ${error}` : ''}`);
    await context.close();
  }
}
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} journeys passed${REDUCED ? ' with reduced motion' : ''}.`);
process.exit(failed.length ? 1 : 0);
