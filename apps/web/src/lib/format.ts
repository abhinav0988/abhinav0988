import { differenceInCalendarDays, format, formatDistanceToNowStrict, parseISO } from 'date-fns';

const DEFAULT_TZ = 'Asia/Kolkata';
let appTimezone = DEFAULT_TZ;
/** Set from the account's `timezone` preference; every "today" and clock display follows it, not the device. */
export const setAppTimezone = (tz: string | null | undefined) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz || DEFAULT_TZ });
    appTimezone = tz || DEFAULT_TZ;
  } catch {
    appTimezone = DEFAULT_TZ;
  }
};
export const getAppTimezone = () => appTimezone;

const partsFormatters = new Map<string, Intl.DateTimeFormat>();
function wallParts(ms: number, tz = appTimezone) {
  let f = partsFormatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    partsFormatters.set(tz, f);
  }
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, Number(x.value)]));
  return p as Record<'year' | 'month' | 'day' | 'hour' | 'minute' | 'second', number>;
}

/** A Date whose device-local fields show the wall-clock time of `ms` in the account timezone (for date-fns formatting). */
export function inAppTz(ms: number = Date.now()): Date {
  const p = wallParts(ms);
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** Epoch ms for a wall-clock date/time in the account timezone (inverse of `inAppTz`). */
export function fromAppTz(y: number, mo: number, d: number, h = 0, mi = 0): number {
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const offsetAt = (ms: number) => {
    const p = wallParts(ms);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60_000) * 60_000;
  };
  const guess = wall - offsetAt(wall - 43_200_000);
  const check = wallParts(guess);
  return Date.UTC(check.year, check.month - 1, check.day, check.hour, check.minute) === wall ? guess : wall - offsetAt(wall + 43_200_000);
}

export const todayStr = () => format(inAppTz(), 'yyyy-MM-dd');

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
  const date = typeof d === 'number' ? inAppTz(d) : parseISO(d);
  return Number.isNaN(date.getTime()) ? '-' : format(date, pattern);
}

export function fmtDateTime(ms: number | null | undefined): string {
  if (!ms) return '-';
  return format(inAppTz(ms), `${defaultDatePattern}, ${timePattern}`);
}

/** Clock time of an epoch ms in the user's time format. */
export const fmtClock = (ms: number) => format(inAppTz(ms), timePattern);

export function fmtTime(hhmm: string | null | undefined): string {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return format(d, timePattern);
}

export function relativeDay(d: string | number): string {
  const date = typeof d === 'number' ? inAppTz(d) : parseISO(d);
  const diff = differenceInCalendarDays(date, inAppTz());
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return format(date, 'dd MMM');
}

export function timeAgo(ms: number): string {
  const diff = Date.now() - ms;
  if (diff < 60_000) return 'just now';
  if (differenceInCalendarDays(inAppTz(ms), inAppTz()) === -1) return 'Yesterday';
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
export const toLocalInput = (ms: number | null | undefined) => (ms ? format(inAppTz(ms), "yyyy-MM-dd'T'HH:mm") : '');
export const fromLocalInput = (v: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v);
  return m ? fromAppTz(+m[1], +m[2], +m[3], +m[4], +m[5]) : null;
};

export function greeting(): string {
  const h = inAppTz().getHours();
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
