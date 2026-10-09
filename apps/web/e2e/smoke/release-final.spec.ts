import { test, expect, type Page } from '@playwright/test';
import { signupViaApi } from '../helpers/auth';
import { apiJson } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';
import { corruptPdf, imageOnlyPdf, RESUME_LINES, textPdf } from '../helpers/pdf';

/** Final release checks. Every test uses a fresh disposable account so shared fixtures are never modified. */
test.use({ storageState: { cookies: [], origins: [] } });

const L = (lpa: number) => Math.round(lpa * 100_000);
const PDF = 'application/pdf';
const istDate = (offsetDays = 0) => new Date(Date.now() + 5.5 * 3_600_000 + offsetDays * 86_400_000).toISOString().slice(0, 10);

async function freshAccount(page: Page) {
  await signupViaApi(page.request);
  await page.goto('/');
  await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 25_000 });
}

async function openResume(page: Page) {
  await page.goto('/salary-intelligence?tab=profile');
  await expect(page.getByRole('button', { name: /upload pdf/i })).toBeVisible({ timeout: 20_000 });
}
const chooseFile = (page: Page, name: string, mimeType: string, buffer: Buffer) => page.getByLabel('Upload resume PDF').setInputFiles({ name, mimeType, buffer });
const resumeState = (page: Page) => apiJson<{ resume: { fileName: string | null } | null; history: unknown[] }>(page.request, 'GET', '/api/salary/resume');

test.describe('Resume PDF upload', () => {
  test('valid, wrong type, empty, oversized, fake, corrupt and scanned PDFs', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await freshAccount(page);
    await openResume(page);

    await chooseFile(page, 'resume.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', Buffer.from('PK\x03\x04 not a pdf'));
    await expect(page.getByText('Choose a PDF file.')).toBeVisible();

    await chooseFile(page, 'empty.pdf', PDF, Buffer.alloc(0));
    await expect(page.getByText('This file is empty. Choose your resume PDF.')).toBeVisible();

    await chooseFile(page, 'huge.pdf', PDF, Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(10 * 1024 * 1024 + 1, 0x20)]));
    await expect(page.getByText('The PDF is larger than 10 MB.')).toBeVisible();

    await chooseFile(page, 'renamed.pdf', PDF, Buffer.from('This is a plain text file pretending to be a PDF.\n'.repeat(20)));
    await expect(page.getByText(/could not be read as a PDF/)).toBeVisible({ timeout: 20_000 });

    await chooseFile(page, 'corrupt.pdf', PDF, corruptPdf());
    await expect(page.getByText(/could not be read as a PDF|very little text could be read/i)).toBeVisible({ timeout: 20_000 });

    await chooseFile(page, 'scanned.pdf', PDF, imageOnlyPdf());
    await expect(page.getByText(/very little text could be read from this PDF \(it may be scanned\)/i)).toBeVisible({ timeout: 20_000 });

    expect((await resumeState(page)).history).toHaveLength(0);

    await chooseFile(page, 'qa-resume.pdf', PDF, textPdf(RESUME_LINES));
    await expect(page.getByText('Resume analysed', { exact: true }).first()).toBeVisible({ timeout: 30_000 });
    const saved = await resumeState(page);
    expect(saved.resume?.fileName).toBe('qa-resume.pdf');
    expect(saved.history).toHaveLength(1);
    await expect(page.getByText(/qa-resume\.pdf/).first()).toBeVisible();
    runtime.assertClean();
  });

  test('network interruption shows an error, and retry uploads exactly once', async ({ page }) => {
    await freshAccount(page);
    await openResume(page);
    await page.route('**/api/salary/resume', (route) => (route.request().method() === 'POST' ? route.abort('internetdisconnected') : route.continue()));
    await chooseFile(page, 'qa-resume.pdf', PDF, textPdf(RESUME_LINES));
    await expect(page.getByText(/network error|appear to be offline/i).first()).toBeVisible({ timeout: 30_000 });
    expect((await resumeState(page)).history).toHaveLength(0);

    await page.unroute('**/api/salary/resume');
    await chooseFile(page, 'qa-resume.pdf', PDF, textPdf(RESUME_LINES));
    await expect(page.getByText('Resume analysed', { exact: true }).first()).toBeVisible({ timeout: 30_000 });
    expect((await resumeState(page)).history).toHaveLength(1);
  });

  test('an expired session cannot upload and is sent to login', async ({ page }) => {
    await freshAccount(page);
    await openResume(page);
    await page.context().clearCookies();
    await chooseFile(page, 'qa-resume.pdf', PDF, textPdf(RESUME_LINES));
    await expect(page).toHaveURL(/\/login/, { timeout: 30_000 });
  });

  test('the server rejects fake and wrong-type files even without the browser checks', async ({ page }) => {
    await freshAccount(page);
    const text = RESUME_LINES.join('\n');
    const fake = await page.request.post('/api/salary/resume', {
      multipart: { text, file: { name: 'fake.pdf', mimeType: PDF, buffer: Buffer.from('not really a pdf') } },
    });
    expect(fake.status()).toBe(400);
    expect(await fake.text()).toMatch(/not a valid PDF/);
    const wrong = await page.request.post('/api/salary/resume', {
      multipart: { text, file: { name: 'resume.txt', mimeType: 'text/plain', buffer: Buffer.from(text) } },
    });
    expect(wrong.status()).toBe(400);
    await page.context().clearCookies();
    const anon = await page.request.post('/api/salary/resume', { multipart: { text, file: { name: 'r.pdf', mimeType: PDF, buffer: textPdf(RESUME_LINES) } } });
    expect(anon.status()).toBe(401);
  });
});

test.describe('My Schedule reminders and timezone', () => {
  test('a reminder chosen in the task sheet is saved, using label-linked form controls', async ({ page }) => {
    await freshAccount(page);
    await page.goto('/schedule');
    await page.getByRole('button', { name: /^add task$/i }).first().click();
    const title = `Reminder task ${Date.now()}`;
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Date').fill(istDate(2));
    await page.getByLabel('Start time').fill('10:00');
    await page.getByLabel('Duration (minutes)').fill('45');
    await page.getByLabel('Reminder').selectOption({ label: '15 minutes before' });
    await page.getByRole('button', { name: 'Add to schedule' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    const list = await apiJson<{ items: { id: string; title: string; reminderMin: number | null }[] }>(page.request, 'GET', '/api/tasks?limit=100');
    const saved = list.items.find((t) => t.title === title);
    expect(saved?.reminderMin).toBe(15);
  });

  test('the header date follows the account timezone', async ({ page }) => {
    await freshAccount(page);
    const fmt = (timeZone: string) => {
      const p = Object.fromEntries(
        new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).formatToParts(new Date()).map((x) => [x.type, x.value]),
      );
      return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
    };
    // UTC+14 and UTC-11 are always on different calendar days.
    for (const tz of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
      await apiJson(page.request, 'PATCH', '/api/me/preferences', { timezone: tz });
      await page.goto('/schedule');
      await expect(page.getByTestId('header-date')).toHaveText(fmt(tz));
    }
  });
});

test.describe('Salary Intelligence market filters and language coach', () => {
  test('role chips drive the estimate through the URL, and list filters narrow the benchmarks', async ({ page }) => {
    await freshAccount(page);
    await apiJson(page.request, 'PUT', '/api/salary/profile', { currentTitle: 'Node.js Developer', experienceYears: 3.5, currentCtc: L(5.5), fixedAnnual: L(5), currentLocation: 'Hyderabad', confirmed: true });
    const bench = (role: string, level: string | null, company: string, lpa: number) =>
      apiJson(page.request, 'POST', '/api/salary/benchmarks', {
        source: 'recruiter',
        retrievedDate: istDate(),
        salaryType: 'total_cash',
        role,
        level,
        company,
        location: 'Hyderabad',
        experienceMin: 3,
        experienceMax: 5,
        minAnnual: L(lpa),
        medianAnnual: L(lpa + 2),
        maxAnnual: L(lpa + 4),
        confidence: 'medium',
      });
    await bench('Node.js Developer', null, 'Alpha Labs', 8);
    await bench('Backend Engineer', 'SDE-2', 'Beta Systems', 12);
    await bench('Java Developer', null, 'Gamma Corp', 30);

    await page.goto('/salary-intelligence?tab=market');
    const items = page.getByTestId('benchmark-list').locator(':scope > li');
    await expect(items).toHaveCount(3);

    const sde2 = page.getByTestId('market-roles').getByRole('button', { name: 'SDE-2' });
    await sde2.click();
    await expect(sde2).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/roles=sde2/);
    await expect(items).toHaveCount(1);
    await expect(items.first()).toContainText('Backend Engineer');
    await expect(page.getByText(/Not used: /).first()).toBeHidden();

    await page.getByTestId('market-roles').getByRole('button', { name: 'Node.js Developer' }).click();
    await expect(page).toHaveURL(/roles=sde2%2Cnodejs_developer|roles=sde2,nodejs_developer/);
    await expect(items).toHaveCount(2);
    await expect(page.getByText(/2 used for total cash/i)).toBeVisible();

    await page.getByLabel('Company', { exact: true }).fill('beta');
    await expect(items).toHaveCount(1);
    await page.getByLabel('Location').fill('Pune');
    await expect(page.getByText('No benchmarks match these filters')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(items).toHaveCount(3);
    await expect(page).not.toHaveURL(/roles=/);

    await page.reload();
    await expect(items).toHaveCount(3);
  });

  test('grammar coaching, polished retry and comparison with the previous attempt', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await freshAccount(page);
    await page.goto('/salary-intelligence?tab=practice');
    const answer = page.getByLabel('Your answer');
    await answer.fill('I am doing backend work and I have experience so I want more package.');
    await page.getByRole('button', { name: 'Get feedback' }).click();

    const lang = page.getByTestId('language-feedback');
    await expect(lang).toBeVisible({ timeout: 20_000 });
    await expect(lang).toContainText('a higher package');
    await expect(lang).toContainText('That is why I am looking for');
    await expect(lang).toContainText('Separate from the negotiation scores');
    await expect(page.getByText('Negotiation strategy')).toBeVisible();
    const improved = (await page.getByTestId('improved-answer').textContent())!.trim();
    expect(improved).toContain('I work on backend development');
    expect(improved).not.toMatch(/\d+%/);
    await expect(page.getByTestId('attempt-comparison')).toHaveCount(0);

    await page.getByRole('button', { name: 'Retry with this version' }).click();
    await expect(answer).toHaveValue(improved);
    await page.getByRole('button', { name: 'Get feedback' }).click();
    const cmp = page.getByTestId('attempt-comparison');
    await expect(cmp).toBeVisible({ timeout: 20_000 });
    await expect(cmp).toContainText('Compared with your previous attempt');
    await expect(cmp).toContainText('Fixed:');
    runtime.assertClean();
  });
});

test.describe('Slow network, offline and duplicate submissions', () => {
  test('double-clicking a slow submit sends one request', async ({ page }) => {
    await freshAccount(page);
    let posts = 0;
    await page.route('**/api/salary/practice', async (route) => {
      if (route.request().method() === 'POST') {
        posts += 1;
        await new Promise((r) => setTimeout(r, 1500));
      }
      await route.continue();
    });
    await page.goto('/salary-intelligence?tab=practice');
    await page.getByLabel('Your answer').fill('Thank you. I have 3 years of experience and I am looking for 12 LPA. I am open to discussing it.');
    const submit = page.getByRole('button', { name: 'Get feedback' });
    await submit.dblclick();
    await expect(page.getByTestId('language-feedback')).toBeVisible({ timeout: 20_000 });
    expect(posts).toBe(1);

    let taskPosts = 0;
    await page.route('**/api/tasks', async (route) => {
      if (route.request().method() === 'POST') {
        taskPosts += 1;
        await new Promise((r) => setTimeout(r, 1500));
      }
      await route.continue();
    });
    await page.goto('/schedule');
    await page.getByRole('button', { name: /^add task$/i }).first().click();
    await page.getByLabel('Title').fill(`Slow submit ${Date.now()}`);
    await page.getByRole('button', { name: 'Add to schedule' }).dblclick();
    await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 20_000 });
    expect(taskPosts).toBe(1);
  });

  test('offline submit shows a clear error and succeeds after reconnecting', async ({ page, context }) => {
    await freshAccount(page);
    await page.goto('/salary-intelligence?tab=practice');
    await page.getByLabel('Your answer').fill('Thank you. I have 3 years of experience and I am looking for 12 LPA. I am open to discussing it.');
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Get feedback' }).click();
    await expect(page.getByText(/appear to be offline|network error/i).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('language-feedback')).toHaveCount(0);
    await context.setOffline(false);
    await page.getByRole('button', { name: 'Get feedback' }).click();
    await expect(page.getByTestId('language-feedback')).toBeVisible({ timeout: 20_000 });
    const history = await apiJson<{ items: unknown[] }>(page.request, 'GET', '/api/salary/practice');
    expect(history.items).toHaveLength(1);
  });

  test('a request that times out can be retried from the error state', async ({ page }) => {
    await freshAccount(page);
    let fail = true;
    await page.route('**/api/salary/summary**', (route) => (fail ? route.abort('timedout') : route.continue()));
    await page.goto('/salary-intelligence?tab=overview');
    const retry = page.getByRole('button', { name: 'Retry' }).first();
    await expect(retry).toBeVisible({ timeout: 30_000 });
    fail = false;
    await retry.click();
    await expect(page.getByTestId('salary-card-current')).toBeVisible({ timeout: 20_000 });
  });
});
