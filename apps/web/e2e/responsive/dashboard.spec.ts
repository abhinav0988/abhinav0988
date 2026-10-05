import { test, expect, type Page } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { assertNoHorizontalOverflow } from '../helpers/responsive';

const MOBILE_VIEWPORTS = [
  { name: '320x700', width: 320, height: 700 },
  { name: '355x879', width: 355, height: 879 },
  { name: '360x800', width: 360, height: 800 },
  { name: '375x667', width: 375, height: 667 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
] as const;

async function openDashboard(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('main-dashboard')).toBeVisible({ timeout: 20_000 });
}

async function assertTopbar(page: Page) {
  await expect(page.getByRole('button', { name: /open menu/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /^search$/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /notifications/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /account menu/i })).toBeVisible();
}

async function assertKpiLabelsReadable(page: Page) {
  for (const label of ['Companies Applied', 'Offers / Selected', 'Study Goal (Today)', 'Total Study Time']) {
    const el = page.getByText(label, { exact: true });
    await expect(el).toBeVisible();
    const box = await el.boundingBox();
    expect(box, label).toBeTruthy();
    // Label should have meaningful rendered height (not collapsed/clipped to a sliver)
    expect(box!.height, `${label} height`).toBeGreaterThan(10);
    expect(box!.width, `${label} width`).toBeGreaterThan(40);
  }
}

async function assertCardsFit(page: Page, viewportWidth: number) {
  const cards = page.locator('[data-testid="main-dashboard"] .card-surface');
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const box = await cards.nth(i).boundingBox();
    if (!box) continue;
    expect(box.width, `card ${i}`).toBeLessThanOrEqual(viewportWidth + 1);
    expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth + 2);
  }
}

test.describe('Main Dashboard mobile responsiveness', () => {
  for (const vp of MOBILE_VIEWPORTS.filter((v) => v.width === 320 || v.width === 355)) {
    test.describe(`${vp.name} detailed`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test(`RESP-DASH topbar KPIs schedule (${vp.name})`, async ({ page }) => {
        await seedAuthedPage(page);
        await openDashboard(page);

        await assertTopbar(page);

        const greeting = page.getByRole('heading', { level: 1 });
        await expect(greeting).toBeVisible();
        const gBox = await greeting.boundingBox();
        expect(gBox).toBeTruthy();
        expect(gBox!.x + gBox!.width).toBeLessThanOrEqual(vp.width + 2);

        await assertKpiLabelsReadable(page);
        await assertCardsFit(page, vp.width);
        await assertNoHorizontalOverflow(page);

        await expect(page.getByRole('heading', { name: /today'?s schedule & tasks/i })).toBeVisible();
        await expect(page.getByRole('link', { name: /view all/i }).first()).toBeVisible();
        const addTask = page.getByRole('button', { name: /add task/i });
        await expect(addTask).toBeVisible();
        const addBox = await addTask.boundingBox();
        expect(addBox).toBeTruthy();
        expect(addBox!.height).toBeGreaterThanOrEqual(40);

        await addTask.click();
        await expect(page).toHaveURL(/tasks/, { timeout: 10_000 });
      });
    });
  }

  for (const vp of MOBILE_VIEWPORTS.filter((v) => v.width !== 320 && v.width !== 355)) {
    test.describe(`${vp.name}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test(`dashboard fits ${vp.name}`, async ({ page }) => {
        await seedAuthedPage(page);
        await openDashboard(page);
        await assertTopbar(page);
        await assertKpiLabelsReadable(page);
        await assertCardsFit(page, vp.width);
        await assertNoHorizontalOverflow(page);
        await expect(page.getByRole('button', { name: /add task/i })).toBeVisible();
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

        test('desktop dashboard layout intact', async ({ page }) => {
          await seedAuthedPage(page);
          await openDashboard(page);
          await expect(page.getByTestId('desktop-sidebar')).toBeVisible();
          await expect(page.getByRole('button', { name: /open menu/i })).toHaveCount(0);
          await expect(page.getByText('Companies Applied', { exact: true })).toBeVisible();
          await expect(page.getByRole('heading', { name: /today'?s schedule & tasks/i })).toBeVisible();
          // Actions stay on the same band as the title on desktop widths
          const title = page.getByRole('heading', { name: /today'?s schedule & tasks/i });
          const addTask = page.getByRole('button', { name: /add task/i });
          const t = await title.boundingBox();
          const a = await addTask.boundingBox();
          expect(t && a).toBeTruthy();
          expect(Math.abs(t!.y - a!.y)).toBeLessThan(40);
          await assertNoHorizontalOverflow(page);
        });
      });
    }
  });
});
