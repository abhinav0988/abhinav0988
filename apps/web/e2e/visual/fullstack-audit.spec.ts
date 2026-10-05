import { test, expect } from '@playwright/test';
import path from 'node:path';
import { seedAuthedPage } from '../helpers/auth';
import { assertNoPageOverflow } from '../helpers/responsive';

const ROOT = path.join(process.cwd(), '../../test-results/fullstack-audit');

const PAGES = [
  { name: 'dashboard', path: '/' },
  { name: 'notes', path: '/notes' },
  { name: 'resources', path: '/resources' },
  { name: 'targets', path: '/targets' },
  { name: 'tasks', path: '/tasks' },
  { name: 'dev-dashboard', path: '/dev' },
  { name: 'code-changes', path: '/code-changes' },
  { name: 'journal', path: '/journal' },
  { name: 'weak-points', path: '/weak-points' },
  { name: 'communication', path: '/communication' },
] as const;

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '390x844', width: 390, height: 844 },
] as const;

test.describe('Visual regression — key pages', () => {
  for (const vp of VIEWPORTS) {
    test.describe(`${vp.name}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test('capture + no overflow', async ({ page }) => {
        test.setTimeout(180_000);
        await seedAuthedPage(page);

        for (const route of PAGES) {
          await page.goto(route.path);
          await page.waitForLoadState('domcontentloaded');
          await expect(page.locator('body')).toBeVisible();
          await assertNoPageOverflow(page);

          const shot = path.join(ROOT, 'after', route.name, `${vp.name}.png`);
          await page.screenshot({
            path: shot,
            fullPage: true,
            animations: 'disabled',
          });
        }

        // Tasks add drawer — status field present
        await page.goto('/tasks?new=1');
        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible({ timeout: 10_000 });
        await expect(dialog.getByText(/^Status/)).toBeVisible();
        await expect(dialog.locator('select').nth(2)).toBeVisible();
        await page.screenshot({
          path: path.join(ROOT, 'after', 'tasks', `${vp.name}-add-task.png`),
          animations: 'disabled',
        });
        await page.keyboard.press('Escape');
      });
    });
  }
});
