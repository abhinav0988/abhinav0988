import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Plus,
  Target as TargetIcon,
  Trophy,
  Users,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { labelOf, type Activity, type Target } from '@progressstack/shared';
import { useApiQuery } from '@/lib/queries';
import { fmtDate, fmtDateTime, fmtHours, fmtMinutes, fmtTime, greeting, pct, relativeDay, timeAgo, todayStr } from '@/lib/format';
import { tasksApi } from '@/lib/resources';
import { cn } from '@/lib/utils';
import { Card, CardHeader, Progress, Skeleton } from '@/components/ui/misc';
import { Checkbox } from '@/components/ui/form';
import { Badge, CompanyLogo, StatusBadge, colorFor } from '@/components/shared/badges';
import { DonutChart, HBarList, RingProgress } from '@/components/shared/charts';
import { MiniCalendar } from '@/components/shared/MiniCalendar';
import { StatCard } from '@/components/shared/StatCard';
import { ENTITY_ICONS, ENTITY_ROUTES } from '@/components/layout/nav';
import { useAuth } from '@/features/auth/AuthProvider';

type DashTask = { id: string; title: string; category: string | null; priority: string | null; dueTime: string | null; durationMin: number | null; done: boolean };
type DashApp = { id: string; role: string; status: string; appliedDate: string | null; companyName: string; companyLogoKey: string | null };
type DashTopic = { id: string; name: string; category: string; status: string; estimatedHours: number | null; completedMinutes: number };
type DashInterview = { id: string; round: string; mode: string; scheduledAt: number; role: string; companyName: string; companyLogoKey: string | null };
type CatMinutes = { category: string; minutes: number };

export type DashboardData = {
  today: string;
  kpis: {
    companiesApplied: number;
    companiesThisWeek: number;
    offers: number;
    offersThisMonth: number;
    rejected: number;
    interviews: number;
    upcomingInterviews: number;
    studyTodayMin: number;
    studyMonthMin: number;
    studyGoalMin: number;
  };
  todayTasks: DashTask[];
  todayTime: CatMinutes[];
  recentApplications: DashApp[];
  topics: DashTopic[];
  targets: Target[];
  weekTime: CatMinutes[];
  upcomingInterviews: DashInterview[];
  statusCounts: Record<string, number>;
  recentActivities: Activity[];
};

const QUICK_ACTIONS: { label: string; to: string; icon: LucideIcon; tone: string }[] = [
  { label: 'Add Application', to: '/applications?new=1', icon: Briefcase, tone: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300' },
  { label: 'Add Interview', to: '/interviews?new=1', icon: Users, tone: 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300' },
  { label: 'Add Study Log', to: '/daily-log?new=1', icon: BookOpen, tone: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' },
  { label: 'Add Target', to: '/targets?new=1', icon: TargetIcon, tone: 'bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300' },
];

function WidgetLink({ to, children = 'View all' }: { to: string; children?: React.ReactNode }) {
  return (
    <Link to={to} className="text-xs font-medium text-primary hover:underline">
      {children}
    </Link>
  );
}

function TaskRow({ task }: { task: DashTask }) {
  const save = tasksApi.useSave({ silent: true });
  return (
    <li className="flex items-center gap-3 py-2">
      <Checkbox checked={task.done} onChange={(e) => save.mutate({ id: task.id, data: { done: e.target.checked } })} />
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm', task.done && 'text-muted-foreground line-through')}>{task.title}</p>
        {task.category && <p className="text-xs text-muted-foreground">{labelOf(task.category)}</p>}
      </div>
      <span className="shrink-0 text-xs text-muted-foreground">
        {task.dueTime ? fmtTime(task.dueTime) : task.durationMin ? fmtMinutes(task.durationMin) : ''}
      </span>
    </li>
  );
}

function ActivityRow({ a }: { a: Activity }) {
  const Icon = (a.entityType && ENTITY_ICONS[a.entityType]) || Clock;
  const route = a.entityType ? ENTITY_ROUTES[a.entityType] : undefined;
  const content = (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full" style={{ background: `${colorFor(a.entityType ?? 'x')}22`, color: colorFor(a.entityType ?? 'x') }}>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1 truncate text-sm">{a.summary}</span>
      <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(a.createdAt)}</span>
    </>
  );
  return (
    <li>
      {route && a.entityId && a.action !== 'deleted' ? (
        <Link to={`${route}?id=${a.entityId}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted">
          {content}
        </Link>
      ) : (
        <div className="flex items-center gap-3 px-2 py-2">{content}</div>
      )}
    </li>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-72" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-64" />
        ))}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { user, preferences } = useAuth();
  const navigate = useNavigate();
  const [calDate, setCalDate] = useState(todayStr());
  const { data, isLoading } = useApiQuery<DashboardData>(['dashboard'], '/dashboard');
  const show = (key: string) => preferences?.dashboardWidgets?.[key] !== false;

  if (isLoading || !data) return <DashboardSkeleton />;
  const k = data.kpis;
  const studyPct = pct(k.studyTodayMin, k.studyGoalMin);
  const todayTotal = data.todayTime.reduce((s, r) => s + r.minutes, 0);
  const weekTotal = data.weekTime.reduce((s, r) => s + r.minutes, 0);
  const totalApps = Object.values(data.statusCounts).reduce((s, n) => s + n, 0);
  const tasksDone = data.todayTasks.filter((t) => t.done).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight">
            {greeting()}, {user?.fullName.split(' ')[0]} <span aria-hidden>👋</span>
          </h1>
          <p className="text-sm text-muted-foreground">Keep pushing, you're doing great! Here's your progress overview.</p>
        </div>
        <p className="text-sm text-muted-foreground">{fmtDate(data.today, 'EEEE, dd MMMM yyyy')}</p>
      </div>

      {show('kpis') && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <StatCard icon={<Building2 />} label="Companies Applied" value={k.companiesApplied} sub={`+${k.companiesThisWeek} this week`} subTone="up" tone="blue" />
          <StatCard icon={<Users />} label="Interviews" value={k.interviews} sub={`${k.upcomingInterviews} upcoming`} subTone="primary" tone="violet" />
          <StatCard icon={<Trophy />} label="Offers" value={k.offers} sub={`+${k.offersThisMonth} this month`} subTone="up" tone="green" />
          <StatCard icon={<XCircle />} label="Rejected" value={k.rejected} sub="Keep going!" tone="red" />
          <StatCard icon={<Clock />} label="Study Time" value={fmtHours(k.studyMonthMin)} sub={`${fmtMinutes(k.studyTodayMin)} today`} subTone="primary" tone="amber" />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {show('schedule') && (
          <Card>
            <CardHeader title="Today's Schedule" subtitle={`${tasksDone}/${data.todayTasks.length} tasks done`} action={<WidgetLink to="/tasks" />} />
            <div className="px-5 pb-4">
              {data.todayTasks.length ? (
                <ul className="divide-y">
                  {data.todayTasks.slice(0, 6).map((t) => (
                    <TaskRow key={t.id} task={t} />
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nothing scheduled today. <Link to="/tasks?new=1" className="text-primary">Add a task</Link>
                </p>
              )}
            </div>
          </Card>
        )}

        {show('studyGoal') && (
          <Card>
            <CardHeader title="Today's Study Goal" action={<WidgetLink to="/daily-log">Open log</WidgetLink>} />
            <div className="flex flex-col items-center gap-3 px-5 pb-5">
              <RingProgress value={studyPct} size={140} stroke={12}>
                <span className="text-center">
                  <span className="block text-xl font-bold">{fmtMinutes(k.studyTodayMin)}</span>
                  <span className="text-xs font-normal text-muted-foreground">of {fmtMinutes(k.studyGoalMin)}</span>
                </span>
              </RingProgress>
              <p className="text-sm text-muted-foreground">
                {studyPct >= 100 ? 'Goal reached - great work!' : `${studyPct}% complete, ${fmtMinutes(Math.max(0, k.studyGoalMin - k.studyTodayMin))} to go`}
              </p>
              {todayTotal > 0 && (
                <div className="w-full">
                  <HBarList items={data.todayTime.map((r) => ({ key: r.category, label: labelOf(r.category), value: r.minutes }))} formatValue={fmtMinutes} />
                </div>
              )}
            </div>
          </Card>
        )}

        {show('quickActions') && (
          <Card>
            <CardHeader title="Quick Actions" />
            <div className="grid grid-cols-2 gap-3 px-5 pb-5">
              {QUICK_ACTIONS.map((a) => (
                <button
                  key={a.label}
                  onClick={() => navigate(a.to)}
                  className="flex flex-col items-center gap-2 rounded-2xl border p-4 text-sm font-medium transition hover:border-primary/40 hover:bg-muted/50"
                >
                  <span className={cn('flex size-11 items-center justify-center rounded-xl', a.tone)}>
                    <a.icon className="size-5" />
                  </span>
                  {a.label}
                </button>
              ))}
            </div>
          </Card>
        )}

        {show('recentApplications') && (
          <Card className="lg:col-span-2">
            <CardHeader title="Recent Applications" action={<WidgetLink to="/applications" />} />
            <div className="overflow-x-auto px-2 pb-3">
              {data.recentApplications.length ? (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="px-3 py-2 font-medium">Company</th>
                      <th className="px-3 py-2 font-medium">Role</th>
                      <th className="px-3 py-2 font-medium">Applied</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentApplications.map((a) => (
                      <tr key={a.id} className="cursor-pointer border-t hover:bg-muted/50" onClick={() => navigate(`/applications?id=${a.id}`)}>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <CompanyLogo name={a.companyName} logoKey={a.companyLogoKey} size={26} />
                            <span className="font-medium">{a.companyName}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">{a.role}</td>
                        <td className="px-3 py-2.5 text-xs whitespace-nowrap text-muted-foreground">{fmtDate(a.appliedDate)}</td>
                        <td className="px-3 py-2.5">
                          <StatusBadge value={a.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No applications yet.</p>
              )}
            </div>
          </Card>
        )}

        {show('topics') && (
          <Card>
            <CardHeader title="Study Topics Progress" action={<WidgetLink to="/study-plan" />} />
            <ul className="space-y-3.5 px-5 pb-5">
              {!data.topics.length && <p className="py-6 text-center text-sm text-muted-foreground">No active topics.</p>}
              {data.topics.map((t) => {
                const p = t.estimatedHours ? pct(t.completedMinutes, t.estimatedHours * 60) : 0;
                return (
                  <li key={t.id}>
                    <Link to={`/study-plan?id=${t.id}`} className="block">
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="truncate">{t.name}</span>
                        <span className="text-muted-foreground tabular-nums">{Math.min(100, p)}%</span>
                      </div>
                      <Progress value={p} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}

        {show('targets') && (
          <Card>
            <CardHeader title="Active Goals" action={<WidgetLink to="/targets" />} />
            <ul className="space-y-3.5 px-5 pb-5">
              {!data.targets.length && <p className="py-6 text-center text-sm text-muted-foreground">No active goals.</p>}
              {data.targets.map((t) => (
                <li key={t.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{t.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {t.currentValue}/{t.targetValue}
                      {t.type === 'hours' ? 'h' : ''}
                    </span>
                  </div>
                  <Progress value={pct(t.currentValue, t.targetValue)} barClassName={t.status === 'behind' || t.status === 'overdue' ? 'bg-red-500' : t.status === 'completed' ? 'bg-emerald-500' : undefined} />
                  <p className="mt-1 text-[11px] text-muted-foreground">Due {relativeDay(t.targetDate)}</p>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {show('timeDistribution') && (
          <Card>
            <CardHeader title="Time This Week" subtitle={fmtHours(weekTotal)} />
            <div className="px-5 pb-5">
              <DonutChart
                data={data.weekTime.map((r) => ({ key: r.category, value: r.minutes }))}
                centerValue={fmtMinutes(weekTotal)}
                centerLabel="Total"
                formatValue={fmtMinutes}
                size={140}
              />
            </div>
          </Card>
        )}

        {show('upcomingInterviews') && (
          <Card>
            <CardHeader title="Upcoming Interviews" action={<WidgetLink to="/interviews" />} />
            <ul className="space-y-1 px-3 pb-4">
              {!data.upcomingInterviews.length && <p className="py-6 text-center text-sm text-muted-foreground">No upcoming interviews.</p>}
              {data.upcomingInterviews.map((i) => (
                <li key={i.id}>
                  <Link to={`/interviews?id=${i.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted">
                    <CompanyLogo name={i.companyName} logoKey={i.companyLogoKey} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{i.companyName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {labelOf(i.round)} · {i.role}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge tone="violet">{relativeDay(i.scheduledAt)}</Badge>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{fmtDateTime(i.scheduledAt).split(', ')[1]}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {show('statusChart') && (
          <Card>
            <CardHeader title="Application Status" action={<WidgetLink to="/analytics">Analytics</WidgetLink>} />
            <div className="px-5 pb-5">
              <DonutChart data={Object.entries(data.statusCounts).map(([key, value]) => ({ key, value }))} centerValue={totalApps} centerLabel="Total" size={140} />
            </div>
          </Card>
        )}

        {show('calendar') && (
          <Card>
            <CardHeader title="Calendar" icon={<CalendarDays />} action={<WidgetLink to={`/calendar?date=${calDate}`}>Open</WidgetLink>} />
            <div className="px-5 pb-5">
              <MiniCalendar selected={calDate} onSelect={(d) => { setCalDate(d); navigate(`/calendar?date=${d}`); }} />
            </div>
          </Card>
        )}

        {show('activities') && (
          <Card className={cn(show('calendar') ? 'lg:col-span-2' : 'lg:col-span-3')}>
            <CardHeader title="Recent Activities" icon={<CheckCircle2 />} />
            <ul className="px-3 pb-4">
              {!data.recentActivities.length && <p className="py-6 text-center text-sm text-muted-foreground">Your activity will show up here.</p>}
              {data.recentActivities.map((a) => (
                <ActivityRow key={a.id} a={a} />
              ))}
            </ul>
          </Card>
        )}
      </div>

      {!totalApps && !data.topics.length && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="font-semibold">Welcome to ProgressStack!</p>
            <p className="text-sm text-muted-foreground">Start by adding your first application or study topic.</p>
          </div>
          <div className="flex gap-2">
            <Link to="/applications?new=1" className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
              <Plus className="size-4" /> Add Application
            </Link>
            <Link to="/study-plan?new=1" className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-medium">
              <BookOpen className="size-4" /> Add Topic
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
