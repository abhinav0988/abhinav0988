import { test, expect } from '@playwright/test';
import { loginViaUi, seedAuthedPage, TEST_PASSWORD } from '../helpers/auth';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync } from 'node:fs';

async function ensureAuthed(page: import('@playwright/test').Page) {
  await seedAuthedPage(page);
  if (page.url().includes('/login')) {
    const accountPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../.auth/account.json');
    if (existsSync(accountPath)) {
      const account = JSON.parse(readFileSync(accountPath, 'utf8')) as { email: string; password?: string };
      await loginViaUi(page, account.email, account.password ?? TEST_PASSWORD);
    }
  }
  await expect(page).not.toHaveURL(/\/login/);
}

test.describe('ERR-E2E Error / Offline / Retry / 404', () => {
  test('ERR-E2E-001 API 500 shows QueryError with retry', async ({ page }) => {
    await ensureAuthed(page);
    await page.route('**/api/companies?**', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Internal Server Error' }),
        });
      }
      return route.continue();
    });
    // Also match without query
    await page.route('**/api/companies', (route) => {
      if (route.request().method() === 'GET' && !route.request().url().includes('?')) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Internal Server Error' }),
        });
      }
      return route.continue();
    });

    await page.goto('/companies');
    await expect(page.getByRole('button', { name: /^retry$/i }).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/something went wrong|server error|failed|try again/i).first()).toBeVisible();
  });

  test('ERR-E2E-002 OfflineBanner appears offline and recovers online', async ({ page, context }) => {
    await ensureAuthed(page);
    await page.goto('/companies');
    await expect(page.getByRole('heading', { name: 'Companies', exact: true })).toBeVisible({ timeout: 15_000 });

    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.getByRole('status').filter({ hasText: /offline/i })).toBeVisible({ timeout: 10_000 });

    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByRole('status').filter({ hasText: /offline/i })).toHaveCount(0, { timeout: 10_000 });
    await expect(page.getByRole('heading', { name: 'Companies', exact: true })).toBeVisible();
  });

  test('ERR-E2E-003 Retry recovers after first failure', async ({ page }) => {
    await ensureAuthed(page);
    let fail = true;
    await page.route(/\/api\/companies(\?|$)/, async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      if (fail) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'boom' }),
        });
      }
      return route.continue();
    });

    await page.goto('/companies');
    await expect(page.getByRole('button', { name: /^retry$/i }).first()).toBeVisible({ timeout: 15_000 });
    fail = false;
    await page.getByRole('button', { name: /^retry$/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Companies', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^retry$/i })).toHaveCount(0, { timeout: 15_000 });
  });

  test('ERR-E2E-004 Invalid entity id shows clean not-found', async ({ page }) => {
    await ensureAuthed(page);
    await page.goto('/companies?id=00000000-0000-4000-8000-000000000099');
    await expect(page.getByRole('heading', { name: 'Companies', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/TypeError|Unhandled|stack trace/i)).toHaveCount(0);
  });
});
