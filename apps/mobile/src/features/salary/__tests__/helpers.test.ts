import { salaryProfileSchema } from '@progressstack/shared';
import { lpaField, pctText, rangeText, signedLpa, toPayload } from '../components';

describe('salary form helpers (same rules as the website)', () => {
  it('shows rupees as LPA with two decimals at most', () => {
    expect(lpaField(1_250_000)).toBe('12.5');
    expect(lpaField(1_234_567)).toBe('12.35');
    expect(lpaField(null)).toBe('');
    expect(lpaField(0)).toBe('0');
  });

  it('converts LPA and number strings back, blanks to null, and keeps junk for validation to catch', () => {
    const out = toPayload({ currentCtc: '12.5', targetCtc: '', experienceYears: '3.5', noticePeriodDays: 'abc', currentTitle: 'Dev' }, ['currentCtc', 'targetCtc'], [
      'experienceYears',
      'noticePeriodDays',
    ]);
    expect(out).toEqual({ currentCtc: 1_250_000, targetCtc: null, experienceYears: 3.5, noticePeriodDays: 'abc', currentTitle: 'Dev' });
  });

  it('formats percentages, ranges and signed differences', () => {
    expect(pctText(12.5)).toBe('+12.5%');
    expect(pctText(-3)).toBe('-3%');
    expect(pctText(null)).toBe('—');
    expect(rangeText(1_000_000, 1_500_000)).toBe('₹10 – ₹15 LPA');
    expect(rangeText(null, 1_500_000)).toBe('₹15 LPA');
    expect(signedLpa(-250_000)).toBe('−₹2.5 LPA');
  });
});

describe('salary profile validation (shared schema used before PUT /salary/profile)', () => {
  it('accepts a consistent profile', () => {
    const payload = toPayload({ currentCtc: '10', fixedAnnual: '9', variableAnnual: '1', minAcceptable: '12', targetCtc: '14', aspirationalCtc: '18', confirmed: true }, [
      'currentCtc',
      'fixedAnnual',
      'variableAnnual',
      'minAcceptable',
      'targetCtc',
      'aspirationalCtc',
    ]);
    expect(salaryProfileSchema.safeParse(payload).success).toBe(true);
  });

  it('rejects fixed pay above CTC and a target below the minimum', () => {
    const payload = toPayload({ currentCtc: '10', fixedAnnual: '11', minAcceptable: '15', targetCtc: '12' }, ['currentCtc', 'fixedAnnual', 'minAcceptable', 'targetCtc']);
    const res = salaryProfileSchema.safeParse(payload);
    expect(res.success).toBe(false);
    if (!res.success) {
      const paths = res.error.issues.map((i) => i.path[0]);
      expect(paths).toEqual(expect.arrayContaining(['fixedAnnual', 'targetCtc']));
    }
  });

  it('rejects non-numeric amounts', () => {
    const payload = toPayload({ currentCtc: 'lots' }, ['currentCtc']);
    expect(salaryProfileSchema.safeParse(payload).success).toBe(false);
  });
});
