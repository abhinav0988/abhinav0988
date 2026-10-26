import { test, expect } from '@playwright/test';
import { TEST_PASSWORD, loginViaUi, logoutViaUi, signupViaApi, uniqueEmail } from '../helpers/auth';
import { trackRuntimeErrors } from '../helpers/console';

test.describe('SMOKE-001 Authentication', () => {
  test('signup → logout → login → invalid login → forgot-password', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    const email = uniqueEmail('auth');
    const password = TEST_PASSWORD;

    await page.goto('/signup');
    await page.getByPlaceholder('Enter your full name').fill('Auth Tester');
    await page.getByPlaceholder('Enter your email address').fill(email);
    await page.getByPlaceholder('Create a password').fill(password);
    await page.getByPlaceholder('Confirm your password').fill(password);
    await page.getByRole('button', { name: /create account|sign up|get started/i }).click();
    await expect(page).toHaveURL(/\/($|\?)/, { timeout: 20_000 });
    await expect(page.getByRole('heading').first()).toBeVisible();

    await logoutViaUi(page);

    await loginViaUi(page, email, password);
    await expect(page.getByRole('heading').first()).toBeVisible();

    await logoutViaUi(page);
    await page.goto('/login');
    await page.getByPlaceholder('Enter your email address').fill(email);
    await page.getByPlaceholder('Enter your password').fill('WrongPass1!');
    await page.getByRole('button', { name: /^login$/i }).click();
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();

    await page.getByRole('link', { name: /forgot password/i }).click();
    await expect(page).toHaveURL(/\/forgot-password/);
    await expect(page.getByText('Enter your account email and choose a new password')).toBeVisible();
    const newPassword = 'Reset@123';
    await page.getByPlaceholder('Enter your email address').fill(email);
    await page.getByPlaceholder('Create a new password').fill(newPassword);
    await page.getByPlaceholder('Confirm your new password').fill('Mismatch@1');
    await page.getByRole('button', { name: /update password/i }).click();
    await expect(page.getByText('Passwords do not match')).toBeVisible();
    await page.getByPlaceholder('Confirm your new password').fill(newPassword);
    await page.getByRole('button', { name: /update password/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await loginViaUi(page, email, newPassword);
    await expect(page.getByRole('heading').first()).toBeVisible();

    runtime.assertClean();
  });

  test('API signup establishes browser session', async ({ page }) => {
    const account = await signupViaApi(page.request);
    await page.goto('/');
    await expect(page).not.toHaveURL(/\/login/);
    const heading = page.locator('main').getByRole('heading').first();
    await expect(heading).toBeVisible({ timeout: 20_000 });
    await expect(heading).toContainText(account.fullName.split(' ')[0]);
  });
});
