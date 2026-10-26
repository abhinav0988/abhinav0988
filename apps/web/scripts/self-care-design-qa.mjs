/** Local rendered audit. Uses an existing account; does not create or edit care records. */
import { chromium, expect } from '@playwright/test';
import fs from 'node:fs';
const out = '../../docs/self-care/design/evidence';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext(process.env.CARE_DESIGN_AUTH_FILE ? { storageState: process.env.CARE_DESIGN_AUTH_FILE } : {});
if (!process.env.CARE_DESIGN_AUTH_FILE) {
const account = JSON.parse(fs.readFileSync('e2e/.auth/account.json', 'utf8'));
const login = await context.request.post('http://127.0.0.1:5173/api/auth/login', { data: { email: account.email, password: account.password } });
expect(login.ok()).toBeTruthy();
}
const page = await context.newPage();
const originalTheme = (await (await context.request.get('http://127.0.0.1:5173/api/auth/me')).json()).preferences.theme;
await page.goto('http://127.0.0.1:5173/settings?tab=appearance');
await page.getByRole('button', { name: /^Light Clean and bright/ }).click();
await expect(page.locator('html')).not.toHaveClass(/dark/);
const results = [];
const check = async (name, fn) => { try { await fn(); results.push({ name, status: 'PASS' }); } catch (e) { results.push({ name, status: 'FAIL', error: String(e) }); } };
const loaded = async () => { await page.locator('.care-reference-stats').waitFor(); await expect(page.getByText('Loading your recorded insights…')).toHaveCount(0); };
const capture = async (name) => {
  await page.screenshot({ path: `${out}/${name}-top.png` });
  const scroll = page.locator('main');
  // The shell scrolls inside main; fullPage alone only captures the viewport.
  const box = await scroll.evaluate(el => ({ height: el.clientHeight, total: el.scrollHeight }));
  for (let y = box.height - 80, i = 1; y < box.total; y += box.height - 80, i++) {
    await scroll.evaluate((el, top) => { el.scrollTop = top; }, y);
    await page.screenshot({ path: `${out}/${name}-scroll-${i}.png` });
  }
  await scroll.evaluate(el => { el.scrollTop = 0; });
};
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto('http://127.0.0.1:5173/self-care'); await loaded();
await check('eight ordered KPI cards and server percentages', async () => {
  const cards = page.locator('.care-reference-stats .care-stat');
  await expect(cards).toHaveCount(8);
  await page.locator('.care-browse-controls > summary').click();
  const date = await page.getByLabel('Report end date').inputValue();
  const response = await context.request.get(`http://127.0.0.1:5173/api/self-care/summary?from=${date}&to=${date}`);
  const summary = await response.json();
  const modules = ['water', 'food', 'fitness', 'skincare', 'medicine', 'sleep', 'reading', 'study'];
  for (const [i, m] of modules.entries()) {
    const progress = cards.nth(i).getByRole('progressbar');
    const daily = summary.daily.filter(r => r.module === m).reduce((n, r) => n + r.total, 0);
    const defaults = { water: 2500, food: 0, fitness: 30, skincare: 4, medicine: 2, sleep: 480, reading: 30, study: 120 };
    const goal = summary.goals.find(g => g.module === m)?.target ?? defaults[m];
    await expect(progress).toHaveAttribute('aria-valuenow', String(goal ? Math.min(100, Math.round(daily / goal * 100)) : 0));
  }
});
await check('all eight Quick Log actions open their corresponding existing forms', async () => {
  for (const label of ['Water', 'Meal', 'Workout', 'Medicine', 'Skincare', 'Sleep', 'Reading', 'Study']) {
    await page.goto('http://127.0.0.1:5173/self-care'); await loaded();
    await page.locator('.care-overview-actions').getByRole('button', { name: `Log ${label}`, exact: true }).click();
    if (label === 'Study') { await expect(page).toHaveURL(/\/daily-log/); }
    else { const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible(); const moduleName = ({ Meal: 'Food', Workout: 'Gym & Fitness' })[label] ?? label; await expect(dialog.getByRole('heading')).toContainText(moduleName); await expect(dialog.getByLabel('Name', { exact: true })).toBeVisible(); }
  }
});
await check('plan filters, detail and edit controls open', async () => {
  await page.goto('http://127.0.0.1:5173/self-care'); await loaded();
  const plan = page.locator('.care-reference-plan');
  await plan.getByRole('button', { name: 'Completed', exact: true }).click();
  if (await plan.locator('.care-timeline-content').count()) { await plan.locator('.care-timeline-content').first().click(); await expect(page.getByRole('dialog')).toBeVisible(); }
  await page.goto('http://127.0.0.1:5173/self-care'); await loaded();
  if (await plan.getByRole('button', { name: /^Edit / }).count()) { await plan.getByRole('button', { name: /^Edit / }).first().click(); await expect(page.getByRole('dialog').getByRole('heading')).toContainText('Edit'); }
});
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('http://127.0.0.1:5173/self-care'); await loaded();
  await check(`overview ${width}px no document overflow`, async () => { expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width); });
  await capture(`web-${width}-after`);
}
// Per-module baseline only: further redesign is gated on overview visual acceptance.
for (const module of ['medicine', 'water', 'food', 'fitness', 'skincare', 'sleep', 'reading', 'study', 'health', 'appointments', 'habits', 'reports']) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`http://127.0.0.1:5173/self-care/${module}`);
    await page.getByRole('heading').first().waitFor();
    if (module !== 'study') await loaded();
    await check(`${module} ${width}px route renders without overflow`, async () => { expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width); });
    const baselinePath = `${out}/web-${width}-${module}-baseline.png`;
    if (!fs.existsSync(baselinePath)) await page.screenshot({ path: baselinePath });
    if (module !== 'study') await capture(`web-${width}-${module}-after`);
    else await page.screenshot({ path: `${out}/web-${width}-${module}-after-top.png` });
  }
}
fs.writeFileSync(`${out}/web-qa-results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
if (originalTheme !== 'light') {
  await page.goto('http://127.0.0.1:5173/settings?tab=appearance');
  await page.getByRole('button', { name: originalTheme === 'dark' ? /^Dark Easy on the eyes/ : /^System Follow your device/ }).click();
}
await browser.close();
if (results.some(r => r.status === 'FAIL')) process.exitCode = 1;
