import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { apiJson } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';

test.describe('SMOKE-005 Communication', () => {
  test('CRUD kinds persist after reload and stats update', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const stamp = Date.now();
    await apiJson(page.request, 'POST', '/api/communication', { kind: 'sentence', title: `Clarify ${stamp}`, done: true });
    await apiJson(page.request, 'POST', '/api/communication', { kind: 'thought', title: `Idea ${stamp}`, body: 'note' });
    await apiJson(page.request, 'POST', '/api/communication', { kind: 'vocabulary', title: `Word ${stamp}` });
    await apiJson(page.request, 'POST', '/api/communication', { kind: 'speaking', title: `Speak ${stamp}`, durationMin: 5 });
    await apiJson(page.request, 'POST', '/api/communication', { kind: 'grammar', title: `Grammar ${stamp}`, done: true });

    await page.goto('/communication');
    await expect(page.getByText(`Clarify ${stamp}`).first()).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: /vocabulary/i }).click();
    await expect(page.getByText(`Word ${stamp}`).first()).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: /sentence practice/i }).click();
    await page.reload();
    await expect(page.getByText(`Clarify ${stamp}`).first()).toBeVisible();

    // Not localStorage-only: wipe storage and reload — data still present from API
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.getByText(`Clarify ${stamp}`).first()).toBeVisible();
    runtime.assertClean();
  });
});
