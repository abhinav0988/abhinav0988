import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { api } from '@/core/api/client';
import { useSalaryFilters } from '@/features/salary/api';
import { renderScreen } from '@/test/render';
import { benchmark, emptySummary, profile, roadmap, scenarios, summary } from '@/test/fixtures/salary';
import SalaryHome from '../index';
import SalaryOffers from '../offers';
import SalaryPractice from '../practice';
import SalaryProfileScreen from '../profile';
import SalaryRoadmap from '../roadmap';

jest.mock('@/core/api/client', () => {
  const actual = jest.requireActual('@/core/api/client');
  return { ...actual, api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn(), del: jest.fn(), upload: jest.fn() } };
});
jest.mock('@/core/api/queryClient', () => ({ invalidateAll: jest.fn(() => Promise.resolve()), queryClient: { invalidateQueries: jest.fn() } }));

const get = api.get as jest.Mock;
const router = jest.requireMock('expo-router').__router;
const routes: Record<string, unknown> = {};
const list = <T,>(items: T[]) => ({ items, total: items.length });

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  useSalaryFilters.setState({ type: 'total_cash', roles: [] });
  Object.assign(routes, {
    '/salary/summary': summary,
    '/salary/benchmarks': list([benchmark]),
    '/salary/offers': list([]),
    '/salary/negotiations': list([]),
    '/salary/job-posts': list([]),
    '/salary/roadmap': roadmap,
    '/salary/profile': { profile, suggestions: { currentTitle: null, currentLocation: null, experience: null } },
    '/salary/resume': { resume: null, history: [] },
    '/salary/scenarios': scenarios,
    '/salary/practice': { items: [], stats: [] },
  });
  get.mockImplementation((path: string) => (path in routes ? Promise.resolve(routes[path]) : Promise.reject(new Error(`unexpected GET ${path}`))));
});

describe('Salary hub', () => {
  it('loads the summary for the selected salary type and shows KPIs from the API', async () => {
    await renderScreen(<SalaryHome />);
    expect(await screen.findByText('Current CTC')).toBeTruthy();
    expect(get).toHaveBeenCalledWith('/salary/summary', { type: 'total_cash' });
    expect(screen.getByText('₹10 LPA')).toBeTruthy();
    expect(screen.getByText('₹9 LPA – ₹18 LPA')).toBeTruthy();
    expect(screen.getByText('+₹4 LPA')).toBeTruthy();
    expect(screen.getByTestId('scenario-target')).toBeTruthy();
  });

  it('refetches with the new type and opens sections from KPI cards', async () => {
    await renderScreen(<SalaryHome />);
    await screen.findByText('Current CTC');
    await fireEvent.press(screen.getByText('Fixed'));
    await waitFor(() => expect(get).toHaveBeenCalledWith('/salary/summary', { type: 'fixed' }));
    await fireEvent.press(screen.getByLabelText(/Active offers/));
    expect(router.push).toHaveBeenCalledWith('/salary/offers');
  });

  it('asks for a salary profile instead of inventing numbers when none exists', async () => {
    routes['/salary/summary'] = emptySummary;
    await renderScreen(<SalaryHome />);
    expect(await screen.findByText('Start with your salary profile')).toBeTruthy();
    expect(screen.getAllByText('Not set').length).toBeGreaterThan(0);
    expect(screen.getByText('Insufficient data')).toBeTruthy();
  });

  it('calculator derives the change from the user inputs only', async () => {
    await renderScreen(<SalaryHome />);
    await screen.findByTestId('salary-calculator');
    await fireEvent.changeText(screen.getByTestId('calc-expected'), '15');
    expect(screen.getByTestId('calc-pct')).toHaveTextContent('+50%');
  });
});

describe('Salary profile', () => {
  it('blocks inconsistent figures on the device and does not call the API', async () => {
    await renderScreen(<SalaryProfileScreen />);
    await fireEvent.changeText(await screen.findByLabelText(/Fixed annual salary/), '12');
    await fireEvent.press(screen.getByTestId('salary-profile-save'));
    expect(await screen.findByText('Fixed pay cannot exceed current CTC')).toBeTruthy();
    expect(api.put).not.toHaveBeenCalled();
  });

  it('saves LPA inputs as whole rupees', async () => {
    (api.put as jest.Mock).mockResolvedValue({ profile: { ...profile, targetCtc: 1_500_000 } });
    await renderScreen(<SalaryProfileScreen />);
    await fireEvent.changeText(await screen.findByLabelText(/Target salary/), '15');
    await fireEvent.press(screen.getByTestId('salary-profile-save'));
    await waitFor(() => expect(api.put).toHaveBeenCalled());
    const [path, body] = (api.put as jest.Mock).mock.calls[0];
    expect(path).toBe('/salary/profile');
    expect(body).toMatchObject({ currentCtc: 1_000_000, targetCtc: 1_500_000, experienceYears: 3, confirmed: true });
  });

  it('only enables resume analysis once enough text is pasted', async () => {
    await renderScreen(<SalaryProfileScreen />);
    const button = await screen.findByRole('button', { name: 'Analyse resume' });
    expect(button).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('resume-text'), 'x'.repeat(220));
    expect(screen.getByRole('button', { name: 'Analyse resume' })).toBeEnabled();
  });

  it('sends pasted resume text for analysis without a file', async () => {
    (api.post as jest.Mock).mockResolvedValue({ id: 'r1', analysis: {} });
    const text = 'Experience\nBackend Engineer. '.padEnd(220, 'x');
    await renderScreen(<SalaryProfileScreen />);
    await fireEvent.changeText(await screen.findByTestId('resume-text'), text);
    await fireEvent.press(screen.getByRole('button', { name: 'Analyse resume' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/salary/resume', { text, fileName: 'Pasted text' }));
    expect(api.upload).not.toHaveBeenCalled();
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Resume analysed', undefined));
  });
});

describe('Negotiation log', () => {
  const negotiation = {
    id: 'n1',
    company: 'Acme',
    discussionDate: '2026-10-11',
    initialExpectation: 1_200_000,
    firstOffer: 1_050_000,
    counterOffer: 1_150_000,
    finalOffer: null,
    nextFollowUp: '2026-10-14',
    outcome: 'open',
  };

  it('adds the follow-up to My Schedule only after confirmation', async () => {
    routes['/salary/negotiations'] = list([negotiation]);
    (Alert.alert as jest.Mock).mockImplementation((title: string, _m?: string, buttons?: { onPress?: () => void }[]) => {
      if (title === 'Add follow-up task?') buttons?.[1]?.onPress?.();
    });
    (api.post as jest.Mock).mockResolvedValue({ taskId: 't1', dueDate: '2026-10-14' });
    await renderScreen(<SalaryOffers />);
    await fireEvent.press(await screen.findByLabelText('Add follow-up to My Schedule'));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/salary/negotiations/n1/follow-up-task'));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Follow-up added', 'Added to My Schedule for Oct 14, 2026.'));
  });

  it('does not call the API when the confirmation is cancelled', async () => {
    routes['/salary/negotiations'] = list([negotiation]);
    (Alert.alert as jest.Mock).mockImplementation((_t: string, _m?: string, buttons?: { onPress?: () => void }[]) => buttons?.[0]?.onPress?.());
    await renderScreen(<SalaryOffers />);
    await fireEvent.press(await screen.findByLabelText('Add follow-up to My Schedule'));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Add follow-up task?', expect.any(String), expect.any(Array), expect.any(Object)));
    expect(api.post).not.toHaveBeenCalled();
  });
});

describe('Negotiation practice', () => {
  it('posts the answer for the current turn and shows the server feedback', async () => {
    (api.post as jest.Mock).mockResolvedValue({
      id: 'p1',
      scenario: 'expected_ctc',
      turn: 0,
      question: 'q',
      scores: { clarity: 80, professionalism: 70, strategy: 60, overall: 71 },
      strengths: ['Gave a range'],
      improvements: ['Anchor higher'],
      unsupported: [],
      honesty: [],
      suggested: 'Based on my research…',
      why: 'w',
      hindi: 'h',
      language: null,
      comparison: null,
      assessmentId: null,
      weakPointId: null,
    });
    await renderScreen(<SalaryPractice />);
    expect(await screen.findByTestId('hr-question')).toHaveTextContent('What is your expected CTC?');
    await fireEvent.changeText(screen.getByTestId('practice-answer'), 'I am looking for 14 LPA based on market data.');
    await fireEvent.press(screen.getByTestId('practice-submit'));
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith('/salary/practice', { scenario: 'expected_ctc', turn: 0, answer: 'I am looking for 14 LPA based on market data.', track: true }),
    );
    expect(await screen.findByTestId('practice-overall')).toHaveTextContent('71');
    await fireEvent.press(screen.getByText('Next HR reply'));
    expect(screen.getByTestId('hr-question')).toHaveTextContent(/That is above our budget/);
  });
});

describe('Growth roadmap', () => {
  it('plans a skill into My Schedule with a new goal', async () => {
    (api.post as jest.Mock).mockResolvedValue({ targetId: 't1', goalCreated: true, weakPointId: 'w1', tasks: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }] });
    await renderScreen(<SalaryRoadmap />);
    await fireEvent.press(await screen.findByText('Plan this skill'));
    await fireEvent.press(await screen.findByText('Add to My Schedule'));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/salary/roadmap/plan', expect.objectContaining({ skill: 'redis', createGoal: true })));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Plan added', 'Added 4 tasks to My Schedule and created a goal.'));
  });
});
