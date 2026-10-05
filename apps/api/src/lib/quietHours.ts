import { localParts } from './dates';

/** Minutes since local midnight for an HH:MM string. */
export function minutesOf(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Quiet window in the user's timezone. When start > end the window wraps midnight
 * (e.g. 22:00–07:00). Equal start/end means the whole day is quiet.
 */
export function inQuietHours(nowMs: number, tz: string, start: string, end: string): boolean {
  const { time } = localParts(nowMs, tz);
  const now = minutesOf(time);
  const a = minutesOf(start);
  const b = minutesOf(end);
  if (a === b) return true;
  if (a < b) return now >= a && now < b;
  return now >= a || now < b;
}

/** Digest hour (local) for daily/weekly delivery — 09:00. */
export const DIGEST_HOUR = 9;

export function allowsByFrequency(
  nowMs: number,
  tz: string,
  weekStart: 'monday' | 'sunday',
  frequency: string,
): boolean {
  if (frequency === 'hourly' || !frequency) return true;
  const { date, time } = localParts(nowMs, tz);
  const hour = Number(time.slice(0, 2));
  if (hour !== DIGEST_HOUR) return false;
  if (frequency === 'daily') return true;
  if (frequency === 'weekly') {
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0=Sun … 6=Sat on the calendar date
    const want = weekStart === 'sunday' ? 0 : 1;
    return dow === want;
  }
  return true;
}
