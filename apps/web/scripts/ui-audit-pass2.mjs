// Second-pass UI/UX probe: layout geometry per route/viewport, primary dialogs, empty submits, Escape.
// Local only. Uses a disposable @example.test account seeded with stress data (long text, large numbers).
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const base = 'http://127.0.0.1:5173';
const out = process.env.OUT ?? '../../docs/qa/evidence/pass2';
const only = process.env.ROUTES?.split(',');
const viewports = (process.env.VIEWPORTS ?? '320x568,360x640,375x667,390x844,414x896,768x1024,1024x768,1280x720,1440x900,1920x1080')
  .split(',').map((v) => v.split('x').map(Number));
fs.mkdirSync(out, { recursive: true });

const routes = only ?? ['', 'companies', 'applications', 'interviews', 'salary-intelligence', 'study-plan', 'daily-log', 'targets',
  'schedule', 'tasks', 'analytics', 'calendar', 'notes', 'resources', 'settings', 'dev', 'code-changes', 'journal', 'weak-points',
  'communication', 'self-care', ...['medicine', 'water', 'food', 'fitness', 'skincare', 'sleep', 'reading', 'health', 'appointments',
    'habits', 'reports'].map((m) => 'self-care/' + m)];

const LONG = 'Supercalifragilistic International Engineering Consultancy Holdings Worldwide Limited';
const browser = await chromium.launch();
const ctx0 = await browser.newContext({ baseURL: base });
const email = `ui-pass2-${Date.now()}@example.test`, password = 'Secret1!';
const su = await ctx0.request.post('/api/auth/signup', { data: { fullName: 'Pass Two Auditor With A Long Display Name', email, password } });
if (!su.ok()) throw new Error('signup ' + su.status() + (await su.text()));
const r = ctx0.request;
const seed = async (path, data) => { const res = await r.post('/api' + path, { data }); return { path, status: res.status() }; };
const today = new Date().toISOString().slice(0, 10);
const seeded = [];
const co = await r.post('/api/companies', { data: { name: LONG, industry: 'Enterprise infrastructure software and services', website: 'https://example.test' } });
const coId = (await co.json())?.data?.id ?? (await co.json())?.id;
seeded.push({ path: '/companies', status: co.status() });
seeded.push(await seed('/applications', { companyId: coId, role: 'Principal Distributed Systems Reliability Engineer, Platform Infrastructure', status: 'applied', appliedDate: today, salaryMin: 9999999, salaryMax: 99999999 }));
seeded.push(await seed('/tasks', { title: LONG + ' — prepare the system design deep dive', priority: 'high', dueDate: today, status: 'pending' }));
seeded.push(await seed('/notes', { title: LONG, category: 'general', content: 'x'.repeat(400) }));
seeded.push(await seed('/resources', { title: LONG, type: 'article', url: 'https://example.test/' + 'a'.repeat(120) }));
fs.writeFileSync('/tmp/progressstack-pass2-account.json', JSON.stringify({ email, password }), { mode: 0o600 });
const storage = await ctx0.storageState();
await ctx0.close();

const findings = [], dialogs = [], actions = [];
const save = () => fs.writeFileSync(`${out}/results.json`, JSON.stringify({ account: email.replace(/@.*/, '@example.test'), seeded, findings, dialogs, actionCount: actions.length }, null, 2));

const probe = () => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const main = document.querySelector('main');
  const mr = main?.getBoundingClientRect() ?? { left: 0, right: vw };
  const issues = [];
  const visible = (el) => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && b.width > 0 && b.height > 0 && +s.opacity !== 0; };
  const label = (el) => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('alt') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 70);
  const inHScroll = (el) => { for (let p = el.parentElement; p && p !== main; p = p.parentElement) { const s = getComputedStyle(p).overflowX; if ((s === 'auto' || s === 'scroll') && p.scrollWidth > p.clientWidth) return true; } return false; };
  if (document.documentElement.scrollWidth > vw + 1) issues.push({ kind: 'page-hscroll', detail: document.documentElement.scrollWidth + '>' + vw });
  if (main && main.scrollWidth > main.clientWidth + 1) {
    // main hides horizontal overflow; find the offenders it is clipping
    for (const el of main.querySelectorAll('*')) {
      if (!visible(el) || inHScroll(el)) continue;
      const b = el.getBoundingClientRect();
      if (b.right > mr.right + 1 && b.left < mr.right && (el.children.length === 0 || /^(BUTTON|A|INPUT|SELECT|TEXTAREA|IMG|svg)$/i.test(el.tagName)))
        issues.push({ kind: 'clipped-by-main', el: el.tagName, text: label(el), right: Math.round(b.right), mainRight: Math.round(mr.right) });
    }
  }
  for (const el of document.querySelectorAll('main button, main a[href], main input, main select, main [role=tab]')) {
    if (!visible(el) || inHScroll(el)) continue;
    const b = el.getBoundingClientRect();
    if (b.left < -1 || b.right > vw + 1) issues.push({ kind: 'control-offscreen-x', text: label(el), left: Math.round(b.left), right: Math.round(b.right) });
  }
  for (const img of document.querySelectorAll('img')) {
    if (img.complete && img.naturalWidth === 0 && visible(img)) issues.push({ kind: 'broken-image', src: img.currentSrc || img.src });
    else if (img.naturalWidth && visible(img)) {
      const b = img.getBoundingClientRect(), fit = getComputedStyle(img).objectFit;
      const ratio = (b.width / b.height) / (img.naturalWidth / img.naturalHeight);
      if ((fit === 'fill' || !fit) && (ratio > 1.08 || ratio < 0.92) && b.width > 24) issues.push({ kind: 'distorted-image', src: (img.currentSrc || img.src).slice(-60), ratio: +ratio.toFixed(2) });
    }
  }
  // text clipped without ellipsis intent
  for (const el of document.querySelectorAll('main h1, main h2, main h3, main p, main span, main label, main button, main td, main th, main dt, main dd')) {
    if (!visible(el) || el.children.length > 2) continue;
    const s = getComputedStyle(el);
    const hidden = s.overflow === 'hidden' || s.overflowX === 'hidden';
    if (hidden && s.textOverflow !== 'ellipsis' && !/line-clamp/.test(el.className) && s.webkitLineClamp === 'none' && el.scrollWidth > el.clientWidth + 2 && el.textContent.trim().length > 2)
      issues.push({ kind: 'text-clipped', text: label(el), sw: el.scrollWidth, cw: el.clientWidth });
  }
  // overlapping sibling controls
  const ctrls = [...document.querySelectorAll('main button, main a[href], main input')].filter((e) => visible(e) && !inHScroll(e));
  for (let i = 0; i < ctrls.length; i++) for (let j = i + 1; j < ctrls.length; j++) {
    const a = ctrls[i], c = ctrls[j];
    if (a.contains(c) || c.contains(a)) continue;
    const x = a.getBoundingClientRect(), y = c.getBoundingClientRect();
    const ow = Math.min(x.right, y.right) - Math.max(x.left, y.left), oh = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
    if (ow > 6 && oh > 6 && ow * oh > 0.25 * Math.min(x.width * x.height, y.width * y.height)) issues.push({ kind: 'control-overlap', a: label(a), b: label(c) });
  }
  return { issues, vw, vh, h1: document.querySelector('h1')?.textContent?.trim() ?? null };
};

const dialogProbe = () => {
  const d = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.id !== 'mobile-navigation').pop();
  if (!d) return null;
  const vw = innerWidth, vh = innerHeight, b = d.getBoundingClientRect();
  const issues = [];
  if (b.left < -1 || b.right > vw + 1 || b.top < -1 || b.bottom > vh + 1) issues.push({ kind: 'dialog-outside-viewport', box: [b.left, b.top, b.right, b.bottom].map(Math.round) });
  if (d.scrollWidth > d.clientWidth + 1) issues.push({ kind: 'dialog-hscroll', sw: d.scrollWidth, cw: d.clientWidth });
  for (const el of d.querySelectorAll('input, select, textarea, button')) {
    const r = el.getBoundingClientRect();
    if (r.width && (r.right > b.right + 1 || r.left < b.left - 1)) issues.push({ kind: 'dialog-control-clipped-x', text: (el.getAttribute('aria-label') || el.textContent || el.name || el.placeholder || '').trim().slice(0, 50) });
  }
  const submit = [...d.querySelectorAll('button[type=submit], button')].find((x) => /^(save|add|create|log|submit|schedule)/i.test(x.textContent.trim()));
  return { issues, title: d.querySelector('h2')?.textContent?.trim(), hasSubmit: !!submit, submitText: submit?.textContent.trim() };
};

for (const [w, h] of viewports) {
  const mobile = w < 768;
  const context = await browser.newContext({ baseURL: base, viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, storageState: storage });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => consoleErrors.push('PAGEERROR ' + String(e).slice(0, 200)));
  for (const route of routes) {
    consoleErrors.length = 0;
    await page.goto('/' + route); actions.push('goto');
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(400);
    const res = await page.evaluate(probe);
    const tag = `${(route || 'dashboard').replaceAll('/', '-')}-${w}x${h}`;
    const errs = consoleErrors.filter((e) => !/favicon|DevTools/.test(e));
    if (res.issues.length || errs.length || !res.h1) {
      await page.screenshot({ path: `${out}/${tag}.png`, fullPage: false });
      findings.push({ route: '/' + route, viewport: `${w}x${h}`, h1: res.h1, issues: res.issues, consoleErrors: errs, shot: `${tag}.png` });
    }
    // primary dialog probe at three representative sizes
    if (['320x568', '390x844', '1440x900'].includes(`${w}x${h}`)) {
      const btn = page.locator('main').getByRole('button', { name: /^(\+\s*)?(add|new|create|log|record|schedule)\b/i }).first();
      if (await btn.count() && await btn.isVisible()) {
        const name = (await btn.innerText()).trim().slice(0, 40);
        await btn.click(); actions.push('open');
        await page.waitForTimeout(500);
        const d = await page.evaluate(dialogProbe);
        const entry = { route: '/' + route, viewport: `${w}x${h}`, button: name, opened: !!d, ...d };
        if (d) {
          await page.screenshot({ path: `${out}/dialog-${tag}.png` });
          if (d.hasSubmit) {
            const sub = page.locator('[role=dialog]').last().getByRole('button', { name: new RegExp('^' + d.submitText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') }).first();
            await sub.scrollIntoViewIfNeeded().catch(() => {});
            const inView = await sub.evaluate((e) => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }).catch(() => false);
            entry.submitReachable = inView;
            await sub.click({ timeout: 3000 }).then(() => actions.push('empty-submit')).catch((e) => (entry.submitError = String(e).slice(0, 120)));
            await page.waitForTimeout(500);
            entry.validationShown = await page.locator('[role=dialog] [role=alert], [role=dialog] .text-destructive, [role=dialog] [aria-invalid=true]').count();
            entry.stillOpen = (await page.evaluate(dialogProbe)) !== null;
            if (entry.validationShown) await page.screenshot({ path: `${out}/dialog-validation-${tag}.png` });
          }
          await page.keyboard.press('Escape'); actions.push('escape');
          await page.waitForTimeout(300);
          entry.closedOnEscape = (await page.evaluate(dialogProbe)) === null;
        }
        dialogs.push(entry);
      }
    }
    save();
  }
  await context.close();
}
await browser.close();
save();
const kinds = {};
for (const f of findings) for (const i of f.issues) kinds[i.kind] = (kinds[i.kind] ?? 0) + 1;
console.log(JSON.stringify({ findings: findings.length, kinds, consoleErrorPages: findings.filter((f) => f.consoleErrors.length).length, noH1: findings.filter((f) => !f.h1).map((f) => f.route + '@' + f.viewport), dialogs: dialogs.length, actions: actions.length }, null, 1));
