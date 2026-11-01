import { describe, expect, it } from 'vitest';
import { d1BudgetRetryAfterSec, isD1BudgetExemptPath, resolveLimits } from './d1Budget';

describe('d1Budget', () => {
  it('defaults to a 2M hard / 1.5M soft cap', () => {
    expect(resolveLimits({})).toEqual({ hardLimit: 2_000_000, softLimit: 1_500_000 });
  });

  it('honors D1_DAILY_ROWS_READ_LIMIT and keeps soft below hard', () => {
    expect(resolveLimits({ D1_DAILY_ROWS_READ_LIMIT: '1000000' })).toEqual({
      hardLimit: 1_000_000,
      softLimit: 750_000,
    });
  });

  it('exempts health and non-API asset paths', () => {
    expect(isD1BudgetExemptPath('/api/health')).toBe(true);
    expect(isD1BudgetExemptPath('/')).toBe(true);
    expect(isD1BudgetExemptPath('/api/tasks')).toBe(false);
  });

  it('retry-after points at remaining UTC day', () => {
    const sec = d1BudgetRetryAfterSec(Date.parse('2026-11-01T12:00:00.000Z'));
    expect(sec).toBe(12 * 60 * 60);
  });
});
