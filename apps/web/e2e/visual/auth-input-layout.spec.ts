import { test, expect } from '@playwright/test';

/**
 * WEB-001 — Auth fields must not stack an in-control label with the placeholder
 * (crowded floating-label look). Labels stay outside the bordered control.
 */
test.describe('WEB-001 AuthInput layout', () => {
  // Must run logged-out; default chromium project injects storageState.
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const path of ['/login', '/signup', '/forgot-password'] as const) {
    test(`${path} uses external labels with associated controls`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: 'ProgressStack' })).toBeVisible();

      const emailLabel = page.locator('label[for="auth-email-address"]');
      await expect(emailLabel).toBeVisible();
      await expect(emailLabel).toHaveText(/email/i);

      // Label must not wrap the input (no nested crowding).
      await expect(emailLabel.locator('input')).toHaveCount(0);

      const email = page.locator('#auth-email-address');
      await expect(email).toBeVisible();
      const box = await email.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(40);

      await email.focus();
      await expect(email).toBeFocused();
    });
  }
});
