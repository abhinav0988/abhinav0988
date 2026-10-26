// Scrolls each overflowing element into view and captures it, for visual triage of pass-2 geometry findings.
// TARGETS="route@WxH,..." OUT=dir TAG=before|after
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { authedContext } from './ui-audit-session.mjs';

const base = 'http://127.0.0.1:5173';
const out = process.env.OUT ?? '../../docs/qa/evidence/pass2/focus';
const tag = process.env.TAG ?? 'before';
fs.mkdirSync(out, { recursive: true });
const account = JSON.parse(fs.readFileSync('/tmp/progressstack-pass2-account.json', 'utf8'));
const browser = await chromium.launch();
const results = [];
for (const t of process.env.TARGETS.split(',')) {
  const [route, vp] = t.split('@');
  const [w, h] = vp.split('x').map(Number);
  const mobile = w < 768;
  const context = await authedContext(browser, { viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  await page.goto(route);
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => {
    const main = document.querySelector('main');
    const mr = main.getBoundingClientRect();
    const offenders = [];
    for (const el of main.querySelectorAll('*')) {
      const b = el.getBoundingClientRect();
      if (b.width && b.right > mr.right + 1 && b.left < mr.right) {
        let p = el.parentElement, scrolls = false;
        for (; p && p !== main; p = p.parentElement) { const s = getComputedStyle(p).overflowX; if ((s === 'auto' || s === 'scroll') && p.scrollWidth > p.clientWidth) scrolls = true; }
        if (!scrolls) offenders.push(el);
      }
    }
    // outermost offenders only
    const roots = offenders.filter((el) => !offenders.some((o) => o !== el && o.contains(el)));
    const describe = (el) => ({ tag: el.tagName, cls: String(el.className?.baseVal ?? el.className).slice(0, 140), text: el.textContent.trim().slice(0, 60), w: Math.round(el.getBoundingClientRect().width), right: Math.round(el.getBoundingClientRect().right) });
    roots[0]?.scrollIntoView({ block: 'center' });
    return { mainWidth: Math.round(mr.width), mainScrollWidth: main.scrollWidth, roots: roots.slice(0, 6).map(describe) };
  });
  const file = `${route.replaceAll('/', '_') || '_'}-${vp}-${tag}.png`;
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${out}/${file}` });
  results.push({ route, vp, ...info, file });
  await context.close();
}
await browser.close();
fs.writeFileSync(`${out}/focus-${tag}.json`, JSON.stringify(results, null, 2));
for (const r of results) console.log(r.route, r.vp, 'main', r.mainWidth, 'scroll', r.mainScrollWidth, JSON.stringify(r.roots.slice(0, 3)));
