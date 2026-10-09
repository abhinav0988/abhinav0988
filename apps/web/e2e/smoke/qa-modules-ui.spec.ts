import { test, expect, type Page } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { apiJson } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';
import { assertNoHorizontalOverflow } from '../helpers/responsive';

/** QA phase 5: My Schedule + Salary Intelligence across viewports, themes, keyboard and hostile input. */

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
  { name: '360x800', width: 360, height: 800 },
] as const;
const PAGES = [
  { path: '/schedule', heading: 'My Schedule' },
  { path: '/salary-intelligence', heading: 'Salary Intelligence' },
] as const;
const SHOTS = 'test-results/qa-modules';

async function assertNoTextOutsideCards(page: Page, label: string) {
  const clipped = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="salary-card-"], .card-surface')].flatMap((card) => {
      const box = card.getBoundingClientRect();
      return [...card.querySelectorAll('p, span')]
        .filter((el) => el.getBoundingClientRect().right > box.right + 1)
        .map((el) => `${card.getAttribute('data-testid') ?? 'card'}: "${el.textContent?.slice(0, 40)}"`);
    }),
  );
  expect(clipped, `text spilling outside its card at ${label}`).toEqual([]);
}

async function setTheme(page: Page, theme: 'light' | 'dark') {
  await apiJson(page.request, 'PATCH', '/api/me/preferences', { theme });
}

test.describe('QA-UI My Schedule + Salary Intelligence', () => {
  test.afterEach(async ({ page }) => {
    await setTheme(page, 'light').catch(() => undefined);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`renders without overflow or runtime errors at every viewport (${theme})`, async ({ page }) => {
      test.setTimeout(180_000);
      const runtime = trackRuntimeErrors(page);
      await seedAuthedPage(page);
      await setTheme(page, theme);
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        for (const p of PAGES) {
          await page.goto(p.path);
          await expect(page.getByRole('heading', { name: p.heading })).toBeVisible({ timeout: 20_000 });
          await expect(page.locator('html')).toHaveClass(theme === 'dark' ? /\bdark\b/ : /^(?!.*\bdark\b)/);
          await page.waitForLoadState('networkidle');
          await assertNoHorizontalOverflow(page);
          await assertNoTextOutsideCards(page, vp.name);
          await page.screenshot({ path: `${SHOTS}/${p.path.slice(1)}-${vp.name}-${theme}.png`, fullPage: false });
        }
      }
      runtime.assertClean();
    });
  }

  test('calculator shows exact percentages and never NaN/Infinity', async ({ page }) => {
    await seedAuthedPage(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/salary-intelligence?tab=overview');
    const cur = page.getByLabel('Current CTC in LPA');
    const exp = page.getByLabel('Expected CTC in LPA');
    await expect(cur).toBeVisible({ timeout: 20_000 });
    const pct = page.getByTestId('calc-pct');
    for (const [c, e, want] of [
      ['5.5', '11', '+100%'],
      ['5.5', '14', '+154.55%'],
      ['5.5', '16', '+190.91%'],
      ['10', '12', '+20%'],
      ['12', '12', '0%'],
      ['12', '10', '-16.67%'],
    ] as const) {
      await cur.fill(c);
      await exp.fill(e);
      await expect(pct, `${c} → ${e}`).toHaveText(new RegExp(want.replace(/[+.]/g, '\\$&').replace('-', '[-−]')));
    }
    for (const c of ['0', '', '-3']) {
      await cur.fill(c);
      await exp.fill('12');
      await expect(page.locator('main')).not.toContainText(/NaN|Infinity/);
    }
    await expect(page.getByText('Enter valid, non-negative amounts.')).toBeVisible();
    await cur.fill('5.5');
    await exp.fill('12');
    await expect(page.getByText('Monthly gross (fixed ÷ 12)')).toBeVisible();
    await expect(page.getByText('Estimated take-home / month')).toBeVisible();
    await page.getByLabel('Monthly deductions in rupees').fill('');
    await expect(page.getByText('Add your deductions')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/calculator.png` });
  });

  test('tabs on both pages are reachable and switchable by keyboard', async ({ page }) => {
    await seedAuthedPage(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    for (const [path, first, second] of [
      ['/schedule', 'Today', 'Calendar'],
      ['/salary-intelligence', 'Overview', 'My Profile & Resume'],
    ] as const) {
      await page.goto(path);
      const pageTab = (name: string) => page.locator('[role=tab][data-radix-collection-item]').filter({ hasText: new RegExp(`^${name.replace(/[&]/g, '\\$&')}$`) });
      const tab = pageTab(first);
      await expect(tab).toBeVisible({ timeout: 20_000 });
      await tab.focus();
      await expect(tab).toBeFocused();
      await page.keyboard.press('ArrowRight');
      const next = pageTab(second);
      await expect(next).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(next).toHaveAttribute('aria-selected', 'true');
      const ring = await next.evaluate((el) => getComputedStyle(el).boxShadow !== 'none' || getComputedStyle(el).outlineStyle !== 'none');
      expect(ring, `${path} focused tab shows a focus indicator`).toBe(true);
    }
  });

  test('hostile text in offers and tasks renders as text, never as markup', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    let dialog = false;
    page.on('dialog', async (d) => {
      dialog = true;
      await d.dismiss();
    });
    const stamp = Date.now();
    const xss = `<img src=x onerror=alert(1)>QA${stamp}`;
    const offer = await apiJson<{ id: string }>(page.request, 'POST', '/api/salary/offers', { company: xss, role: 'Backend', fixedAnnual: 1_000_000 });
    const istToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const t = await apiJson<{ id: string }>(page.request, 'POST', '/api/tasks', { title: xss, category: 'study', status: 'pending', dueDate: istToday, dueTime: '23:55', durationMin: 5 });

    await page.goto('/salary-intelligence?tab=offers');
    await expect(page.getByText(xss).first()).toBeVisible({ timeout: 20_000 });
    await page.goto('/schedule');
    await expect(page.getByText(xss).first()).toBeVisible({ timeout: 20_000 });
    expect(await page.locator('img[src="x"]').count()).toBe(0);
    expect(dialog).toBe(false);
    await assertNoTextOutsideCards(page, 'long title, desktop');
    await page.screenshot({ path: `${SHOTS}/xss-schedule.png` });
    await page.setViewportSize({ width: 360, height: 800 });
    await assertNoTextOutsideCards(page, 'long title, 360px');
    await assertNoHorizontalOverflow(page);

    await apiJson(page.request, 'DELETE', `/api/salary/offers/${offer.id}`);
    await apiJson(page.request, 'DELETE', `/api/tasks/${t.id}`);
    runtime.assertClean();
  });

  test('shows an error state instead of fake data when the API fails', async ({ page }) => {
    await seedAuthedPage(page);
    const fail = (r: import('@playwright/test').Route) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"Internal server error"}' });
    await page.route('**/api/salary/summary**', fail);
    await page.route('**/api/schedule/**', fail);
    await page.goto('/salary-intelligence');
    await expect(page.getByText('Internal server error').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: /retry/i }).first()).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/NaN|undefined|\[object Object\]/);
    await page.screenshot({ path: `${SHOTS}/salary-error.png` });
    await page.goto('/schedule');
    await expect(page.getByText('Internal server error').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('main')).not.toContainText(/NaN|\[object Object\]/);
    await page.screenshot({ path: `${SHOTS}/schedule-error.png` });

    await page.unroute('**/api/salary/summary**');
    await page.route('**/api/salary/summary**', (r) => r.fulfill({ status: 502, contentType: 'application/json', body: '{"error":{"message":"Upstream gateway"}}' }));
    await page.goto('/salary-intelligence');
    await expect(page.getByText('Upstream gateway').first()).toBeVisible({ timeout: 20_000 });
  });
});
