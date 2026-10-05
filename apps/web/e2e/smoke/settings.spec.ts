import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { apiJson } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';

test.describe('SMOKE-006 Profile / Settings', () => {
  test('profile fields and appearance prefs persist across reload', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const stamp = Date.now();

    await apiJson(page.request, 'PATCH', '/api/me/profile', {
      headline: `Headline ${stamp}`,
      location: 'Remote',
      currentRole: 'SDE',
      targetRole: 'Staff',
      careerGoal: 'Systems',
      bio: `Bio ${stamp}`,
    });
    await apiJson(page.request, 'PATCH', '/api/me/preferences', {
      theme: 'dark',
      primaryColor: 'teal',
      density: 'compact',
      fontSize: 'large',
      sidebarStyle: 'collapsed',
      reduceMotion: true,
      highContrast: true,
    });

    await page.goto('/settings?tab=profileInfo');
    await expect(page.locator(`input[value="Headline ${stamp}"]`)).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('input[value="Remote"]')).toBeVisible();
    await expect(page.locator('input[value="SDE"]')).toBeVisible();
    await expect(page.locator('input[value="Staff"]')).toBeVisible();
    await expect(page.locator('input[value="Systems"]')).toBeVisible();

    await page.reload();
    await expect(page.locator(`input[value="Headline ${stamp}"]`)).toBeVisible();

    await page.goto('/settings?tab=appearance');
    await expect(page.getByText(/appearance|theme|density|contrast/i).first()).toBeVisible();

    const attrs = await page.evaluate(() => ({
      density: document.documentElement.dataset.density,
      motion: document.documentElement.dataset.motion,
      contrast: document.documentElement.dataset.contrast,
      dark: document.documentElement.classList.contains('dark'),
    }));
    expect(attrs.density).toBe('compact');
    expect(attrs.motion).toBe('reduce');
    expect(attrs.contrast).toBe('high');
    expect(attrs.dark).toBeTruthy();

    runtime.assertClean();
  });
});
