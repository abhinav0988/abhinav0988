import { test, expect, type Page } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { assertNoHorizontalOverflow } from '../helpers/responsive';

const MOBILE_VIEWPORTS = [
  { name: '320x879', width: 320, height: 879 },
  { name: '375x667', width: 375, height: 667 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
] as const;

async function openMobileDrawer(page: Page) {
  const menu = page.getByRole('button', { name: /open menu/i }).first();
  await expect(menu).toBeVisible({ timeout: 5_000 });
  await menu.click();
  const drawer = page.getByTestId('mobile-sidebar');
  await expect(drawer).toBeVisible({ timeout: 5_000 });
  return drawer;
}

async function assertDrawerGeometry(page: Page, viewportWidth: number) {
  const drawer = page.getByTestId('mobile-sidebar');
  await expect(drawer).toBeVisible();
  const box = await drawer.boundingBox();
  expect(box, 'drawer bounding box').toBeTruthy();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewportWidth + 1);
  expect(box!.width).toBeLessThanOrEqual(viewportWidth * 0.85);
  expect(box!.width).toBeLessThanOrEqual(280 + 1);
  return box!;
}

test.describe('Mobile sidebar overlay drawer', () => {
  test.describe('320x879 full flow', () => {
    test.use({ viewport: { width: 320, height: 879 } });

    test('RESP-MOBILE-SIDEBAR overlay width, overflow, backdrop, close', async ({ page }) => {
      await seedAuthedPage(page);
      await page.goto('/');

      const drawer = await openMobileDrawer(page);
      const box = await assertDrawerGeometry(page, 320);

      // Expected ~min(84vw, 280) ≈ 268.8 on 320px
      expect(box.width).toBeGreaterThan(200);
      expect(box.width).toBeLessThanOrEqual(Math.ceil(320 * 0.85));

      await expect(page.getByRole('button', { name: 'Close navigation' })).toBeVisible();
      await expect(page.getByRole('link', { name: /dashboard/i }).first()).toBeVisible();
      await expect(page.getByRole('button', { name: /dev journal/i })).toBeVisible();
      // Profile card link to settings inside drawer
      await expect(drawer.locator('a[href="/settings"]').last()).toBeVisible();

      await assertNoHorizontalOverflow(page);
      const scrollOk = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
      expect(scrollOk).toBeTruthy();

      // Backdrop closes drawer
      await page.getByTestId('mobile-sidebar-backdrop').click({ position: { x: 300, y: 200 } });
      await expect(page.getByTestId('mobile-sidebar')).toHaveCount(0, { timeout: 5_000 });

      // Reopen and close via close button
      await openMobileDrawer(page);
      await page.getByRole('button', { name: 'Close navigation' }).click();
      await expect(page.getByTestId('mobile-sidebar')).toHaveCount(0, { timeout: 5_000 });

      // Escape closes
      await openMobileDrawer(page);
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('mobile-sidebar')).toHaveCount(0, { timeout: 5_000 });
    });
  });

  for (const vp of MOBILE_VIEWPORTS.filter((v) => v.width !== 320)) {
    test.describe(`${vp.name} basic checks`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test(`drawer fits viewport (${vp.name})`, async ({ page }) => {
        await seedAuthedPage(page);
        await page.goto('/');
        await openMobileDrawer(page);
        await assertDrawerGeometry(page, vp.width);
        await expect(page.getByRole('button', { name: 'Close navigation' })).toBeVisible();
        await expect(page.getByRole('button', { name: /dev journal/i })).toBeVisible();
        await assertNoHorizontalOverflow(page);
        await page.getByTestId('mobile-sidebar-backdrop').click({ position: { x: vp.width - 10, y: 100 } });
        await expect(page.getByTestId('mobile-sidebar')).toHaveCount(0, { timeout: 5_000 });
      });
    });
  }

  test.describe('desktop unchanged', () => {
    for (const vp of [
      { name: '1024x768', width: 1024, height: 768 },
      { name: '1366x768', width: 1366, height: 768 },
      { name: '1440x900', width: 1440, height: 900 },
    ]) {
      test.describe(vp.name, () => {
        test.use({ viewport: { width: vp.width, height: vp.height } });

        test('desktop sidebar visible, no mobile drawer/backdrop', async ({ page }) => {
          await seedAuthedPage(page);
          await page.goto('/');
          await expect(page.getByTestId('desktop-sidebar')).toBeVisible();
          await expect(page.getByRole('button', { name: /open menu/i })).toHaveCount(0);
          await expect(page.getByTestId('mobile-sidebar')).toHaveCount(0);
          await expect(page.getByTestId('mobile-sidebar-backdrop')).toHaveCount(0);
        });
      });
    }
  });
});
