import { Link } from 'react-router';
import { BookOpen, CheckSquare, Code2, GitBranch, Layers, NotebookPen, Plus, Server, Target as TargetIcon, TriangleAlert } from 'lucide-react';
import { labelOf, type Target } from '@progressstack/shared';
import { fmtDate, fmtMinutes, greeting, pct, relativeDay, timeAgo } from '@/lib/format';
import { useApiQuery } from '@/lib/queries';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardHeader, Progress, Skeleton } from '@/components/ui/misc';
import { StatusBadge } from '@/components/shared/badges';
import { DonutChart, HBarList } from '@/components/shared/charts';
import { StatCard } from '@/components/shared/StatCard';
import { useAuth } from '@/features/auth/AuthProvider';

type DevDashboard = {
  today: string;
  kpis: { codeChangesThisWeek: number; microservicesThisWeek: number; environments: number; tasksDone: number; tasksTotal: number; studyTodayMin: number; journalToday: number };
  recentChanges: {
    id: string;
    environment: string;
    purpose: string;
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

export function DevDashboardPage() {
  const { user } = useAuth();
  const { data } = useApiQuery<DevDashboard>(['dashboard', 'dev'], '/dashboard/dev');

  return (
    <div className="dark rounded-3xl bg-background p-4 text-foreground shadow-xl ring-1 ring-white/5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-emerald-400">~/dev-dashboard $</p>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight">
            {greeting()}, {user?.fullName.split(' ')[0]}
          </h1>
          <p className="text-sm text-muted-foreground">Track your code, learning and growth.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/code-changes?new=1" className={buttonVariants({ variant: 'gradient' })}>
            <Plus /> Log Code Change
          </Link>
          <Link to="/journal?new=1" className={buttonVariants({ variant: 'outline' })}>
            <NotebookPen /> Write Journal
          </Link>
        </div>
      </div>

      {!data ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatCard icon={<Code2 />} label="Code Changes" value={data.kpis.codeChangesThisWeek} sub="This week" tone="blue" />
            <StatCard icon={<Server />} label="Microservices" value={data.kpis.microservicesThisWeek} sub="Touched this week" tone="violet" />
            <StatCard icon={<GitBranch />} label="Environments" value={data.kpis.environments} sub="DEV / UAT / PROD" tone="teal" />
            <StatCard icon={<CheckSquare />} label="Tasks Today" value={`${data.kpis.tasksDone}/${data.kpis.tasksTotal}`} sub={`${pct(data.kpis.tasksDone, data.kpis.tasksTotal)}% done`} tone="green" />
            <StatCard icon={<BookOpen />} label="Study Today" value={fmtMinutes(data.kpis.studyTodayMin)} tone="amber" />
            <StatCard icon={<NotebookPen />} label="Journal Entries" value={data.kpis.journalToday} sub="Today" tone="indigo" />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader title="Recent Code Changes" action={<Link to="/code-changes" className="text-xs text-primary">View all</Link>} />
              <div className="overflow-x-auto px-2 pb-3">
                {data.recentChanges.length ? (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-muted-foreground">
                        <th className="px-3 py-2 font-medium">Service</th>
                        <th className="px-3 py-2 font-medium">Purpose</th>
                        <th className="px-3 py-2 font-medium">Env</th>
                        <th className="px-3 py-2 font-medium">Diff</th>
                        <th className="px-3 py-2 font-medium">When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentChanges.map((c) => (
                        <tr key={c.id} className="border-t">
                          <td className="px-3 py-2.5 font-mono text-xs">{c.microserviceName}</td>
                          <td className="max-w-64 px-3 py-2.5">
                            <Link to={`/code-changes?id=${c.id}`} className="line-clamp-1 hover:text-primary">
                              {c.ticket && <span className="mr-1 font-mono text-xs text-muted-foreground">{c.ticket}</span>}
                              {c.purpose}
                            </Link>
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge value={c.environment} />
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs whitespace-nowrap">
                            <span className="text-emerald-400">+{c.additions}</span> <span className="text-red-400">-{c.deletions}</span>
                            <span className="ml-1 text-muted-foreground">({c.fileCount} files)</span>
                          </td>
                          <td className="px-3 py-2.5 text-xs whitespace-nowrap text-muted-foreground">{timeAgo(c.changedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">No code changes logged yet.</p>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader title="By Environment" />
              <div className="px-5 pb-5">
                <DonutChart
                  data={data.byEnvironment.map((e) => ({ key: e.environment, value: e.n }))}
                  centerValue={data.byEnvironment.reduce((s, e) => s + e.n, 0)}
                  centerLabel="Changes"
                  size={130}
                />
              </div>
            </Card>

            <Card>
              <CardHeader title="Changes by Microservice" icon={<Layers />} />
              <div className="px-5 pb-5">
                {data.byService.length ? (
                  <HBarList items={data.byService.slice(0, 8).map((s) => ({ key: s.name, label: <span className="font-mono text-xs">{s.name}</span>, value: s.n }))} />
                ) : (
                  <p className="py-6 text-center text-sm text-muted-foreground">No data yet.</p>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader title="Recent Journal" action={<Link to="/journal" className="text-xs text-primary">Open</Link>} />
              <ul className="space-y-1 px-3 pb-4">
                {!data.recentJournal.length && <p className="py-6 text-center text-sm text-muted-foreground">No entries yet.</p>}
                {data.recentJournal.map((j) => (
                  <li key={j.id}>
                    <Link to={`/journal?date=${j.entryDate}`} className="block rounded-xl px-2 py-2 hover:bg-muted">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium">{j.title}</p>
                        <span className="shrink-0 text-xs text-muted-foreground">{relativeDay(j.entryDate)}</span>
                      </div>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{j.body ?? labelOf(j.category)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <CardHeader title="Goals" icon={<TargetIcon />} action={<Link to="/targets" className="text-xs text-primary">Manage</Link>} />
              <ul className="space-y-3 px-5 pb-5">
                {!data.goals.length && <p className="py-6 text-center text-sm text-muted-foreground">No active goals.</p>}
                {data.goals.slice(0, 5).map((g) => (
                  <li key={g.id}>
                    <div className="mb-1 flex justify-between gap-2 text-sm">
                      <span className="truncate">{g.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{pct(g.currentValue, g.targetValue)}%</span>
                    </div>
                    <Progress value={pct(g.currentValue, g.targetValue)} />
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <CardHeader title="Weak Points" icon={<TriangleAlert />} action={<Link to="/weak-points" className="text-xs text-primary">Manage</Link>} />
              <ul className="space-y-3 px-5 pb-5">
                {!data.weakPoints.length && <p className="py-6 text-center text-sm text-muted-foreground">Track areas you want to improve.</p>}
                {data.weakPoints.map((w) => (
                  <li key={w.id}>
                    <div className="mb-1 flex justify-between gap-2 text-sm">
                      <span className="truncate">{w.title}</span>
                      <StatusBadge value={w.status} />
                    </div>
                    <Progress value={w.progress} barClassName={w.progress >= 70 ? 'bg-emerald-500' : w.progress >= 40 ? 'bg-amber-500' : 'bg-red-500'} />
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader title="Upcoming Tasks" action={<Link to="/tasks" className="text-xs text-primary">All tasks</Link>} />
              <ul className="divide-y px-5 pb-3">
                {!data.upcomingTasks.length && <p className="py-6 text-center text-sm text-muted-foreground">No open tasks.</p>}
                {data.upcomingTasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <span className="size-2 rounded-full bg-primary" />
                    <span className="flex-1 truncate text-sm">{t.title}</span>
                    {t.priority && <StatusBadge value={t.priority} />}
                    <span className="w-20 text-right text-xs text-muted-foreground">{t.dueDate ? fmtDate(t.dueDate, 'dd MMM') : 'No date'}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
