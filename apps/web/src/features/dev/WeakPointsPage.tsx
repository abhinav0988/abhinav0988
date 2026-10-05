import { useState } from 'react';
import { CheckCircle2, Minus, Pencil, Plus, Target, Trash2, TrendingUp, TriangleAlert } from 'lucide-react';
import { WEAK_POINT_STATUSES, labelOf, weakPointSchema, type WeakPoint } from '@progressstack/shared';
import { weakPointsApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { Button } from '@/components/ui/button';
import { toOptions } from '@/components/ui/form';
import { Card, EmptyState, PillTabs, Progress, Skeleton } from '@/components/ui/misc';
import { StatusBadge } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { FormSheet, formDefaults, type FieldDef } from '@/components/shared/FormSheet';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader, StatCard } from '@/components/shared/StatCard';

const FIELDS: FieldDef[] = [
  { name: 'title', label: 'Weak Point', required: true, placeholder: 'e.g. Kafka consumer group rebalancing' },
  { name: 'status', label: 'Status', type: 'select', required: true, options: toOptions(WEAK_POINT_STATUSES), span: 1 },
  { name: 'progress', label: 'Progress %', type: 'number', step: '5', span: 1 },
  { name: 'description', label: 'Notes', type: 'textarea', rows: 3, placeholder: 'Why is this weak?', optional: true },
  { name: 'actionPlan', label: 'Action Plan', type: 'textarea', rows: 3, placeholder: 'Concrete steps to close this gap', optional: true },
  { name: 'journalEntryId', label: 'Linked Journal Entry ID', optional: true, placeholder: 'Optional journal entry id' },
  { name: 'resourceId', label: 'Linked Resource ID', optional: true, placeholder: 'Optional resource id' },
  { name: 'taskId', label: 'Linked Task ID', optional: true, placeholder: 'Optional task id' },
];

const barColor = (p: number) => (p >= 70 ? 'bg-emerald-500' : p >= 40 ? 'bg-amber-500' : 'bg-red-500');

/** Keeps status in step with progress unless the user set it explicitly. */
function statusFor(progress: number, current: string) {
  if (progress >= 100) return 'resolved';
  if (progress > 0 && current === 'not_started') return 'in_progress';
  return current;
}

export function WeakPointsPage() {
  const confirm = useConfirm();
  const { creating, setCreating } = useUrlDrawer();
  const [tab, setTab] = useState('');
  const [editing, setEditing] = useState<WeakPoint | null>(null);
  const { data, isLoading, isError, error, refetch } = weakPointsApi.useList({ limit: 200 });
  const save = weakPointsApi.useSave({ silent: true });
  const saveForm = weakPointsApi.useSave();
  const remove = weakPointsApi.useRemove();
  const all = data?.items ?? [];
  const rows = tab ? all.filter((w) => w.status === tab) : all;
  const count = (s: string) => all.filter((w) => w.status === s).length;
  const avg = all.length ? Math.round(all.reduce((s, w) => s + w.progress, 0) / all.length) : 0;

  const bump = (w: WeakPoint, delta: number) => {
    const progress = Math.max(0, Math.min(100, w.progress + delta));
    save.mutate({ id: w.id, data: { progress, status: statusFor(progress, w.status) } });
  };

  return (
    <>
      <PageHeader
        title="Weak Points"
        subtitle="Identify gaps in your skills and track how you close them."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
            <Plus /> Add Weak Point
          </Button>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<TriangleAlert />} label="Total" value={all.length} tone="red" />
        <StatCard icon={<TrendingUp />} label="Improving" value={count('in_progress') + count('improving')} tone="amber" />
        <StatCard icon={<CheckCircle2 />} label="Resolved" value={count('resolved')} tone="green" />
        <StatCard icon={<Target />} label="Average Progress" value={`${avg}%`} tone="blue" />
      </div>

      <PillTabs
        className="mb-4"
        value={tab}
        onChange={setTab}
        items={[{ value: '', label: 'All', count: all.length }, ...WEAK_POINT_STATUSES.map((s) => ({ value: s, label: labelOf(s), count: count(s) }))]}
      />

      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : rows.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((w) => (
            <Card key={w.id} className="group flex flex-col gap-3 p-5">
              <div className="flex items-start gap-2">
                <p className="flex-1 font-semibold">{w.title}</p>
                <div className="flex opacity-0 transition group-hover:opacity-100">
                  <Button variant="ghost" size="icon-sm" onClick={() => setEditing(w)} aria-label="Edit">
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon-sm" onClick={async () => (await confirm({ message: `Delete "${w.title}"?` })) && remove.mutate(w.id)} aria-label="Delete">
                    <Trash2 />
                  </Button>
                </div>
              </div>
              {w.description && <p className="line-clamp-2 text-sm whitespace-pre-wrap text-muted-foreground">{w.description}</p>}
              {w.actionPlan && <p className="line-clamp-2 text-sm whitespace-pre-wrap text-muted-foreground">Plan: {w.actionPlan}</p>}
              <div className="mt-auto">
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <StatusBadge value={w.status} />
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={() => bump(w, -10)} aria-label="Decrease progress">
                      <Minus />
                    </Button>
                    <span className="w-10 text-center font-medium tabular-nums">{w.progress}%</span>
                    <Button variant="ghost" size="icon-sm" onClick={() => bump(w, 10)} aria-label="Increase progress">
                      <Plus />
                    </Button>
                  </div>
                </div>
                <Progress value={w.progress} className="h-2" barClassName={barColor(w.progress)} />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<TriangleAlert />}
            title="No weak points"
            description="Add topics you struggle with, then log progress as you improve."
            action={
              <Button variant="gradient" onClick={() => setCreating(true)}>
                <Plus /> Add Weak Point
              </Button>
            }
          />
        </Card>
      )}

      <FormSheet
        open={creating || Boolean(editing)}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
        title={editing ? 'Edit Weak Point' : 'Add Weak Point'}
        icon={<TriangleAlert />}
        schema={weakPointSchema}
        fields={FIELDS}
        defaultValues={formDefaults(editing, {
          title: '',
          status: 'not_started',
          progress: 0,
          description: '',
          actionPlan: '',
          journalEntryId: '',
          resourceId: '',
          taskId: '',
        })}
        loading={saveForm.isPending}
        submitLabel={editing ? 'Save Changes' : 'Add Weak Point'}
        onSubmit={async (data) => {
          await saveForm.mutateAsync({ id: editing?.id, data });
          setCreating(false);
          setEditing(null);
        }}
      />
    </>
  );
}
