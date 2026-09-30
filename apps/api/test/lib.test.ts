import { describe, expect, it } from 'vitest';
import { hashPassword, randomToken, sha256Hex, verifyPassword } from '../src/lib/crypto';
import { addDays, daysBetween, localParts, minutesBetween, paddedEpochRange, startOfMonth, startOfWeek } from '../src/lib/dates';
import { toFtsQuery } from '../src/lib/search';
import { deriveTargetStatus } from '../src/routes/targets';

describe('crypto', () => {
  it('hashes and verifies passwords', async () => {
    const stored = await hashPassword('secret1!');
    expect(stored).toMatch(/^pbkdf2\$100000\$/);
    expect(await verifyPassword('secret1!', stored)).toBe(true);
    expect(await verifyPassword('wrong', stored)).toBe(false);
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
