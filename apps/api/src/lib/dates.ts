const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(tz: string): Intl.DateTimeFormat {
  let f = formatters.get(tz);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat('en-CA', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      });
    } catch {
      f = formatter('UTC');
    }
    formatters.set(tz, f);
  }
  return f;
}

/** Local calendar date/time for an epoch-ms timestamp in the given IANA timezone. */
export function localParts(ms: number, tz: string): { date: string; time: string } {
  const parts = Object.fromEntries(formatter(tz).formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export function todayIn(tz: string): string {
  return localParts(Date.now(), tz).date;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Monday-based start of week for a YYYY-MM-DD date. */
export function startOfWeek(date: string, weekStart: 'monday' | 'sunday' = 'monday'): string {
  const d = new Date(`${date}T00:00:00Z`);
  const dow = d.getUTCDay();
  const offset = weekStart === 'monday' ? (dow + 6) % 7 : dow;
  return addDays(date, -offset);
}

export function startOfMonth(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

/** Epoch-ms range that safely covers the given local dates in any timezone (±1 day padding). */
export function paddedEpochRange(from: string, to: string): [number, number] {
  return [Date.parse(`${addDays(from, -1)}T00:00:00Z`), Date.parse(`${addDays(to, 2)}T00:00:00Z`)];
}

export function minutesBetween(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  return eh * 60 + em - (sh * 60 + sm);
}
