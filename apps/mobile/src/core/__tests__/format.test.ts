import { addDays, datesBetween, fmtDate, fmtMinutes, fmtTime, minutesOf, clockOf, monthRange, pct, relativeTime, weekRange } from '../format';

describe('date helpers', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('computes Monday- and Sunday-start weeks', () => {
    // 2026-10-10 is a Saturday.
    expect(weekRange('2026-10-10', 1)).toEqual({ from: '2026-10-05', to: '2026-10-11' });
    expect(weekRange('2026-10-10', 0)).toEqual({ from: '2026-10-04', to: '2026-10-10' });
  });

  it('computes month ranges including leap February', () => {
    expect(monthRange('2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
  });

  it('lists inclusive date ranges and caps runaway ranges', () => {
    expect(datesBetween('2026-10-01', '2026-10-03')).toEqual(['2026-10-01', '2026-10-02', '2026-10-03']);
    expect(datesBetween('2020-01-01', '2030-01-01')).toHaveLength(400);
  });

  it('formats dates and falls back for missing values', () => {
    expect(fmtDate('2026-10-10')).toBe('Oct 10, 2026');
    expect(fmtDate(null)).toBe('—');
  });
});

describe('time helpers', () => {
  it('formats 12h and 24h clock times', () => {
    expect(fmtTime('00:05')).toBe('12:05 AM');
    expect(fmtTime('12:00')).toBe('12:00 PM');
    expect(fmtTime('18:30')).toBe('6:30 PM');
    expect(fmtTime('18:30', '24h')).toBe('18:30');
  });

  it('converts between minutes and HH:MM, wrapping past midnight', () => {
    expect(minutesOf('09:45')).toBe(585);
    expect(clockOf(585)).toBe('09:45');
    expect(clockOf(24 * 60 + 15)).toBe('00:15');
  });

  it('formats durations', () => {
    expect(fmtMinutes(45)).toBe('45m');
    expect(fmtMinutes(120)).toBe('2h');
    expect(fmtMinutes(135)).toBe('2h 15m');
    expect(fmtMinutes(-5)).toBe('0m');
  });

  it('describes relative times in both directions', () => {
    const now = 1_000_000_000_000;
    expect(relativeTime(now - 10_000, now)).toBe('just now');
    expect(relativeTime(now - 2 * 3600_000, now)).toBe('2h ago');
    expect(relativeTime(now + 3 * 86400_000, now)).toBe('in 3d');
  });

  it('clamps percentages', () => {
    expect(pct(3, 4)).toBe(75);
    expect(pct(5, 4)).toBe(100);
    expect(pct(1, 0)).toBe(0);
  });
});
