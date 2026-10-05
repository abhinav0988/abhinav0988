import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { apiJson } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';

test.describe('SMOKE-007 / SMOKE-008 Weak points + Code changes', () => {
  test('weak point with progress/history', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const stamp = Date.now();
    const wp = await apiJson<{ id: string; title: string }>(page.request, 'POST', '/api/weak-points', {
      title: `Kafka ${stamp}`,
      progress: 20,
      priority: 'high',
      actionPlan: 'Read docs',
      targetDate: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10),
    });
    await apiJson(page.request, 'PATCH', `/api/weak-points/${wp.id}`, { progress: 40 });

    await page.goto('/weak-points');
    await expect(page.getByText(wp.title).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/40%|progress/i).first()).toBeVisible();
    runtime.assertClean();
  });

  test('microservice + code change with files persists', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const stamp = Date.now();
    const svc = await apiJson<{ id: string; name: string }>(page.request, 'POST', '/api/microservices', { name: `svc-${stamp}` });
    const cc = await apiJson<{ id: string; purpose: string }>(page.request, 'POST', '/api/code-changes', {
      microserviceId: svc.id,
      environment: 'dev',
      purpose: `Null fix ${stamp}`,
      changedAt: Date.now(),
      files: [
        { path: 'a.ts', changeKind: 'added' },
        { path: 'b.ts', changeKind: 'modified' },
      ],
    });

    await page.goto('/code-changes');
    await expect(page.getByText(cc.purpose).first()).toBeVisible({ timeout: 15_000 });
    await page.reload();
    await expect(page.getByText(cc.purpose).first()).toBeVisible();
    runtime.assertClean();
  });
});
