// Full-resolution crops of named regions: CROPS="route|WxH|selector|name;..."
import { chromium } from '@playwright/test'; import fs from 'node:fs';
import { authedContext } from './ui-audit-session.mjs';
const out = process.env.OUT ?? '../../docs/qa/evidence/pass2/crops'; fs.mkdirSync(out, { recursive: true });
const acc = JSON.parse(fs.readFileSync('/tmp/progressstack-pass2-account.json'));
const b = await chromium.launch();
for (const spec of process.env.CROPS.split(';')) {
  const [route, vp, sel, name] = spec.split('|'); const [w, h] = vp.split('x').map(Number);
  const c = await authedContext(b, { viewport: { width: w, height: h }, isMobile: w < 768, hasTouch: w < 768 }); const p = await c.newPage();
  await p.goto(route); await p.waitForLoadState('networkidle'); await p.waitForTimeout(400);
  const el = p.locator(sel).first(); await el.scrollIntoViewIfNeeded();
  const m = await el.evaluate((e) => { const out = []; for (const x of e.querySelectorAll('*')) { if (x.children.length) continue; const r = x.getBoundingClientRect(); if (x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible') out.push(x.textContent.trim().slice(0, 30)); } return out; });
  await el.screenshot({ path: `${out}/${name}.png` }); console.log(name, 'overflowing leaves:', JSON.stringify(m)); await c.close();
}
await b.close();
