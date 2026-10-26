import { describe, expect, it } from 'vitest';
import { careOverviewStatuses, careOverviewValue, careOverviewWeek, type CareSummary, type CareInsights } from '@progressstack/shared';
const summary: CareSummary = { from: '2026-10-19', to: '2026-10-19', days: 1, daily: [{ module: 'study', date: '2026-10-19', total: 120, completed: 2, planned: 0 }, { module: 'water', date: '2026-10-19', total: 750, completed: 3, planned: 0 }], goals: [], inventory: [], nutrition: { protein: 0, fat: 0, carbs: 0, fiber: 0 } };
describe('shared overview presentation', () => {
  it('partitions overdue planned activities and includes canonical study once', () => {
    const insights: CareInsights = { from: summary.from, to: summary.to, stats: [{ module: 'water', completed: 3, planned: 4, overdue: 2, skipped: 1, cancelled: 1, total: 750, activeItems: 0, finishedItems: 0, pages: 0, calories: 0, average: null }], measurements: [], categories: [], habitStreaks: [] };
    expect(careOverviewStatuses(summary, insights)).toEqual({ completed: 5, pending: 2, missed: 2, skipped: 1, cancelled: 1, total: 10, percent: 50 });
  });
  it('converts display units without changing source amounts or inventing a food goal', () => {
    expect(careOverviewValue(summary, 'water')).toMatchObject({ total: 750, value: .75, goal: 2.5, unit: 'L', percent: 30 });
    expect(careOverviewValue(summary, 'study')).toMatchObject({ total: 120, value: 2, unit: 'hrs' });
    expect(careOverviewValue(summary, 'food')).toMatchObject({ goal: 0, percent: 0 });
  });
  it('anchors seven unambiguous UTC date keys to the selected day', () => {
    const week = careOverviewWeek(summary);
    expect(week).toHaveLength(7);
    expect(week[0].date).toBe('2026-10-13');
    expect(week[6]).toEqual({ date: '2026-10-19', label: 'M' });
  });
});
