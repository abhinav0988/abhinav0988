import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, CalendarDays, CheckCircle2, Clock, Flag, Layers, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { PRIORITIES, STUDY_CATEGORIES, STUDY_STATUSES, labelOf, studyTopicSchema, type StudyMilestone, type StudyTopic } from '@progressstack/shared';
import { api } from '@/lib/api';
import { fmtDate, fmtHours, fmtMinutes, pct } from '@/lib/format';
import { useApiQuery, useInvalidate } from '@/lib/queries';
import { studyTopicsApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Select, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, PillTabs, Progress, Skeleton } from '@/components/ui/misc';
import { Sheet } from '@/components/ui/overlay';
import { StatusBadge, TagList, colorFor } from '@/components/shared/badges';
import { BarChart, HBarList } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { FormSheet, formDefaults, type FieldDef } from '@/components/shared/FormSheet';
import { PageHeader, StatCard } from '@/components/shared/StatCard';

type StudyStats = {
  daily: { date: string; minutes: number }[];
  byTopic: { name: string; minutes: number }[];
  totals: { topics: number; completed: number; inProgress: number; plannedHours: number; completedMinutes: number };
};

const topicPct = (t: StudyTopic) => (t.status === 'completed' ? 100 : t.estimatedHours ? Math.min(100, pct(t.completedMinutes, t.estimatedHours * 60)) : 0);

const FIELDS: FieldDef[] = [
  { name: 'name', label: 'Topic Name', required: true, placeholder: 'e.g. Spring Boot Microservices' },
  { name: 'category', label: 'Category', type: 'select', required: true, options: toOptions(STUDY_CATEGORIES), span: 1 },
  { name: 'priority', label: 'Priority', type: 'select', options: toOptions(PRIORITIES), span: 1 },
  { name: 'status', label: 'Status', type: 'select', required: true, options: toOptions(STUDY_STATUSES), span: 1 },
  { name: 'estimatedHours', label: 'Estimated Hours', type: 'number', span: 1, step: '0.5', placeholder: 'e.g. 40' },
  { name: 'startDate', label: 'Start Date', type: 'date', span: 1 },
  { name: 'targetDate', label: 'Target Date', type: 'date', span: 1 },
  { name: 'dailyGoalHours', label: 'Daily Goal (hours)', type: 'number', span: 1, step: '0.5' },
  { name: 'daysPerWeek', label: 'Days per Week', type: 'number', span: 1, step: '1' },
  { name: 'description', label: 'Description', type: 'textarea', optional: true, placeholder: 'What will you learn?' },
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
      title={topic ? 'Edit Topic' : 'Add Study Topic'}
      icon={<BookOpen />}
      schema={studyTopicSchema}
      fields={FIELDS}
      defaultValues={defaults}
      loading={save.isPending}
      submitLabel={topic ? 'Save Changes' : 'Add Topic'}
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

export function StudyPlanPage() {
  const confirm = useConfirm();
  const { selectedId, select, creating, setCreating } = useUrlDrawer();
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [days, setDays] = useState(30);
  const [editing, setEditing] = useState<StudyTopic | null>(null);
  const { data, isLoading } = studyTopicsApi.useList({ status, category, q, limit: 200 });
  const { data: stats } = useApiQuery<StudyStats>(['stats', 'study'], '/study-topics/stats', { days });
  const remove = studyTopicsApi.useRemove();
  const tot = stats?.totals;

  const chartData = (stats?.daily ?? []).map((d) => ({ date: d.date, hours: Math.round((d.minutes / 60) * 10) / 10 }));

  return (
    <>
      <PageHeader
        title="Study Plan"
        subtitle="Plan your learning, track progress and stay consistent."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
            <Plus /> Add Topic
          </Button>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<Layers />} label="Total Topics" value={tot?.topics ?? 0} tone="blue" />
        <StatCard icon={<Flag />} label="In Progress" value={tot?.inProgress ?? 0} tone="amber" />
        <StatCard icon={<CheckCircle2 />} label="Completed" value={tot?.completed ?? 0} sub={`${pct(tot?.completed ?? 0, tot?.topics ?? 0)}% of topics`} tone="green" />
        <StatCard
          icon={<Clock />}
          label="Hours Studied"
          value={fmtHours(tot?.completedMinutes ?? 0)}
          sub={tot?.plannedHours ? `of ${tot.plannedHours}h planned` : undefined}
          tone="violet"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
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

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : data?.items.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.items.map((t) => (
            <TopicCard
              key={t.id}
              t={t}
              onOpen={() => select(t.id)}
              onEdit={() => setEditing(t)}
              onDelete={async () => (await confirm({ message: `Delete "${t.name}" and its milestones?` })) && remove.mutate(t.id)}
            />
          ))}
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

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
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
          <CardHeader title="Time by Topic" />
          <div className="px-5 pb-5">
            {stats?.byTopic.length ? (
              <HBarList items={stats.byTopic.slice(0, 8).map((r) => ({ key: r.name, label: r.name, value: r.minutes }))} formatValue={fmtMinutes} />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">Log study sessions to see a breakdown.</p>
            )}
          </div>
        </Card>
      </div>

      <TopicDrawer id={selectedId} onClose={() => select(null)} onEdit={setEditing} />
      <TopicFormSheet
        open={creating || Boolean(editing)}
        topic={editing}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
      />
    </>
  );
}
