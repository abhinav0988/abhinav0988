/**
 * Post-deploy production checklist. Run with:
 *   E2E_BASE_URL=https://progressstack.blobforges.workers.dev pnpm --filter web exec playwright test e2e/prod
 *
 * Does not start local servers. Uses disposable signup; cleans up created job entities.
 */
import { test, expect } from '@playwright/test';
import { loginViaUi, logoutViaUi, signupViaApi, uniqueEmail, TEST_PASSWORD } from '../helpers/auth';
import { apiJson, seedJobFlow, seedStudyFlow } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';
import { assertNoPageOverflow } from '../helpers/responsive';

const PROD = process.env.E2E_BASE_URL ?? '';
const isProd = /workers\.dev|progressstack/i.test(PROD);

test.describe('Production smoke checklist', () => {
  test.skip(!isProd, 'Set E2E_BASE_URL to the deployed Worker origin');

  test('login/signup → core CRUD → settings → mobile → logout', async ({ page }) => {
    test.setTimeout(180_000);
    const runtime = trackRuntimeErrors(page);
    const email = uniqueEmail('prod');
    const password = TEST_PASSWORD;

    // signup + dashboard
    await page.goto('/signup');
    await page.getByPlaceholder('Enter your full name').fill('Prod Smoke');
    await page.getByPlaceholder('Enter your email address').fill(email);
    await page.getByPlaceholder('Create a password').fill(password);
    await page.getByPlaceholder('Confirm your password').fill(password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/($|\?)/, { timeout: 30_000 });
    await expect(page.getByRole('heading').first()).toBeVisible();

    // seed company → application → interview + study
    const stamp = Date.now();
    const job = await seedJobFlow(page.request, stamp);
    const study = await seedStudyFlow(page.request, stamp);
    await apiJson(page.request, 'POST', '/api/communication', {
      kind: 'sentence',
      title: `Prod sentence ${stamp}`,
      done: true,
    });
    await apiJson(page.request, 'PATCH', '/api/me/profile', {
      headline: `Prod headline ${stamp}`,
      location: 'Remote',
    });

    await page.goto('/companies');
    await expect(page.getByText(job.company.name).first()).toBeVisible({ timeout: 20_000 });
    await page.goto('/applications');
    await expect(page.getByText(job.application.role).first()).toBeVisible();
    await page.goto('/interviews');
    await expect(page.getByText(job.company.name).first()).toBeVisible();
    await page.goto('/daily-log');
    await expect(page.getByRole('heading', { name: /daily log/i })).toBeVisible();
    await page.goto('/study-plan');
    await expect(page.getByText(study.topic.name).first()).toBeVisible({ timeout: 15_000 });
    await page.goto('/communication');
    await expect(page.getByText(`Prod sentence ${stamp}`).first()).toBeVisible({ timeout: 15_000 });
    await page.goto('/settings?tab=profileInfo');
    await expect(page.locator(`input[value="Prod headline ${stamp}"]`)).toBeVisible({ timeout: 15_000 });

    // mobile 375px quick check
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await assertNoPageOverflow(page);
    await page.getByRole('button', { name: /open menu/i }).click();
    await expect(page.getByRole('button', { name: /close menu/i })).toBeVisible();
    await page.getByRole('button', { name: /close menu/i }).click();
    const notif = page.getByRole('button', { name: /notifications?/i });
    await notif.click();
    const pop = page.locator('[data-radix-popper-content-wrapper]').first();
    if (await pop.isVisible().catch(() => false)) {
      const box = await pop.boundingBox();
      if (box) expect(box.x + box.width).toBeLessThanOrEqual(383);
    }

    // logout / login again
    await page.setViewportSize({ width: 1280, height: 800 });
    await logoutViaUi(page);
    await loginViaUi(page, email, password);
    await expect(page.getByRole('heading').first()).toBeVisible();

    // cleanup
    await apiJson(page.request, 'DELETE', `/api/interviews/${job.interview.id}`);
    await apiJson(page.request, 'DELETE', `/api/applications/${job.application.id}`);
    await apiJson(page.request, 'DELETE', `/api/companies/${job.company.id}`);

    runtime.assertClean();
  });

  test('health + cron trigger endpoint reachable', async ({ request }) => {
    const health = await request.get('/api/health');
    expect(health.ok()).toBeTruthy();
    expect(await health.json()).toMatchObject({ ok: true });

    // Cloudflare local scheduled path is not on production; cron is Worker trigger.
    // Confirm authenticated notifications feed responds (cron writes here).
    await signupViaApi(request, { email: uniqueEmail('cron') });
    const notif = await request.get('/api/notifications');
    expect(notif.ok()).toBeTruthy();
  });
});
