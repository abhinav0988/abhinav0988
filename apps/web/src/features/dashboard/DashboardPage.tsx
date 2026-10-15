import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  BookOpen,
  Braces,
  Briefcase,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Cloud,
  Code2,
  Database,
  Eye,
  FileText,
  FlaskConical,
  MessageCircle,
  Network,
  NotebookPen,
  Pencil,
  Plus,
  Server,
  Target as TargetIcon,
  Trash2,
  Trophy,
  Users,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { labelOf, type Activity, type Target } from '@progressstack/shared';
import { useApiQuery } from '@/lib/queries';
import { fmtClock, fmtDate, fmtHours, fmtMinutes, fmtTime, greeting, pct, timeAgo, todayStr } from '@/lib/format';
import { interviewsApi, tasksApi } from '@/lib/resources';
import { cn } from '@/lib/utils';
import { Card, CardHeader, Progress, Skeleton } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/form';
import { Badge, CompanyLogo, StatusBadge, colorFor } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { RowMenu } from '@/components/shared/DataTable';
import { MiniCalendar } from '@/components/shared/MiniCalendar';
import { QueryError } from '@/components/shared/QueryState';
import { StatCard } from '@/components/shared/StatCard';
import { ENTITY_ICONS, ENTITY_ROUTES } from '@/components/layout/nav';
import { useAuth } from '@/features/auth/AuthProvider';
import bannerImage from '@/assets/dashboard-banner.jpg';

const DonutChart = lazy(() => import('@/components/shared/charts').then((m) => ({ default: m.DonutChart })));

type DashTask = { id: string; title: string; category: string | null; priority: string | null; dueTime: string | null; durationMin: number | null; done: boolean };
type DashApp = { id: string; role: string; status: string; appliedDate: string | null; companyName: string; companyLogoKey: string | null };
type DashTopic = {
  id: string;
  name: string;
  category: string;
  status: string;
  estimatedHours: number | null;
  completedMinutes: number;
  milestonesTotal: number;
  milestonesDone: number;
};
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

const TIME_CATEGORIES = [
  { key: 'study', label: 'Study', color: '#3b82f6' },
  { key: 'job_search', label: 'Applications', color: '#8b5cf6' },
  { key: 'interview_prep', label: 'Interview Prep', color: '#f59e0b' },
  { key: 'other', label: 'Other', color: '#94a3b8' },
];

const STATUS_GROUPS = [
  { key: 'applied', label: 'Applied', statuses: ['applied', 'oa'], color: '#3b82f6' },
  { key: 'interview', label: 'Interview', statuses: ['technical', 'hr'], color: '#8b5cf6' },
  { key: 'selected', label: 'Selected', statuses: ['offer', 'selected'], color: '#10b981' },
  { key: 'rejected', label: 'Rejected', statuses: ['rejected', 'withdrawn'], color: '#ef4444' },
];

const QUICK_ACTIONS: { label: string; to: string; icon: LucideIcon; tone: string }[] = [
  { label: 'Add Company', to: '/companies?new=1', icon: Building2, tone: 'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-300' },
  { label: 'Log Application', to: '/applications?new=1', icon: FileText, tone: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300' },
  { label: 'Add Interview', to: '/interviews?new=1', icon: Users, tone: 'border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-500/25 dark:bg-violet-500/10 dark:text-violet-300' },
  { label: 'Log Study Time', to: '/daily-log?new=1', icon: BookOpen, tone: 'border-green-200 bg-green-50 text-green-700 dark:border-green-500/25 dark:bg-green-500/10 dark:text-green-300' },
  { label: 'Set Target', to: '/targets?new=1', icon: TargetIcon, tone: 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-500/25 dark:bg-orange-500/10 dark:text-orange-300' },
  { label: 'Add Note', to: '/notes?new=1', icon: NotebookPen, tone: 'border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-500/25 dark:bg-pink-500/10 dark:text-pink-300' },
];

const TASK_TONES: Record<string, { pill: string; badge: 'blue' | 'green' | 'red' | 'violet' | 'amber' | 'slate' }> = {
  application: { pill: 'border-blue-400 bg-blue-50/70 dark:bg-blue-500/10', badge: 'blue' },
  study: { pill: 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-500/10', badge: 'green' },
  career: { pill: 'border-rose-400 bg-rose-50/70 dark:bg-rose-500/10', badge: 'red' },
  interview: { pill: 'border-violet-400 bg-violet-50/70 dark:bg-violet-500/10', badge: 'violet' },
  personal: { pill: 'border-amber-400 bg-amber-50/70 dark:bg-amber-500/10', badge: 'amber' },
};
const DEFAULT_TASK_TONE = { pill: 'border-slate-300 bg-slate-50 dark:bg-slate-500/10', badge: 'slate' as const };

const TOPIC_ICONS: Record<string, { icon: LucideIcon; tone: string }> = {
  dsa: { icon: Braces, tone: 'bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300' },
  system_design: { icon: Network, tone: 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300' },
  backend: { icon: Server, tone: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300' },
  frontend: { icon: Code2, tone: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300' },
  databases: { icon: Database, tone: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300' },
  devops_cloud: { icon: Cloud, tone: 'bg-teal-100 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300' },
  testing: { icon: FlaskConical, tone: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' },
  soft_skills: { icon: MessageCircle, tone: 'bg-pink-100 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300' },
};
const DEFAULT_TOPIC_ICON = { icon: BookOpen, tone: 'bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300' };

const TARGET_ICONS: Record<string, { icon: LucideIcon; color: string }> = {
  job_search: { icon: Briefcase, color: 'text-orange-500' },
  study: { icon: BookOpen, color: 'text-emerald-500' },
  interview: { icon: Users, color: 'text-violet-500' },
  projects: { icon: Code2, color: 'text-blue-500' },
  personal: { icon: TargetIcon, color: 'text-pink-500' },
};

const hrs = (min: number) => Math.round((min / 60) * 10) / 10;

/** "2h 05m" style used by the study-time widgets. */
const hm = (min: number) => `${Math.floor(min / 60)}h ${String(Math.round(min % 60)).padStart(2, '0')}m`;

/** "30 mins" / "1 hr" / "1.5 hrs" style used for task durations. */
const duration = (min: number) => (min < 60 ? `${min} mins` : `${hrs(min)} ${hrs(min) === 1 ? 'hr' : 'hrs'}`);

const TASK_LABELS: Record<string, string> = { application: 'Application', study: 'Study', career: 'Career', interview: 'Interview', personal: 'Personal' };

function WidgetLink({ to, children = 'View All' }: { to: string; children?: ReactNode }) {
  return (
    <Link to={to} className="text-xs font-medium text-primary hover:underline">
      {children}
    </Link>
  );
}

function Empty({ children, item }: { children: ReactNode; item?: boolean }) {
  const Tag = item ? 'li' : 'p';
  return <Tag className="px-1 py-8 text-center text-sm leading-relaxed text-muted-foreground">{children}</Tag>;
}

function Banner() {
  return (
    <div className="relative -mt-2 -mr-4 hidden h-32 w-[min(50%,600px)] shrink-0 overflow-hidden md:-mr-6 md:block">
      <img
        src={bannerImage}
        alt=""
        className="absolute inset-0 size-full object-cover object-[70%_58%] dark:opacity-80"
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 35%), linear-gradient(to top, transparent, black 30%)',
          maskComposite: 'intersect',
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 35%), linear-gradient(to top, transparent, black 30%)',
          WebkitMaskComposite: 'source-in',
        }}
      />
      <p className="absolute top-5 left-8 -rotate-6 font-['Caveat',cursive] text-xl leading-5 font-semibold text-indigo-900/85 dark:text-indigo-100">
        Small Steps
        <br />
        <span className="pl-4">Big Opportunities</span>
      </p>
    </div>
  );
}

function TaskRow({ task }: { task: DashTask }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const save = tasksApi.useSave({ silent: true });
  const remove = tasksApi.useRemove();
  const tone = (task.category && TASK_TONES[task.category]) || DEFAULT_TASK_TONE;
  return (
    <li className="flex items-center gap-3">
      <Checkbox
        checked={task.done}
        onChange={(e) => save.mutate({ id: task.id, data: { status: e.target.checked ? 'complete' : 'pending' } })}
        aria-label={task.done ? `Mark ${task.title} pending` : `Mark ${task.title} complete`}
      />
      <span className="w-16 shrink-0 text-xs text-muted-foreground tabular-nums">{task.dueTime ? fmtTime(task.dueTime) : 'Anytime'}</span>
      <div className={cn('flex min-w-0 flex-1 items-center gap-2 rounded-lg border-l-[3px] px-3 py-1.5', tone.pill)}>
        <span className={cn('min-w-0 flex-1 truncate text-sm', task.done && 'text-muted-foreground line-through')}>{task.title}</span>
        {task.category && <Badge tone={tone.badge}>{TASK_LABELS[task.category] ?? labelOf(task.category)}</Badge>}
        {task.durationMin ? <span className="w-14 shrink-0 text-right text-xs text-muted-foreground">{duration(task.durationMin)}</span> : null}
      </div>
      <RowMenu
        actions={[
          { label: 'Edit', icon: <Pencil />, onClick: () => navigate(`/tasks?id=${task.id}`) },
          {
            label: 'Delete',
            icon: <Trash2 />,
            destructive: true,
            onClick: async () => {
              if (await confirm({ message: `Delete the task "${task.title}"?` })) remove.mutate(task.id);
            },
          },
        ]}
      />
    </li>
  );
}

/** Ring split into category segments, scaled against the daily goal. */
function SegmentRing({ segments, total, size = 150, stroke = 16, children }: { segments: { value: number; color: string }[]; total: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((s, i) => {
              const len = (s.value / total) * c;
              const el = (
                <circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${len} ${c - len}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

function ActivityRow({ a }: { a: Activity }) {
  const Icon = (a.entityType && ENTITY_ICONS[a.entityType]) || Clock;
  const route = a.entityType ? ENTITY_ROUTES[a.entityType] : undefined;
  const color = colorFor(a.entityType ?? 'x');
  const content = (
    <>
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg" style={{ background: `${color}1f`, color }}>
        <Icon className="size-3.5" />
      </span>
      <span className="min-w-0 flex-1 truncate text-[13px]">{a.summary}</span>
      <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(a.createdAt)}</span>
    </>
  );
  return (
    <li>
      {route && a.entityId && a.action !== 'deleted' ? (
        <Link to={`${route}?id=${a.entityId}`} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-muted">
          {content}
        </Link>
      ) : (
        <div className="flex items-center gap-2.5 px-2 py-1.5">{content}</div>
      )}
    </li>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-28 w-full" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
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
  const saveInterview = interviewsApi.useSave();
  const { data, isLoading, isError, error, refetch } = useApiQuery<DashboardData>(['dashboard'], '/dashboard');
  const show = (key: string) => preferences?.dashboardWidgets?.[key] !== false;

  if (isLoading) return <DashboardSkeleton />;
  if (isError || !data) {
    return <QueryError error={error} onRetry={() => refetch()} title="Dashboard unavailable" />;
  }
  const k = data.kpis;
  const studyPct = pct(k.studyTodayMin, k.studyGoalMin);
  const todayBy = Object.fromEntries(data.todayTime.map((r) => [r.category, r.minutes]));
  const todayTotal = data.todayTime.reduce((s, r) => s + r.minutes, 0);
  const weekBy = Object.fromEntries(data.weekTime.map((r) => [r.category, r.minutes]));
  const weekTotal = data.weekTime.reduce((s, r) => s + r.minutes, 0);
  const statusSlices = STATUS_GROUPS.map((g) => ({
    key: g.key,
    label: g.label,
    color: g.color,
    value: g.statuses.reduce((s, st) => s + (data.statusCounts[st] ?? 0), 0),
  }));
  const totalApps = Object.values(data.statusCounts).reduce((s, n) => s + n, 0);
  const statusTotal = statusSlices.reduce((s, d) => s + d.value, 0);
  const weekly = data.targets.filter((t) => t.period === 'weekly');
  const weeklyGoals = weekly.length > 0;
  const goals = (weeklyGoals ? weekly : data.targets).slice(0, 4);

  return (
    <div data-testid="main-dashboard" className="w-full min-w-0 max-w-full space-y-4">
      <div className="page-hero flex min-w-0 items-center justify-between gap-4">
        <div className="min-w-0 max-w-full">
          <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-[28px]">
            {greeting()}, {user?.fullName.split(' ')[0]}! <span aria-hidden>👋</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Track your job applications, learning progress and daily goals.</p>
        </div>
        <Banner />
      </div>

      {show('kpis') && (
        <div
          data-testid="dashboard-kpis"
          className="grid grid-cols-2 gap-3 max-[320px]:grid-cols-1 md:grid-cols-3 xl:grid-cols-6 xl:[&>div]:gap-2.5 xl:[&>div]:px-3 [&>div>div:first-child]:rounded-full xl:[&>div>div:first-child]:size-11 xl:[&>div>div:first-child_svg]:size-5"
        >
          <StatCard
            icon={<Building2 />}
            label="Companies Applied"
            value={k.companiesApplied}
            sub={k.companiesThisWeek > 0 ? `↑ +${k.companiesThisWeek} this week` : 'No change this week'}
            subTone={k.companiesThisWeek > 0 ? 'up' : 'muted'}
            tone="blue"
          />
          <StatCard icon={<Briefcase />} label="Interviews" value={k.interviews} sub={`${k.upcomingInterviews} upcoming`} subTone="primary" tone="violet" />
          <StatCard
            icon={<Trophy />}
            label="Offers / Selected"
            value={k.offers}
            sub={k.offersThisMonth > 0 ? `↑ +${k.offersThisMonth} this month` : 'No new offers this month'}
            subTone={k.offersThisMonth > 0 ? 'up' : 'muted'}
            tone="amber"
          />
          <StatCard
            icon={<XCircle />}
            label="Rejected"
            value={k.rejected}
            sub={
              <Link to="/applications?status=rejected" className="text-primary hover:underline">
                View all
              </Link>
            }
            tone="red"
          />
          <StatCard
            icon={<BookOpen />}
            label="Study Goal (Today)"
            value={<span className="whitespace-nowrap">{`${hrs(k.studyTodayMin)} / ${hrs(k.studyGoalMin)} hrs`}</span>}
            tone="green"
          >
            <div className="mt-1.5 flex w-full min-w-0 items-center gap-2">
              <Progress value={studyPct} className="h-1.5 min-w-0 flex-1" />
              <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">{Math.min(100, studyPct)}%</span>
            </div>
          </StatCard>
          <StatCard icon={<Clock />} label="Total Study Time" value={fmtHours(k.studyMonthMin)} sub="This Month" tone="slate" />
        </div>
      )}

      <div className="grid min-w-0 max-w-full gap-4 md:grid-cols-2 xl:flex">
        {show('schedule') && (
          <Card className="min-w-0 max-w-full overflow-hidden md:col-span-2 xl:flex-[1.35]">
            {/* Mobile: title on its own row; actions below so they aren't cramped. */}
            <div className="flex min-w-0 flex-col gap-3 px-4 pt-4 pb-2 max-[430px]:gap-2.5 sm:px-5 sm:pt-4 sm:pb-3 min-[431px]:flex-row min-[431px]:items-start min-[431px]:justify-between">
              <h3 className="min-w-0 text-[15px] font-semibold">{"Today's Schedule & Tasks"}</h3>
              <div className="flex w-full min-w-0 items-center gap-2 max-[430px]:justify-between min-[431px]:w-auto min-[431px]:justify-end min-[431px]:gap-3">
                <WidgetLink to="/tasks" />
                <Button
                  size="sm"
                  variant="gradient"
                  className="h-11 max-[430px]:min-w-0 max-[430px]:flex-1 min-[431px]:h-8"
                  onClick={() => navigate('/tasks?new=1')}
                >
                  <Plus /> Add Task
                </Button>
              </div>
            </div>
            <div className="px-4 pb-4 sm:px-5">
              {data.todayTasks.length ? (
                <ul className="space-y-2">
                  {data.todayTasks.slice(0, 6).map((t) => (
                    <TaskRow key={t.id} task={t} />
                  ))}
                </ul>
              ) : (
                <Empty>
                  Nothing scheduled today.{' '}
                  <Link to="/tasks?new=1" className="font-medium text-primary hover:underline">
                    Add a task
                  </Link>
                </Empty>
              )}
            </div>
          </Card>
        )}

        {show('studyGoal') && (
          <Card className="min-w-0 max-w-full overflow-hidden xl:min-w-0 xl:flex-1">
            <CardHeader title="Study Time Goal" action={<WidgetLink to="/settings?tab=preferences">Edit Goal</WidgetLink>} />
            <div className="flex min-w-0 flex-wrap items-center justify-center gap-4 px-4 pb-5 sm:px-5">
              <SegmentRing
                segments={TIME_CATEGORIES.map((c) => ({ value: todayBy[c.key] ?? 0, color: c.color }))}
                total={todayTotal}
                size={124}
                stroke={14}
              >
                <span className="text-xl font-bold">{hm(todayTotal)}</span>
                <span className="text-xs text-muted-foreground">of {fmtHours(k.studyGoalMin)}</span>
              </SegmentRing>
              <ul className="min-w-0 flex-1 basis-40 space-y-2.5 text-[13px]">
                {TIME_CATEGORIES.map((c) => (
                  <li key={c.key} className="flex min-w-0 items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
                      <span className="truncate">{c.label}</span>
                    </span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">{hm(todayBy[c.key] ?? 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        )}

        {show('quickActions') && (
          <Card className="min-w-0 max-w-full overflow-hidden xl:min-w-0 xl:flex-1">
            <CardHeader title="Quick Actions" />
            <div className="grid grid-cols-3 gap-2 px-4 pb-5 sm:gap-2.5 sm:px-5">
              {QUICK_ACTIONS.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => navigate(a.to)}
                  className={cn('flex min-w-0 flex-col items-center justify-center gap-2 rounded-xl border px-1.5 py-3.5 text-center text-[11px] font-medium transition hover:-translate-y-0.5 hover:shadow-md sm:px-2 sm:text-xs', a.tone)}
                >
                  <a.icon className="size-5 shrink-0" />
                  <span className="leading-snug">{a.label}</span>
                </button>
              ))}
            </div>
          </Card>
        )}
      </div>

      <div className="grid min-w-0 max-w-full gap-4 md:grid-cols-2 xl:flex">
        {show('recentApplications') && (
          <Card className="min-w-0 max-w-full overflow-hidden xl:flex-1">
            <CardHeader title="Recent Applications" action={<WidgetLink to="/applications" />} />
            <ul className="min-w-0 space-y-1 px-3 pb-4">
              {!data.recentApplications.length && <Empty item>No applications yet.</Empty>}
              {data.recentApplications.map((a) => (
                <li key={a.id} className="flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-muted/60 sm:gap-3">
                  <button className="flex min-w-0 flex-1 items-center gap-2 text-left sm:gap-3" onClick={() => navigate(`/applications?id=${a.id}`)}>
                    <CompanyLogo name={a.companyName} logoKey={a.companyLogoKey} size={30} />
                    <span className="min-w-0 flex-1 overflow-hidden">
                      <span className="block truncate text-sm font-medium">{a.companyName}</span>
                      <span className="block truncate text-xs text-muted-foreground">{a.role}</span>
                    </span>
                    <span className="hidden shrink-0 text-[11px] text-muted-foreground sm:inline">{fmtDate(a.appliedDate, 'dd MMM yyyy')}</span>
                    <span className="shrink-0">
                      <StatusBadge value={a.status} />
                    </span>
                  </button>
                  <RowMenu
                    actions={[
                      { label: 'View details', icon: <Eye />, onClick: () => navigate(`/applications?id=${a.id}`) },
                      { label: 'Schedule interview', icon: <CalendarPlus />, onClick: () => navigate(`/interviews?new=1&applicationId=${a.id}`) },
                    ]}
                  />
                </li>
              ))}
            </ul>
          </Card>
        )}

        {show('topics') && (
          <Card className="min-w-0 max-w-full overflow-hidden xl:flex-1">
            <CardHeader title="Study Topics Progress" action={<WidgetLink to="/study-plan" />} />
            <ul className="min-w-0 space-y-3 px-4 pb-5 sm:px-5">
              {!data.topics.length && <Empty item>No active topics.</Empty>}
              {data.topics.map((t) => {
                const byMilestones = t.milestonesTotal > 0;
                const p = byMilestones
                  ? pct(t.milestonesDone, t.milestonesTotal)
                  : t.estimatedHours
                    ? pct(t.completedMinutes, t.estimatedHours * 60)
                    : 0;
                const { icon: Icon, tone } = TOPIC_ICONS[t.category] ?? DEFAULT_TOPIC_ICON;
                return (
                  <li key={t.id} className="min-w-0">
                    <Link to={`/study-plan?id=${t.id}`} className="flex min-w-0 items-center gap-2 sm:gap-3">
                      <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', tone)}>
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px]">{t.name}</span>
                      <span className="w-20 shrink-0 sm:w-28">
                        <span className="block truncate text-[11px] text-muted-foreground tabular-nums">
                          {byMilestones
                            ? `${t.milestonesDone} / ${t.milestonesTotal} topics`
                            : `${hrs(t.completedMinutes)}${t.estimatedHours ? ` / ${t.estimatedHours}` : ''} hrs`}
                        </span>
                        <Progress value={p} className="mt-1 h-1.5" />
                      </span>
                      <span className="w-9 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{Math.min(100, p)}%</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}

        {(show('targets') || show('timeDistribution')) && (
          <Card className="min-w-0 max-w-full overflow-hidden md:col-span-2 xl:flex-[1.3]">
            {show('targets') && (
              <>
                <CardHeader title={weeklyGoals ? 'Weekly Goals' : 'Active Goals'} action={<WidgetLink to="/targets">Edit</WidgetLink>} />
                <ul className="min-w-0 space-y-3 px-4 pb-4 sm:px-5">
                  {!data.targets.length && <Empty item>No active goals.</Empty>}
                  {goals.map((t) => {
                    const p = pct(t.currentValue, t.targetValue);
                    const { icon: Icon, color } = TARGET_ICONS[t.category] ?? { icon: TargetIcon, color: 'text-primary' };
                    return (
                      <li key={t.id} className="min-w-0">
                        <Link to={`/targets?id=${t.id}`} className="flex min-w-0 items-center gap-2 text-sm sm:gap-3">
                          <Icon className={cn('size-4 shrink-0', color)} />
                          <span className="min-w-0 flex-1 truncate">{t.title}</span>
                          <span className="w-12 shrink-0 text-right text-xs text-muted-foreground tabular-nums sm:w-14">
                            {t.currentValue}/{t.targetValue}
                            {t.type === 'hours' ? 'h' : ''}
                          </span>
                          <Progress
                            value={p}
                            className="h-1.5 w-14 shrink-0 sm:w-28"
                            barClassName={t.status === 'behind' || t.status === 'overdue' ? 'bg-red-500' : t.status === 'completed' ? 'bg-emerald-500' : undefined}
                          />
                          <span className="w-9 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{Math.min(100, p)}%</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            {show('timeDistribution') && (
              <div className={cn('min-w-0 px-4 pb-5 sm:px-5', show('targets') ? 'border-t pt-4' : 'pt-5')}>
                <div className="mb-3 flex min-w-0 items-baseline justify-between gap-2">
                  <h3 className="min-w-0 text-sm font-semibold">Time Distribution (This Week)</h3>
                  <span className="shrink-0 text-xs text-muted-foreground">{fmtMinutes(weekTotal)}</span>
                </div>
                <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                  {weekTotal > 0 &&
                    TIME_CATEGORIES.map((c) => (
                      <div key={c.key} style={{ width: `${((weekBy[c.key] ?? 0) / weekTotal) * 100}%`, background: c.color }} title={`${c.label}: ${fmtMinutes(weekBy[c.key] ?? 0)}`} />
                    ))}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  {TIME_CATEGORIES.map((c) => (
                    <span key={c.key} className="flex items-center gap-1.5">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
                      {c.label}
                      <span className="text-muted-foreground">{pct(weekBy[c.key] ?? 0, weekTotal)}%</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Card>
        )}
      </div>

      <div className="grid min-w-0 max-w-full gap-4 md:grid-cols-2 xl:flex">
        {show('upcomingInterviews') && (
          <Card className="min-w-0 max-w-full overflow-hidden xl:flex-1">
            <CardHeader title="Upcoming Interviews" action={<WidgetLink to="/interviews" />} />
            <ul className="min-w-0 space-y-1 px-3 pb-4">
              {!data.upcomingInterviews.length && <Empty item>No upcoming interviews.</Empty>}
              {data.upcomingInterviews.map((i) => (
                <li key={i.id} className="flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-muted/60 sm:gap-2.5">
                  <button className="flex min-w-0 flex-1 items-center gap-2 text-left sm:gap-2.5" onClick={() => navigate(`/interviews?id=${i.id}`)}>
                    <CompanyLogo name={i.companyName} logoKey={i.companyLogoKey} size={30} />
                    <span className="min-w-0 flex-1 overflow-hidden">
                      <span className="block truncate text-sm font-medium">{i.companyName}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">{i.role}</span>
                    </span>
                    <span className="shrink-0 text-right text-[11px] leading-tight text-muted-foreground">
                      {fmtDate(i.scheduledAt, 'dd MMM')}
                      <br />
                      {fmtClock(i.scheduledAt)}
                    </span>
                    <span className="hidden shrink-0 sm:inline">
                      <Badge tone={i.mode === 'onsite' ? 'orange' : 'blue'}>{labelOf(i.mode)}</Badge>
                    </span>
                  </button>
                  <RowMenu
                    actions={[
                      { label: 'View details', icon: <Eye />, onClick: () => navigate(`/interviews?id=${i.id}`) },
                      { label: 'Mark completed', icon: <CheckCircle2 />, onClick: () => saveInterview.mutate({ id: i.id, data: { status: 'completed' } }) },
                    ]}
                  />
                </li>
              ))}
            </ul>
          </Card>
        )}

        {show('statusChart') && (
          <Card className="min-w-0 max-w-full overflow-hidden xl:flex-1">
            <CardHeader title="Application Status" action={<WidgetLink to="/analytics">Analytics</WidgetLink>} />
            <div className="min-w-0 px-4 pb-5 sm:px-5">
              <Suspense fallback={<Skeleton className="mx-auto size-[130px] rounded-full" />}>
                <DonutChart data={statusSlices} centerValue={statusTotal} centerLabel="Total" size={120} className="justify-center" />
              </Suspense>
            </div>
          </Card>
        )}

        {show('calendar') && (
          <Card className="min-w-0 max-w-full overflow-hidden xl:flex-[1.15]">
            <CardHeader title="Calendar" action={<WidgetLink to={`/calendar?date=${calDate}`} />} />
            <div className="min-w-0 px-4 pb-5 sm:px-5">
              <MiniCalendar
                className="w-full min-w-0 max-w-full"
                selected={calDate}
                onSelect={(d) => {
                  setCalDate(d);
                  navigate(`/calendar?date=${d}`);
                }}
              />
            </div>
          </Card>
        )}

        {show('activities') && (
          <Card className="min-w-0 max-w-full overflow-hidden xl:flex-1">
            <CardHeader title="Recent Activities" action={<WidgetLink to="/analytics?section=activity" />} />
            <ul className="min-w-0 px-3 pb-4">
              {!data.recentActivities.length && <Empty item>Your activity will show up here.</Empty>}
              {data.recentActivities.slice(0, 6).map((a) => (
                <ActivityRow key={a.id} a={a} />
              ))}
            </ul>
          </Card>
        )}
      </div>

      {!totalApps && !data.topics.length && (
        <Card className="flex min-w-0 max-w-full flex-wrap items-center justify-between gap-3 overflow-hidden p-5">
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
