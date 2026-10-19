import { chromium } from '/home/abhinav/Videos/MyProjects/personalProject3/ProgressStack/apps/web/node_modules/@playwright/test/index.mjs';
import fs from 'node:fs';
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:5173', storageState: '/home/abhinav/Videos/MyProjects/personalProject3/ProgressStack/apps/web/e2e/.auth/user.json' });
  const page = await context.newPage();
  const response = await context.request.get('/api/self-care/entries?module=water&kind=log');
  const row = (await response.json()).items.find(row => row.title === 'E2E morning water');
  if (!row || row.amount !== 875) throw new Error('Android edit was not visible to the authenticated web client');
  await page.goto('/self-care/water');
  await page.getByRole('button', { name: 'Edit E2E morning water', exact: true }).click();
  const dialog = page.getByRole('dialog');
  if (await dialog.getByLabel('Amount (ml)', { exact: true }).inputValue() !== '875') throw new Error('Web form did not show native edit');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /E2E morning water/ }).first().click();
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog', { name: 'Are you sure?' }).getByRole('button', { name: 'Delete', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await page.reload();
  if (await page.getByRole('button', { name: /E2E morning water/ }).count()) throw new Error('Deleted water record remained visible');
  fs.writeFileSync('/home/abhinav/Videos/MyProjects/personalProject3/ProgressStack/docs/self-care/evidence/water-platform-parity.json', JSON.stringify({ sourceId: row.id, webReadOfAndroidEdit: 'PASS', amount: 875, webDeletion: 'PASS', nativeDeletionRead: 'PENDING' }, null, 2));
  console.log('PASS: rendered web form reflects Android edit; rendered web deletion persists');
} finally { await browser.close(); }
