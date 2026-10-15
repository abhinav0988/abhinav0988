import { buildPayload, initialValues } from '@/features/resources/form';
import { getResource } from '@/features/resources/registry';

describe('journal form', () => {
  const journal = getResource('journal')!;

  it('sends reflection items entered on create', () => {
    const values = {
      ...initialValues(journal),
      title: 'Shipped the queue fix',
      entryDate: '2026-10-10',
      category: 'work',
      items_learned: ['Idempotency keys'],
      items_challenge: ['Flaky test'],
      items_next_step: ['Add retry metrics'],
    };
    const res = buildPayload(journal, values, 'create');
    expect(res.ok).toBe(true);
    if (res.ok)
      expect(res.data.items).toEqual([
        { kind: 'learned', text: 'Idempotency keys' },
        { kind: 'challenge', text: 'Flaky test' },
        { kind: 'next_step', text: 'Add retry metrics' },
      ]);
  });

  it('does not send items on edit (they are edited one by one on the detail screen)', () => {
    const res = buildPayload(journal, { ...initialValues(journal), title: 'T', entryDate: '2026-10-10', category: 'work' }, 'edit');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.items).toBeUndefined();
  });
});
