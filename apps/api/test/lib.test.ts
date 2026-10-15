import { describe, expect, it } from 'vitest';
import { hashPassword, randomToken, sha256Hex, verifyPassword } from '../src/lib/crypto';
import { addDays, daysBetween, localParts, minutesBetween, paddedEpochRange, startOfMonth, startOfWeek } from '../src/lib/dates';
import { allowsByFrequency, inQuietHours, minutesOf } from '../src/lib/quietHours';
import { toFtsQuery } from '../src/lib/search';
import { deriveTargetStatus } from '../src/routes/targets';

describe('crypto', () => {
  it('hashes and verifies passwords', async () => {
    const stored = await hashPassword('secret1!');
    expect(stored).toMatch(/^pbkdf2\$100000\$/);
    expect(await verifyPassword('secret1!', stored)).toBe(true);
    expect(await verifyPassword('wrong', stored)).toBe(false);
  });

  it('verifies a known PBKDF2-SHA256 vector, so existing stored hashes keep working', async () => {
    const stored = 'pbkdf2$100000$AAECAwQFBgcICQoLDA0ODw==$p7UMFzsf6O3uZq3dV+mBWFvkpotUdRlG3IICup5D1vo=';
    expect(await verifyPassword('secret1!', stored)).toBe(true);
    expect(await verifyPassword('secret1?', stored)).toBe(false);
  });

  it('salts every hash', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });

  it('rejects malformed stored hashes', async () => {
    expect(await verifyPassword('x', 'bcrypt$10$abc')).toBe(false);
    expect(await verifyPassword('x', '')).toBe(false);
  });

  it('creates url-safe random tokens', () => {
    const t = randomToken();
    expect(t).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(t).not.toBe(randomToken());
  });

  it('computes sha256 hex digests', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('dates', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('counts days between dates', () => {
    expect(daysBetween('2026-09-01', '2026-09-30')).toBe(29);
    expect(daysBetween('2026-09-30', '2026-09-01')).toBe(-29);
  });

  it('finds the start of week for both week-start settings', () => {
    // 2026-09-30 is a Wednesday
    expect(startOfWeek('2026-09-30')).toBe('2026-09-28');
    expect(startOfWeek('2026-09-30', 'sunday')).toBe('2026-09-27');
    expect(startOfWeek('2026-09-28')).toBe('2026-09-28');
  });

  it('finds the start of month', () => {
    expect(startOfMonth('2026-09-30')).toBe('2026-09-01');
  });

  it('converts timestamps to local dates in a timezone', () => {
    const ms = Date.parse('2026-09-30T20:00:00Z');
    expect(localParts(ms, 'UTC')).toEqual({ date: '2026-09-30', time: '20:00' });
    expect(localParts(ms, 'Asia/Kolkata')).toEqual({ date: '2026-10-01', time: '01:30' });
    expect(localParts(ms, 'Not/AZone').date).toBe('2026-09-30');
  });

  it('CAL-007: near-midnight events land on the correct local calendar day', () => {
    // 2026-10-01 00:30 IST == 2026-09-30 19:00 UTC
    const istMidnight = Date.parse('2026-09-30T19:00:00Z');
    expect(localParts(istMidnight, 'Asia/Kolkata')).toEqual({ date: '2026-10-01', time: '00:30' });
    expect(localParts(istMidnight, 'UTC')).toEqual({ date: '2026-09-30', time: '19:00' });
    // 2026-10-01 00:30 EDT == 2026-10-01 04:30 UTC
    const edtMidnight = Date.parse('2026-10-01T04:30:00Z');
    expect(localParts(edtMidnight, 'America/New_York')).toEqual({ date: '2026-10-01', time: '00:30' });
    expect(localParts(edtMidnight, 'UTC')).toEqual({ date: '2026-10-01', time: '04:30' });
    const [from, to] = paddedEpochRange('2026-10-01', '2026-10-01');
    expect(istMidnight).toBeGreaterThanOrEqual(from);
    expect(istMidnight).toBeLessThan(to);
    expect(edtMidnight).toBeGreaterThanOrEqual(from);
    expect(edtMidnight).toBeLessThan(to);
  });

  it('pads epoch ranges by a day on each side', () => {
    const [from, to] = paddedEpochRange('2026-09-10', '2026-09-12');
    expect(new Date(from).toISOString()).toBe('2026-09-09T00:00:00.000Z');
    expect(new Date(to).toISOString()).toBe('2026-09-14T00:00:00.000Z');
  });

  it('computes minutes between HH:MM times', () => {
    expect(minutesBetween('09:15', '11:00')).toBe(105);
  });
});

describe('toFtsQuery', () => {
  it('builds quoted prefix terms', () => {
    expect(toFtsQuery('Google Engineer')).toBe('"google"* "engineer"*');
  });

  it('strips FTS operators and punctuation', () => {
    expect(toFtsQuery('sys-design "OR" NEAR(')).toBe('"sys"* "design"* "or"* "near"*');
  });

  it('returns null for empty input', () => {
    expect(toFtsQuery('  ***  ')).toBeNull();
  });

  it('caps the number of terms', () => {
    expect(toFtsQuery('a b c d e f g h i j')?.split(' ')).toHaveLength(8);
  });
});

describe('deriveTargetStatus', () => {
  const target = { id: 't1', status: 'in_progress', targetValue: 10, startDate: '2026-09-01', targetDate: '2026-09-30' };

  it('is completed when the value is reached or stored as completed', () => {
    expect(deriveTargetStatus(target, 10, '2026-09-15')).toBe('completed');
    expect(deriveTargetStatus({ ...target, status: 'completed' }, 2, '2026-09-15')).toBe('completed');
  });

  it('is overdue after the target date', () => {
    expect(deriveTargetStatus(target, 5, '2026-10-01')).toBe('overdue');
  });

  it('is behind when progress lags elapsed time by more than 25%', () => {
    expect(deriveTargetStatus(target, 1, '2026-09-25')).toBe('behind');
  });

  it('is in progress when on pace', () => {
    expect(deriveTargetStatus(target, 5, '2026-09-15')).toBe('in_progress');
    expect(deriveTargetStatus(target, 0, '2026-09-01')).toBe('in_progress');
  });
});

describe('quiet hours & digest frequency', () => {
  it('parses HH:MM into minutes', () => {
    expect(minutesOf('00:00')).toBe(0);
    expect(minutesOf('09:30')).toBe(9 * 60 + 30);
    expect(minutesOf('23:59')).toBe(23 * 60 + 59);
  });

  it('detects overnight quiet windows', () => {
    // 2026-06-15 23:00 UTC = 23:00 in UTC
    const late = Date.parse('2026-06-15T23:00:00Z');
    const early = Date.parse('2026-06-16T06:00:00Z');
    const midday = Date.parse('2026-06-16T12:00:00Z');
    expect(inQuietHours(late, 'UTC', '22:00', '07:00')).toBe(true);
    expect(inQuietHours(early, 'UTC', '22:00', '07:00')).toBe(true);
    expect(inQuietHours(midday, 'UTC', '22:00', '07:00')).toBe(false);
  });

  it('gates daily digests to 09:00 local', () => {
    const nine = Date.parse('2026-06-15T09:15:00Z');
    const ten = Date.parse('2026-06-15T10:15:00Z');
    expect(allowsByFrequency(nine, 'UTC', 'monday', 'daily')).toBe(true);
    expect(allowsByFrequency(ten, 'UTC', 'monday', 'daily')).toBe(false);
    expect(allowsByFrequency(ten, 'UTC', 'monday', 'hourly')).toBe(true);
  });
});
