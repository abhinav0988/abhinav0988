/**
 * Live control inventory crawl → docs/qa/WEB_ALL_INTERACTIONS_INVENTORY.md (+ JSON)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const { chromium } = require(path.join(root, 'node_modules/.pnpm/playwright@1.63.0/node_modules/playwright'));
const BASE = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173';
const OUT_JSON = path.join(root, 'docs/qa/evidence/web-audit/interactions-inventory.json');
const OUT_MD = path.join(root, 'docs/qa/WEB_ALL_INTERACTIONS_INVENTORY.md');

const ROUTES = [
  { id: 'login', url: '/login', auth: false },
  { id: 'signup', url: '/signup', auth: false },
  { id: 'forgot', url: '/forgot-password', auth: false },
  { id: 'dashboard', url: '/', auth: true },
  { id: 'companies', url: '/companies', auth: true, openAdd: /add company/i },
  { id: 'applications', url: '/applications', auth: true, openAdd: /add application/i },
  { id: 'interviews', url: '/interviews', auth: true, openAdd: /add interview|schedule/i },
  { id: 'salary', url: '/salary-intelligence', auth: true },
  { id: 'study', url: '/study-plan', auth: true },
  { id: 'daily-log', url: '/daily-log', auth: true, openAdd: /add|new|log/i },
  { id: 'targets', url: '/targets', auth: true, openAdd: /add target|new target/i },
  { id: 'schedule', url: '/schedule', auth: true },
  { id: 'tasks', url: '/tasks', auth: true, openAdd: /add task|new task/i },
  { id: 'analytics', url: '/analytics', auth: true },
  { id: 'calendar', url: '/calendar', auth: true, openAdd: /add event/i },
  { id: 'notes', url: '/notes', auth: true, openAdd: /add note|new note/i },
  { id: 'resources', url: '/resources', auth: true, openAdd: /add resource/i },
  { id: 'settings', url: '/settings', auth: true },
  { id: 'dev', url: '/dev', auth: true },
  { id: 'code-changes', url: '/code-changes', auth: true, openAdd: /add|new|log change/i },
  { id: 'journal', url: '/journal', auth: true, openAdd: /add|new|write/i },
  { id: 'weak-points', url: '/weak-points', auth: true, openAdd: /add|new/i },
  { id: 'communication', url: '/communication', auth: true, openAdd: /add|new/i },
  { id: 'self-care', url: '/self-care', auth: true },
  { id: 'sc-medicine', url: '/self-care/medicine', auth: true },
  { id: 'sc-water', url: '/self-care/water', auth: true },
  { id: 'sc-food', url: '/self-care/food', auth: true },
  { id: 'sc-fitness', url: '/self-care/fitness', auth: true },
  { id: 'sc-skincare', url: '/self-care/skincare', auth: true },
  { id: 'sc-sleep', url: '/self-care/sleep', auth: true },
  { id: 'sc-reading', url: '/self-care/reading', auth: true },
  { id: 'sc-health', url: '/self-care/health', auth: true },
  { id: 'sc-appointments', url: '/self-care/appointments', auth: true },
  { id: 'sc-habits', url: '/self-care/habits', auth: true },
  { id: 'sc-reports', url: '/self-care/reports', auth: true },
];

function loadCreds() {
  const map = Object.fromEntries(
    fs
      .readFileSync('/tmp/ps-qa-creds.env', 'utf8')
      .split('\n')
      .filter((l) => l.includes('='))
      .map((l) => l.trim().split('=', 2)),
  );
  return { email: map.EMAIL, pass: map.PASS };
}

async function collectControls(page) {
  return page.evaluate(() => {
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    };
    const rows = [];
    const push = (el, kind, name) => {
      if (!visible(el)) return;
      rows.push({
        kind,
        name: (name || el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.getAttribute('name') || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 80),
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute('role') || '',
        disabled: !!(el.disabled || el.getAttribute('aria-disabled') === 'true'),
      });
    };
    document.querySelectorAll('button, [role="button"]').forEach((el) => push(el, 'button', el.textContent));
    document.querySelectorAll('a[href]').forEach((el) => push(el, 'link', el.textContent || el.getAttribute('href')));
    document.querySelectorAll('input:not([type=hidden])').forEach((el) => push(el, `input:${el.type || 'text'}`, el.placeholder || el.name));
    document.querySelectorAll('textarea').forEach((el) => push(el, 'textarea', el.placeholder || el.name));
    document.querySelectorAll('select').forEach((el) => push(el, 'select', el.name));
    document.querySelectorAll('[role="tab"]').forEach((el) => push(el, 'tab', el.textContent));
    document.querySelectorAll('[role="dialog"], [data-state="open"]').forEach((el) => push(el, 'dialog', el.getAttribute('aria-label') || 'dialog'));
    document.querySelectorAll('svg.recharts-surface, canvas, .recharts-wrapper').forEach((el) => push(el, 'chart', 'chart'));
    // dedupe by kind+name
    const seen = new Set();
    return rows.filter((r) => {
      const k = `${r.kind}|${r.name}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  });
}

async function main() {
  const creds = loadCreds();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const inventory = [];

  // login once
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await page.getByLabel('Email Address').fill(creds.email);
  await page.getByLabel('Password', { exact: true }).fill(creds.pass);
  await page.getByRole('button', { name: /^login$/i }).click();
  await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 25000 });

  for (const r of ROUTES) {
    if (!r.auth) {
      await page.context().clearCookies();
      // re-login after auth pages? skip - use fresh context for auth
    }
  }

  // Auth pages in clean context
  const authCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const authPage = await authCtx.newPage();
  for (const r of ROUTES.filter((x) => !x.auth)) {
    await authPage.goto(`${BASE}${r.url}`, { waitUntil: 'networkidle' });
    await authPage.waitForTimeout(300);
    const controls = await collectControls(authPage);
    let sheetControls = [];
    inventory.push({ id: r.id, url: r.url, pageControls: controls, sheetControls, controlCount: controls.length });
    console.log('INV', r.id, controls.length);
  }
  await authCtx.close();

  // Ensure still logged in
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  if (page.url().includes('/login')) {
    await page.getByLabel('Email Address').fill(creds.email);
    await page.getByLabel('Password', { exact: true }).fill(creds.pass);
    await page.getByRole('button', { name: /^login$/i }).click();
    await page.waitForURL((u) => !u.pathname.includes('/login'));
  }

  for (const r of ROUTES.filter((x) => x.auth)) {
    await page.goto(`${BASE}${r.url}`, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForTimeout(400);
    const pageControls = await collectControls(page);
    let sheetControls = [];
    if (r.openAdd) {
      const btn = page.getByRole('button', { name: r.openAdd }).first();
      if (await btn.count()) {
        await btn.click().catch(() => {});
        await page.waitForTimeout(500);
        sheetControls = await collectControls(page);
        await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(200);
        // also try Cancel
        const cancel = page.getByRole('button', { name: /^cancel$/i }).first();
        if (await cancel.count()) await cancel.click().catch(() => {});
      }
    }
    inventory.push({
      id: r.id,
      url: r.url,
      pageControls,
      sheetControls,
      controlCount: pageControls.length + sheetControls.length,
    });
    console.log('INV', r.id, pageControls.length, 'sheet', sheetControls.length);
  }

  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify({ generatedAt: new Date().toISOString(), inventory }, null, 2));

  const totalControls = inventory.reduce((a, x) => a + x.controlCount, 0);
  let md = `# Web All Interactions Inventory\n\n**Generated:** ${new Date().toISOString()}\n**Method:** Live Playwright crawl of visible controls (+ open Add sheet when present)\n**JSON:** \`docs/qa/evidence/web-audit/interactions-inventory.json\`\n\n| Metric | Count |\n| --- | ---: |\n| Routes crawled | ${inventory.length} |\n| Control occurrences (page + sheet) | **${totalControls}** |\n\n> \`tested\` / \`result\` columns are filled by the closure CRUD suite and e2e; inventory alone is discovery.\n\n`;
  for (const row of inventory) {
    md += `\n## ${row.id} — \`${row.url}\`\n\n| Control | Kind | Expected | API | Tested | Result |\n| --- | --- | --- | --- | --- | --- |\n`;
    const merged = [
      ...row.pageControls.map((c) => ({ ...c, scope: 'page' })),
      ...row.sheetControls.map((c) => ({ ...c, scope: 'sheet' })),
    ];
    // cap listing length for readability
    for (const c of merged.slice(0, 80)) {
      const expect =
        c.kind === 'button'
          ? 'Activate action / open sheet / submit'
          : c.kind.startsWith('input')
            ? 'Accept input'
            : c.kind === 'link'
              ? 'Navigate'
              : c.kind === 'tab'
                ? 'Switch panel'
                : c.kind === 'chart'
                  ? 'Render / tooltip'
                  : 'Interact';
      md += `| ${c.scope}:${c.name.replace(/\|/g, '/').slice(0, 60) || '(unnamed)'} | ${c.kind} | ${expect} | TBD | PENDING | PENDING |\n`;
    }
    if (merged.length > 80) md += `| … | … | ${merged.length - 80} more in JSON | — | — | — |\n`;
  }
  fs.writeFileSync(OUT_MD, md);
  console.log('TOTAL', totalControls, '→', OUT_MD);
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
