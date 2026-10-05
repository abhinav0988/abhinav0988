import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { BarChart3, BookOpen, CalendarDays, CheckCircle2, Clock, Flag, Flame, Layers, Pencil, Plus, Search, Target, Trash2, X } from 'lucide-react';
import { PRIORITIES, STUDY_CATEGORIES, STUDY_STATUSES, labelOf, studyTopicSchema, type StudyMilestone, type StudyTopic } from '@progressstack/shared';
import { api } from '@/lib/api';
import { fmtDate, fmtHours, fmtMinutes, pct, todayStr } from '@/lib/format';
import { useApiQuery, useInvalidate } from '@/lib/queries';
import { studyTopicsApi, tasksApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Select, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, PillTabs, Progress, Skeleton } from '@/components/ui/misc';
import { Sheet } from '@/components/ui/overlay';
import { StatusBadge, TagList, colorFor } from '@/components/shared/badges';
import { BarChart, DonutChart } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { FormSheet, formDefaults, type FieldDef } from '@/components/shared/FormSheet';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader, StatCard } from '@/components/shared/StatCard';

type StudyStats = {
  daily: { date: string; minutes: number }[];
  byTopic: { name: string; minutes: number }[];
  totals: { topics: number; completed: number; inProgress: number; plannedHours: number; completedMinutes: number };
  todayMinutes: number;
  monthMinutes: number;
  goalMin: number;
  goalPct: number | null;
  streak: number;
  week: { date: string; day: string; minutes: number }[];
  weekMinutes: number;
  upcomingTasks: { id: string; title: string; dueDate: string | null; durationMin: number | null }[];
};

const topicPct = (t: StudyTopic) => (t.status === 'completed' ? 100 : t.estimatedHours ? Math.min(100, pct(t.completedMinutes, t.estimatedHours * 60)) : 0);

const FIELDS: FieldDef[] = [
  { name: 'name', label: 'Topic / Goal Name', required: true, placeholder: 'e.g. Node.js & TypeScript', span: 1 },
  { name: 'category', label: 'Category', type: 'select', required: true, options: toOptions(STUDY_CATEGORIES), span: 1 },
  { name: 'priority', label: 'Priority', type: 'select', options: toOptions(PRIORITIES), span: 1 },
  { name: 'status', label: 'Status', type: 'select', required: true, options: toOptions(STUDY_STATUSES), span: 1 },
  { name: 'description', label: 'Description', type: 'textarea', optional: true, placeholder: 'What will you learn?', rows: 3 },
  { name: 'estimatedHours', label: 'Estimated Hours', type: 'number', span: 1, step: '0.5', placeholder: 'e.g. 20' },
  { name: 'startDate', label: 'Start Date', type: 'date', span: 1 },
  { name: 'targetDate', label: 'Target Date', type: 'date', span: 1 },
  { name: 'dailyGoalHours', label: 'Daily Goal (hours)', type: 'number', span: 1, step: '0.5' },
  { name: 'daysPerWeek', label: 'Days per Week', type: 'number', span: 1, step: '1' },
  { name: 'tags', label: 'Tags', type: 'tags', optional: true },
  { name: 'notes', label: 'Notes', type: 'textarea', optional: true },
];

function TopicFormSheet({ open, onOpenChange, topic }: { open: boolean; onOpenChange: (o: boolean) => void; topic?: StudyTopic | null }) {
  const save = studyTopicsApi.useSave();
  const defaults = formDefaults(topic, {
    name: '',
    category: 'backend',
    priority: 'medium',
    status: 'not_started',
    estimatedHours: '',
    startDate: '',
    targetDate: '',
    dailyGoalHours: '',
    daysPerWeek: '',
    description: '',
    tags: [],
    notes: '',
  });
  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={topic ? 'Edit Study Goal' : 'Add Study Goal'}
      description={topic ? 'Update your learning goal.' : 'Create a new topic/goal to track your learning progress'}
      icon={<BookOpen />}
      schema={studyTopicSchema}
      fields={FIELDS}
      defaultValues={defaults}
      loading={save.isPending}
      submitLabel={topic ? 'Save Changes' : 'Add Study Goal'}
      className="sm:max-w-[500px]"
      onSubmit={async (data) => {
        await save.mutateAsync({ id: topic?.id, data });
        onOpenChange(false);
      }}
    />
  );
}

function Milestones({ topic }: { topic: StudyTopic }) {
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['study-topics', 'item', topic.id] });
    invalidate('study-topics');
  };
  const add = async () => {
    if (!title.trim()) return;
    await api.post(`/study-topics/${topic.id}/milestones`, { title: title.trim(), dueDate: due || null, sort: topic.milestones?.length ?? 0 });
    setTitle('');
    setDue('');
    refresh();
  };
  const toggle = async (m: StudyMilestone) => {
    await api.patch(`/study-topics/milestones/${m.id}`, { done: !m.done });
    refresh();
  };
  const remove = async (m: StudyMilestone) => {
    await api.del(`/study-topics/milestones/${m.id}`);
    refresh();
  };
  const ms = topic.milestones ?? [];
  const done = ms.filter((m) => m.done).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">Milestones</span>
        <span className="text-muted-foreground">
          {done}/{ms.length} done
        </span>
      </div>
      {ms.length > 0 && <Progress value={pct(done, ms.length)} barClassName="bg-emerald-500" />}
      <ul className="space-y-1">
        {ms.map((m) => (
          <li key={m.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/60">
            <Checkbox checked={m.done} onChange={() => toggle(m)} />
            <span className={cn('flex-1 text-sm', m.done && 'text-muted-foreground line-through')}>{m.title}</span>
            {m.dueDate && <span className="text-xs text-muted-foreground">{fmtDate(m.dueDate, 'dd MMM')}</span>}
            <button onClick={() => remove(m)} className="text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive" aria-label="Remove milestone">
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Input placeholder="Add a milestone..." value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="w-40" />
        <Button variant="soft" size="icon" onClick={add} aria-label="Add milestone">
          <Plus />
        </Button>
      </div>
    </div>
  );
}

function TopicDrawer({ id, onClose, onEdit }: { id: string | null; onClose: () => void; onEdit: (t: StudyTopic) => void }) {
  const { data: t } = studyTopicsApi.useItem(id);
  const save = studyTopicsApi.useSave();
  const p = t ? topicPct(t) : 0;
  return (
    <Sheet
      open={Boolean(id)}
      onOpenChange={(o) => !o && onClose()}
      title={t?.name ?? 'Topic'}
      icon={<BookOpen />}
      description={t ? labelOf(t.category) : undefined}
      footer={
        t && (
          <>
            <Button variant="outline" onClick={() => onEdit(t)}>
              <Pencil /> Edit
            </Button>
            {t.status !== 'completed' && (
              <Button variant="gradient" onClick={() => save.mutate({ id: t.id, data: { status: 'completed' } })}>
                <CheckCircle2 /> Mark Completed
              </Button>
            )}
          </>
        )
      }
    >
      {!t ? (
        <Skeleton className="h-40" />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge value={t.status} />
            {t.priority && <StatusBadge value={t.priority} label={`${labelOf(t.priority)} priority`} />}
            <TagList tags={t.tags} max={6} />
          </div>
          <div>
            <div className="mb-1.5 flex justify-between text-sm">
              <span>Progress</span>
              <span className="font-medium">{p}%</span>
            </div>
            <Progress value={p} className="h-2" />
            <p className="mt-1.5 text-xs text-muted-foreground">
              {fmtMinutes(t.completedMinutes)} studied{t.estimatedHours ? ` of ${t.estimatedHours}h planned` : ''}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ['Start Date', fmtDate(t.startDate)],
              ['Target Date', fmtDate(t.targetDate)],
              ['Daily Goal', t.dailyGoalHours ? `${t.dailyGoalHours}h` : '-'],
              ['Days / Week', t.daysPerWeek ?? '-'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border p-3">
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          {t.description && <p className="text-sm whitespace-pre-wrap text-muted-foreground">{t.description}</p>}
          <Milestones topic={t} />
          {t.notes && (
            <div>
              <p className="mb-1 text-sm font-medium">Notes</p>
              <p className="text-sm whitespace-pre-wrap text-muted-foreground">{t.notes}</p>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

function TopicCard({ t, onOpen, onEdit, onDelete }: { t: StudyTopic; onOpen: () => void; onEdit: () => void; onDelete: () => void }) {
  const p = topicPct(t);
  const color = colorFor(t.category, STUDY_CATEGORIES.indexOf(t.category as (typeof STUDY_CATEGORIES)[number]));
  return (
    <div onClick={onOpen} className="card-surface group cursor-pointer p-4 transition hover:shadow-md">
      <div className="mb-3 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: color }}>
          <Layers className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{t.name}</p>
          <p className="text-xs text-muted-foreground">{labelOf(t.category)}</p>
        </div>
        <div className="flex gap-0.5 opacity-0 transition group-hover:opacity-100">
          <Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); onEdit(); }} aria-label="Edit">
            <Pencil />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); onDelete(); }} aria-label="Delete">
            <Trash2 />
          </Button>
        </div>
      </div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-muted-foreground">
          {fmtMinutes(t.completedMinutes)}
          {t.estimatedHours ? ` / ${t.estimatedHours}h` : ''}
        </span>
        <span className="font-medium">{p}%</span>
      </div>
      <Progress value={p} className="mb-3" />
      <div className="flex items-center justify-between gap-2">
        <StatusBadge value={t.status} />
        {t.targetDate && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" /> {fmtDate(t.targetDate, 'dd MMM')}
          </span>
        )}
      </div>
    </div>
  );
}

function TopicListRow({ t, onOpen, onEdit, onDelete }: { t: StudyTopic; onOpen: () => void; onEdit: () => void; onDelete: () => void }) {
  const p = topicPct(t);
  const color = colorFor(t.category, STUDY_CATEGORIES.indexOf(t.category as (typeof STUDY_CATEGORIES)[number]));
  return (
    <div role="button" tabIndex={0} onClick={onOpen} onKeyDown={(e) => e.key === 'Enter' && onOpen()} className="group grid w-full grid-cols-[3rem_minmax(0,1fr)_9rem_6.5rem_2rem] items-center gap-3 border-b px-5 py-3 text-left last:border-0 hover:bg-muted/50">
      <span className="flex size-10 items-center justify-center rounded-xl text-white" style={{ background: color }}><Layers className="size-5" /></span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{t.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{t.description || labelOf(t.category)}</span>
      </span>
      <span className="flex items-center gap-2">
        <span className="w-8 text-right text-xs font-medium">{p}%</span>
        <Progress value={p} className="h-2 flex-1" barClassName={p === 100 ? 'bg-emerald-500' : undefined} />
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">{fmtHours(t.completedMinutes)} / {t.estimatedHours ?? 0} hrs</span>
      <span onClick={(e) => e.stopPropagation()} className="flex justify-end">
        <Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); onEdit(); }} aria-label={`Edit ${t.name}`}><Pencil /></Button>
      </span>
      <Button variant="ghost" size="icon-sm" className="opacity-0 group-hover:opacity-100 focus:opacity-100" onClick={(e) => { e.stopPropagation(); onDelete(); }} aria-label={`Delete ${t.name}`}><Trash2 /></Button>
    </div>
  );
}

export function StudyPlanPage() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { selectedId, select, creating, setCreating, close } = useUrlDrawer();
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [days, setDays] = useState(30);
  const [editing, setEditing] = useState<StudyTopic | null>(null);
  const { data, isLoading, isError, error, refetch } = studyTopicsApi.useList({ status, category, q, limit: 200 });
  const { data: todayTasks } = tasksApi.useList({ dueDate: todayStr(), sort: 'time', dir: 'asc', limit: 6 });
  const saveTask = tasksApi.useSave({ silent: true });
  const { data: stats } = useApiQuery<StudyStats>(['stats', 'study'], '/study-topics/stats', { days });
  const remove = studyTopicsApi.useRemove();
  const tot = stats?.totals;
  const todayMin = stats?.todayMinutes ?? 0;
  const goalMin = stats?.goalMin ?? 0;
  const goalPct = stats?.goalPct ?? (goalMin > 0 ? Math.min(100, pct(todayMin, goalMin)) : 0);
  const streak = stats?.streak ?? 0;
  const week = stats?.week ?? [];
  const upcoming = stats?.upcomingTasks?.length ? stats.upcomingTasks : (todayTasks?.items ?? []);
  const today = todayStr();

  const chartData = (stats?.daily ?? []).map((d) => ({ date: d.date, hours: Math.round((d.minutes / 60) * 10) / 10 }));

  return (
    <>
      <PageHeader
        title="Study Plan"
        subtitle="Plan your learning, track progress and stay consistent."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
            <Plus /> Add Study Goal
          </Button>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-5">
        <StatCard icon={<Layers />} label="Total Topics" value={tot?.topics ?? 0} tone="blue" />
        <StatCard icon={<CheckCircle2 />} label="Completed" value={tot?.completed ?? 0} sub={`${pct(tot?.completed ?? 0, tot?.topics ?? 0)}% completed`} tone="green" />
        <StatCard
          icon={<Clock />}
          label="Total Planned Hours"
          value={`${tot?.plannedHours ?? 0} hrs`}
          sub={`${fmtHours(tot?.completedMinutes ?? 0)} completed`}
          tone="violet"
        />
        <StatCard
          icon={<Flame />}
          label="Current Streak"
          value={`${streak} ${streak === 1 ? 'day' : 'days'}`}
          sub={streak > 0 ? 'Keep it up!' : 'Log study time to start'}
          subTone={streak > 0 ? 'up' : undefined}
          tone="blue"
        />
        <StatCard
          icon={<Target />}
          label="This Month"
          value={fmtHours(stats?.monthMinutes ?? 0)}
          sub={goalMin > 0 ? `Daily goal ${fmtHours(goalMin)}` : 'Set a daily study goal in Settings'}
          tone="red"
        />
      </div>

      <Card className="mb-4 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2">
        <PillTabs value={status} onChange={setStatus} items={[{ value: '', label: 'All' }, ...toOptions(STUDY_STATUSES)]} />
        <div className="flex gap-2">
          <div className="w-44">
            <Select options={toOptions(STUDY_CATEGORIES)} placeholder="All categories" value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>
          <div className="w-56">
            <Input icon={<Search />} placeholder="Search topics..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton className="m-5 h-[420px]" />
      ) : data?.items.length ? (
        <div className="grid xl:grid-cols-[minmax(0,1fr)_31%]">
          <div>
            {data.items.map((t) => (
            <TopicListRow
              key={t.id}
              t={t}
              onOpen={() => select(t.id)}
              onEdit={() => setEditing(t)}
              onDelete={async () => (await confirm({ message: `Delete "${t.name}" and its milestones?` })) && remove.mutate(t.id)}
            />
          ))}
          </div>
          <aside className="border-t p-4 xl:border-t-0 xl:border-l">
            <h2 className="mb-4 text-lg font-semibold">Today's Plan</h2>
            <div className="mb-4 flex items-center gap-4">
              <div
                className="relative grid size-28 place-items-center rounded-full"
                style={{ background: `conic-gradient(var(--primary) ${goalPct}%, var(--muted) 0)` }}
              >
                <div className="grid size-20 place-items-center rounded-full bg-card text-lg font-bold">{goalPct}%</div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Today's Progress</p>
                <p className="text-lg font-bold">
                  {fmtHours(todayMin)}
                  {goalMin > 0 ? ` / ${fmtHours(goalMin)}` : ''}
                </p>
                {goalMin <= 0 && <p className="text-xs text-muted-foreground">No daily goal set</p>}
              </div>
            </div>
            <ul className="space-y-2">
              {(todayTasks?.items ?? []).slice(0, 4).map((task) => (
                <li key={task.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={task.done}
                    onChange={(e) => saveTask.mutate({ id: task.id, data: { status: e.target.checked ? 'complete' : 'pending' } })}
                    aria-label={task.done ? `Mark ${task.title} pending` : `Mark ${task.title} complete`}
                  />
                  <span className={cn('flex-1 truncate', task.done && 'line-through text-muted-foreground')}>{task.title}</span>
                  <span className="text-xs text-muted-foreground">{task.durationMin ? fmtMinutes(task.durationMin) : ''}</span>
                </li>
              ))}
              {!todayTasks?.items.length && <p className="text-sm text-muted-foreground">No tasks due today.</p>}
            </ul>
            <Button variant="soft" className="mt-4 w-full" onClick={() => navigate('/tasks?new=1')}>
              <Plus /> Add Task
            </Button>
            <div className="mt-6 border-t pt-4">
              <h3 className="mb-3 text-lg font-semibold">This Week</h3>
              <div className="grid grid-cols-7 gap-1.5">
                {week.map((d) => (
                  <div
                    key={d.date}
                    className={cn('rounded-lg border px-1 py-2 text-center text-xs', d.date === today && 'border-primary bg-primary-soft')}
                  >
                    <p>{d.day}</p>
                    <strong className="block text-base">{Number(d.date.slice(8))}</strong>
                    <span className="text-primary">{d.minutes ? `${Math.round((d.minutes / 60) * 10) / 10}h` : '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<BookOpen />}
            title="No study topics"
            description="Add topics you want to learn and break them into milestones."
            action={
              <Button variant="gradient" onClick={() => setCreating(true)}>
                <Plus /> Add Topic
              </Button>
            }
          />
        </Card>
      )}
      </Card>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.3fr_1fr_1fr]">
        <Card>
          <CardHeader
            title="Study Time"
            subtitle={`Hours per day, last ${days} days`}
            action={
              <div className="w-32">
                <Select options={[7, 30, 90].map((d) => ({ value: String(d), label: `Last ${d} days` }))} value={String(days)} onChange={(e) => setDays(Number(e.target.value))} />
              </div>
            }
          />
          <div className="px-3 pb-4">
            <BarChart data={chartData} xKey="date" series={[{ key: 'hours', color: '#3b82f6' }]} formatX={(d) => fmtDate(d, 'dd MMM')} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Time Distribution" />
          <div className="px-5 pb-5">
            {stats?.byTopic.length ? (
              <DonutChart data={stats.byTopic.slice(0, 6).map((r) => ({ key: r.name, value: r.minutes }))} centerValue={fmtHours(tot?.completedMinutes ?? 0)} centerLabel="Hours" size={150} formatValue={fmtMinutes} />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">Log study sessions to see a breakdown.</p>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Upcoming Tasks" />
          <ul className="px-4 pb-4">
            {upcoming.slice(0, 5).map((task) => (
              <li key={task.id} className="flex items-center gap-2 border-b py-2.5 last:border-0">
                <BookOpen className="size-4 text-primary" />
                <span className="min-w-0 flex-1 truncate text-sm">{task.title}</span>
                <span className="text-xs text-muted-foreground">{task.dueDate ? fmtDate(task.dueDate, 'MMM dd') : 'No date'}</span>
              </li>
            ))}
            {!upcoming.length && <p className="py-6 text-center text-sm text-muted-foreground">No upcoming study tasks.</p>}
          </ul>
        </Card>
      </div>

      <TopicDrawer id={selectedId} onClose={() => select(null)} onEdit={setEditing} />
      <TopicFormSheet
        open={creating || Boolean(editing)}
        topic={editing}
        onOpenChange={(o) => {
          if (!o) {
            setEditing(null);
            close();
          }
        }}
      />
    </>
  );
}
