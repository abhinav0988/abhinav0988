import { type APIRequestContext, type Page, expect } from '@playwright/test';
import { clearAuthRateLimits } from './rateLimit';

export const TEST_PASSWORD = 'Secret1!';

export function uniqueEmail(prefix = 'e2e') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;
}

/** Creates a disposable user via API; uses page.request so the session cookie sticks to the browser. */
export async function signupViaApi(request: APIRequestContext, opts?: { email?: string; fullName?: string; password?: string }) {
  clearAuthRateLimits();
  const email = opts?.email ?? uniqueEmail();
  const password = opts?.password ?? TEST_PASSWORD;
  const fullName = opts?.fullName ?? 'E2E User';
  const res = await request.post('/api/auth/signup', {
    data: { fullName, email, password },
    headers: { 'Content-Type': 'application/json' },
  });
  expect(res.ok(), `signup failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  return { email, password, fullName };
}

export async function loginViaUi(page: Page, email: string, password = TEST_PASSWORD) {
  await page.goto('/login');
  await page.getByPlaceholder('Enter your email address').fill(email);
  await page.getByPlaceholder('Enter your password').fill(password);
  await page.getByRole('button', { name: /^login$/i }).click();
  await expect(page).toHaveURL(/\/($|\?)/, { timeout: 20_000 });
}

export async function logoutViaUi(page: Page) {
  // Open user menu from topbar avatar/name control
  const trigger = page.locator('header').getByRole('button').filter({ hasText: /e2e|user/i }).first();
  if (await trigger.count()) await trigger.click();
  else await page.locator('header button').last().click();
  await page.getByText('Log out', { exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
}

/**
 * Ensures the page is authenticated.
 * Prefer Playwright storageState (setup project). Falls back to a fresh API signup.
 */
export async function seedAuthedPage(page: Page) {
  await page.goto('/');
  if (!page.url().includes('/login')) {
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 25_000 });
    return null;
  }
  const account = await signupViaApi(page.request);
  await page.goto('/');
  await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 25_000 });
  if (page.url().includes('/login')) {
    await loginViaUi(page, account.email, account.password);
  }
  return account;
}
