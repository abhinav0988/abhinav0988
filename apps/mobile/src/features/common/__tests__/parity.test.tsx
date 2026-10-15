import type { Resource } from '@progressstack/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Alert } from 'react-native';
import { api } from '@/core/api/client';
import { ApplicationSummary } from '@/features/career/summaries';
import { JournalSummary } from '@/features/growth/summaries';
import { ResourceExtras } from '@/features/learning/ResourceExtras';
import { renderScreen } from '@/test/render';
import { ListField } from '@/ui/fields';

jest.mock('@/core/api/client', () => {
  const actual = jest.requireActual('@/core/api/client');
  return { ...actual, api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn(), del: jest.fn(), upload: jest.fn() } };
});
jest.mock('@/core/api/queryClient', () => ({ invalidateAll: jest.fn(() => Promise.resolve()), queryClient: { invalidateQueries: jest.fn() } }));

const get = api.get as jest.Mock;
const post = api.post as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

describe('List summaries (website stats strips)', () => {
  it('shows application stats from /applications/stats', async () => {
    get.mockResolvedValue({ total: 12, newThisMonth: 3, statusCounts: { applied: 4, technical: 2, offer: 1, selected: 1, rejected: 3 } });
    await renderScreen(<ApplicationSummary />);
    expect(await screen.findByText('12')).toBeTruthy();
    for (const [label, value] of [['New this month', '3'], ['In progress', '6'], ['Offers', '2']]) {
      expect(screen.getByText(label)).toBeTruthy();
      expect(screen.getByText(value)).toBeTruthy();
    }
    expect(get).toHaveBeenCalledWith('/applications/stats', undefined);
  });

  it('asks for the current month of journal stats', async () => {
    get.mockResolvedValue({ daily: [], byCategory: [{ category: 'work', n: 2 }, { category: 'learning', n: 5 }] });
    await renderScreen(<JournalSummary />);
    expect(await screen.findByText('Entries this month')).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
    const [, range] = get.mock.calls[0];
    expect(range.from).toMatch(/^\d{4}-\d{2}-01$/);
    expect(range.to >= range.from).toBe(true);
  });

  it('offers a retry instead of hiding a failed summary', async () => {
    get.mockRejectedValueOnce(new Error('boom')).mockResolvedValue({ total: 1, newThisMonth: 0, statusCounts: {} });
    await renderScreen(<ApplicationSummary />);
    await fireEvent.press(await screen.findByText(/Summary unavailable/));
    expect(await screen.findByText('Total')).toBeTruthy();
  });
});

describe('Resource → study plan', () => {
  const resource = { id: 'res-1', title: 'Synthetic resource', url: 'https://example.com/a', type: 'link' } as Resource;

  it('creates a new study topic when no topic is selected', async () => {
    get.mockResolvedValue({ items: [{ id: 'topic-1', name: 'Topic one' }], total: 1 });
    post.mockResolvedValue({ name: 'Synthetic resource' });
    await renderScreen(<ResourceExtras item={resource} />);
    await fireEvent.press(await screen.findByTestId('study-plan-add'));
    expect(post).toHaveBeenCalledWith('/resources/res-1/add-to-study-plan', {});
    expect(Alert.alert).toHaveBeenCalledWith('Added to study plan', 'Linked to study topic "Synthetic resource".');
  });
});

describe('Tag suggestions', () => {
  function Harness() {
    const [value, setValue] = useState<string[]>([]);
    return <ListField label="Tags" value={value} onChange={setValue} suggestions={['backend', 'react', 'redis']} />;
  }

  it('suggests matching tags and adds the tapped one', async () => {
    await renderScreen(<Harness />);
    await fireEvent.changeText(screen.getByLabelText('Add to Tags'), 're');
    expect(screen.getByText('react')).toBeTruthy();
    expect(screen.getByText('redis')).toBeTruthy();
    expect(screen.queryByText('backend')).toBeNull();
    await fireEvent.press(screen.getByText('redis'));
    expect(screen.getByLabelText('Remove redis')).toBeTruthy();
  });
});
