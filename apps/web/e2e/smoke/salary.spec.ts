import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { apiJson } from '../helpers/api';
import { trackRuntimeErrors } from '../helpers/console';
import { assertNoHorizontalOverflow } from '../helpers/responsive';

const istDate = (offsetDays = 0) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(Date.now() + offsetDays * 86_400_000),
  );

// Fixtures belong to the local e2e account only and are labelled so they are never mistaken for market data.
const FIXTURE_ROLE = 'E2E fixture backend role';

test.describe('SMOKE-011 Salary Intelligence', () => {
  test('sidebar route, profile, insufficient data, scenarios, practice feedback and mobile layout', async ({ page }) => {
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);

    const existing = await apiJson<{ items: { id: string; role: string }[] }>(page.request, 'GET', '/api/salary/benchmarks?limit=200');
    for (const b of existing.items.filter((x) => x.role === FIXTURE_ROLE)) await apiJson(page.request, 'DELETE', `/api/salary/benchmarks/${b.id}`);

    await page.goto('/');
    const menu = page.getByRole('button', { name: 'Open menu', exact: true });
    if ((page.viewportSize()?.width ?? 1280) < 1024) await menu.click();
    await page.getByRole('link', { name: 'Salary Intelligence', exact: true }).filter({ visible: true }).first().click();
    await expect(page).toHaveURL(/\/salary-intelligence/);
    await expect(page.getByRole('heading', { name: 'Salary Intelligence' })).toBeVisible();
    for (const label of ['Current CTC', 'Target CTC', 'Potential increase', 'Market benchmark range', 'Active offers', 'Negotiation readiness']) {
      await expect(page.getByTestId(/salary-card-/).filter({ hasText: label })).toBeVisible();
    }

    // Equity-inclusive packages are never seeded here, so this comparison must report missing evidence.
    await page.getByLabel('Salary type').selectOption('total_comp');
    await expect(page).toHaveURL(/type=total_comp/);
    await expect(page.getByTestId('salary-card-market')).toContainText('Insufficient data');
    await expect(page.getByText('Insufficient market data')).toBeVisible();

    // Invalid profile input is rejected by the API.
    const bad = await page.request.fetch('/api/salary/profile', { method: 'PUT', data: { currentCtc: 550000, fixedAnnual: 700000 }, headers: { 'Content-Type': 'application/json' } });
    expect(bad.status()).toBe(400);

    await page.getByRole('tab', { name: /my profile/i }).click();
    const form = page.locator('#salary-profile');
    await form.locator('[name="currentCtc"]').fill('5.5');
    await form.locator('[name="fixedAnnual"]').fill('5');
    await form.locator('[name="targetCtc"]').fill('9');
    await form.locator('[name="experienceYears"]').fill('3');
    await form.getByLabel('I confirm these values are accurate').check();
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByText('Profile saved and confirmed')).toBeVisible();
    const saved = await apiJson<{ profile: { currentCtc: number; fixedAnnual: number; confirmed: boolean } }>(page.request, 'GET', '/api/salary/profile');
    expect(saved.profile).toMatchObject({ currentCtc: 550_000, fixedAnnual: 500_000, confirmed: true });

    for (const [min, mid, max] of [
      [700_000, 900_000, 1_100_000],
      [800_000, 1_000_000, 1_200_000],
    ]) {
      await apiJson(page.request, 'POST', '/api/salary/benchmarks', {
        source: 'recruiter',
        retrievedDate: istDate(-1),
        salaryType: 'fixed',
        role: FIXTURE_ROLE,
        location: 'Hyderabad',
        experienceMin: 2,
        experienceMax: 5,
        minAnnual: min,
        medianAnnual: mid,
        maxAnnual: max,
        confidence: 'low',
        limitations: 'Automated test fixture, not real market data',
      });
    }
    await page.getByRole('tab', { name: 'Overview' }).click();
    await page.getByLabel('Salary type').selectOption('fixed');
    await expect(page).toHaveURL(/type=fixed/);
    await expect(page).toHaveURL(/tab=overview/);
    // Fixed-pay comparisons measure change against fixed pay (₹5 LPA), not CTC.
    await expect(page.getByTestId('salary-card-current')).toContainText('Current fixed pay');
    await expect(page.getByTestId('salary-card-current')).toContainText('₹5 LPA');
    await expect(page.getByTestId('salary-card-target')).toContainText('Target fixed pay');
    await expect(page.getByTestId('salary-card-target')).toContainText('₹9.5 LPA');
    await expect(page.getByTestId('salary-card-increase')).toContainText('+₹4.5 LPA');
    await expect(page.getByTestId('salary-card-increase')).toContainText('+90% vs current');
    await expect(page.getByTestId('scenario-target')).toContainText('₹9.5 LPA');
    await expect(page.getByTestId('scenario-target')).toContainText('+90%');
    // The calculator uses CTC: (9 − 5.5) / 5.5.
    await expect(page.getByTestId('calc-pct')).toContainText('+63.64%');

    await page.getByRole('tab', { name: /hr negotiation practice/i }).click();
    await page.getByRole('button', { name: /your expected increment is too high/i }).click();
    await expect(page.getByTestId('hr-question')).toHaveText('Your current salary is ₹5.5 LPA. Why are you expecting ₹9 LPA? That\'s a 63.64% hike.');
    await page.getByLabel('Track in Weak Points').click();
    await page.getByLabel('Your answer').fill(
      'Thank you for asking. Based on my three years building Node.js backend services and current market research for similar roles in Hyderabad, I am looking for a fixed salary in the range of 9 to 10 LPA. I am open to discussing the complete package.',
    );
    await page.getByRole('button', { name: 'Get feedback' }).click();
    await expect(page.getByText('A stronger response')).toBeVisible();
    await page.getByRole('button', { name: 'Explain in Hindi' }).click();
    await expect(page.locator('p[lang="hi"]')).toBeVisible();
    await page.getByRole('button', { name: /try again/i }).click();
    await expect(page.getByLabel('Your answer')).toBeEditable();
    await expect(page.getByText('A stronger response')).toHaveCount(0);

    await page.getByRole('tab', { name: /growth roadmap/i }).click();
    await expect(page.getByText('Career growth roadmap')).toBeVisible();
    await expect(page.getByText(/does not guarantee a higher offer/)).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/salary-intelligence?tab=overview&type=fixed');
    await expect(page.getByRole('heading', { name: 'Salary Intelligence' })).toBeVisible();
    await expect(page.getByTestId('scenario-target')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    runtime.assertClean();
  });

  test('every tab fits without horizontal overflow from desktop to small phones', async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const runtime = trackRuntimeErrors(page);
    await seedAuthedPage(page);
    const tabs = ['overview', 'profile', 'market', 'practice', 'offers', 'roadmap'];
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 375, height: 667 },
    ]) {
      await page.setViewportSize(vp);
      for (const tab of tabs) {
        await page.goto(`/salary-intelligence?tab=${tab}&type=fixed`);
        await expect(page.getByRole('heading', { name: 'Salary Intelligence' })).toBeVisible();
        await expect(page.getByRole('tab', { selected: true })).toHaveAttribute('aria-controls', new RegExp(`-${tab}$`));
        await page.waitForLoadState('networkidle');
        await expect(page.locator('.animate-pulse')).toHaveCount(0);
        await assertNoHorizontalOverflow(page);
        if (vp.width === 1440 || vp.width === 390) await page.screenshot({ path: testInfo.outputPath(`salary-${tab}-${vp.width}.png`), fullPage: true });
      }
    }
    runtime.assertClean();
  });
});
