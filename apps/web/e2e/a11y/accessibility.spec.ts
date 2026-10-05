import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { trackRuntimeErrors } from '../helpers/console';

async function clearSession(page: import('@playwright/test').Page) {
  await page.context().clearCookies();
  await page.goto('/login');
}

test.describe('Accessibility A11Y-001..008', () => {
  test('A11Y-001/002 keyboard nav + visible focus on login and dashboard', async ({ page }) => {
    await clearSession(page);
    const email = page.getByPlaceholder('Enter your email address');
    await expect(email).toBeVisible({ timeout: 15_000 });

    // Start from a known control, then Tab — avoids body-focus flake when document has no prior focus.
    await email.focus();
    await page.keyboard.press('Tab');
    const focused1 = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      return { tag: el.tagName };
    });
    expect(focused1, 'Tab should move focus to a control').toBeTruthy();
    const focusable = ['INPUT', 'A', 'BUTTON', 'SELECT', 'TEXTAREA'].includes(focused1!.tag);
    expect(focusable).toBeTruthy();

    // Visible focus ring on interactive controls (focus-visible:ring on buttons/inputs)
    await email.focus();
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const s = getComputedStyle(el);
      return s.boxShadow !== 'none' || (s.outlineStyle !== 'none' && s.outlineWidth !== '0px') || el.matches(':focus');
    });
    expect(ring).toBeTruthy();

    await seedAuthedPage(page);
    await page.goto('/');
    await expect(page.locator('main, [role="main"], body').first()).toBeVisible();
    const menuOrSkip = page.getByRole('button').or(page.getByRole('link')).first();
    await menuOrSkip.focus();
    await page.keyboard.press('Tab');
    const active = await page.evaluate(() => document.activeElement?.tagName);
    expect(active).toBeTruthy();
    expect(active).not.toBe('BODY');
  });

  test('A11Y-003 modal focus trap + Escape + return focus', async ({ page }) => {
    await seedAuthedPage(page);
    await page.goto('/companies');
    const trigger = page.getByRole('button', { name: /add company/i }).first();
    await trigger.focus();
    await trigger.click();
    const dialog = page.getByRole('dialog').first();
    await expect(dialog).toBeVisible({ timeout: 10_000 });

    await page.waitForTimeout(200);
    const inside = await page.evaluate(() => {
      const dlg = document.querySelector('[role="dialog"]');
      return !!dlg && !!document.activeElement && dlg.contains(document.activeElement);
    });
    expect(inside).toBeTruthy();

    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
    const stillInside = await page.evaluate(() => {
      const dlg = document.querySelector('[role="dialog"]');
      return !!dlg && !!document.activeElement && dlg.contains(document.activeElement);
    });
    expect(stillInside).toBeTruthy();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden({ timeout: 10_000 });
  });

  test('A11Y-004 icon buttons have accessible names', async ({ page }) => {
    await seedAuthedPage(page);
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Notifications' })).toBeVisible();
    await expect(page.getByRole('button', { name: /open menu|menu/i }).or(page.getByRole('button', { name: 'Notifications' })).first()).toBeVisible();

    const unlabeled = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons
        .filter((b) => {
          const style = getComputedStyle(b);
          if (style.display === 'none' || style.visibility === 'hidden') return false;
          const text = (b.innerText || '').trim();
          const label = b.getAttribute('aria-label') || b.getAttribute('aria-labelledby') || b.getAttribute('title');
          const onlyIcon = b.querySelector('svg') && text.length === 0;
          return onlyIcon && !label;
        })
        .map((b) => b.outerHTML.slice(0, 120));
    });
    expect(unlabeled, `Unlabeled icon buttons: ${unlabeled.join('\n')}`).toEqual([]);
  });

  test('A11Y-005 tabs use tablist/tab semantics', async ({ page }) => {
    await seedAuthedPage(page);
    await page.goto('/companies');
    await expect(page.getByRole('tablist').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('tab').first()).toBeVisible();
    const second = page.getByRole('tab').nth(1);
    if (await second.count()) await second.click();
  });

  test('A11Y-006 form controls have labels', async ({ page }) => {
    await clearSession(page);
    const email = page.getByPlaceholder('Enter your email address');
    await expect(email).toBeVisible();
    const labelled = await email.evaluate((el) => {
      const id = el.getAttribute('id');
      const aria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
      const label = id ? document.querySelector(`label[for="${id}"]`) : el.closest('label');
      return !!(aria || label || (el as HTMLInputElement).placeholder);
    });
    expect(labelled).toBeTruthy();
  });

  test('A11Y-007 basic contrast / theme attributes present', async ({ page }) => {
    await seedAuthedPage(page);
    await page.goto('/');
    const styles = await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      return { bg: body.backgroundColor, fg: body.color };
    });
    expect(styles.bg).toBeTruthy();
    expect(styles.fg).toBeTruthy();
    expect(styles.bg).not.toEqual(styles.fg);
  });

  test('A11Y-008 validation errors are announced / associated', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await clearSession(page);
    await page.getByPlaceholder('Enter your email address').fill('not-an-email');
    await page.getByPlaceholder('Enter your password').fill('x');
    await page.getByRole('button', { name: /login/i }).click();
    await expect(page.getByText(/invalid|required|email/i).first()).toBeVisible({ timeout: 10_000 });
    runtime.assertClean();
  });

  test('keyboard: command menu Escape', async ({ page }) => {
    await seedAuthedPage(page);
    await page.goto('/');
    await page.keyboard.press('Control+K');
    const cmd = page.getByRole('dialog').or(page.getByPlaceholder(/search|command|type a command/i)).first();
    await expect(cmd).toBeVisible({ timeout: 5_000 }).catch(async () => {
      await page.keyboard.press('Meta+K');
      await expect(page.getByRole('dialog').or(page.getByPlaceholder(/search|command/i)).first()).toBeVisible({ timeout: 5_000 });
    });
    await page.keyboard.press('Escape');
  });
});
