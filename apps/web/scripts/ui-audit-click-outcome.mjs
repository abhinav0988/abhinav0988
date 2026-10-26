// Clicks a main-area button and reports the visible outcome (URL, dialog, headings) with a screenshot.
import { chromium } from '@playwright/test'; import fs from 'node:fs';
import { authedContext } from './ui-audit-session.mjs';
const out = process.env.OUT ?? '../../docs/qa/evidence/pass2/click-outcome'; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
for (const t of process.env.TARGETS.split(',')) {
  const [route, name, vp] = t.split('|'); const [w, h] = vp.split('x').map(Number);
  const c = await authedContext(b, { viewport: { width: w, height: h }, isMobile: w < 768, hasTouch: w < 768 }); const p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(route); await p.waitForLoadState('networkidle');
  const btn = p.locator('main').getByRole('button', { name: new RegExp(name, 'i') }).first();
  const before = p.url(); await btn.click(); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => ({ dialogs: [...document.querySelectorAll('[role=dialog]')].map((d) => d.querySelector('h2')?.textContent), focused: document.activeElement?.tagName + ':' + (document.activeElement?.getAttribute('placeholder') || document.activeElement?.getAttribute('aria-label') || ''), h: [...document.querySelectorAll('main h1, main h2')].slice(0, 6).map((x) => x.textContent.trim()) }));
  const file = `${route.replaceAll('/', '_')}-${vp}.png`; await p.screenshot({ path: `${out}/${file}` });
  console.log(route, name, vp, JSON.stringify({ before, after: p.url(), ...r, errs }));
  await c.close();
}
await b.close();
