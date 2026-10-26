import type { StudyTopic } from './types';
/** One progress definition for canonical Study Plan records on both clients. */
export function studyPercent(t: Pick<StudyTopic, 'status' | 'estimatedHours' | 'completedMinutes' | 'milestones'>): number {
  if (t.status === 'completed') return 100;
  if (t.milestones?.length) return Math.round((100 * t.milestones.filter((m) => m.done).length) / t.milestones.length);
  return t.estimatedHours ? Math.min(100, Math.round((100 * (t.completedMinutes ?? 0)) / (t.estimatedHours * 60))) : 0;
}
export function studyHours(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
}
export type StudyStats = {
  today: string;
  from: string;
  to: string;
  daily: { date: string; minutes: number }[];
  todayMinutes: number;
  weekMinutes: number;
  monthMinutes: number;
  goalMin: number;
  streak: number;
  totals: { topics: number; completed: number; inProgress: number; plannedHours: number; completedMinutes: number };
};
export function studyBuckets(daily: StudyStats['daily'], period: 'Daily' | 'Weekly' | 'Monthly' | 'Yearly', today: string, goalMin = 0) {
  const goalDays = new Map<string, number>();
  const grouped = new Map<string, number>();
  const days = period === 'Daily' ? 7 : period === 'Weekly' ? 28 : period === 'Monthly' ? 90 : 365;
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(`${today}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - i);
    const date = d.toISOString().slice(0, 10);
    const key =
      period === 'Yearly' || period === 'Monthly'
        ? date.slice(0, 7)
        : period === 'Weekly'
          ? (() => {
              d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
              return d.toISOString().slice(0, 10);
            })()
          : date;
    goalDays.set(key, (goalDays.get(key) ?? 0) + 1);
    grouped.set(key, (grouped.get(key) ?? 0) + (daily.find((r) => r.date === date)?.minutes ?? 0));
  }
  return [...grouped].map(([date, minutes]) => ({ date, minutes, hours: minutes / 60, goalHours: ((goalDays.get(date) ?? 0) * goalMin) / 60 }));
}
export type StudyTimer = {
  task: import('./types').Task;
  control: {
    taskId: string;
    mode: 'Focus' | 'Short Break' | 'Long Break';
    breakStartedAt: number | null;
    breakSeconds: number;
    version: number;
  };
};

/** Reference subject hues shared by web and Android; surfaces derive from the active theme. */
export const STUDY_COLORS = {
  purple: '#7C3AED', blue: '#2563EB', green: '#10B981', amber: '#F59E0B', coral: '#FF4D65', navy: '#101744',
} as const;
export function studySubject(category: string) {
  const key = category.toLowerCase();
  if (/database|mongo|sql/.test(key)) return { kind: 'database', color: STUDY_COLORS.blue } as const;
  if (/cloud|aws/.test(key)) return { kind: 'cloud', color: STUDY_COLORS.amber } as const;
  if (/devops/.test(key)) return { kind: 'server', color: STUDY_COLORS.navy } as const;
  if (/dsa|practice|test/.test(key)) return { kind: 'code', color: STUDY_COLORS.coral } as const;
  if (/backend|node/.test(key)) return { kind: 'code', color: STUDY_COLORS.green } as const;
  if (/frontend|javascript/.test(key)) return { kind: 'book', color: STUDY_COLORS.amber } as const;
  return { kind: 'book', color: STUDY_COLORS.purple } as const;
}
