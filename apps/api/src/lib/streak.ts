import { addDays } from './dates';

/**
 * Consecutive active days ending today. A streak that ended yesterday is still
 * alive (today may simply not be logged yet).
 */
export function streakFrom(activeDates: Iterable<string>, today: string): number {
  const set = new Set(activeDates);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
