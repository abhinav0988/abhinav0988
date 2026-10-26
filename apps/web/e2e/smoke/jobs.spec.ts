import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { apiJson, seedJobFlow } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';

test.describe('SMOKE-002 Company → Application → Interview', () => {
  test('seeded job flow appears on companies, applications, interviews, dashboard, calendar', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const suffix = Date.now();
    const { company, application, interview } = await seedJobFlow(page.request, suffix);

    await page.goto('/companies');
    await expect(page.getByText(company.name).first()).toBeVisible({ timeout: 15_000 });

    await page.goto('/applications');
    await expect(page.getByText(application.role).first()).toBeVisible();

    await page.goto('/interviews');
    await expect(page.getByText(company.name).first()).toBeVisible();

    await page.goto('/');
    await expect(page.locator('main').getByText('Companies Applied', { exact: true })).toBeVisible();

    await page.goto('/calendar');
    await expect(page.getByRole('heading', { name: /calendar/i })).toBeVisible();

    // cleanup
    await apiJson(page.request, 'DELETE', `/api/interviews/${interview.id}`);
    await apiJson(page.request, 'DELETE', `/api/applications/${application.id}`);
    await apiJson(page.request, 'DELETE', `/api/companies/${company.id}`);
    runtime.assertClean();
  });

  test('UI create company+application', async ({ page }) => {
    await seedAuthedPage(page);
    const name = `UI Co ${Date.now()}`;
    await page.goto('/companies');
    await page.getByRole('button', { name: /add company/i }).first().click();
    await page.getByPlaceholder('e.g. Google').fill(name);
    await page.getByPlaceholder('e.g. Software Engineer').fill('SDE');
    await page.getByRole('button', { name: /^add company$/i }).click();
    await expect(page.getByText(name).first()).toBeVisible({ timeout: 15_000 });
  });
});
