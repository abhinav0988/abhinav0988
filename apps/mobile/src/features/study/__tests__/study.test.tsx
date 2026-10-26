import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderScreen } from '@/test/render';
import { api } from '@/core/api/client';
import { StudyNotesScreen, StudyTaskScreen, StudyTopicScreen } from '../StudyScreens';
import { StudyPracticeScreen } from '../StudyPractice';
import { fromMarkdown } from '@/features/learning/noteContent';
jest.mock('@/core/api/client', () => ({
  ...jest.requireActual('@/core/api/client'),
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), del: jest.fn() },
}));
jest.mock('@/core/api/queryClient', () => ({
  queryClient: { clear: jest.fn(), invalidateQueries: jest.fn() },
  invalidateAll: jest.fn().mockResolvedValue(undefined),
}));
const get = api.get as jest.Mock,
  post = api.post as jest.Mock,
  patch = api.patch as jest.Mock;
beforeEach(() => {
  jest.clearAllMocks();
  jest.requireMock('expo-router').useLocalSearchParams.mockReturnValue({});
  get.mockResolvedValue({ items: [] });
  post.mockResolvedValue({ id: 'saved' });
});
it('saves canonical topic-linked notes without creating self-care records', async () => {
  jest.requireMock('expo-router').useLocalSearchParams.mockReturnValue({ topicId: 'topic' });
  await renderScreen(<StudyNotesScreen />);
  await fireEvent.changeText(await screen.findByLabelText('Notes Title'), 'My Study Note');
  await fireEvent.changeText(screen.getByLabelText('Notes Content'), 'Keep\nthese lines');
  await fireEvent.press(screen.getByText('Save Note'));
  await waitFor(() =>
    expect(post).toHaveBeenCalledWith('/notes', {
      title: 'My Study Note',
      content: fromMarkdown('Keep\nthese lines'),
      category: 'study',
      topicId: 'topic',
    }),
  );
});
it('retains notes draft after a failed save', async () => {
  post.mockRejectedValueOnce(Error('Network unavailable'));
  await renderScreen(<StudyNotesScreen />);
  await fireEvent.changeText(await screen.findByLabelText('Notes Title'), 'Keep draft');
  await fireEvent.press(screen.getByText('Save Note'));
  await waitFor(() => expect(post).toHaveBeenCalled());
  expect(screen.getByLabelText('Notes Title').props.value).toBe('Keep draft');
});
it('does not save a study task without topic or positive duration', async () => {
  await renderScreen(<StudyTaskScreen />);
  await fireEvent.press(await screen.findByText('Save Study Task'));
  expect(post).not.toHaveBeenCalled();
});
it('completes canonical milestones through their existing endpoint', async () => {
  jest.requireMock('expo-router').useLocalSearchParams.mockReturnValue({ id: 'topic' });
  get.mockImplementation((p: string) =>
    Promise.resolve(
      p === '/study-topics/topic'
        ? {
            id: 'topic',
            name: 'Architecture',
            category: 'backend',
            status: 'in_progress',
            milestones: [{ id: 'm1', title: 'Cache Design', done: false }],
          }
        : { items: [] },
    ),
  );
  await renderScreen(<StudyTopicScreen />);
  await fireEvent.press(await screen.findByText('Cache Design'));
  await waitFor(() => expect(patch).toHaveBeenCalledWith('/study-topics/milestones/m1', { done: true }));
});
it('answers against an owned attempt and carries the optimistic version', async () => {
  get.mockImplementation((p: string) =>
    Promise.resolve(p === '/study-practice' ? { items: [{ id: 'test', title: 'Authored Test', count: 1 }] } : { items: [] }),
  );
  const a = {
    id: 'attempt',
    title: 'Authored Test',
    version: 7,
    status: 'draft',
    answers: [null],
    questions: [{ prompt: 'A question', concept: 'Concept', options: ['Answer A', 'Answer B'] }],
  };
  post.mockResolvedValue(a);
  patch.mockResolvedValue({ ...a, version: 8, answers: [1] });
  await renderScreen(<StudyPracticeScreen />);
  await fireEvent.press(await screen.findByText('Start Authored Test'));
  await fireEvent.press(await screen.findByText('Answer B'));
  await waitFor(() => expect(patch).toHaveBeenCalledWith('/study-practice/attempts/attempt', { answers: [1], version: 7 }));
  expect(await screen.findByText('Submit Test')).toBeTruthy();
});
it('shows an explicit storage error rather than fabricated questions', async () => {
  get.mockRejectedValue(Error('Storage unavailable'));
  await renderScreen(<StudyPracticeScreen />);
  expect(await screen.findByText(/Practice storage is unavailable/)).toBeTruthy();
  expect(screen.queryByText(/binary search/i)).toBeNull();
});

it('opens web structured notes as editable Markdown and saves supported formatting in canonical format', async () => {
  jest.requireMock('expo-router').useLocalSearchParams.mockReturnValue({ id: 'note', topicId: 'topic' });
  get.mockImplementation((path: string) => Promise.resolve(path === '/notes/note'
    ? { id: 'note', title: 'Web note', topicId: 'topic', content: fromMarkdown('# Cache\n\n**Keep formatting**') }
    : { items: [] }));
  await renderScreen(<StudyNotesScreen />);
  await waitFor(() => expect(screen.getByLabelText('Notes Content').props.value).toContain('**Keep formatting**'));
  await fireEvent.press(screen.getByText('Save Note'));
  await waitFor(() => expect(patch).toHaveBeenCalledWith('/notes/note', {
    title: 'Web note', topicId: 'topic', content: fromMarkdown('# Cache\n\n**Keep formatting**'),
  }));
});
