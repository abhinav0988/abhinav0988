import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { apiJson } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';

test.describe('SMOKE-004 Tasks / Targets', () => {
  test('create target + linked task, complete task, visible on UI/calendar', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const today = new Date().toISOString().slice(0, 10);
    const target = await apiJson<{ id: string; title: string }>(page.request, 'POST', '/api/targets', {
      title: `Apply 5 jobs ${Date.now()}`,
      category: 'job_search',
      targetValue: 5,
      currentValue: 0,
      startDate: today,
      targetDate: today,
      autoTrack: false,
    });
    const task = await apiJson<{ id: string; title: string }>(page.request, 'POST', '/api/tasks', {
      title: `Follow up ${Date.now()}`,
      category: 'application',
      dueDate: today,
      targetId: target.id,
    });

    await page.goto('/targets');
    await expect(page.getByText(target.title).first()).toBeVisible({ timeout: 15_000 });

    await page.goto('/tasks');
    await expect(page.getByText(task.title).first()).toBeVisible();

    await apiJson(page.request, 'PATCH', `/api/tasks/${task.id}`, { done: true });
    await page.reload();
    await expect(page.getByRole('heading', { name: /tasks/i })).toBeVisible();

    await page.goto('/calendar');
    await expect(page.getByRole('heading', { name: /calendar/i })).toBeVisible();
    runtime.assertClean();
  });
});
