import { Link } from 'react-router';
import {
  BookOpen,
  CheckSquare,
  Code2,
  Flame,
  Layers,
  MessageSquare,
  NotebookPen,
  Plus,
  Server,
  Target as TargetIcon,
  TriangleAlert,
} from 'lucide-react';
import { labelOf, type Target } from '@progressstack/shared';
import { fmtDate, fmtMinutes, greeting, pct, relativeDay, timeAgo } from '@/lib/format';
import { useApiQuery } from '@/lib/queries';
import { CategoryArtwork } from '@/components/shared/CategoryArtwork';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardHeader, EmptyState, Progress, Skeleton } from '@/components/ui/misc';
import { StatusBadge } from '@/components/shared/badges';
import { BarChart, DonutChart, HBarList } from '@/components/shared/charts';
import { QueryError } from '@/components/shared/QueryState';
import { StatCard } from '@/components/shared/StatCard';
import { useAuth } from '@/features/auth/AuthProvider';

type FocusItem = { id: string; kind: string; title: string; href: string; priority: number };

type DevDashboard = {
  today: string;
  kpis: {
    codeChangesThisWeek: number;
    microservicesThisWeek: number;
    environments: number;
    tasksDone: number;
    tasksTotal: number;
    studyTodayMin: number;
    journalToday: number;
    communicationToday?: number;
    weakPointPracticeToday?: number;
  };
  todayGlance: {
    codeChangesToday: number;
    studyTodayMin: number;
    tasksCompletedToday: number;
    tasksTotalToday: number;
    journalToday: number;
    weakPointPracticeToday: number;
    communicationToday: number;
  };
  todayFocus: FocusItem[];
  weekStats: {
    codeChanges: number;
    filesChanged: number;
    studyMin: number;
    tasksCompleted: number;
    journalEntries: number;
    communication: number;
  };
  streaks: {
    coding: number;
    study: number;
    journaling: number;
    communication: number;
    taskCompletion: number;
  };
  weeklyActivity: { date: string; codeChanges: number; filesChanged: number }[];
  studyProgress: { todayMin: number; weekMin: number; goalMin: number; streak: number };
  communicationPractice: { today: number; week: number; streak: number; dueReview: number };
  recentChanges: {
    id: string;
    environment: string;
    purpose: string;
    title?: string;
    ticket: string | null;
    changeType: string | null;
    status: string;
    additions: number;
    deletions: number;
    changedAt: number;
    microserviceName: string;
    fileCount: number;
  }[];
  byService: { name: string; n: number }[];
  byEnvironment: { environment: string; n: number }[];
  recentJournal: { id: string; entryDate: string; title: string; body: string | null; category: string; createdAt: number }[];
  goals: Target[];
  weakPoints: { id: string; title: string; description: string | null; progress: number; status: string }[];
  upcomingTasks: { id: string; title: string; priority: string | null; dueDate: string | null; done: boolean }[];
};

const QUICK_ACTIONS = [
  { to: '/code-changes?new=1', label: 'Log Code Change', icon: Code2 },
  { to: '/journal?new=1', label: 'Write Journal', icon: NotebookPen },
  { to: '/weak-points?new=1', label: 'Add Weak Point', icon: TriangleAlert },
  { to: '/communication?new=1', label: 'Practice Communication', icon: MessageSquare },
  { to: '/daily-log?new=1', label: 'Add Study Log', icon: BookOpen },
  { to: '/tasks?new=1', label: 'Add Task', icon: CheckSquare },
] as const;

export function DevDashboardPage() {
  const { user } = useAuth();
  const { data, isError, error, refetch, isLoading } = useApiQuery<DevDashboard>(['dashboard', 'dev'], '/dashboard/dev');

  return (
    <div data-testid="dev-dashboard" className="w-full min-w-0 max-w-full">
      {/* Hero */}
      <div className="page-hero mb-5 flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <CategoryArtwork category="dev" className="page-hero-art" />
        <div className="relative z-10 min-w-0">
          <p className="font-mono text-xs text-emerald-700 dark:text-emerald-400">~/dev-dashboard $</p>
          <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
            {greeting()}, {user?.fullName.split(' ')[0]}
          </h1>
          <p className="text-sm text-muted-foreground">Track your code, learning and growth.</p>
        </div>
      </div>

      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : isLoading || !data ? (
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Quick Actions */}
          <section>
            <h2 className="mb-3 text-sm font-semibold tracking-tight">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
              {QUICK_ACTIONS.map((a) => (
                <Link
                  key={a.to}
                  to={a.to}
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'h-auto min-h-11 flex-col items-start justify-center gap-1.5 whitespace-normal px-3 py-3 text-left',
                  )}
                >
                  <a.icon className="size-4 text-primary" />
                  <span className="text-xs font-medium leading-snug">{a.label}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Today at a Glance */}
          <section>
            <h2 className="mb-3 text-sm font-semibold tracking-tight">Today at a Glance</h2>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-7">
              <StatCard icon={<Code2 />} label="Code Changes" value={data.todayGlance.codeChangesToday} tone="blue" />
              <StatCard icon={<BookOpen />} label="Study" value={fmtMinutes(data.todayGlance.studyTodayMin)} tone="amber" />
              <StatCard
                icon={<CheckSquare />}
                label="Tasks"
                value={`${data.todayGlance.tasksCompletedToday}/${data.todayGlance.tasksTotalToday}`}
                tone="green"
              />
              <StatCard icon={<NotebookPen />} label="Journal" value={data.todayGlance.journalToday} tone="indigo" />
              <StatCard icon={<TriangleAlert />} label="Weak Practice" value={data.todayGlance.weakPointPracticeToday} tone="red" />
              <StatCard icon={<MessageSquare />} label="Communication" value={data.todayGlance.communicationToday} tone="violet" />
              <StatCard icon={<Server />} label="Week Services" value={data.kpis.microservicesThisWeek} sub="Touched" tone="teal" />
            </div>
          </section>

          {/* Today's Focus */}
          <Card className="min-w-0 overflow-hidden">
            <CardHeader title="Today's Focus" subtitle="Highest-priority items for today" />
            {data.todayFocus.length ? (
              <ul className="divide-y px-3 pb-3 sm:px-5">
                {data.todayFocus.map((f) => (
                  <li key={f.id}>
                    <Link to={f.href} className="flex min-w-0 items-center gap-3 py-2.5 hover:text-primary">
                      <span className="size-2 shrink-0 rounded-full bg-primary" />
                      <span className="min-w-0 flex-1 truncate text-sm">{f.title}</span>
                      <StatusBadge value={f.kind} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="You're clear for today" description="No overdue tasks, reviews, or missing journal entry." />
            )}
          </Card>

          {/* Quick Stats This Week */}
          <section>
            <h2 className="mb-3 text-sm font-semibold tracking-tight">Quick Stats This Week</h2>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-6">
              <StatCard icon={<Code2 />} label="Code Changes" value={data.weekStats.codeChanges} tone="blue" />
              <StatCard icon={<Layers />} label="Files Changed" value={data.weekStats.filesChanged} tone="violet" />
              <StatCard icon={<BookOpen />} label="Study" value={fmtMinutes(data.weekStats.studyMin)} tone="amber" />
              <StatCard icon={<CheckSquare />} label="Tasks Done" value={data.weekStats.tasksCompleted} tone="green" />
              <StatCard icon={<NotebookPen />} label="Journal" value={data.weekStats.journalEntries} tone="indigo" />
              <StatCard icon={<MessageSquare />} label="Communication" value={data.weekStats.communication} tone="teal" />
            </div>
          </section>

          {/* Streaks */}
          <section>
            <h2 className="mb-3 text-sm font-semibold tracking-tight">Streaks</h2>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-5">
              {(
                [
                  ['Coding', data.streaks.coding],
                  ['Study', data.streaks.study],
                  ['Journaling', data.streaks.journaling],
                  ['Communication', data.streaks.communication],
                  ['Tasks', data.streaks.taskCompletion],
                ] as const
              ).map(([label, value]) => (
                <Card key={label} className="flex items-center gap-3 p-4">
                  <div className="grid size-10 place-items-center rounded-xl bg-orange-500/15 text-orange-700 dark:text-orange-400">
                    <Flame className="size-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-lg font-semibold tabular-nums">
                      {value} {value === 1 ? 'day' : 'days'}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          {/* Recent Code / Journal / Weak Points */}
          <div className="grid min-w-0 gap-3 sm:gap-4 lg:grid-cols-3">
            <Card className="min-w-0 max-w-full overflow-hidden lg:col-span-2">
              <CardHeader title="Recent Code Changes" action={<Link to="/code-changes" className="text-xs text-primary">View all</Link>} />
              <div className="min-w-0 overflow-x-auto px-1 pb-3 sm:px-2">
                {data.recentChanges.length ? (
                  <table className="w-full min-w-[28rem] text-sm">
                    <thead>
                      <tr className="text-left text-xs text-muted-foreground">
                        <th className="px-2 py-2 font-medium sm:px-3">Service</th>
                        <th className="px-2 py-2 font-medium sm:px-3">Title</th>
                        <th className="px-2 py-2 font-medium sm:px-3">Env</th>
                        <th className="px-2 py-2 font-medium sm:px-3">Diff</th>
                        <th className="px-2 py-2 font-medium sm:px-3">When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentChanges.map((c) => (
                        <tr key={c.id} className="border-t">
                          <td className="px-2 py-2.5 font-mono text-xs sm:px-3">{c.microserviceName}</td>
                          <td className="max-w-64 px-2 py-2.5 sm:px-3">
                            <Link to={`/code-changes?id=${c.id}`} className="line-clamp-1 hover:text-primary">
                              {c.ticket && <span className="mr-1 font-mono text-xs text-muted-foreground">{c.ticket}</span>}
                              {c.title || c.purpose}
                            </Link>
                          </td>
                          <td className="px-2 py-2.5 sm:px-3">
                            <StatusBadge value={c.environment} />
                          </td>
                          <td className="px-2 py-2.5 font-mono text-xs whitespace-nowrap sm:px-3">
                            <span className="text-emerald-700 dark:text-emerald-400">+{c.additions}</span> <span className="text-red-600 dark:text-red-400">-{c.deletions}</span>
                            <span className="ml-1 text-muted-foreground">({c.fileCount} files)</span>
                          </td>
                          <td className="px-2 py-2.5 text-xs whitespace-nowrap text-muted-foreground sm:px-3">{timeAgo(c.changedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <EmptyState
                    icon={<Code2 />}
                    title="No code changes yet"
                    description="Log what you shipped across microservices."
                    action={
                      <Link to="/code-changes?new=1" className={cn(buttonVariants({ variant: 'gradient' }), 'h-9')}>
                        <Plus /> Log Code Change
                      </Link>
                    }
                  />
                )}
              </div>
            </Card>

            <Card className="min-w-0 max-w-full overflow-hidden">
              <CardHeader title="Recent Journal" action={<Link to="/journal" className="text-xs text-primary">Open</Link>} />
              {data.recentJournal.length ? (
                <ul className="space-y-1 px-2 pb-4 sm:px-3">
                  {data.recentJournal.map((j) => (
                    <li key={j.id}>
                      <Link to={`/journal?date=${j.entryDate}`} className="block rounded-xl px-2 py-2 hover:bg-muted">
                        <div className="flex min-w-0 items-center justify-between gap-2">
                          <p className="min-w-0 truncate text-sm font-medium">{j.title}</p>
                          <span className="shrink-0 text-xs text-muted-foreground">{relativeDay(j.entryDate)}</span>
                        </div>
                        <p className="line-clamp-1 text-xs text-muted-foreground">{j.body ?? labelOf(j.category)}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={<NotebookPen />}
                  title="No journal entries"
                  description="Reflect on what you learned today."
                  action={
                    <Link to="/journal?new=1" className={cn(buttonVariants({ variant: 'gradient' }), 'h-9')}>
                      <Plus /> Write Journal
                    </Link>
                  }
                />
              )}
            </Card>

            <Card className="min-w-0 max-w-full overflow-hidden lg:col-span-3">
              <CardHeader title="Weak Points" icon={<TriangleAlert className="size-4" />} action={<Link to="/weak-points" className="text-xs text-primary">Manage</Link>} />
              {data.weakPoints.length ? (
                <ul className="grid gap-3 px-3 pb-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-3">
                  {data.weakPoints.map((w) => (
                    <li key={w.id} className="min-w-0 rounded-xl border p-3">
                      <div className="mb-1 flex min-w-0 justify-between gap-2 text-sm">
                        <span className="min-w-0 truncate font-medium">{w.title}</span>
                        <StatusBadge value={w.status} />
                      </div>
                      <Progress value={w.progress} barClassName={w.progress >= 70 ? 'bg-emerald-500' : w.progress >= 40 ? 'bg-amber-500' : 'bg-red-500'} />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={<TriangleAlert />}
                  title="No weak points tracked"
                  description="Add skill gaps you want to close."
                  action={
                    <Link to="/weak-points?new=1" className={cn(buttonVariants({ variant: 'gradient' }), 'h-9')}>
                      <Plus /> Add Weak Point
                    </Link>
                  }
                />
              )}
            </Card>
          </div>

          {/* Microservice Activity + Environment */}
          <div className="grid min-w-0 gap-3 sm:gap-4 lg:grid-cols-2">
            <Card className="min-w-0 max-w-full overflow-hidden">
              <CardHeader title="Microservice Activity" icon={<Layers className="size-4" />} />
              <div className="min-w-0 px-3 pb-4 sm:px-5 sm:pb-5">
                {data.byService.length ? (
                  <HBarList items={data.byService.slice(0, 8).map((s) => ({ key: s.name, label: <span className="font-mono text-xs">{s.name}</span>, value: s.n }))} />
                ) : (
                  <EmptyState title="No microservice activity" description="Log code changes against services." action={<Link to="/code-changes?new=1" className={cn(buttonVariants({ variant: 'outline' }), 'h-9')}><Plus /> Log Change</Link>} />
                )}
              </div>
            </Card>

            <Card className="min-w-0 max-w-full overflow-hidden">
              <CardHeader title="Environment Distribution" />
              <div className="min-w-0 px-3 pb-4 sm:px-5 sm:pb-5">
                {data.byEnvironment.length ? (
                  <DonutChart
                    data={data.byEnvironment.map((e) => ({ key: e.environment, label: labelOf(e.environment), value: e.n }))}
                    centerValue={data.byEnvironment.reduce((s, e) => s + e.n, 0)}
                    centerLabel="Changes"
                    size={120}
                    className="justify-center sm:justify-start"
                  />
                ) : (
                  <EmptyState title="No environment data" description="Deploy and log changes across DEV / UAT / PROD." />
                )}
              </div>
            </Card>
          </div>

          {/* Weekly Development Activity */}
          <Card className="min-w-0 overflow-hidden">
            <CardHeader title="Weekly Development Activity" subtitle="Code changes and files touched this week" />
            <div className="px-3 pb-4 sm:px-5 sm:pb-5">
              {data.weeklyActivity.some((d) => d.codeChanges > 0 || d.filesChanged > 0) ? (
                <BarChart
                  data={data.weeklyActivity.map((d) => ({
                    date: d.date,
                    changes: d.codeChanges,
                    files: d.filesChanged,
                  }))}
                  xKey="date"
                  formatX={(d) => fmtDate(d, 'EEE')}
                  series={[
                    { key: 'changes', label: 'Changes', color: '#3b82f6' },
                    { key: 'files', label: 'Files', color: '#8b5cf6' },
                  ]}
                  legend
                  height={200}
                />
              ) : (
                <EmptyState
                  icon={<Code2 />}
                  title="Quiet week so far"
                  description="Log a code change to start the weekly activity chart."
                  action={
                    <Link to="/code-changes?new=1" className={cn(buttonVariants({ variant: 'gradient' }), 'h-9')}>
                      <Plus /> Log Code Change
                    </Link>
                  }
                />
              )}
            </div>
          </Card>

          {/* Study Progress + Communication Practice */}
          <div className="grid min-w-0 gap-3 sm:gap-4 lg:grid-cols-2">
            <Card className="min-w-0 overflow-hidden">
              <CardHeader title="Study Progress" action={<Link to="/study-plan" className="text-xs text-primary">Study plan</Link>} />
              <div className="space-y-4 px-4 pb-5 sm:px-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border p-3">
                    <p className="text-xs text-muted-foreground">Today</p>
                    <p className="text-lg font-semibold">{fmtMinutes(data.studyProgress.todayMin)}</p>
                  </div>
                  <div className="rounded-xl border p-3">
                    <p className="text-xs text-muted-foreground">This week</p>
                    <p className="text-lg font-semibold">{fmtMinutes(data.studyProgress.weekMin)}</p>
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span>Daily goal</span>
                    <span className="tabular-nums text-muted-foreground">
                      {fmtMinutes(data.studyProgress.todayMin)} / {fmtMinutes(data.studyProgress.goalMin)}
                    </span>
                  </div>
                  <Progress value={pct(data.studyProgress.todayMin, data.studyProgress.goalMin)} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Study streak: <span className="font-medium text-foreground">{data.studyProgress.streak} days</span>
                </p>
                {data.studyProgress.todayMin === 0 && (
                  <Link to="/daily-log?new=1" className={cn(buttonVariants({ variant: 'outline' }), 'h-9 w-full sm:w-auto')}>
                    <Plus /> Add Study Log
                  </Link>
                )}
              </div>
            </Card>

            <Card className="min-w-0 overflow-hidden">
              <CardHeader title="Communication Practice" action={<Link to="/communication" className="text-xs text-primary">Open</Link>} />
              <div className="space-y-4 px-4 pb-5 sm:px-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border p-3">
                    <p className="text-xs text-muted-foreground">Today</p>
                    <p className="text-lg font-semibold">{data.communicationPractice.today}</p>
                  </div>
                  <div className="rounded-xl border p-3">
                    <p className="text-xs text-muted-foreground">This week</p>
                    <p className="text-lg font-semibold">{data.communicationPractice.week}</p>
                  </div>
                  <div className="rounded-xl border p-3">
                    <p className="text-xs text-muted-foreground">Streak</p>
                    <p className="text-lg font-semibold">{data.communicationPractice.streak} days</p>
                  </div>
                  <div className="rounded-xl border p-3">
                    <p className="text-xs text-muted-foreground">Due review</p>
                    <p className="text-lg font-semibold">{data.communicationPractice.dueReview}</p>
                  </div>
                </div>
                {data.communicationPractice.today === 0 && (
                  <Link to="/communication?new=1" className={cn(buttonVariants({ variant: 'outline' }), 'h-9 w-full sm:w-auto')}>
                    <Plus /> Practice Communication
                  </Link>
                )}
              </div>
            </Card>
          </div>

          {/* Tasks & Goals */}
          <div className="grid min-w-0 gap-3 sm:gap-4 lg:grid-cols-2">
            <Card className="min-w-0 max-w-full overflow-hidden">
              <CardHeader title="Upcoming Tasks" action={<Link to="/tasks" className="text-xs text-primary">All tasks</Link>} />
              {data.upcomingTasks.length ? (
                <ul className="divide-y px-3 pb-3 sm:px-5">
                  {data.upcomingTasks.map((t) => (
                    <li key={t.id} className="flex min-w-0 items-center gap-2 py-2.5 sm:gap-3">
                      <span className="size-2 shrink-0 rounded-full bg-primary" />
                      <span className="min-w-0 flex-1 truncate text-sm">{t.title}</span>
                      {t.priority && <StatusBadge value={t.priority} />}
                      <span className="shrink-0 text-right text-xs text-muted-foreground sm:w-20">
                        {t.dueDate ? fmtDate(t.dueDate, 'dd MMM') : 'No date'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={<CheckSquare />}
                  title="No open tasks"
                  description="Add a task to stay on track."
                  action={
                    <Link to="/tasks?new=1" className={cn(buttonVariants({ variant: 'gradient' }), 'h-9')}>
                      <Plus /> Add Task
                    </Link>
                  }
                />
              )}
            </Card>

            <Card className="min-w-0 max-w-full overflow-hidden">
              <CardHeader title="Goals" icon={<TargetIcon className="size-4" />} action={<Link to="/targets" className="text-xs text-primary">Manage</Link>} />
              {data.goals.length ? (
                <ul className="space-y-3 px-3 pb-4 sm:px-5 sm:pb-5">
                  {data.goals.slice(0, 5).map((g) => (
                    <li key={g.id} className="min-w-0">
                      <div className="mb-1 flex min-w-0 justify-between gap-2 text-sm">
                        <span className="min-w-0 truncate">{g.title}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{pct(g.currentValue, g.targetValue)}%</span>
                      </div>
                      <Progress value={pct(g.currentValue, g.targetValue)} />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={<TargetIcon />}
                  title="No active goals"
                  description="Set a target like applying to 30 companies this month."
                  action={
                    <Link to="/targets?new=1" className={cn(buttonVariants({ variant: 'outline' }), 'h-9')}>
                      <Plus /> Add Goal
                    </Link>
                  }
                />
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
