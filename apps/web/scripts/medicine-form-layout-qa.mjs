import { chromium, expect } from '@playwright/test';
import fs from 'node:fs';

const out = '../../docs/self-care/design/evidence/medicine';
const account = JSON.parse(fs.readFileSync('e2e/.auth/account.json', 'utf8'));
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const results = [];
const request = async (path, method = 'get', data) => {
  const response = await context.request[method](`http://127.0.0.1:5173/api${path}`, data ? { data } : {});
  expect(response.ok()).toBeTruthy();
  return response.json();
};
await request('/auth/login', 'post', account);
const originalTheme = (await request('/auth/me')).preferences.theme;
const page = await context.newPage();
page.on('pageerror', error => results.push({ name: 'Browser exception', status: 'FAIL', error: String(error) }));
try {
  for (const theme of ['light', 'dark']) {
    await request('/me/preferences', 'patch', { theme });
    for (const width of [1440, 390, 360]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('http://127.0.0.1:5173/self-care/medicine');
      await page.getByRole('button', { name: 'Add Medicine', exact: true }).first().click();
      const dialog = page.getByRole('dialog');
      const box = await dialog.boundingBox();
      expect(box.width).toBeLessThanOrEqual(400);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
      await page.screenshot({ path: `${out}/web-${width}-${theme}-compact-form-top.png` });
      await dialog.getByLabel('Medicine name', { exact: true }).fill('Unsaved form layout verification');
      await dialog.getByRole('button', { name: '+ Add time', exact: true }).click();
      await expect(dialog.getByLabel('Dose time 2', { exact: true })).toBeVisible();
      await dialog.getByRole('button', { name: 'Remove 20:00', exact: true }).click();
      await expect(dialog.getByLabel('Dose time 2', { exact: true })).toHaveCount(0);
      const reminder = dialog.getByLabel('Reminder at scheduled times', { exact: true });
      await reminder.check();
      await expect(reminder).toBeChecked();
      await reminder.focus();
      await page.keyboard.press('Space');
      await expect(reminder).not.toBeChecked();
      await dialog.getByRole('button', { name: 'Save Medicine', exact: true }).scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${out}/web-${width}-${theme}-compact-form-bottom.png` });
      await expect(dialog.getByLabel('Notes', { exact: true })).toBeAttached();
      await expect(dialog.locator('input[type=file]')).toBeAttached();
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
      await expect(dialog).toHaveCount(0);
      results.push({ name: `${width}px ${theme}: compact form bounds, scrolling, add/remove time, pointer/keyboard reminder toggle, Cancel`, status: 'PASS' });
    }
  }
} finally {
  await request('/me/preferences', 'patch', { theme: originalTheme });
  fs.writeFileSync(`${out}/web-form-layout-results.json`, JSON.stringify(results, null, 2));
  await browser.close();
}
