import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { apiJson } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';

const istDate = (offsetDays = 0) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(Date.now() + offsetDays * 86_400_000),
  );

test.describe('SMOKE-010 My Schedule', () => {
  test('sidebar route, timeline actions, missed recovery and routines', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const stamp = Date.now();
    const todayTitle = `[DSA] Today block ${stamp}`;
    const missedTitle = `[Study] Missed block ${stamp}`;
    await apiJson(page.request, 'POST', '/api/tasks', { title: todayTitle, dueDate: istDate(), dueTime: '23:30', durationMin: 25, status: 'pending' });
    await apiJson(page.request, 'POST', '/api/tasks', { title: missedTitle, category: 'study', dueDate: istDate(-1), dueTime: '21:00', durationMin: 60, status: 'pending' });

    await page.goto('/');
    if ((page.viewportSize()?.width ?? 1280) < 1024) await page.getByRole('button', { name: 'Open menu', exact: true }).click();
    await page.getByRole('link', { name: 'My Schedule', exact: true }).filter({ visible: true }).first().click();
    await expect(page).toHaveURL(/\/schedule/);
    await expect(page.getByRole('heading', { name: 'My Schedule' })).toBeVisible();
    await expect(page.getByText('Study hours completed')).toBeVisible();

    const row = page.locator('li', { hasText: todayTitle }).first();
    await expect(row).toBeVisible({ timeout: 15_000 });
    await row.getByRole('button', { name: /^start$/i }).click();
    await expect(row.getByText('In Progress')).toBeVisible();
    await row.getByRole('button', { name: /^complete$/i }).click();
    await expect(row.getByText('Completed')).toBeVisible();

    await page.getByRole('tab', { name: /missed & overdue/i }).click();
    const missed = page.locator('li', { hasText: missedTitle }).first();
    await expect(missed).toBeVisible();
    await expect(missed.getByText(/previous misses/i)).toBeVisible();
    await missed.getByRole('button', { name: /skip with reason/i }).click();
    await page.getByPlaceholder('e.g. Office ran late').fill('E2E skip');
    await page.getByRole('button', { name: /^skip task$/i }).click();
    await expect(page.locator('li', { hasText: missedTitle })).toHaveCount(0);

    await page.getByRole('tab', { name: /routines/i }).click();
    await expect(page.getByText('Routine templates')).toBeVisible();
    const before = await apiJson<{ autoRecover: boolean }>(page.request, 'GET', '/api/schedule/settings');
    await page.getByRole('switch').first().click();
    await page.getByRole('button', { name: /save routine/i }).click();
    await expect(page.getByText('Routine saved')).toBeVisible();
    const after = await apiJson<{ autoRecover: boolean }>(page.request, 'GET', '/api/schedule/settings');
    expect(after.autoRecover).toBe(!before.autoRecover);

    await page.getByRole('tab', { name: /calendar/i }).click();
    await page.getByRole('tab', { name: 'Month', exact: true }).click();
    await expect(page.getByRole('button', { name: /tasks, \d+ done/ }).first()).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/tab=calendar/);
    runtime.assertClean();
  });
});
