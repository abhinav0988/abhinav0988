import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { apiJson } from '../helpers/api';
import { assertNoHorizontalOverflow } from '../helpers/responsive';

test.describe('SMOKE mockup fidelity forms', () => {
  test('Add Code Change dialog opens and API-backed expanded create shows in list', async ({ page }) => {
    await seedAuthedPage(page);
    const stamp = Date.now();
    const svc = await apiJson<{ id: string }>(page.request, 'POST', '/api/microservices', { name: `ms-${stamp}` });
    await page.goto('/code-changes?new=1');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: /add code change/i })).toBeVisible();
    await expect(dialog.getByText(/sprint/i).first()).toBeVisible();
    await expect(dialog.getByText(/commit message/i).first()).toBeVisible();
    await expect(dialog.getByText(/additional notes/i).first()).toBeVisible();
    await page.keyboard.press('Escape');

    await apiJson(page.request, 'POST', '/api/code-changes', {
      microserviceId: svc.id,
      environment: 'prod',
      title: `Title ${stamp}`,
      purpose: 'Purpose for e2e expanded code change.',
      sprint: 'Sprint 23',
      commitMessage: 'fix: timer',
      additionalNotes: 'watch prod',
      changedAt: Date.now(),
      files: [{ path: 'src/timer.ts', changeKind: 'modified', additions: 4, deletions: 1, note: 'idle' }],
      tags: ['e2e'],
    });
    await page.goto('/code-changes');
    await expect(page.getByText(`Title ${stamp}`).first()).toBeVisible({ timeout: 15_000 });
    await assertNoHorizontalOverflow(page);
  });

  test('Add Journal dialog with reflection field', async ({ page }) => {
    await seedAuthedPage(page);
    const stamp = Date.now();
    await page.goto('/journal?new=1');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText(/journal/i).first()).toBeVisible();
    await expect(dialog.getByText(/reflection|summary/i).first()).toBeVisible();
    await dialog.locator('input').first().fill(`Journal ${stamp}`);
    const areas = dialog.locator('textarea');
    await areas.first().fill('Main journal notes for e2e.');
    if ((await areas.count()) > 1) await areas.nth(1).fill('Reflection summary.');
    await dialog.getByRole('button', { name: /save journal|save entry|save/i }).click();
    await expect(page.getByText(`Journal ${stamp}`).first()).toBeVisible({ timeout: 15_000 });
  });

  test('Communication dialog tabs expose kind-specific fields', async ({ page }) => {
    await seedAuthedPage(page);
    const stamp = Date.now();
    await page.goto('/communication?new=1');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('tab', { name: /sentence/i })).toBeVisible();
    await dialog.getByRole('tab', { name: /vocabulary/i }).click();
    await expect(dialog.getByText(/word|meaning|synonym/i).first()).toBeVisible();
    await dialog.getByRole('tab', { name: /speaking/i }).click();
    await expect(dialog.getByText(/audio|duration|fluency|upload/i).first()).toBeVisible();
    await page.keyboard.press('Escape');

    await apiJson(page.request, 'POST', '/api/communication', {
      kind: 'sentence',
      title: `Sentence ${stamp}`,
      originalSentence: 'Can you help?',
      improvedSentence: 'Would you mind helping?',
      difficulty: 'medium',
    });
    await page.goto('/communication');
    await expect(page.getByText(`Sentence ${stamp}`).first()).toBeVisible({ timeout: 15_000 });
  });

  test('Weak Point stepper dialog and expanded API create', async ({ page }) => {
    await seedAuthedPage(page);
    const stamp = Date.now();
    await page.goto('/weak-points?new=1');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText(/add weak point/i).first()).toBeVisible();
    await expect(dialog.getByRole('button', { name: /1\.\s*details|details/i }).first()).toBeVisible();
    await dialog.getByRole('button', { name: /next/i }).click();
    await expect(dialog.getByText(/goal|plan|success/i).first()).toBeVisible();
    await page.keyboard.press('Escape');

    await apiJson(page.request, 'POST', '/api/weak-points', {
      title: `Weak ${stamp}`,
      category: 'system_design',
      currentLevel: 'beginner',
      targetLevel: 'advanced',
      priority: 'high',
      status: 'in_progress',
      actions: [{ title: 'Practice', completed: false }],
      milestones: [{ title: '25%', targetPercent: 25 }],
    });
    await page.goto('/weak-points');
    await expect(page.getByText(`Weak ${stamp}`).first()).toBeVisible({ timeout: 15_000 });
  });

  test('Dev Dashboard shows empty CTAs and populated aggregates', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await seedAuthedPage(page);
    await page.goto('/dev');
    await expect(page.getByTestId('dev-dashboard')).toBeVisible();
    await expect(page.getByRole('link', { name: /^log code change$/i }).first()).toBeVisible();
    await expect(page.getByText(/today at a glance/i)).toBeVisible();
    await assertNoHorizontalOverflow(page);

    const stamp = Date.now();
    const svc = await apiJson<{ id: string }>(page.request, 'POST', '/api/microservices', { name: `dash-${stamp}` });
    await apiJson(page.request, 'POST', '/api/code-changes', {
      microserviceId: svc.id,
      environment: 'dev',
      title: `Dash ${stamp}`,
      purpose: 'Populate',
      changedAt: Date.now(),
      files: [{ path: 'a.ts', changeKind: 'added', additions: 2 }],
    });
    await page.reload();
    await expect(page.getByText(`Dash ${stamp}`).first()).toBeVisible({ timeout: 15_000 });
  });
});
