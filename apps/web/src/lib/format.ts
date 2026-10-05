import { format, formatDistanceToNowStrict, isToday, isTomorrow, isYesterday, parseISO } from 'date-fns';

export const todayStr = () => format(new Date(), 'yyyy-MM-dd');

let defaultDatePattern = 'dd MMM yyyy';
/** Set from the user's `dateFormat` preference. */
export const setDefaultDateFormat = (pattern: string | null | undefined) => {
  defaultDatePattern = pattern || 'dd MMM yyyy';
};

let timePattern = 'h:mm a';
/** Set from the user's `timeFormat` preference. */
export const setTimeFormat = (f: string | null | undefined) => {
  timePattern = f === '24h' ? 'HH:mm' : 'h:mm a';
};

export function fmtDate(d: string | number | null | undefined, pattern = defaultDatePattern): string {
  if (d === null || d === undefined || d === '') return '-';
  const date = typeof d === 'number' ? new Date(d) : parseISO(d);
  return Number.isNaN(date.getTime()) ? '-' : format(date, pattern);
}

export function fmtDateTime(ms: number | null | undefined): string {
  if (!ms) return '-';
  return format(new Date(ms), `${defaultDatePattern}, ${timePattern}`);
}

/** Clock time of an epoch ms in the user's time format. */
export const fmtClock = (ms: number) => format(new Date(ms), timePattern);

export function fmtTime(hhmm: string | null | undefined): string {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return format(d, timePattern);
}

export function relativeDay(d: string | number): string {
  const date = typeof d === 'number' ? new Date(d) : parseISO(d);
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'dd MMM');
}

export function timeAgo(ms: number): string {
  const diff = Date.now() - ms;
  if (diff < 60_000) return 'just now';
  if (isYesterday(new Date(ms))) return 'Yesterday';
  return `${formatDistanceToNowStrict(new Date(ms))} ago`;
}

export function fmtMinutes(min: number | null | undefined): string {
  const m = Math.round(min ?? 0);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export function fmtHours(min: number | null | undefined, digits = 1): string {
  const h = (min ?? 0) / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(digits)} hrs`;
}

export const pct = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0);

/** `datetime-local` input value for an epoch ms, and back. */
export const toLocalInput = (ms: number | null | undefined) => (ms ? format(new Date(ms), "yyyy-MM-dd'T'HH:mm") : '');
export const fromLocalInput = (v: string) => (v ? new Date(v).getTime() : null);

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function download(url: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = '';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
