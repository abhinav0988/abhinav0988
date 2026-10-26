import { chromium, expect } from '@playwright/test';
import fs from 'node:fs';
const out = '../../docs/study/evidence', results = [], browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } }), page = await context.newPage();
const req = async (path, method = 'get', data) => {
  const response = await context.request[method]('http://127.0.0.1:5173/api' + path, data === undefined ? {} : { data });
  expect(response.ok(), await response.text()).toBeTruthy(); return response.json();
};
const pass = name => results.push({ name, status: 'PASS' });
try {
  await req('/auth/login', 'post', JSON.parse(fs.readFileSync(fs.existsSync('/tmp/study-parity-account.json') ? '/tmp/study-parity-account.json' : 'e2e/.auth/account.json')));
  const fixture = JSON.parse(fs.readFileSync('/tmp/study-parity-fixture.json'));
  const today = (await req('/study-topics/stats')).today;
  const task = await req('/tasks/study-session', 'post', { operationId: crypto.randomUUID(), title: 'QA persistent focus', category: 'study', studyTopicId: fixture.topicId, durationMin: 45, dueDate: today });
  fixture.timerTaskId = task.id;
  await page.goto('http://127.0.0.1:5173/study-plan');
  await page.getByRole('button', { name: 'Start Timer', exact: true }).click();
  let dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'QA persistent focus' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'Pause', exact: true })).toBeEnabled();
  const running = await req('/study-timer/' + task.id); expect(running.task.startedAt).toBeTruthy();
  await dialog.getByRole('button', { name: 'Short Break', exact: true }).click();
  await expect.poll(async () => (await req('/study-timer/' + task.id)).control.mode).toBe('Short Break');
  await page.screenshot({ path: out + '/web-timer.png', fullPage: true });
  await page.reload(); await page.getByRole('button', { name: 'Start Timer', exact: true }).click();
  await expect(dialog.locator('.study-timer-ring')).toContainText('Short Break');
  await dialog.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'Resume', exact: true })).toBeEnabled();
  pass('Actual browser timer start, break, reload recovery and pause use persisted state');
  await page.keyboard.press('Escape');
  const test = await req('/study-practice', 'post', { title: 'QA Arithmetic Review', topicId: fixture.topicId, questions: [
    { prompt: 'QA: additive identity?', concept: 'QA identity', options: ['Zero', 'One'], correct: 0, explanation: 'Zero preserves addition.' },
    { prompt: 'QA: multiplicative identity?', concept: 'QA multiplication', options: ['Zero', 'One'], correct: 1, explanation: 'One preserves multiplication.' }
  ] }); fixture.testId = test.id;
  await page.getByRole('button', { name: 'Practice Test', exact: true }).click();
  await dialog.getByRole('button', { name: 'Start QA Arithmetic Review', exact: true }).click();
  await dialog.getByRole('button', { name: /○ Zero/ }).click();
  await expect(dialog.getByRole('button', { name: /◉ Zero/ })).toBeVisible();
  await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  await dialog.getByRole('button', { name: /○ Zero/ }).click();
  await expect(dialog.getByRole('button', { name: 'Submit Test', exact: true })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Submit Test', exact: true }).click();
  await expect(dialog.getByText('Result: 50%', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Review Answers', exact: true }).click();
  await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(dialog.getByText(/Incorrect · Expected: One/)).toBeVisible();
  expect((await req('/weak-points?limit=500')).items.some(w => w.studyTopicId === fixture.topicId)).toBeTruthy();
  pass('Actual browser answers, next, submit, server score and incorrect-answer review reconcile Weak Points');
  await page.screenshot({ path: out + '/web-practice-review.png', fullPage: true });
  await page.keyboard.press('Escape');
  await page.goto('http://127.0.0.1:5173/targets?new=1');
  dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Target Title/).fill('QA Study Goal');
  await dialog.getByLabel(/^Category/).selectOption('study');
  await dialog.getByLabel(/^Target Value/).fill('12');
  await dialog.getByLabel(/^Deadline/).fill('2026-11-20');
  await dialog.getByRole('button', { name: 'Add Target', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.goto('http://127.0.0.1:5173/study-plan');
  await expect(page.locator('.study-goal').filter({ hasText: 'QA Study Goal' })).toBeVisible();
  pass('Actual Targets form goal is displayed on Study dashboard');
  fs.writeFileSync('/tmp/study-parity-fixture.json', JSON.stringify(fixture));
} catch (error) {
  results.push({ name: 'Study runtime browser QA', status: 'FAIL', error: String(error) });
  await page.screenshot({ path: out + '/web-runtime-failure.png', fullPage: true }); throw error;
} finally { fs.writeFileSync(out + '/web-runtime-results.json', JSON.stringify(results, null, 2)); await browser.close(); }
