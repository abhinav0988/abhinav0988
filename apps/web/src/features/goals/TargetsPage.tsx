import { useEffect, useId, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Controller } from 'react-hook-form';
import { useForm } from '@/lib/useSubmitOnce';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, Clock, Flag, Minus, Pencil, Plus, Search, Target as TargetIcon, Trash2, X, Zap } from 'lucide-react';
import { PRIORITIES, TARGET_CATEGORIES, TARGET_PERIODS, TARGET_STATUSES, labelOf, targetSchema, type Target, type TargetMilestone } from '@progressstack/shared';
import { api } from '@/lib/api';
import { fmtDate, pct, todayStr } from '@/lib/format';
import { useInvalidate } from '@/lib/queries';
import { targetsApi } from '@/lib/resources';
import { useDebounced } from '@/lib/useDebounced';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Select, Textarea, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, PillTabs, Progress, Switch } from '@/components/ui/misc';
import { Sheet } from '@/components/ui/overlay';
import { Badge, StatusBadge, TagList } from '@/components/shared/badges';
import { BarChart, DonutChart } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { DataTable, RowMenu, type Column } from '@/components/shared/DataTable';
import { formDefaults } from '@/components/shared/FormSheet';
import { TagInput } from '@/components/shared/TagInput';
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

function TargetFormSheet({ open, onOpenChange, target }: { open: boolean; onOpenChange: (o: boolean) => void; target?: TargetRow | null }) {
  const save = targetsApi.useSave();
  const formId = useId();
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({ resolver: zodResolver(targetSchema as any), defaultValues: defaults });
  const { register, control, handleSubmit, formState, reset, setError, watch } = form;
  const autoTrack = Boolean(watch('autoTrack'));
  useEffect(() => {
    if (open) reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, target?.id]);
  const errorOf = (name: string) => formState.errors[name]?.message ? String(formState.errors[name].message) : undefined;
  const submit = handleSubmit(async (data) => {
    try {
      await save.mutateAsync({ id: target?.id, data });
      onOpenChange(false);
    } catch (error) {
      const fields = error instanceof Error && 'fields' in error ? (error as { fields?: Record<string, string[]> }).fields : undefined;
      for (const [name, messages] of Object.entries(fields ?? {})) if (messages[0]) setError(name, { message: messages[0] });
    }
  });
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Add / Edit Target"
      description="Set measurable goals and track your progress automatically."
      icon={<TargetIcon />}
      className="sm:max-w-[520px]"
      footer={<><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button form={formId} type="submit" variant="gradient" loading={save.isPending}><Plus /> {target ? 'Save Changes' : 'Add Target'}</Button></>}
    >
      {open && <form id={formId} onSubmit={submit} className="space-y-6">
        <section className="space-y-3"><p className="text-sm font-semibold">1. Basic Information</p><Field label="Target Title" required error={errorOf('title')}><Input placeholder="e.g. Apply to 30 companies" {...register('title')} /></Field><div className="grid grid-cols-2 gap-3"><Field label="Category" required><Select options={toOptions(TARGET_CATEGORIES)} {...register('category')} /></Field><Field label="Period" required><Select options={toOptions(TARGET_PERIODS)} {...register('period')} /></Field></div></section>
        <section className="space-y-3 border-t pt-5"><p className="text-sm font-semibold">2. Measurement & Progress</p><div className="grid gap-3 sm:grid-cols-2"><Field label="Measure" required><Controller name="type" control={control} render={({ field }) => <div className="grid grid-cols-2 gap-2"><Button type="button" variant={field.value === 'count' ? 'gradient' : 'outline'} onClick={() => field.onChange('count')}># Count</Button><Button type="button" variant={field.value === 'hours' ? 'gradient' : 'outline'} onClick={() => field.onChange('hours')}>Hours</Button></div>} /></Field><Field label="Target Value" required error={errorOf('targetValue')}><Input type="number" min={0} step="0.5" placeholder="e.g. 30" {...register('targetValue')} /></Field></div><Controller name="autoTrack" control={control} render={({ field }) => <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-primary/5 p-3 text-sm"><Switch checked={Boolean(field.value)} onCheckedChange={field.onChange} /><span><b className="block">Auto-track progress from my logs, applications and interviews</b><span className="text-xs text-muted-foreground">Updates progress from activity in this target’s date range.</span></span></label>} />{!autoTrack && <Field label="Current Value"><Input type="number" min={0} step="0.5" {...register('currentValue')} /></Field>}</section>
        <section className="space-y-3 border-t pt-5"><p className="text-sm font-semibold">3. Timeline & Status</p><div className="grid grid-cols-2 gap-3"><Field label="Start Date" required error={errorOf('startDate')}><Input type="date" {...register('startDate')} /></Field><Field label="Deadline" required error={errorOf('targetDate')}><Input type="date" {...register('targetDate')} /></Field><Field label="Priority"><Select options={toOptions(PRIORITIES)} {...register('priority')} /></Field><Field label="Status" required><Select options={toOptions(TARGET_STATUSES)} {...register('status')} /></Field></div></section>
        <section className="space-y-3 border-t pt-5"><p className="text-sm font-semibold">4. Additional Details</p><Field label="Description" hint="Optional"><Textarea rows={3} placeholder="Add a description for this target..." {...register('description')} /></Field><Field label="Tags" hint="Optional"><Controller name="tags" control={control} render={({ field }) => <TagInput value={field.value ?? []} onChange={field.onChange} />} /></Field><Field label="Notes" hint="Optional"><Textarea rows={3} placeholder="Any additional notes, strategy, or key points..." {...register('notes')} /></Field></section>
        {target?.id && <TargetMilestones target={target} />}
      </form>}
    </Sheet>
  );
}

export function TargetsPage() {
  const confirm = useConfirm();
  const { selectedId, select, creating, setCreating, close } = useUrlDrawer();
  const [tab, setTab] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q);
  const [editing, setEditing] = useState<TargetRow | null>(null);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const { data, isLoading, isError, error, refetch } = targetsApi.useList({ category, q: debouncedQ, limit: 500 });
  const { data: selectedTarget } = targetsApi.useItem(selectedId);
  const save = targetsApi.useSave({ silent: true });
  const remove = targetsApi.useRemove();
  const all = useMemo(() => (data?.items ?? []) as TargetRow[], [data]);
  useEffect(() => {
    if (!selectedId) return;
    const hit = all.find((t) => t.id === selectedId) ?? (selectedTarget as TargetRow | undefined);
    if (hit) setEditing(hit);
  }, [selectedId, all, selectedTarget]);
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
            { label: 'Edit', icon: <Pencil />, onClick: () => { setEditing(t); select(t.id); } },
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
          <div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
            <div className="min-w-0 basis-full sm:w-40 sm:basis-auto">
              <Select aria-label="Filter by category" options={toOptions(TARGET_CATEGORIES)} placeholder="All categories" value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div className="min-w-0 basis-full sm:w-52 sm:basis-auto">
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
          onRowClick={(t) => { setEditing(t); select(t.id); }}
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
            {!deadlines.length && <li className="py-6 text-center text-sm text-muted-foreground">No upcoming deadlines.</li>}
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
            setEditing(null);
            close();
          }
        }}
      />
    </>
  );
}
