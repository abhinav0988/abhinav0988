import { test, expect } from '@playwright/test';

test('self-care log, edit, library, goals, reminders and reports persist', async ({ page }) => {
  const suffix = Date.now(); const waterTitle = `E2E morning water ${suffix}`; const reminderTitle = `E2E water reminder ${suffix}`;
  await page.goto('/self-care/water');
  await expect(page.getByRole('heading', { name: 'Water Tracking', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add Activity', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill(waterTitle);
  await dialog.getByLabel('Amount (ml)', { exact: true }).fill('500');
  await dialog.getByRole('button', { name: 'Save Log', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('button', { name: /E2E morning water/ }).first()).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: `Edit ${waterTitle}`, exact: true }).click();
  await dialog.getByLabel('Amount (ml)', { exact: true }).fill('750');
  await dialog.getByRole('button', { name: 'Save Log', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole('button', { name: 'Set Goal', exact: true }).first().click();
  await dialog.getByLabel('Daily target (ml)').fill('3000');
  await dialog.getByRole('button', { name: 'Save Goal' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.care-module-stats')).toContainText('3,000 ml');
  await page.getByRole('button', { name: 'Set Reminder', exact: true }).click();
  await dialog.getByLabel('Reminder name').fill(reminderTitle);
  await dialog.getByRole('button', { name: 'Save Reminder' }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole('button', { name: 'Reminders', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: `Enable ${reminderTitle}` })).toBeChecked();
  await page.getByRole('checkbox', { name: `Enable ${reminderTitle}` }).uncheck();
  await expect(page.getByRole('checkbox', { name: `Enable ${reminderTitle}` })).toBeEnabled();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: `Enable ${reminderTitle}` })).not.toBeChecked();
  await page.goto('/self-care/reading?view=library');
  await page.getByRole('button', { name: 'Add Book', exact: true }).first().click();
  await dialog.getByLabel('Name', { exact: true }).fill('E2E reading book');
  await dialog.getByLabel('Total pages', { exact: true }).fill('300');
  await dialog.getByLabel('Repeat as a planned activity').selectOption('daily');
  await dialog.getByRole('button', { name: 'Save Book', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('button', { name: /E2E reading book/ }).first()).toBeVisible();
  await page.goto('/self-care/reading');
  await expect(page.getByRole('button', { name: /E2E reading book/ }).first()).toBeVisible();
  await page.goto('/self-care/reports');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/^progressstack-overview-.*\.csv$/);
});

test('self-care dashboards fit desktop and phone viewports', async ({ page }) => {
  test.setTimeout(240000);
  for (const width of [360, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 960 });
    for (const module of ['', '/food', '/fitness', '/appointments', '/habits', '/health', '/medicine', '/water', '/reading', '/skincare', '/sleep', '/study', '/reports']) {
      await page.goto(`/self-care${module}`);
      if (module === '/study') await expect(page).toHaveURL(/\/study-plan/);
      else await expect(page.locator('.care-stats, .health-kpis, .appointment-kpis, .habits-kpis, .report-kpis')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    }
    await page.goto('/self-care');
    await expect(page.locator('.care-stats, .health-kpis, .appointment-kpis, .habits-kpis, .report-kpis')).toBeVisible();
    await page.screenshot({ path: `/tmp/progressstack-self-care-${width}.png`, fullPage: true });
  }
});
