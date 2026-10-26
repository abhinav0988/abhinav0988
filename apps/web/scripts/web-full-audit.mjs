/**
 * ProgressStack web full-route audit harness (local Vite + API).
 * Captures screenshots, overflow, console errors; optional nav click-through.
 * Usage: node apps/web/scripts/web-full-audit.mjs
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const { chromium } = require(path.join(root, 'node_modules/.pnpm/playwright@1.63.0/node_modules/playwright'));

const BASE = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173';
const OUT = path.join(root, 'docs/qa/evidence/web-audit');
const CREDS = '/tmp/ps-qa-creds.env';

const AUTH_ROUTES = [
  { id: 'login', url: '/login' },
  { id: 'signup', url: '/signup' },
  { id: 'forgot-password', url: '/forgot-password' },
];

const APP_ROUTES = [
  { id: 'dashboard', url: '/' },
  { id: 'companies', url: '/companies' },
  { id: 'applications', url: '/applications' },
  { id: 'interviews', url: '/interviews' },
  { id: 'salary', url: '/salary-intelligence' },
  { id: 'salary-market', url: '/salary-intelligence?tab=market' },
  { id: 'salary-offers', url: '/salary-intelligence?tab=offers' },
  { id: 'study-plan', url: '/study-plan' },
  { id: 'daily-log', url: '/daily-log' },
  { id: 'targets', url: '/targets' },
  { id: 'schedule', url: '/schedule' },
  { id: 'schedule-calendar', url: '/schedule?tab=calendar' },
  { id: 'tasks', url: '/tasks' },
  { id: 'analytics', url: '/analytics' },
  { id: 'calendar', url: '/calendar' },
  { id: 'notes', url: '/notes' },
  { id: 'resources', url: '/resources' },
  { id: 'settings', url: '/settings' },
  { id: 'dev', url: '/dev' },
  { id: 'code-changes', url: '/code-changes' },
  { id: 'journal', url: '/journal' },
  { id: 'weak-points', url: '/weak-points' },
  { id: 'communication', url: '/communication' },
  { id: 'self-care', url: '/self-care' },
  { id: 'sc-medicine', url: '/self-care/medicine' },
  { id: 'sc-water', url: '/self-care/water' },
  { id: 'sc-food', url: '/self-care/food' },
  { id: 'sc-fitness', url: '/self-care/fitness' },
  { id: 'sc-skincare', url: '/self-care/skincare' },
  { id: 'sc-sleep', url: '/self-care/sleep' },
  { id: 'sc-reading', url: '/self-care/reading' },
  { id: 'sc-health', url: '/self-care/health' },
  { id: 'sc-appointments', url: '/self-care/appointments' },
  { id: 'sc-habits', url: '/self-care/habits' },
  { id: 'sc-reports', url: '/self-care/reports' },
  { id: 'sc-study-redirect', url: '/self-care/study' },
  { id: 'not-found', url: '/this-route-does-not-exist-xyz' },
];

const VIEWPORTS = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

function loadCreds() {
  if (!fs.existsSync(CREDS)) return null;
  const map = Object.fromEntries(
    fs
      .readFileSync(CREDS, 'utf8')
      .split('\n')
      .filter((l) => l.includes('='))
      .map((l) => l.trim().split('=', 2)),
  );
  return map.EMAIL && map.PASS ? { email: map.EMAIL, pass: map.PASS } : null;
}

function ensureDirs() {
  for (const d of ['routes', 'nav', 'responsive', 'crud', 'self-care', 'after', 'before']) {
    fs.mkdirSync(path.join(OUT, d), { recursive: true });
  }
}

async function measureOverflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const docOverflow = Math.max(0, Math.max(doc.scrollWidth, body.scrollWidth) - window.innerWidth);
    const clipped = [];
    for (const el of document.querySelectorAll('main, [role="main"], .overflow-x-auto, header, aside, nav')) {
      if (el.scrollWidth > el.clientWidth + 2) {
        clipped.push({
          tag: el.tagName.toLowerCase(),
          class: (el.className || '').toString().slice(0, 80),
          delta: el.scrollWidth - el.clientWidth,
        });
      }
    }
    return { docOverflow, clipped: clipped.slice(0, 8) };
  });
}

async function login(page, creds) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await page.getByLabel('Email Address').fill(creds.email);
  await page.getByLabel('Password', { exact: true }).fill(creds.pass);
  await page.getByRole('button', { name: /^login$/i }).click();
  await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 25_000 });
}

async function main() {
  ensureDirs();
  const creds = loadCreds();
  const report = {
    startedAt: new Date().toISOString(),
    base: BASE,
    auth: [],
    routes: [],
    nav: [],
    defects: [],
    summary: {},
  };

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(`console: ${msg.text()}`);
  });

  // Auth pages (desktop + mobile)
  for (const r of AUTH_ROUTES) {
    const errorsBefore = consoleErrors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}${r.url}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const overflow = await measureOverflow(page);
    const shot = path.join(OUT, 'routes', `auth-${r.id}-1440.png`);
    await page.screenshot({ path: shot, fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(OUT, 'responsive', `auth-${r.id}-390.png`), fullPage: true });
    const entry = {
      id: r.id,
      url: r.url,
      overflow,
      consoleDelta: consoleErrors.slice(errorsBefore),
      status: overflow.docOverflow > 8 ? 'FAIL' : 'PASS',
    };
    if (overflow.docOverflow > 8) {
      report.defects.push({ id: `overflow-${r.id}`, severity: 'P2', detail: overflow });
    }
    report.auth.push(entry);
    console.log('AUTH', r.id, entry.status, overflow.docOverflow);
  }

  if (!creds) {
    report.summary.login = false;
    report.summary.note = 'No /tmp/ps-qa-creds.env — skipping authenticated routes';
  } else {
    await page.setViewportSize({ width: 1440, height: 900 });
    try {
      await login(page, creds);
      report.summary.login = true;
    } catch (e) {
      // Create account if needed
      const email = `web-audit-${Date.now()}@example.test`;
      const pass = 'QaWebAudit26#';
      await page.goto(`${BASE}/signup`, { waitUntil: 'networkidle' });
      await page.getByLabel('Full Name').fill('Web Audit');
      await page.getByLabel('Email Address').fill(email);
      await page.getByLabel('Password', { exact: true }).fill(pass);
      await page.getByLabel('Confirm Password').fill(pass);
      await page.getByRole('button', { name: /create account/i }).click();
      await page.waitForURL((u) => !u.pathname.includes('/signup'), { timeout: 25_000 });
      report.summary.login = true;
      report.summary.createdAccount = true;
      fs.writeFileSync(CREDS, `EMAIL=${email}\nPASS=${pass}\n`);
    }

    // Deep-link all app routes at desktop
    for (const r of APP_ROUTES) {
      const errorsBefore = consoleErrors.length;
      await page.goto(`${BASE}${r.url}`, { waitUntil: 'networkidle', timeout: 45_000 });
      await page.waitForTimeout(500);
      const overflow = await measureOverflow(page);
      const shot = path.join(OUT, 'routes', `${r.id}-1440.png`);
      await page.screenshot({ path: shot, fullPage: true });
      const title = await page.locator('h1, h2').first().textContent().catch(() => '');
      const entry = {
        id: r.id,
        url: r.url,
        title: (title || '').trim().slice(0, 80),
        finalUrl: page.url(),
        overflow,
        consoleDelta: consoleErrors.slice(errorsBefore).slice(0, 5),
        status: overflow.docOverflow > 12 ? 'FAIL' : 'PASS',
      };
      if (r.id === 'sc-study-redirect' && !page.url().includes('study-plan')) {
        entry.status = 'FAIL';
        report.defects.push({ id: 'WEB-redirect-study', severity: 'P1', detail: page.url() });
      }
      if (r.id === 'not-found' && !/404|doesn't exist|not found/i.test(await page.content())) {
        entry.status = 'FAIL';
        report.defects.push({ id: 'WEB-404', severity: 'P1', detail: 'Missing 404 copy' });
      }
      report.routes.push(entry);
      console.log('ROUTE', r.id, entry.status, entry.title);
    }

    // Sidebar click-through (desktop)
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const navLabels = [
      'Dashboard',
      'Companies',
      'Applications',
      'Interviews',
      'Salary Intelligence',
      'Study Plan',
      'Daily Log',
      'Targets',
      'My Schedule',
      'Tasks',
      'Analytics',
      'Calendar',
      'Notes',
      'Resources',
    ];
    for (const label of navLabels) {
      const link = page.locator('aside a, nav a').filter({ hasText: new RegExp(`^${label}$`, 'i') }).first();
      const ok = (await link.count()) > 0;
      if (!ok) {
        report.nav.push({ label, ok: false });
        report.defects.push({ id: `nav-missing-${label}`, severity: 'P1', detail: 'Sidebar link missing' });
        console.log('NAV MISS', label);
        continue;
      }
      await link.click();
      await page.waitForTimeout(700);
      const shot = path.join(OUT, 'nav', `click-${label.replace(/\s+/g, '-').toLowerCase()}.png`);
      await page.screenshot({ path: shot, fullPage: false });
      report.nav.push({ label, ok: true, url: page.url() });
      console.log('NAV', label, page.url());
    }

    // Expand Self-Care + click first few
    const careToggle = page.locator('aside, nav').getByText(/self-?care/i).first();
    if (await careToggle.count()) {
      await careToggle.click().catch(() => {});
      await page.waitForTimeout(300);
    }
    for (const label of ['Overview', 'Medicine', 'Water', 'Gym & Fitness', 'Reports']) {
      const link = page.locator('aside a, nav a').filter({ hasText: new RegExp(label, 'i') }).first();
      if (!(await link.count())) {
        report.nav.push({ label: `care:${label}`, ok: false });
        continue;
      }
      await link.click();
      await page.waitForTimeout(700);
      await page.screenshot({
        path: path.join(OUT, 'nav', `care-${label.replace(/\s+/g, '-').toLowerCase()}.png`),
        fullPage: false,
      });
      report.nav.push({ label: `care:${label}`, ok: true, url: page.url() });
    }

    // Responsive sample on key pages
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const r of [
        { id: 'dashboard', url: '/' },
        { id: 'companies', url: '/companies' },
        { id: 'self-care', url: '/self-care' },
        { id: 'analytics', url: '/analytics' },
      ]) {
        await page.goto(`${BASE}${r.url}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(400);
        const overflow = await measureOverflow(page);
        await page.screenshot({
          path: path.join(OUT, 'responsive', `${r.id}-${vp.name}.png`),
          fullPage: true,
        });
        if (overflow.docOverflow > 12) {
          report.defects.push({
            id: `responsive-overflow-${r.id}-${vp.name}`,
            severity: 'P2',
            detail: overflow,
          });
        }
      }
    }
  }

  report.consoleErrors = consoleErrors.slice(0, 40);
  report.finishedAt = new Date().toISOString();
  report.summary = {
    ...report.summary,
    authChecked: report.auth.length,
    routesChecked: report.routes.length,
    navChecked: report.nav.length,
    navOk: report.nav.filter((n) => n.ok).length,
    defects: report.defects.length,
    routeFails: report.routes.filter((r) => r.status === 'FAIL').length,
  };
  fs.writeFileSync(path.join(OUT, 'web-audit-results.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.summary, null, 2));
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
