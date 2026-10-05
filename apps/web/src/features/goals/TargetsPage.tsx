import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Clock, Flag, Minus, Pencil, Plus, Search, Target as TargetIcon, Trash2, X, Zap } from 'lucide-react';
import { PRIORITIES, TARGET_CATEGORIES, TARGET_PERIODS, TARGET_STATUSES, TARGET_TYPES, labelOf, targetSchema, type Target, type TargetMilestone } from '@progressstack/shared';
import { api } from '@/lib/api';
import { fmtDate, pct, todayStr } from '@/lib/format';
import { useInvalidate } from '@/lib/queries';
import { targetsApi } from '@/lib/resources';
import { useDebounced } from '@/lib/useDebounced';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Select, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, PillTabs, Progress } from '@/components/ui/misc';
import { Badge, StatusBadge, TagList } from '@/components/shared/badges';
import { BarChart, DonutChart } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { DataTable, RowMenu, type Column } from '@/components/shared/DataTable';
import { FormSheet, formDefaults, type FieldDef } from '@/components/shared/FormSheet';
import { PageHeader, StatCard } from '@/components/shared/StatCard';

type TargetRow = Target & { storedStatus?: string };

function TargetMilestones({ target }: { target: TargetRow }) {
  const [title, setTitle] = useState('');
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['targets'] });
    invalidate('targets');
  };
  const add = async () => {
    if (!title.trim()) return;
    await api.post(`/targets/${target.id}/milestones`, { title: title.trim(), sortOrder: target.milestones?.length ?? 0 });
    setTitle('');
    refresh();
  };
  const toggle = async (m: TargetMilestone) => {
    await api.patch(`/targets/milestones/${m.id}`, { done: !m.done });
    refresh();
  };
  const remove = async (m: TargetMilestone) => {
    await api.del(`/targets/milestones/${m.id}`);
    refresh();
  };
  const ms = target.milestones ?? [];
  const done = ms.filter((m) => m.done).length;
  return (
    <div className="space-y-3 border-t pt-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">Milestones</span>
        <span className="text-muted-foreground">
          {done}/{ms.length} done
        </span>
      </div>
      <ul className="space-y-1">
        {ms.map((m) => (
          <li key={m.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/60">
            <Checkbox checked={m.done} onChange={() => toggle(m)} />
            <span className={cn('flex-1 text-sm', m.done && 'text-muted-foreground line-through')}>{m.title}</span>
            <button type="button" onClick={() => remove(m)} className="text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive" aria-label="Remove milestone">
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Input
          placeholder="Add a milestone..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void add();
            }
          }}
        />
        <Button type="button" variant="soft" size="icon" onClick={add} aria-label="Add milestone">
          <Plus />
        </Button>
      </div>
    </div>
  );
}

const FIELDS: FieldDef[] = [
  { name: 'title', label: 'Target Title', required: true, placeholder: 'e.g. Apply to 30 companies' },
  { name: 'category', label: 'Category', type: 'select', required: true, options: toOptions(TARGET_CATEGORIES), span: 1 },
  { name: 'period', label: 'Period', type: 'select', options: toOptions(TARGET_PERIODS), span: 1 },
  { name: 'type', label: 'Measure', type: 'radio', options: toOptions(TARGET_TYPES), span: 1 },
  { name: 'targetValue', label: 'Target Value', type: 'number', required: true, span: 1, step: '0.5' },
  { name: 'autoTrack', label: 'Auto-track progress from my logs, applications and interviews', type: 'switch' },
  { name: 'currentValue', label: 'Current Value', type: 'number', span: 1, step: '0.5', hidden: (v) => Boolean(v.autoTrack) },
  { name: 'priority', label: 'Priority', type: 'select', options: toOptions(PRIORITIES), span: 1 },
  { name: 'startDate', label: 'Start Date', type: 'date', required: true, span: 1 },
  { name: 'targetDate', label: 'Deadline', type: 'date', required: true, span: 1 },
  { name: 'status', label: 'Status', type: 'select', required: true, options: toOptions(TARGET_STATUSES), span: 1 },
  { name: 'description', label: 'Description', type: 'textarea', optional: true },
  { name: 'tags', label: 'Tags', type: 'tags', optional: true },
  { name: 'notes', label: 'Notes', type: 'textarea', optional: true },
];

function TargetFormSheet({ open, onOpenChange, target }: { open: boolean; onOpenChange: (o: boolean) => void; target?: TargetRow | null }) {
  const save = targetsApi.useSave();
  const today = todayStr();
  const defaults = formDefaults(target ? { ...target, status: target.storedStatus ?? target.status } : null, {
    title: '',
    category: 'job_search',
    period: 'monthly',
    type: 'count',
    targetValue: '',
    autoTrack: true,
    currentValue: 0,
    priority: 'medium',
    startDate: today,
    targetDate: today,
    status: 'in_progress',
    description: '',
    tags: [],
    notes: '',
  });
  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Add / Edit Target"
      description="Auto-tracked targets count job-search applications, interviews, and study hours/sessions in the date range."
      icon={<TargetIcon />}
      schema={targetSchema}
      fields={FIELDS}
      defaultValues={defaults}
      loading={save.isPending}
      submitLabel={target ? 'Save Changes' : 'Add Target'}
      className="sm:max-w-[380px]"
      onSubmit={async (data) => {
        await save.mutateAsync({ id: target?.id, data });
        onOpenChange(false);
      }}
    >
      {target?.id ? <TargetMilestones target={target} /> : null}
    </FormSheet>
  );
}

export function TargetsPage() {
  const confirm = useConfirm();
  const { creating, setCreating } = useUrlDrawer();
  const [tab, setTab] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q);
  const [editing, setEditing] = useState<TargetRow | null>(null);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const { data, isLoading, isError, error, refetch } = targetsApi.useList({ category, q: debouncedQ, limit: 500 });
  const save = targetsApi.useSave({ silent: true });
  const remove = targetsApi.useRemove();
  const all = useMemo(() => (data?.items ?? []) as TargetRow[], [data]);
  const editingLive = editing ? (all.find((t) => t.id === editing.id) ?? editing) : null;
  const rows = tab ? all.filter((t) => t.status === tab) : all;
  const count = (s: string) => all.filter((t) => t.status === s).length;
  const today = todayStr();

  const byCategory = TARGET_CATEGORIES.map((c) => ({ key: c, value: all.filter((t) => t.category === c).length }));
  const monthly = useMemo(() => {
    const m = new Map<string, { month: string; completed: number; pending: number }>();
    for (const t of all) {
      const key = t.targetDate.slice(0, 7);
      const row = m.get(key) ?? { month: key, completed: 0, pending: 0 };
      if (t.status === 'completed') row.completed++;
      else row.pending++;
      m.set(key, row);
    }
    return [...m.values()].sort((a, b) => a.month.localeCompare(b.month)).slice(-6);
  }, [all]);
  const deadlines = all.filter((t) => t.status !== 'completed' && t.targetDate >= today).sort((a, b) => a.targetDate.localeCompare(b.targetDate)).slice(0, 5);
  const totalHours = all.filter((t) => t.type === 'hours').reduce((sum, t) => sum + t.targetValue, 0);

  const bump = (t: TargetRow, delta: number) => save.mutate({ id: t.id, data: { currentValue: Math.max(0, t.currentValue + delta) } });

  const columns: Column<TargetRow>[] = [
    {
      key: 'select',
      header: <Checkbox checked={rows.length > 0 && rows.every((t) => selectedRows.includes(t.id))} onChange={(e) => setSelectedRows(e.target.checked ? rows.map((t) => t.id) : [])} aria-label="Select all targets" />,
      className: 'w-10 !px-3',
      headerClassName: 'w-10 !px-3',
      cell: (t) => <Checkbox checked={selectedRows.includes(t.id)} onClick={(e) => e.stopPropagation()} onChange={(e) => setSelectedRows((ids) => e.target.checked ? [...ids, t.id] : ids.filter((id) => id !== t.id))} aria-label={`Select ${t.title}`} />,
    },
    {
      key: 'title',
      header: 'Target',
      cell: (t) => (
        <div className="min-w-48">
          <p className="font-medium">{t.title}</p>
          <div className="mt-0.5 flex items-center gap-1.5">
            {t.autoTrack && (
              <Badge tone="teal">
                <Zap className="size-3" /> Auto
              </Badge>
            )}
            <TagList tags={t.tags} max={2} />
          </div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', cell: (t) => <StatusBadge value={t.category} /> },
    {
      key: 'progress',
      header: 'Progress',
      cell: (t) => (
        <div className="flex min-w-48 items-center gap-2">
          <Progress value={pct(t.currentValue, t.targetValue)} barClassName={t.status === 'completed' ? 'bg-emerald-500' : t.status === 'behind' || t.status === 'overdue' ? 'bg-red-500' : undefined} />
          <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {t.currentValue}/{t.targetValue}
            {t.type === 'hours' ? 'h' : ''}
          </span>
          {!t.autoTrack && (
            <div className="flex" onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="icon-sm" onClick={() => bump(t, -1)} aria-label="Decrease">
                <Minus />
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => bump(t, 1)} aria-label="Increase">
                <Plus />
              </Button>
            </div>
          )}
        </div>
      ),
    },
    { key: 'start', header: 'Start Date', cell: (t) => <span className="text-xs whitespace-nowrap">{fmtDate(t.startDate)}</span> },
    { key: 'deadline', header: 'Target Date', cell: (t) => <span className="text-xs whitespace-nowrap">{fmtDate(t.targetDate)}</span> },
    { key: 'status', header: 'Status', cell: (t) => <StatusBadge value={t.status} /> },
    {
      key: 'actions',
      header: '',
      cell: (t) => (
        <RowMenu
          actions={[
            { label: 'Edit', icon: <Pencil />, onClick: () => setEditing(t) },
            { label: 'Mark Completed', icon: <CheckCircle2 />, onClick: () => save.mutate({ id: t.id, data: { status: 'completed' } }) },
            { label: 'Delete', icon: <Trash2 />, destructive: true, onClick: async () => (await confirm({ message: `Delete "${t.title}"?` })) && remove.mutate(t.id) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Targets"
        subtitle="Set measurable goals and track your progress automatically."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
            <Plus /> Add Target
          </Button>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-5">
        <StatCard icon={<TargetIcon />} label="Total Targets" value={all.length} tone="blue" />
        <StatCard icon={<CheckCircle2 />} label="Completed" value={count('completed')} sub={`${pct(count('completed'), all.length)}% success`} subTone="up" tone="green" />
        <StatCard icon={<Clock />} label="In Progress" value={count('in_progress')} sub="On track" tone="amber" />
        <StatCard icon={<AlertTriangle />} label="Behind / Overdue" value={count('behind') + count('overdue')} tone="red" />
        <StatCard icon={<Flag />} label="Total Target Hours" value={`${totalHours} hrs`} tone="violet" />
      </div>

      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <PillTabs
            value={tab}
            onChange={setTab}
            items={[{ value: '', label: 'All', count: all.length }, ...TARGET_STATUSES.map((s) => ({ value: s, label: labelOf(s), count: count(s) }))]}
          />
          <div className="flex gap-2">
            <div className="w-40">
              <Select options={toOptions(TARGET_CATEGORIES)} placeholder="All categories" value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div className="w-52">
              <Input icon={<Search />} placeholder="Search targets..." value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          loading={isLoading}
          error={isError ? error : undefined}
          onRetry={() => refetch()}
          onRowClick={setEditing}
          empty={<EmptyState icon={<Flag />} title="No targets" description="Create a target like 'Apply to 30 companies this month'." />}
        />
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Targets by Category" />
          <div className="px-5 pb-5">
            <DonutChart data={byCategory} centerValue={all.length} centerLabel="Targets" size={130} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Monthly Progress" subtitle="By deadline month" />
          <div className="px-3 pb-4">
            <BarChart
              data={monthly}
              xKey="month"
              stacked
              legend
              series={[
                { key: 'completed', color: '#10b981' },
                { key: 'pending', color: '#cbd5e1' },
              ]}
              formatX={(m) => fmtDate(`${m}-01`, 'MMM')}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Upcoming Deadlines" />
          <ul className="space-y-3 px-5 pb-5">
            {!deadlines.length && <p className="py-6 text-center text-sm text-muted-foreground">No upcoming deadlines.</p>}
            {deadlines.map((t) => (
              <li key={t.id} className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <span className="text-[10px] leading-none uppercase">{fmtDate(t.targetDate, 'MMM')}</span>
                  <span className="text-sm leading-tight font-bold">{fmtDate(t.targetDate, 'dd')}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <Progress value={pct(t.currentValue, t.targetValue)} className="mt-1" />
                </div>
                <StatusBadge value={t.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <TargetFormSheet
        open={creating || Boolean(editing)}
        target={editingLive}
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
