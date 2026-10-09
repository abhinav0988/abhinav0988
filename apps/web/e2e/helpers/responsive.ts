import { type Page, expect } from '@playwright/test';

export const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1280x800', width: 1280, height: 800 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '430x932', width: 430, height: 932 },
  { name: '390x844', width: 390, height: 844 },
  { name: '375x667', width: 375, height: 667 },
] as const;

export const ROUTES = [
  '/',
  '/companies',
  '/applications',
  '/interviews',
  '/salary-intelligence',
  '/study-plan',
  '/daily-log',
  '/targets',
  '/analytics',
  '/calendar',
  '/notes',
  '/resources',
  '/settings',
  '/code-changes',
  '/journal',
  '/weak-points',
  '/communication',
] as const;

export const KEY_ROUTES = ROUTES.map((path) => ({ path }));

/** Assert document/body does not overflow the viewport horizontally. */
export async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    return {
      scrollWidth: Math.max(doc.scrollWidth, body.scrollWidth),
      clientWidth: doc.clientWidth,
    };
  });
  expect(overflow.scrollWidth, `horizontal overflow: scrollWidth=${overflow.scrollWidth} clientWidth=${overflow.clientWidth}`).toBeLessThanOrEqual(
    overflow.clientWidth + 1,
  );
}

export const assertNoPageOverflow = assertNoHorizontalOverflow;

export async function openMobileNavIfNeeded(page: Page) {
  // Desktop: sidebar visible. Tablet/mobile: open drawer via menu control.
  const desktopAside = page.getByTestId('desktop-sidebar');
  if (await desktopAside.isVisible().catch(() => false)) return;

  const menu = page.getByRole('button', { name: /open menu/i }).first();
  await expect(menu).toBeVisible({ timeout: 5_000 });
  await menu.click();
  // Mobile drawer: close control inside drawer (exact name; backdrop uses a different label)
  await expect(page.getByTestId('mobile-sidebar')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByRole('button', { name: 'Close navigation' })).toBeVisible({ timeout: 5_000 });
  await expect(page.getByRole('link', { name: /dashboard/i }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Close navigation' }).click();
  await expect(page.getByTestId('mobile-sidebar')).toHaveCount(0, { timeout: 5_000 });
}
