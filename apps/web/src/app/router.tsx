import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Link } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';

function page(loader: () => Promise<object>, name: string) {
  const Component = lazy(async () => ({ default: (await loader() as Record<string, ComponentType>)[name] }));
  return (
    <Suspense fallback={<div className="flex h-64 items-center justify-center text-sm text-muted-foreground">Loading...</div>}>
      <Component />
    </Suspense>
  );
}

const auth = (name: string) => page(() => import('@/features/auth/AuthPages'), name);

function NotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <p className="text-5xl font-bold text-primary">404</p>
      <p className="text-muted-foreground">This page doesn't exist.</p>
      <Link to="/" className="text-sm font-medium text-primary">
        Back to dashboard
      </Link>
    </div>
  );
}

export const router = createBrowserRouter([
  { path: '/login', element: auth('LoginPage') },
  { path: '/signup', element: auth('SignupPage') },
  { path: '/forgot-password', element: auth('ForgotPasswordPage') },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: page(() => import('@/features/dashboard/DashboardPage'), 'DashboardPage') },
      { path: 'self-care', element: page(() => import('@/features/selfCare/SelfCarePage'), 'SelfCarePage') },
      { path: 'self-care/:module', element: page(() => import('@/features/selfCare/SelfCarePage'), 'SelfCarePage') },
      { path: 'companies', element: page(() => import('@/features/jobs/CompaniesPage'), 'CompaniesPage') },
      { path: 'applications', element: page(() => import('@/features/jobs/ApplicationsPage'), 'ApplicationsPage') },
      { path: 'interviews', element: page(() => import('@/features/jobs/InterviewsPage'), 'InterviewsPage') },
      { path: 'career-intelligence', element: page(() => import('@/features/jobs/CareerIntelligence'), 'CareerIntelligence') },
      { path: 'salary-intelligence', element: page(() => import('@/features/salary/SalaryPage'), 'SalaryPage') },
      { path: 'coding-lab', element: page(() => import('@/features/assessment/CodingLab'), 'CodingLab') },
      { path: 'interview-coach', element: page(() => import('@/features/assessment/InterviewCoach'), 'InterviewCoach') },
      { path: 'interview-studio', element: page(() => import('@/features/assessment/InterviewStudio'), 'InterviewStudio') },
      { path: 'revision-center', element: page(() => import('@/features/learning/RevisionCenter'), 'RevisionCenter') },
      { path: 'learning-hub', element: page(() => import('@/features/learning/LearningHub'), 'LearningHub') },
      { path: 'practice-arena', element: page(() => import('@/features/learning/PracticeArena'), 'PracticeArena') },
      { path: 'study-plan', element: page(() => import('@/features/study/StudyPlanPage'), 'StudyPlanPage') },
      { path: 'daily-log', element: page(() => import('@/features/study/DailyLogPage'), 'DailyLogPage') },
      { path: 'targets', element: page(() => import('@/features/goals/TargetsPage'), 'TargetsPage') },
      { path: 'schedule', element: page(() => import('@/features/schedule/SchedulePage'), 'SchedulePage') },
      { path: 'tasks', element: page(() => import('@/features/goals/TasksPage'), 'TasksPage') },
      { path: 'analytics', element: page(() => import('@/features/analytics/AnalyticsPage'), 'AnalyticsPage') },
      { path: 'calendar', element: page(() => import('@/features/content/CalendarPage'), 'CalendarPage') },
      { path: 'notes', element: page(() => import('@/features/content/NotesPage'), 'NotesPage') },
      { path: 'resources', element: page(() => import('@/features/content/ResourcesPage'), 'ResourcesPage') },
      { path: 'settings', element: page(() => import('@/features/settings/SettingsPage'), 'SettingsPage') },
      { path: 'dev', element: page(() => import('@/features/dev/DevDashboardPage'), 'DevDashboardPage') },
      { path: 'code-changes', element: page(() => import('@/features/dev/CodeChangesPage'), 'CodeChangesPage') },
      { path: 'journal', element: page(() => import('@/features/dev/JournalPage'), 'JournalPage') },
      { path: 'weak-points', element: page(() => import('@/features/dev/WeakPointsPage'), 'WeakPointsPage') },
      { path: 'communication', element: page(() => import('@/features/dev/CommunicationPage'), 'CommunicationPage') },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
