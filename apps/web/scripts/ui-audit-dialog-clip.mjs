// Lists controls clipped horizontally inside the primary dialog; captures them scrolled into view.
import { chromium } from '@playwright/test'; import fs from 'node:fs';
import { authedContext } from './ui-audit-session.mjs';
const out = process.env.OUT ?? '../../docs/qa/evidence/pass2/dialog-clip', tag = process.env.TAG ?? 'before'; fs.mkdirSync(out, { recursive: true });
const acc = JSON.parse(fs.readFileSync('/tmp/progressstack-pass2-account.json'));
const b = await chromium.launch(); const res = [];
for (const t of process.env.TARGETS.split(',')) {
  const [route, btnName, vp] = t.split('|'); const [w, h] = vp.split('x').map(Number);
  const c = await authedContext(b, { viewport: { width: w, height: h }, isMobile: w < 768, hasTouch: w < 768 }); const p = await c.newPage();
  await p.goto(route); await p.waitForLoadState('networkidle');
  await p.locator('main').getByRole('button', { name: new RegExp(btnName, 'i') }).first().click(); await p.waitForTimeout(600);
  const info = await p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].pop(); const out = [];
    for (const el of d.querySelectorAll('input,select,textarea,button')) {
      let clip = null; for (let q = el.parentElement; q && q !== d.parentElement; q = q.parentElement) { const s = getComputedStyle(q); if (s.overflowX !== 'visible') { clip = q; break; } }
      const r = el.getBoundingClientRect(), cr = (clip ?? d).getBoundingClientRect(), pr = el.parentElement.getBoundingClientRect();
      if (r.width && (r.right > cr.right + 1 || r.left < cr.left - 1 || r.right > pr.right + 1)) out.push({ tag: el.tagName, type: el.type, text: (el.getAttribute('aria-label') || el.textContent || el.name || el.placeholder || '').trim().slice(0, 40), right: Math.round(r.right), parentRight: Math.round(pr.right), clipRight: Math.round(cr.right), cls: String(el.className).slice(0, 90) });
    }
    return out;
  });
  const first = info[0];
  if (first) await p.locator('[role=dialog]').last().locator(`${first.tag.toLowerCase()}`).filter({ hasText: first.tag === 'BUTTON' ? first.text : undefined }).first().scrollIntoViewIfNeeded().catch(() => {});
  const file = `${route.replaceAll('/', '_')}-${vp}-${tag}.png`; await p.screenshot({ path: `${out}/${file}` });
  res.push({ route, vp, clipped: info, file }); await c.close();
}
await b.close(); fs.writeFileSync(`${out}/dialog-clip-${tag}.json`, JSON.stringify(res, null, 2));
for (const r of res) console.log(r.route, r.vp, JSON.stringify(r.clipped));
