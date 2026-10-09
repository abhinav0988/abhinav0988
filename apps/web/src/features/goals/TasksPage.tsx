import { useEffect, useId, useMemo, useState } from 'react';
import { useForm } from '@/lib/useSubmitOnce';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CalendarDays, CheckCircle2, ListTodo, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { PRIORITIES, TASK_CATEGORIES, TASK_STATUSES, taskSchema, type Task } from '@progressstack/shared';
import { fmtMinutes, fmtTime, relativeDay, todayStr } from '@/lib/format';
import { studyTopicsApi, targetsApi, tasksApi } from '@/lib/resources';
import { useDebounced } from '@/lib/useDebounced';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Select, toOptions } from '@/components/ui/form';
import { Card, EmptyState, Skeleton } from '@/components/ui/misc';
import { Sheet } from '@/components/ui/overlay';
import { StatusBadge } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { formDefaults } from '@/components/shared/FormSheet';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader, StatCard } from '@/components/shared/StatCard';

function taskStatus(task: Task): Task['status'] {
  return task.status ?? (task.done ? 'complete' : 'pending');
}

function TaskFormSheet({ open, onOpenChange, task }: { open: boolean; onOpenChange: (o: boolean) => void; task?: Task | null }) {
  const save = tasksApi.useSave();
  const { data: targets } = targetsApi.useList({ limit: 200 });
  const { data: topics } = studyTopicsApi.useList({ limit: 200 });
  const formId = useId();
  const defaults = formDefaults(task, {
    title: '',
    category: '',
    priority: 'medium',
    dueDate: todayStr(),
    dueTime: '',
    durationMin: '',
    targetId: '',
    studyTopicId: '',
    status: 'pending',
  });
  if (task) defaults.status = taskStatus(task);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({ resolver: zodResolver(taskSchema as any), defaultValues: defaults });
  const { register, handleSubmit, formState, reset } = form;
  useEffect(() => {
    if (open) reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task?.id]);
  const errorOf = (name: string) => formState.errors[name]?.message ? String(formState.errors[name].message) : undefined;
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={task ? 'Edit Task' : 'Add Task'}
      description="Create a new task to keep track of your work."
      icon={<ListTodo />}
      className="sm:max-w-[460px]"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button form={formId} type="submit" variant="gradient" loading={save.isPending}>
            <Plus /> {task ? 'Save Changes' : 'Add Task'}
          </Button>
        </>
      }
    >
      {open && (
        <form
          id={formId}
          onSubmit={handleSubmit(async (data) => {
            await save.mutateAsync({ id: task?.id, data });
            onOpenChange(false);
          })}
          className="space-y-6"
        >
          <section className="space-y-3 rounded-2xl border p-4">
            <p className="text-sm font-semibold">Basic Information</p>
            <Field label="Title" required error={errorOf('title')}>
              <Input placeholder="e.g. Follow up with Google recruiter" {...register('title')} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category">
                <Select options={toOptions(TASK_CATEGORIES)} placeholder="Select category" {...register('category')} />
              </Field>
              <Field label="Priority">
                <Select options={toOptions(PRIORITIES)} {...register('priority')} />
              </Field>
            </div>
            <Field label="Status" required>
              <Select options={toOptions(TASK_STATUSES)} {...register('status')} />
            </Field>
          </section>
          <section className="space-y-3 rounded-2xl border p-4">
            <p className="text-sm font-semibold">Schedule</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Due Date">
                <Input type="date" {...register('dueDate')} />
              </Field>
              <Field label="Time">
                <Input type="time" {...register('dueTime')} />
              </Field>
              <Field label="Duration (minutes)">
                <Input type="number" min={0} step="5" placeholder="e.g. 30" {...register('durationMin')} />
              </Field>
              <Field label="Linked Target">
                <Select
                  options={(targets?.items ?? []).map((t) => ({ value: t.id, label: t.title }))}
                  placeholder="None"
                  {...register('targetId')}
                />
              </Field>
              <Field label="Study topic">
                <Select
                  options={(topics?.items ?? []).map((t) => ({ value: t.id, label: t.name }))}
                  placeholder="None"
                  {...register('studyTopicId')}
                />
              </Field>
            </div>
          </section>
        </form>
      )}
    </Sheet>
  );
}

function TaskRow({ task, onEdit, onDelete }: { task: Task; onEdit: () => void; onDelete: () => void }) {
  const save = tasksApi.useSave({ silent: true });
  const status = taskStatus(task);
  const isComplete = status === 'complete';
  const isCancel = status === 'cancel';
  const overdue = status === 'pending' && task.dueDate !== null && task.dueDate < todayStr();
  return (
    <li className="group flex items-center gap-3 px-4 py-3 hover:bg-muted/40">
      <Checkbox
        checked={isComplete}
        disabled={isCancel}
        onChange={(e) => save.mutate({ id: task.id, data: { status: e.target.checked ? 'complete' : 'pending' } })}
        aria-label={isComplete ? `Mark ${task.title} pending` : `Mark ${task.title} complete`}
      />
      <div className="min-w-0 flex-1 cursor-pointer" onClick={onEdit}>
        <p className={cn('truncate text-sm font-medium', (isComplete || isCancel) && 'text-muted-foreground line-through')}>{task.title}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {task.dueDate && (
            <span className={cn('flex items-center gap-1', overdue && 'text-red-500')}>
              <CalendarDays className="size-3" /> {relativeDay(task.dueDate)}
              {task.dueTime && `, ${fmtTime(task.dueTime)}`}
            </span>
          )}
          {task.durationMin ? <span>· {fmtMinutes(task.durationMin)}</span> : null}
        </div>
      </div>
      <StatusBadge value={status} className="hidden sm:inline-flex" />
      {task.category && <StatusBadge value={task.category} className="hidden sm:inline-flex" />}
      {task.priority && <StatusBadge value={task.priority} />}
      <div className="flex opacity-0 transition group-hover:opacity-100">
        <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label="Edit">
          <Pencil />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onDelete} aria-label="Delete">
          <Trash2 />
        </Button>
      </div>
    </li>
  );
}

export function TasksPage() {
  const confirm = useConfirm();
  const { selectedId, select, creating, setCreating, close } = useUrlDrawer();
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q);
  const [quick, setQuick] = useState('');
  const [showDone, setShowDone] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const { data, isLoading, isError, error, refetch } = tasksApi.useList({
    category,
    priority,
    status: statusFilter || undefined,
    q: debouncedQ,
    limit: 500,
    sort: 'due',
    dir: 'asc',
  });
  const { data: selectedTask, isError: selectedMissing } = tasksApi.useItem(selectedId);
  const save = tasksApi.useSave({ silent: true });
  const remove = tasksApi.useRemove();
  const today = todayStr();

  useEffect(() => {
    if (!selectedId) return;
    const hit = data?.items?.find((t) => t.id === selectedId) ?? selectedTask ?? null;
    if (hit) setEditing(hit);
  }, [selectedId, data, selectedTask]);

  const groups = useMemo(() => {
    const items = data?.items ?? [];
    const open = items.filter((t) => taskStatus(t) === 'pending');
    return [
      { key: 'overdue', title: 'Overdue', items: open.filter((t) => t.dueDate && t.dueDate < today) },
      { key: 'today', title: 'Today', items: open.filter((t) => t.dueDate === today) },
      { key: 'upcoming', title: 'Upcoming', items: open.filter((t) => t.dueDate && t.dueDate > today) },
      { key: 'someday', title: 'No due date', items: open.filter((t) => !t.dueDate) },
      { key: 'done', title: 'Completed', items: items.filter((t) => taskStatus(t) === 'complete') },
      { key: 'cancel', title: 'Cancelled', items: items.filter((t) => taskStatus(t) === 'cancel') },
    ];
  }, [data, today]);
  const countOf = (k: string) => groups.find((g) => g.key === k)?.items.length ?? 0;

  const quickAdd = async () => {
    if (!quick.trim()) return;
    await save.mutateAsync({ data: { title: quick.trim(), dueDate: today } });
    setQuick('');
  };

  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle="Your to-dos for job search, study and life."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
            <Plus /> Add Task
          </Button>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<CalendarDays />} label="Due Today" value={countOf('today')} tone="blue" />
        <StatCard icon={<AlertTriangle />} label="Overdue" value={countOf('overdue')} tone="red" />
        <StatCard icon={<ListTodo />} label="Upcoming" value={countOf('upcoming') + countOf('someday')} tone="violet" />
        <StatCard icon={<CheckCircle2 />} label="Completed" value={countOf('done')} tone="green" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <div className="min-w-56 flex-1">
            <Input icon={<Plus />} placeholder="Quick add a task for today and press Enter..." value={quick} onChange={(e) => setQuick(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && quickAdd()} />
          </div>
          <div className="w-36">
            <Select aria-label="Filter by category" options={toOptions(TASK_CATEGORIES)} placeholder="All categories" value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>
          <div className="w-32">
            <Select aria-label="Filter by priority" options={toOptions(PRIORITIES)} placeholder="Any priority" value={priority} onChange={(e) => setPriority(e.target.value)} />
          </div>
          <div className="w-32">
            <Select aria-label="Filter by status" options={toOptions(TASK_STATUSES)} placeholder="Any status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} />
          </div>
          <div className="min-w-40 flex-1 sm:max-w-48">
            <Input icon={<Search />} placeholder="Search..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        {selectedMissing && selectedId ? (
          <div className="p-4">
            <QueryError error={new Error('Task not found')} onRetry={() => close()} />
          </div>
        ) : null}
        {isError ? (
          <QueryError error={error} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : !data?.items.length ? (
          <EmptyState icon={<ListTodo />} title="No tasks" description="Add tasks to plan your day." />
        ) : (
          groups
            .filter((g) => g.items.length && (g.key !== 'done' || showDone) && (g.key !== 'cancel' || showCancel))
            .map((g) => (
              <section key={g.key}>
                <h3 className={cn('bg-muted/40 px-4 py-2 text-xs font-semibold tracking-wide uppercase', g.key === 'overdue' ? 'text-red-500' : 'text-muted-foreground')}>
                  {g.title} <span className="font-normal">({g.items.length})</span>
                </h3>
                <ul className="divide-y">
                  {g.items.map((t) => (
                    <TaskRow
                      key={t.id}
                      task={t}
                      onEdit={() => {
                        setEditing(t);
                        select(t.id);
                      }}
                      onDelete={async () => (await confirm({ message: `Delete "${t.title}"?` })) && remove.mutate(t.id)}
                    />
                  ))}
                </ul>
              </section>
            ))
        )}
        {(countOf('done') > 0 || countOf('cancel') > 0) && (
          <div className="flex flex-wrap gap-3 border-t px-4 py-2">
            {countOf('done') > 0 && (
              <Button variant="link" size="sm" onClick={() => setShowDone((v) => !v)}>
                {showDone ? 'Hide completed' : `Show completed (${countOf('done')})`}
              </Button>
            )}
            {countOf('cancel') > 0 && (
              <Button variant="link" size="sm" onClick={() => setShowCancel((v) => !v)}>
                {showCancel ? 'Hide cancelled' : `Show cancelled (${countOf('cancel')})`}
              </Button>
            )}
          </div>
        )}
      </Card>

      <TaskFormSheet
        open={creating || Boolean(editing)}
        task={editing}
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
