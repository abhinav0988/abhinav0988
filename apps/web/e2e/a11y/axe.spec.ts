import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signupViaApi } from '../helpers/auth';
import { apiJson } from '../helpers/api';

/** Automated WCAG 2.1 A/AA scan (labels, names, contrast, ARIA) of the main pages in both themes, using a fresh account. */
test.use({ storageState: { cookies: [], origins: [] } });

const PAGES: { path: string; ready: RegExp | string }[] = [
  { path: '/', ready: /good (morning|afternoon|evening)|dashboard/i },
  { path: '/dev', ready: 'Quick Actions' },
  { path: '/schedule', ready: 'My Schedule' },
  { path: '/schedule?tab=calendar', ready: 'My Schedule' },
  { path: '/schedule?tab=routines', ready: 'My Schedule' },
  { path: '/salary-intelligence?tab=overview', ready: 'Salary Intelligence' },
  { path: '/salary-intelligence?tab=profile', ready: 'Salary Intelligence' },
  { path: '/salary-intelligence?tab=market', ready: 'Salary Intelligence' },
  { path: '/salary-intelligence?tab=practice', ready: 'Salary Intelligence' },
  { path: '/salary-intelligence?tab=offers', ready: 'Salary Intelligence' },
  { path: '/tasks', ready: /tasks/i },
  { path: '/targets', ready: /goals|targets/i },
  { path: '/weak-points', ready: /weak points/i },
  { path: '/settings', ready: /settings/i },
];

async function scan(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return violations.map((v) => ({
    page: label,
    rule: v.id,
    impact: v.impact,
    nodes: v.nodes.slice(0, 5).map((n) => `${n.target.join(' ')} — ${n.failureSummary?.split('\n').slice(1, 2).join(' ').trim()}`),
  }));
}

test.describe('axe WCAG 2.1 AA', () => {
  test('login and signup pages', async ({ page }) => {
    const found = [];
    for (const path of ['/login', '/signup', '/forgot-password']) {
      await page.goto(path);
      await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 });
      found.push(...(await scan(page, path)));
    }
    expect(found, JSON.stringify(found, null, 2)).toEqual([]);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`app pages (${theme})`, async ({ page }) => {
      test.setTimeout(180_000);
      await signupViaApi(page.request);
      await apiJson(page.request, 'PATCH', '/api/me/preferences', { theme });
      const found = [];
      for (const p of PAGES) {
        await page.goto(p.path);
        await expect(page.getByRole('heading', { name: p.ready }).first()).toBeVisible({ timeout: 20_000 });
        await page.waitForLoadState('networkidle');
        found.push(...(await scan(page, `${p.path} (${theme})`)));
      }

      const day = new Date(Date.now() + 5.5 * 3_600_000 + 86_400_000).toISOString().slice(0, 10);
      await apiJson(page.request, 'POST', '/api/tasks', { title: 'Axe seeded task', category: 'study', dueDate: day, dueTime: '21:00', durationMin: 45, reminderMin: 15 });
      await apiJson(page.request, 'POST', '/api/salary/benchmarks', {
        source: 'recruiter',
        retrievedDate: day.slice(0, 8) + '01',
        salaryType: 'total_cash',
        role: 'Node.js Developer',
        location: 'Hyderabad',
        minAnnual: 800_000,
        medianAnnual: 1_000_000,
        maxAnnual: 1_200_000,
        confidence: 'medium',
      });
      await page.goto('/salary-intelligence?tab=market&roles=nodejs_developer');
      await expect(page.getByTestId('benchmark-list')).toBeVisible({ timeout: 20_000 });
      found.push(...(await scan(page, `market with data (${theme})`)));

      await page.goto('/schedule?tab=calendar');
      await expect(page.getByRole('heading', { name: 'My Schedule' })).toBeVisible();
      await page.getByRole('button', { name: /^add task$/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      found.push(...(await scan(page, `add task sheet (${theme})`)));
      await page.keyboard.press('Escape');

      await page.goto('/salary-intelligence?tab=practice');
      await page.getByLabel('Your answer').fill('I am doing backend work and I have experience so I want more package.');
      await page.getByRole('button', { name: 'Get feedback' }).click();
      await expect(page.getByTestId('language-feedback')).toBeVisible({ timeout: 20_000 });
      found.push(...(await scan(page, `practice feedback (${theme})`)));
      expect(found, JSON.stringify(found, null, 2)).toEqual([]);
    });
  }
});
