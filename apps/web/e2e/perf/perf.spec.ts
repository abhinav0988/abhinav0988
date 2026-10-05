import { test, expect } from '@playwright/test';
import { seedAuthedPage } from '../helpers/auth';
import { apiJson } from '../helpers/api';

test.describe('PERF-001 / PERF-005', () => {
  test('PERF-001 record transfer sizes for main, notes, analytics', async ({ page }) => {
    await seedAuthedPage(page);
    const sizes: Record<string, number> = {};

    page.on('response', async (res) => {
      try {
        const url = res.url();
        if (!/\.(js|mjs|css)(\?|$)/.test(url) && !url.includes('/assets/')) return;
        const headers = res.headers();
        const len = Number(headers['content-length'] || 0);
        const name = url.split('/').pop()?.split('?')[0] || url;
        if (len > 0) sizes[name] = Math.max(sizes[name] ?? 0, len);
      } catch {
        /* ignore */
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle').catch(() => {});
    const homeTotal = Object.values(sizes).reduce((a, b) => a + b, 0);

    await page.goto('/notes');
    await page.waitForLoadState('networkidle').catch(() => {});
    await expect(page.getByRole('heading', { name: 'Notes', exact: true })).toBeVisible({ timeout: 20_000 });

    await page.goto('/analytics');
    await page.waitForLoadState('networkidle').catch(() => {});
    await expect(page.getByRole('heading', { name: 'Analytics', exact: true })).toBeVisible({ timeout: 20_000 });

    const totalAfter = Object.values(sizes).reduce((a, b) => a + b, 0);
    const largest = Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 10);

    test.info().annotations.push({
      type: 'perf-evidence',
      description: JSON.stringify({
        homeJsCssTransferApprox: homeTotal,
        totalObservedTransfer: totalAfter,
        largestChunks: largest.map(([n, s]) => ({ name: n, bytes: s, kb: Math.round(s / 1024) })),
      }),
    });

    expect(totalAfter).toBeGreaterThan(0);
    console.log('[PERF-001]', JSON.stringify({ homeTotal, totalAfter, largest }, null, 2));
  });

  test('PERF-005 company typeahead uses server search with small limit', async ({ page }) => {
    await seedAuthedPage(page);
    const stamp = Date.now();
    // Seed 500 companies (batched)
    for (let i = 0; i < 500; i += 20) {
      await Promise.all(
        Array.from({ length: 20 }, (_, j) => {
          const n = i + j;
          return apiJson(page.request, 'POST', '/api/companies', {
            name: `ScaleCo ${stamp}-${String(n).padStart(3, '0')}`,
          });
        }),
      );
    }

    const needle = `ScaleCo ${stamp}-480`;
    const companyRequests: { url: string; limit?: string; q?: string }[] = [];
    page.on('request', (req) => {
      if (req.method() !== 'GET' || !req.url().includes('/api/companies')) return;
      const u = new URL(req.url());
      companyRequests.push({
        url: req.url(),
        limit: u.searchParams.get('limit') ?? undefined,
        q: u.searchParams.get('q') ?? undefined,
      });
    });

    await page.goto('/applications');
    await page.getByRole('button', { name: /add application/i }).first().click();
    const picker = page.getByRole('combobox', { name: /company name/i });
    await expect(picker).toBeVisible({ timeout: 10_000 });
    await picker.click();
    await picker.fill(needle);
    await expect(page.getByRole('option', { name: needle })).toBeVisible({ timeout: 15_000 });
    await page.getByRole('option', { name: needle }).click();
    await expect(picker).toHaveValue(needle);

    // Network: search used small limit, not 500
    const searched = companyRequests.filter((r) => r.q && r.q.includes(String(stamp)));
    expect(searched.length).toBeGreaterThan(0);
    for (const r of searched) {
      expect(Number(r.limit ?? 0)).toBeLessThanOrEqual(20);
      expect(Number(r.limit ?? 0)).toBeGreaterThan(0);
    }
    expect(companyRequests.some((r) => Number(r.limit) >= 500)).toBeFalsy();

    await page.getByPlaceholder('e.g. Software Engineer').fill(`Role ${stamp}`);
    await page.getByRole('button', { name: /^add application$/i }).click();
    await expect(page.getByText(needle).first()).toBeVisible({ timeout: 15_000 });

    await page.reload();
    await expect(page.getByText(needle).first()).toBeVisible({ timeout: 15_000 });

    test.info().annotations.push({
      type: 'perf-005',
      description: JSON.stringify({ seeded: 500, needle, sampleRequests: searched.slice(-3) }),
    });
  });
});
