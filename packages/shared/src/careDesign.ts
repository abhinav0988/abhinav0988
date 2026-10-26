import { CARE, careProgress, type CareModule, type CareSummary } from './selfCare';
import type { CareInsights } from './careInsights';

/** Presentation contract shared by web and native; canonical amounts stay unchanged. */
export const CARE_OVERVIEW_MODULES = ['water', 'food', 'fitness', 'skincare', 'medicine', 'sleep', 'reading', 'study'] as const;
export const CARE_QUICK_LOG_MODULES = ['water', 'food', 'fitness', 'medicine', 'skincare', 'sleep', 'reading', 'study'] as const;
export const CARE_DESIGN = { primary: '#653bff', primaryTextDark: '#b5a3ff', heartSoft: '#ffe1ed', heroLight: '#f0f5fe', radius: 12, gap: 12, progressHeight: 8, success: '#0bb884', pending: '#3085ff', skipped: '#94a0c4', missed: '#ed497d', heart: '#ff3878' } as const;
export function careOverviewValue(summary: CareSummary, module: CareModule) {
  const p = careProgress(summary, module);
  const divisor = module === 'water' ? 1000 : module === 'sleep' || module === 'study' ? 60 : 1;
  return { ...p, value: p.total / divisor, goal: p.target * summary.days / divisor, unit: module === 'water' ? 'L' : divisor === 60 ? 'hrs' : CARE[module].unit };
}
/** Overdue is a subset of planned, not another set of records. Study uses canonical summary. */
export function careOverviewStatuses(summary: CareSummary, insights: CareInsights) {
  const sum = (field: 'completed' | 'planned' | 'overdue' | 'skipped' | 'cancelled') => insights.stats.filter(s => s.module !== 'study').reduce((n, s) => n + s[field], 0);
  const study = careProgress(summary, 'study');
  const completed = sum('completed') + study.completed;
  const missed = sum('overdue');
  const pending = Math.max(0, sum('planned') - missed) + study.planned;
  const skipped = sum('skipped'), cancelled = sum('cancelled');
  const total = completed + pending + missed + skipped;
  return { completed, pending, skipped, missed, cancelled, total, percent: total ? Math.round(completed / total * 100) : 0 };
}
export function careOverviewWeek(summary: CareSummary) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(`${summary.to}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - 6 + i);
    return { date: date.toISOString().slice(0, 10), label: date.toLocaleDateString('en', { weekday: 'narrow', timeZone: 'UTC' }) };
  });
}
