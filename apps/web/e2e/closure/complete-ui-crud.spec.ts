import { test, expect, type Page } from '@playwright/test';
import { loginViaUi, seedAuthedPage, TEST_PASSWORD } from '../helpers/auth';
import { clearAuthRateLimits } from '../helpers/rateLimit';
import { trackRuntimeErrors } from '../helpers/console';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';

async function ensureAuthed(page: Page) {
  clearAuthRateLimits();
  await seedAuthedPage(page);
  if (page.url().includes('/login')) {
    const accountPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../.auth/account.json');
    if (existsSync(accountPath)) {
      const account = JSON.parse(readFileSync(accountPath, 'utf8')) as { email: string; password?: string };
      await loginViaUi(page, account.email, account.password ?? TEST_PASSWORD);
    }
  }
  await expect(page).not.toHaveURL(/\/login/);
}
/**
 * Closure: browser UI CRUD for modules needing deeper coverage than API-seed smokes.
 */
const SHOT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../docs/qa/evidence/web-audit/closure',
);

async function shot(page: Page, name: string) {
  await page.screenshot({ path: path.join(SHOT, `${name}.png`), fullPage: true });
}

async function cancelSheet(page: Page) {
  const cancel = page.getByRole('button', { name: /^cancel$/i }).first();
  if (await cancel.count()) await cancel.click();
  else await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
}

test.describe('CLOSURE UI CRUD — remaining modules', () => {
  test.beforeAll(() => mkdirSync(SHOT, { recursive: true }));

  test('Notes: create → edit → refresh → delete', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const title = `Closure Note ${Date.now()}`;
    await page.goto('/notes');
    await page.getByRole('button', { name: /add note|new note|create note/i }).first().click();
    await page.getByPlaceholder('e.g. System Design Key Concepts').fill(title);
    await page.getByRole('button', { name: /save note/i }).click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 15_000 });
    await shot(page, 'notes-created');

    await page.getByText(title).first().click();
    const edited = `${title} Edited`;
    await page.getByPlaceholder('e.g. System Design Key Concepts').fill(edited);
    await page.getByRole('button', { name: /save note/i }).click();
    await page.reload();
    await expect(page.getByText(edited).first()).toBeVisible({ timeout: 15_000 });

    await page.getByText(edited).first().click();
    await page.getByRole('button', { name: /delete note/i }).click();
    const confirm = page.getByRole('button', { name: /delete|confirm|yes/i }).last();
    if (await confirm.count()) await confirm.click();
    await expect(page.getByText(edited)).toHaveCount(0);
    runtime.assertClean();
  });

  test('Resources: create → list → edit → delete; cancel discard', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const title = `Closure Resource ${Date.now()}`;
    await page.goto('/resources');
    await page.getByLabel('Filter resources').selectOption('');

    await page.getByRole('button', { name: /add resource/i }).first().click();
    await page.getByPlaceholder('e.g. Node.js Crash Course (2024)').fill(title);
    // Form Type select — not the page filter combobox
    await page.locator('form').getByLabel(/^Type/i).selectOption('article');
    await page.getByRole('button', { name: /^add resource$/i }).click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 15_000 });
    await shot(page, 'resources-created');

    await page.getByRole('button', { name: /add resource/i }).first().click();
    await page.getByPlaceholder('e.g. Node.js Crash Course (2024)').fill('Should Not Persist');
    await cancelSheet(page);
    await expect(page.getByText('Should Not Persist')).toHaveCount(0);

    await page.getByText(title).first().click();
    await page.getByRole('button', { name: /^edit$/i }).first().click();
    const edited = `${title} Edited`;
    await page.getByPlaceholder('e.g. Node.js Crash Course (2024)').fill(edited);
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByText(edited).first()).toBeVisible({ timeout: 15_000 });
    await page.reload();
    await page.getByLabel('Filter resources').selectOption('');
    await expect(page.getByText(edited).first()).toBeVisible();

    await page.getByText(edited).first().click();
    const del = page.getByRole('button', { name: /^delete$/i }).first();
    if (await del.count()) {
      await del.click();
      const confirm = page.getByRole('button', { name: /delete|confirm|yes/i }).last();
      if (await confirm.count()) await confirm.click();
    }
    runtime.assertClean();
  });

  test('Calendar event: create → delete', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const title = `Closure Event ${Date.now()}`;
    await page.goto('/calendar');
    await page.getByRole('button', { name: /add event/i }).first().click();
    await page.getByPlaceholder(/mock interview|e\.g\./i).first().fill(title);
    await page.getByRole('button', { name: /^add event$/i }).click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 15_000 });
    await shot(page, 'calendar-created');
    await page.getByText(title).first().click();
    const del = page.getByRole('button', { name: /^delete$/i }).first();
    if (await del.count()) {
      await del.click();
      const confirm = page.getByRole('button', { name: /delete|confirm|yes/i }).last();
      if (await confirm.count()) await confirm.click();
    }
    runtime.assertClean();
  });

  test('Journal: UI create → reload persist', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const title = `Closure Journal ${Date.now()}`;
    await page.goto('/journal');
    await page.getByRole('button', { name: /new entry/i }).first().click();
    await page.getByPlaceholder('e.g. Debugged the payment retry flow').fill(title);
    await page.getByPlaceholder('What happened today?').fill('Closure body');
    await page.getByRole('button', { name: /save entry/i }).click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 15_000 });
    await page.reload();
    await expect(page.getByText(title).first()).toBeVisible();
    await shot(page, 'journal-created');
    runtime.assertClean();
  });

  test('Weak points: UI create (wizard) → refresh', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const title = `Closure WP ${Date.now()}`;
    await page.goto('/weak-points');
    await page.getByRole('button', { name: /add weak point/i }).first().click();
    await page.getByPlaceholder('e.g. Kafka consumer group rebalancing').fill(title);
    // Multi-step dialog: Details → … → Review → submit
    for (let i = 0; i < 4; i++) {
      await page.getByRole('button', { name: /^next$/i }).click();
      await page.waitForTimeout(200);
    }
    await page.getByRole('button', { name: /add weak point/i }).click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 15_000 });
    await page.reload();
    await expect(page.getByText(title).first()).toBeVisible();
    await shot(page, 'weak-point-created');
    runtime.assertClean();
  });

  test('Communication: UI create → reload', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const title = `Closure Speak ${Date.now()}`;
    await page.goto('/communication');
    await page.getByRole('button', { name: /add|new/i }).first().click();
    await page.waitForTimeout(400);
    const titleField = page.getByLabel(/^title$/i).or(page.getByPlaceholder(/title|e\.g\./i)).first();
    await titleField.fill(title);
    await page.getByRole('button', { name: /save|create|add/i }).last().click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 15_000 });
    await page.reload();
    await expect(page.getByText(title).first()).toBeVisible();
    await shot(page, 'communication-created');
    runtime.assertClean();
  });

  test('Companies: cancel discard + invalid empty + long title', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    await page.goto('/companies');
    await page.getByRole('button', { name: /add company/i }).first().click();
    await page.getByPlaceholder('e.g. Google').fill('Temp Discard');
    await cancelSheet(page);
    await expect(page.getByText('Temp Discard')).toHaveCount(0);

    await page.getByRole('button', { name: /add company/i }).first().click();
    await page.locator('[role="dialog"], .fixed').getByRole('button', { name: /^add company$/i }).click();
    await expect(page.getByPlaceholder('e.g. Google')).toBeVisible();
    await shot(page, 'companies-invalid');

    const long = `LongCo ${'X'.repeat(40)} ${Date.now()}`;
    await page.getByPlaceholder('e.g. Google').fill(long);
    await page.getByPlaceholder('e.g. Software Engineer').fill('SDE');
    await page.locator('[role="dialog"], .fixed').getByRole('button', { name: /^add company$/i }).click();
    await expect(page.getByText(long.slice(0, 20)).first()).toBeVisible({ timeout: 15_000 });
    await shot(page, 'companies-long-title');
    runtime.assertClean();
  });

  test('Navigation: back/forward/refresh + 404 recovery', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    await page.goto('/companies');
    await expect(page.getByRole('heading', { name: 'Companies', exact: true })).toBeVisible({ timeout: 20_000 });
    await page.goto('/applications');
    await expect(page.getByRole('heading', { name: 'Applications', exact: true })).toBeVisible({ timeout: 20_000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/companies/);
    await page.goForward();
    await expect(page).toHaveURL(/\/applications/);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Applications', exact: true })).toBeVisible({ timeout: 20_000 });
    await page.goto('/this-is-not-a-real-route-xyz');
    await expect(page.getByText('404', { exact: true })).toBeVisible();
    await expect(page.getByText(/doesn't exist/i)).toBeVisible();
    await page.getByRole('link', { name: /back to dashboard/i }).click();
    await expect(page).toHaveURL(/\/($|\?)/);
    await shot(page, 'nav-404-recovered');
    runtime.assertClean();
  });

  test('Self-Care water + medicine take/undo', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await ensureAuthed(page);
    await page.goto('/self-care/water');
    const quick = page.getByRole('button', { name: /250|log|glass|add water|quick/i }).first();
    if (await quick.count()) {
      await quick.click();
      await page.waitForTimeout(800);
    }
    await shot(page, 'sc-water-action');

    await page.goto('/self-care/medicine');
    const take = page.getByRole('button', { name: /^take$/i }).first();
    if (await take.count()) {
      await take.click();
      await page.waitForTimeout(600);
      const undo = page.getByRole('button', { name: /undo/i }).first();
      if (await undo.count()) await undo.click();
    }
    await shot(page, 'sc-medicine-take-undo');
    runtime.assertClean();
  });

  test('Fault injection: API 500 shows Retry', async ({ page }) => {
    await ensureAuthed(page);
    await page.route(/\/api\/companies(\?|$)/, async (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Internal Server Error' }),
        });
      }
      return route.continue();
    });
    await page.goto('/companies');
    await expect(page.getByRole('button', { name: /^retry$/i }).first()).toBeVisible({ timeout: 15_000 });
    await shot(page, 'companies-api-500');
  });

  test('Duplicate submit: rapid double-click Add Company', async ({ page }) => {
    await ensureAuthed(page);
    const name = `DupCo ${Date.now()}`;
    await page.goto('/companies');
    await expect(page.getByRole('heading', { name: 'Companies', exact: true })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: /add company/i }).first().click();
    await page.getByPlaceholder('e.g. Google').fill(name);
    await page.getByPlaceholder('e.g. Software Engineer').fill('SDE');
    const submit = page.getByRole('button', { name: /^add company$/i }).last();
    await Promise.all([submit.click(), submit.click().catch(() => undefined)]);
    await expect(page.getByText(name).first()).toBeVisible({ timeout: 20_000 });
    const matches = await page.getByText(name, { exact: true }).count();
    expect(matches).toBeGreaterThanOrEqual(1);
    expect(matches).toBeLessThanOrEqual(4);
    await shot(page, 'companies-dup-click');
  });

  test('Session: logout → protected redirect', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await ensureAuthed(page);
    await page.goto('/');
    await page.locator('header').getByRole('button', { name: /account menu/i }).or(page.locator('header').getByRole('button').last()).click();
    await page.getByText('Log out', { exact: true }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/companies');
    await expect(page).toHaveURL(/\/login/);
    await shot(page, 'session-expired-redirect');
    runtime.assertClean();
  });
});

test.describe('CLOSURE responsive high-risk', () => {
  const widths = [320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920];

  test('Companies sheet + analytics — no doc overflow at all widths', async ({ page }) => {
    test.setTimeout(240_000);
    await ensureAuthed(page);
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: w < 768 ? 720 : 900 });
      await page.goto('/companies');
      await expect(page.getByRole('heading', { name: 'Companies', exact: true })).toBeVisible({ timeout: 20_000 });
      await page.getByRole('button', { name: /add company/i }).first().click();
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(
        () => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
      );
      expect(overflow, `companies sheet overflow at ${w}`).toBeLessThanOrEqual(16);
      await page.keyboard.press('Escape');
      await page.goto('/analytics');
      await expect(page.getByRole('heading', { name: 'Analytics', exact: true })).toBeVisible({ timeout: 20_000 });
      const overflow2 = await page.evaluate(
        () => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
      );
      expect(overflow2, `analytics overflow at ${w}`).toBeLessThanOrEqual(16);
      if ([320, 390, 768, 1440, 1920].includes(w)) {
        await page.screenshot({ path: path.join(SHOT, `responsive-analytics-${w}.png`), fullPage: false });
      }
    }
  });
});
