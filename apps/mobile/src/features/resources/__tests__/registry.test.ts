import type { ZodTypeAny } from 'zod';
import { buildPayload, initialValues, toFieldValue, zodErrors } from '../form';
import { getResource, RESOURCES } from '../registry';

/** Unwraps effects/optional/default wrappers down to the object shape of a shared schema. */
function shapeOf(schema: ZodTypeAny): Record<string, unknown> | null {
  type Node = { shape?: Record<string, unknown>; _def?: { shape?: () => Record<string, unknown>; schema?: Node; innerType?: Node; left?: Node } };
  let s: Node | null = schema as unknown as Node;
  for (let i = 0; i < 10 && s; i++) {
    if (typeof s.shape === 'object' && s.shape) return s.shape;
    if (typeof s._def?.shape === 'function') return s._def.shape();
    s = s._def?.schema ?? s._def?.innerType ?? s._def?.left ?? null;
  }
  return null;
}

describe('resource registry', () => {
  it('has unique keys and endpoints', () => {
    const keys = RESOURCES.map((r) => r.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const r of RESOURCES) expect(r.endpoint.startsWith('/')).toBe(true);
  });

  // Zod strips unknown keys, so a field that is neither in the schema nor converted by `beforeParse` is silently lost.
  it.each(RESOURCES.map((r) => [r.key, r] as const))('%s: every form field reaches the shared API schema', (_key, config) => {
    const shape = shapeOf(config.schema);
    expect(shape).not.toBeNull();
    const reaches = (name: string) => {
      if (name in shape!) return true;
      const converted = config.beforeParse?.({ [name]: ['x'] }) ?? {};
      return !(name in converted) && Object.keys(converted).every((k) => k in shape!);
    };
    expect(config.fields.filter((f) => !reaches(f.name)).map((f) => f.name)).toEqual([]);
  });

  it.each(RESOURCES.map((r) => [r.key, r] as const))('%s: relation fields point at registered resources', (_key, config) => {
    for (const f of config.fields.filter((x) => x.type === 'relation')) expect(getResource(f.relation)).toBeDefined();
  });

  it.each(RESOURCES.map((r) => [r.key, r] as const))('%s: required fields reject an empty create', (_key, config) => {
    if (config.canCreate === false || !config.fields.some((f) => f.required && f.type !== 'switch')) return;
    const res = buildPayload(config, Object.fromEntries(config.fields.map((f) => [f.name, f.type === 'switch' ? false : ''])), 'create');
    expect(res.ok).toBe(false);
  });
});

describe('form value conversion', () => {
  it('turns API values into editable control values', () => {
    expect(toFieldValue({ name: 'n', label: 'N', type: 'number' }, 12)).toBe('12');
    expect(toFieldValue({ name: 't', label: 'T', type: 'tags' }, null)).toEqual([]);
    expect(toFieldValue({ name: 's', label: 'S', type: 'switch' }, 1)).toBe(true);
    expect(toFieldValue({ name: 'd', label: 'D', type: 'datetime' }, 'bad')).toBeNull();
  });

  it('maps the first Zod issue per field to a readable message', () => {
    expect(
      zodErrors([
        { path: ['status'], message: 'Invalid enum value. Expected a | b' },
        { path: ['status'], message: 'second' },
        { path: [], message: 'Whole form' },
      ]),
    ).toEqual({ status: 'Choose one of the options', _form: 'Whole form' });
  });
});

describe('fields whose form value differs from the API shape', () => {
  it('code change: file paths entered as a list are sent as file objects', () => {
    const changes = getResource('code-changes')!;
    const values = {
      ...initialValues(changes),
      microserviceId: '00000000-0000-4000-8000-000000000001',
      title: 'Fix retry',
      purpose: 'Retries stopped after one attempt',
      files: ['src/a.ts', 'src/b.ts'],
    };
    const res = buildPayload(changes, values, 'create');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.files).toEqual([expect.objectContaining({ path: 'src/a.ts', sortOrder: 0 }), expect.objectContaining({ path: 'src/b.ts', sortOrder: 1 })]);
  });

  it('goal: editing starts from the stored status, not the progress-derived one', () => {
    const goals = getResource('targets')!;
    const values = initialValues(goals, { title: 'G', status: 'completed', storedStatus: 'in_progress', currentValue: 10, targetValue: 10 } as never);
    expect(values.status).toBe('in_progress');
  });

  it('salary lists have no search box (their API routes define no search columns)', () => {
    for (const key of ['salary-benchmarks', 'salary-offers', 'salary-negotiations', 'salary-job-posts']) expect(getResource(key)!.searchable).toBe(false);
  });

  it('goal: current value is only editable when progress is not tracked automatically', () => {
    const field = getResource('targets')!.fields.find((f) => f.name === 'currentValue')!;
    expect(field.visible?.({ autoTrack: true })).toBe(false);
    expect(field.visible?.({ autoTrack: false })).toBe(true);
  });
});

describe('salary money codec (LPA in forms, rupees in the API)', () => {
  const offers = getResource('salary-offers')!;
  const benchmarks = getResource('salary-benchmarks')!;

  it('shows stored rupees as LPA when editing', () => {
    const values = initialValues(offers, { company: 'Acme', role: 'SDE', status: 'received', fixedAnnual: 1_250_000, variableAnnual: 150_000 } as never);
    expect(values.fixedAnnual).toBe('12.5');
    expect(values.variableAnnual).toBe('1.5');
  });

  it('sends whole rupees after validation', () => {
    const values = { ...initialValues(offers), company: 'Acme', role: 'Backend Engineer', status: 'received', fixedAnnual: '12.5', variableAnnual: '1.25' };
    const res = buildPayload(offers, values, 'create');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.fixedAnnual).toBe(1_250_000);
      expect(res.data.variableAnnual).toBe(125_000);
    }
  });

  it('rejects a benchmark whose range is inverted (server rule enforced on the device)', () => {
    const values = {
      ...initialValues(benchmarks),
      role: 'Node.js Developer',
      location: 'Hyderabad',
      source: 'recruiter',
      minAnnual: '20',
      maxAnnual: '10',
    };
    const res = buildPayload(benchmarks, values, 'create');
    expect(res.ok).toBe(false);
  });

  it('hides the source URL for recruiter-sourced benchmarks', () => {
    const field = benchmarks.fields.find((f) => f.name === 'sourceUrl')!;
    expect(field.visible?.({ source: 'recruiter' })).toBe(false);
    expect(field.visible?.({ source: 'glassdoor' })).toBe(true);
  });
});
