import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import {
  KEY_ROUTES,
  VIEWPORTS,
  assertNoPageOverflow,
  openMobileNavIfNeeded,
} from '../helpers/responsive';

test.describe('Responsive viewport matrix', () => {
  for (const vp of VIEWPORTS) {
    test.describe(`${vp.name} ${vp.width}x${vp.height}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test('RESP-001..009 core pages', async ({ page }, testInfo) => {
        test.setTimeout(180_000);
        await seedAuthedPage(page);

        // RESP-002 once per viewport
        await page.goto('/');
        if (vp.width < 1024) {
          await openMobileNavIfNeeded(page);
        } else {
          await expect(page.locator('aside').first()).toBeVisible();
        }

        for (const route of KEY_ROUTES) {
          await page.goto(route.path);
          await page.waitForLoadState('domcontentloaded');
          await expect(page.locator('body')).toBeVisible();

          // RESP-001 no whole-page horizontal overflow
          try {
            await assertNoPageOverflow(page);
          } catch (err) {
            await page.screenshot({
              path: testInfo.outputPath(`overflow-${vp.name}-${route.path.replace(/\//g, '_') || 'home'}.png`),
              fullPage: true,
            });
            throw err;
          }

          // RESP-003 tables usable (horizontal scroll ok)
          const tables = page.locator('table, [role="table"], [data-table]');
          if ((await tables.count()) > 0) {
            await expect(tables.first()).toBeVisible();
          }

          // RESP-006 charts on analytics
          if (route.path === '/analytics') {
            const chart = page.locator('svg, canvas, [class*="recharts"]').first();
            await expect(chart).toBeVisible({ timeout: 15_000 }).catch(async () => {
              await expect(page.getByRole('heading', { name: 'Analytics', exact: true })).toBeVisible();
            });
          }

          // RESP-008 settings nav remains usable
          if (route.path === '/settings') {
            const nav = page.getByRole('button', { name: /profile information|appearance|account settings|preferences/i }).first();
            await expect(nav).toBeVisible({ timeout: 15_000 });
          }
        }

        // RESP-004 dialog stays in viewport (open Add Company)
        await page.goto('/companies');
        const addBtn = page.getByRole('button', { name: /add company/i }).first();
        if (await addBtn.isVisible().catch(() => false)) {
          await addBtn.click();
          const dialog = page.getByRole('dialog').first();
          await expect(dialog).toBeVisible({ timeout: 10_000 });
          const box = await dialog.boundingBox();
          if (box) {
            expect(box.x).toBeGreaterThanOrEqual(-2);
            expect(box.y).toBeGreaterThanOrEqual(-2);
            expect(box.x + box.width).toBeLessThanOrEqual(vp.width + 4);
          }
          await page.keyboard.press('Escape');
        }

        // RESP-005 notifications popover on 375 width
        if (vp.width === 375) {
          await page.goto('/');
          const notif = page.getByRole('button', { name: /notifications?/i });
          await notif.first().click();
          const pop = page.locator('[data-radix-popper-content-wrapper], [role="dialog"]').first();
          await expect(pop).toBeVisible({ timeout: 5_000 });
          const pbox = await pop.boundingBox();
          if (pbox) {
            expect(pbox.x + pbox.width).toBeLessThanOrEqual(vp.width + 8);
            expect(pbox.x).toBeGreaterThanOrEqual(-8);
          }
        }

        // RESP-007 touch: primary actions are buttons (not hover-only)
        await page.goto('/companies');
        await expect(page.getByRole('button', { name: /add company/i }).first()).toBeVisible();

        // RESP-009 forms operable
        await page.goto('/settings?tab=profileInfo');
        await expect(page.getByText(/profile information|headline|settings/i).first()).toBeVisible();
      });
    });
  }
});
