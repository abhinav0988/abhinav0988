import { test as setup, expect } from '@playwright/test';
import { clearAuthRateLimits } from './helpers/rateLimit';
import { signupViaApi, TEST_PASSWORD } from './helpers/auth';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const e2eDir = path.dirname(fileURLToPath(import.meta.url));
const authFile = path.join(e2eDir, '.auth/user.json');

setup('authenticate', async ({ page }) => {
  clearAuthRateLimits();
  fs.mkdirSync(path.dirname(authFile), { recursive: true });
  const account = await signupViaApi(page.request, {
    email: `e2e-shared-${Date.now()}@example.test`,
    fullName: 'E2E Shared',
    password: TEST_PASSWORD,
  });
  await page.goto('/');
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 25_000 });
  await page.context().storageState({ path: authFile });
  fs.writeFileSync(path.join(e2eDir, '.auth/account.json'), JSON.stringify(account));
});
