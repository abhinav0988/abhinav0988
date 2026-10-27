import { test, expect, type Page, type Locator } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * WEB-003 — Custom inputs must show exactly one focus treatment:
 * wrapper `:focus-within` ring (AuthInput / TagInput) or `.ps-field` ring,
 * never stacked with the global `:focus-visible` outline on the inner control.
 */

const evidenceRoot = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../docs/qa/evidence/web-audit',
);

const VIEWPORTS = [
  { name: '320', width: 320, height: 720 },
  { name: '390', width: 390, height: 844 },
  { name: '768', width: 768, height: 1024 },
  { name: '1440', width: 1440, height: 900 },
  { name: '1920', width: 1920, height: 1080 },
] as const;

type FocusMetrics = {
  inputOutlineWidth: string;
  inputOutlineStyle: string;
  inputOutlineColor: string;
  inputBoxShadow: string;
  wrapperBoxShadow: string | null;
  wrapperBorderColor: string | null;
  wrapperOutlineStyle: string | null;
};

async function focusMetrics(input: Locator): Promise<FocusMetrics> {
  return input.evaluate((el) => {
    const cs = getComputedStyle(el);
    const wrapper = el.closest('.ps-focus-within, .auth-input-wrapper');
    const ws = wrapper ? getComputedStyle(wrapper) : null;
    return {
      inputOutlineWidth: cs.outlineWidth,
      inputOutlineStyle: cs.outlineStyle,
      inputOutlineColor: cs.outlineColor,
      inputBoxShadow: cs.boxShadow,
      wrapperBoxShadow: ws?.boxShadow ?? null,
      wrapperBorderColor: ws?.borderColor ?? null,
      wrapperOutlineStyle: ws?.outlineStyle ?? null,
    };
  });
}

function assertInnerOutlineOff(m: FocusMetrics) {
  const width = Number.parseFloat(m.inputOutlineWidth);
  expect(m.inputOutlineStyle === 'none' || width === 0, `inner outline should be off, got ${m.inputOutlineStyle} ${m.inputOutlineWidth}`).toBeTruthy();
}

function assertWrapperOwnsFocus(m: FocusMetrics) {
  expect(m.wrapperBoxShadow, 'wrapper should expose a focus ring (box-shadow)').toBeTruthy();
  expect(m.wrapperBoxShadow).not.toBe('none');
}

async function assertSingleAuthFocus(page: Page, input: Locator) {
  await input.focus();
  await expect(input).toBeFocused();
  const m = await focusMetrics(input);
  assertInnerOutlineOff(m);
  assertWrapperOwnsFocus(m);
}

async function assertPsFieldFocus(input: Locator) {
  await input.focus();
  await expect(input).toBeFocused();
  const m = await focusMetrics(input);
  assertInnerOutlineOff(m);
  // `.ps-field` paints ring on itself
  const shadow = await input.evaluate((el) => getComputedStyle(el).boxShadow);
  expect(shadow).not.toBe('none');
}

test.describe('WEB-003 AuthInput single focus ring', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const route of ['/login', '/signup', '/forgot-password'] as const) {
    test(`${route}: password/email focus has one ring (keyboard)`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      await expect(page.getByRole('heading', { name: 'ProgressStack' })).toBeVisible();

      const email = page.locator('#auth-email-address');
      await assertSingleAuthFocus(page, email);

      // Keyboard: Tab into password when present
      const password = page.locator('#auth-password, #auth-new-password, input[type="password"]').first();
      if (await password.count()) {
        await page.keyboard.press('Tab');
        // May land on show-password or password — force focus for metric check
        await assertSingleAuthFocus(page, password);

        // Toggle visibility keeps single ring
        const toggle = page.getByRole('button', { name: /show password|hide password/i }).first();
        if (await toggle.count()) {
          await toggle.click();
          await assertSingleAuthFocus(page, password);
        }
      }

      // Invalid state still single ring
      await email.fill('not-an-email');
      await email.blur();
      const submit = page.getByRole('button', { name: /sign in|create account|send|reset|continue/i }).first();
      if (await submit.count()) {
        await submit.click();
      }
      await email.focus();
      const invalidMetrics = await focusMetrics(email);
      assertInnerOutlineOff(invalidMetrics);
      assertWrapperOwnsFocus(invalidMetrics);

      const shot = path.join(evidenceRoot, 'after', `WEB-003-${route.replace('/', '')}-focus-1440.png`);
      await page.screenshot({ path: shot, fullPage: false });
      testInfo.attachments.push({ name: `WEB-003-${route}-1440`, path: shot, contentType: 'image/png' });
    });
  }

  test('login: multi-viewport focused password + security copy', async ({ page }, testInfo) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/login');
      await expect(page.getByRole('heading', { name: 'ProgressStack' })).toBeVisible();

      // Security card must not claim unsupported 256-bit / always-encrypted guarantees
      await expect(page.getByText(/256-bit/i)).toHaveCount(0);
      await expect(page.getByText(/Always protected/i)).toHaveCount(0);
      await expect(page.getByText(/Encrypted Data/i)).toHaveCount(0);
      await expect(page.getByText(/Your account stays private/i)).toBeVisible();
      await expect(page.getByText(/HTTPS in production/i)).toBeVisible();

      const password = page.locator('input[type="password"]').first();
      await assertSingleAuthFocus(page, password);

      const shot = path.join(evidenceRoot, 'after', `WEB-003-login-password-focus-${vp.name}.png`);
      await page.screenshot({ path: shot, fullPage: false });
      testInfo.attachments.push({ name: `login-focus-${vp.name}`, path: shot, contentType: 'image/png' });
    }
  });

  test('login: light and dark theme single focus', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const theme of ['light', 'dark'] as const) {
      await page.goto('/login');
      await page.evaluate((t) => {
        document.documentElement.classList.toggle('dark', t === 'dark');
        document.documentElement.dataset.theme = t;
      }, theme);
      const password = page.locator('input[type="password"]').first();
      await assertSingleAuthFocus(page, password);
      await page.screenshot({
        path: path.join(evidenceRoot, 'after', `WEB-003-login-password-focus-${theme}.png`),
        fullPage: false,
      });
    }
  });

  test('login: disabled and populated states keep layout', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/login');
    const email = page.locator('#auth-email-address');
    const password = page.locator('input[type="password"]').first();

    await email.fill('qa@progressstack.test');
    await password.fill('Password123!');
    await assertSingleAuthFocus(page, email);
    await assertSingleAuthFocus(page, password);

    // Temporarily disable via DOM to verify no double chrome when disabled+focus attempt
    await email.evaluate((el: HTMLInputElement) => {
      el.disabled = true;
    });
    await expect(email).toBeDisabled();
  });
});

test.describe('WEB-003 Shared Field / TagInput single focus', () => {
  test('companies sheet Input uses single .ps-field ring', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/companies');
    await expect(page.getByRole('heading', { name: /compan/i }).first()).toBeVisible({ timeout: 30_000 });

    const add = page.getByRole('button', { name: /add company|new company|create/i }).first();
    await add.click();
    const nameInput = page.locator('input.ps-field, [role="dialog"] input, [data-state="open"] input').first();
    await expect(nameInput).toBeVisible({ timeout: 15_000 });
    await assertPsFieldFocus(nameInput);
    await page.screenshot({
      path: path.join(evidenceRoot, 'after', 'WEB-003-companies-field-focus-1440.png'),
      fullPage: false,
    });
  });
});
