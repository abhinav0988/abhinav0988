import { labelOf } from '@progressstack/shared';

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Local calendar date as YYYY-MM-DD. */
export function isoDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function isoTime(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
/** Parses YYYY-MM-DD as a local date (not UTC midnight). */
export function parseIsoDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}
export function addDays(s: string, n: number): string {
  const d = parseIsoDate(s);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

export function fmtDate(s: string | null | undefined): string {
  if (!s) return '—';
  const d = parseIsoDate(s);
  if (Number.isNaN(d.getTime())) return s;
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
export function fmtDay(s: string): string {
  const d = parseIsoDate(s);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}
export function fmtTime(hhmm: string | null | undefined, format: '12h' | '24h' = '12h'): string {
  if (!hhmm) return '';
  if (format === '24h') return hhmm;
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${pad(m)} ${suffix}`;
}
export function fmtDateTime(ms: number | null | undefined, format: '12h' | '24h' = '12h'): string {
  if (!ms) return '—';
  const d = new Date(ms);
  return `${fmtDate(isoDate(d))} · ${fmtTime(isoTime(d), format)}`;
}
export function fmtMinutes(min: number | null | undefined): string {
  const m = Math.max(0, Math.round(min ?? 0));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h}h ${m % 60}m` : `${h}h`;
}
export function relativeTime(ms: number, now = Date.now()): string {
  const diff = Math.round((now - ms) / 1000);
  const abs = Math.abs(diff);
  const unit = abs < 60 ? ['s', 1] : abs < 3600 ? ['m', 60] : abs < 86400 ? ['h', 3600] : ['d', 86400];
  const v = Math.floor(abs / (unit[1] as number));
  if (abs < 45) return 'just now';
  return diff >= 0 ? `${v}${unit[0]} ago` : `in ${v}${unit[0]}`;
}
export function greeting(d = new Date()): string {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
/** Today's date in the account timezone, which the API uses for missed/overdue rules. */
export function todayIn(tz: string | null | undefined): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch {
    return isoDate();
  }
}
export function weekRange(date: string, weekStartsOn: 0 | 1 = 1) {
  const d = parseIsoDate(date);
  const from = addDays(date, -((d.getDay() - weekStartsOn + 7) % 7));
  return { from, to: addDays(from, 6) };
}
export function monthRange(date: string) {
  const d = parseIsoDate(date);
  return { from: isoDate(new Date(d.getFullYear(), d.getMonth(), 1)), to: isoDate(new Date(d.getFullYear(), d.getMonth() + 1, 0)) };
}
export function datesBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 400; d = addDays(d, 1)) out.push(d);
  return out;
}
/** Minutes since midnight → HH:MM (wraps past midnight). */
export const clockOf = (min: number) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
export const minutesOf = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const pct = (value: number, total: number) => (total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0);
export { labelOf };
