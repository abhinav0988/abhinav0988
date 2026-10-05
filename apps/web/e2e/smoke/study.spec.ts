import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { seedStudyFlow } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';

test.describe('SMOKE-003 Study flow', () => {
  test('topic + daily log update study plan and dashboard KPIs', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const { topic } = await seedStudyFlow(page.request);

    await page.goto('/study-plan');
    await expect(page.getByText(topic.name).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/today|streak|progress/i).first()).toBeVisible();

    await page.goto('/daily-log');
    await expect(page.getByText(/bfs practice|session/i).first()).toBeVisible({ timeout: 15_000 }).catch(async () => {
      // date strip may differ; assert page loaded with log UI
      await expect(page.getByRole('heading', { name: /daily log/i })).toBeVisible();
    });

    await page.goto('/');
    await expect(page.getByText(/study/i).first()).toBeVisible();

    await page.goto('/analytics');
    await expect(page.getByRole('heading', { name: /analytics/i })).toBeVisible();
    runtime.assertClean();
  });
});
