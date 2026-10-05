import { test, expect, type Page } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { assertNoHorizontalOverflow } from '../helpers/responsive';

const MOBILE_VIEWPORTS = [
  { name: '320x879', width: 320, height: 879 },
  { name: '355x879', width: 355, height: 879 },
  { name: '375x667', width: 375, height: 667 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
  { name: '768x1024', width: 768, height: 1024 },
] as const;

async function openDevDashboard(page: Page) {
  await page.goto('/dev');
  await expect(page.getByTestId('dev-dashboard')).toBeVisible({ timeout: 20_000 });
}

async function assertCardsFitViewport(page: Page, viewportWidth: number) {
  const nodes = page.locator('[data-testid="dev-dashboard"] .card-surface');
  const count = await nodes.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const box = await nodes.nth(i).boundingBox();
    if (!box) continue;
    expect(box.width, `card ${i} width`).toBeLessThanOrEqual(viewportWidth + 1);
    expect(box.x, `card ${i} left`).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width, `card ${i} right`).toBeLessThanOrEqual(viewportWidth + 2);
  }
}

async function assertChartsInsideContainer(page: Page) {
  const dashboard = page.getByTestId('dev-dashboard');
  const dashBox = await dashboard.boundingBox();
  expect(dashBox).toBeTruthy();
  const charts = dashboard.locator('svg, .recharts-responsive-container');
  const n = await charts.count();
  for (let i = 0; i < n; i++) {
    const box = await charts.nth(i).boundingBox();
    if (!box || box.width < 2) continue;
    expect(box.x).toBeGreaterThanOrEqual(dashBox!.x - 2);
    expect(box.x + box.width).toBeLessThanOrEqual(dashBox!.x + dashBox!.width + 2);
  }
}

test.describe('Dev Dashboard mobile responsiveness', () => {
  test.describe('320x879 full checks', () => {
    test.use({ viewport: { width: 320, height: 879 } });

    test('RESP-DEV no overflow, topbar, CTAs, stats, charts', async ({ page }) => {
      await seedAuthedPage(page);
      await openDevDashboard(page);

      await expect(page.getByRole('button', { name: /open menu/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /notifications/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /^search$/i })).toBeVisible();

      const logCode = page.getByRole('link', { name: /log code change/i });
      const writeJournal = page.getByRole('link', { name: /write journal/i });
      await expect(logCode).toBeVisible();
      await expect(writeJournal).toBeVisible();
      const logBox = await logCode.boundingBox();
      const journalBox = await writeJournal.boundingBox();
      expect(logBox).toBeTruthy();
      expect(journalBox).toBeTruthy();
      expect(logBox!.width).toBeLessThanOrEqual(320);
      expect(journalBox!.width).toBeLessThanOrEqual(320);
      expect(logBox!.height).toBeGreaterThanOrEqual(40);
      expect(journalBox!.height).toBeGreaterThanOrEqual(40);

      // Stat values visible (KPI numbers / labels)
      await expect(page.getByText('Code Changes', { exact: true })).toBeVisible();
      await expect(page.getByText('Journal Entries', { exact: true })).toBeVisible();

      await expect(page.getByRole('link', { name: /view all/i })).toBeVisible();
      await expect(page.getByText(/no code changes logged yet|service/i).first()).toBeVisible();

      await assertNoHorizontalOverflow(page);
      await assertCardsFitViewport(page, 320);
      await assertChartsInsideContainer(page);

      // CTAs clickable (navigate)
      await logCode.click();
      await expect(page).toHaveURL(/code-changes/, { timeout: 10_000 });
    });
  });

  for (const vp of MOBILE_VIEWPORTS.filter((v) => v.width !== 320)) {
    test.describe(`${vp.name}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test(`dev dashboard fits ${vp.name}`, async ({ page }) => {
        await seedAuthedPage(page);
        await openDevDashboard(page);
        await expect(page.getByRole('button', { name: /open menu/i })).toBeVisible();
        await expect(page.getByRole('button', { name: /notifications/i })).toBeVisible();
        await expect(page.getByRole('link', { name: /log code change/i })).toBeVisible();
        await expect(page.getByRole('link', { name: /write journal/i })).toBeVisible();
        await assertNoHorizontalOverflow(page);
        await assertCardsFitViewport(page, vp.width);
        await assertChartsInsideContainer(page);
      });
    });
  }

  test.describe('desktop regression', () => {
    for (const vp of [
      { name: '1024x768', width: 1024, height: 768 },
      { name: '1366x768', width: 1366, height: 768 },
      { name: '1440x900', width: 1440, height: 900 },
    ]) {
      test.describe(vp.name, () => {
        test.use({ viewport: { width: vp.width, height: vp.height } });

        test('desktop hero stays side-by-side', async ({ page }) => {
          await seedAuthedPage(page);
          await openDevDashboard(page);
          await expect(page.getByTestId('desktop-sidebar')).toBeVisible();
          await expect(page.getByRole('button', { name: /open menu/i })).toHaveCount(0);

          const logCode = page.getByRole('link', { name: /log code change/i });
          const writeJournal = page.getByRole('link', { name: /write journal/i });
          const a = await logCode.boundingBox();
          const b = await writeJournal.boundingBox();
          expect(a && b).toBeTruthy();
          // Side-by-side on desktop: roughly same vertical band
          expect(Math.abs(a!.y - b!.y)).toBeLessThan(8);
          await assertNoHorizontalOverflow(page);
        });
      });
    }
  });
});
