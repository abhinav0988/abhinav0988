import { useEffect, useId, useState } from 'react';
import { Repeat } from 'lucide-react';
import { PRIORITIES, TASK_CATEGORIES } from '@progressstack/shared';
import { ApiError } from '@/lib/api';
import { todayStr } from '@/lib/format';
import { studyTopicsApi, targetsApi } from '@/lib/resources';
import { useSubmitOnce } from '@/lib/useSubmitOnce';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea, toOptions } from '@/components/ui/form';
import { Switch } from '@/components/ui/misc';
import { Sheet } from '@/components/ui/overlay';
import { useSaveRecurrence, type Recurrence } from './api';
import { ConflictNotice, REMINDER_OPTIONS, useConflictCheck } from './shared';

export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type Draft = {
  title: string;
  category: string;
  priority: string;
  daysOfWeek: number[];
  startTime: string;
  durationMin: string;
  startDate: string;
  endDate: string;
  targetId: string;
  studyTopicId: string;
  notes: string;
  reminderMin: string;
  active: boolean;
};

const blank = (): Draft => ({
  title: '',
  category: 'study',
  priority: 'medium',
  daysOfWeek: [1, 2, 3, 4, 5],
  startTime: '21:00',
  durationMin: '60',
  startDate: todayStr(),
  endDate: '',
  targetId: '',
  studyTopicId: '',
  notes: '',
  reminderMin: '',
  active: true,
});

export function RecurrenceSheet({ open, onOpenChange, recurrence }: { open: boolean; onOpenChange: (o: boolean) => void; recurrence?: Recurrence | null }) {
  const save = useSaveRecurrence();
  const once = useSubmitOnce();
  const { data: targets } = targetsApi.useList({ limit: 200 });
  const { data: topics } = studyTopicsApi.useList({ limit: 200 });
  const formId = useId();
  const [d, setD] = useState<Draft>(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setD(
      recurrence
        ? {
            title: recurrence.title,
            category: recurrence.category,
            priority: recurrence.priority ?? '',
            daysOfWeek: recurrence.daysOfWeek,
            startTime: recurrence.startTime,
            durationMin: String(recurrence.durationMin),
            startDate: recurrence.startDate,
            endDate: recurrence.endDate ?? '',
            targetId: recurrence.targetId ?? '',
            studyTopicId: recurrence.studyTopicId ?? '',
            notes: recurrence.notes ?? '',
            reminderMin: recurrence.reminderMin ? String(recurrence.reminderMin) : '',
            active: recurrence.active,
          }
        : blank(),
    );
  }, [open, recurrence]);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  // Conflicts are checked against the next matching weekday so office overlaps surface before saving.
  const sample = (() => {
    for (let i = 0; i < 7; i++) {
      const dt = new Date(`${d.startDate || todayStr()}T00:00:00`);
      dt.setDate(dt.getDate() + i);
      if (d.daysOfWeek.includes(dt.getDay())) return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    }
    return '';
  })();
  const conflicts = useConflictCheck(open ? sample : '', d.startTime, Number(d.durationMin) || 30);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={recurrence ? 'Edit recurring schedule' : 'Add recurring schedule'}
      description="Creates tasks on the chosen weekdays for the next four weeks and keeps extending them."
      icon={<Repeat />}
      className="sm:max-w-[480px]"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button form={formId} type="submit" variant="gradient" loading={save.isPending}>
            {recurrence ? 'Save changes' : 'Create schedule'}
          </Button>
        </>
      }
    >
      {open && (
        <form
          id={formId}
          className="space-y-5"
          onSubmit={once(async (e: React.FormEvent) => {
            e.preventDefault();
            try {
              await save.mutateAsync({
                id: recurrence?.id,
                data: { ...d, durationMin: Number(d.durationMin), endDate: d.endDate || null, priority: d.priority || null, targetId: d.targetId || null, studyTopicId: d.studyTopicId || null, notes: d.notes || null, reminderMin: d.reminderMin ? Number(d.reminderMin) : null },
              });
              onOpenChange(false);
            } catch (err) {
              if (err instanceof ApiError && err.fields) setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [k, v?.[0] ?? 'Invalid'])));
            }
          })}
        >
          <Field label="Title" required error={errors.title}>
            <Input value={d.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. [English] Speaking practice" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category" required>
              <Select options={toOptions(TASK_CATEGORIES)} value={d.category} onChange={(e) => set('category', e.target.value)} />
            </Field>
            <Field label="Priority">
              <Select options={toOptions(PRIORITIES)} placeholder="None" value={d.priority} onChange={(e) => set('priority', e.target.value)} />
            </Field>
          </div>
          <Field label="Repeats on" required error={errors.daysOfWeek}>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Days of week">
              {DOW.map((label, i) => {
                const on = d.daysOfWeek.includes(i);
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set('daysOfWeek', on ? d.daysOfWeek.filter((x) => x !== i) : [...d.daysOfWeek, i].sort())}
                    className={cn('h-8 w-11 rounded-lg border text-xs font-medium transition', on ? 'border-primary bg-primary-soft text-primary' : 'text-muted-foreground hover:bg-muted')}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start time" required error={errors.startTime}>
              <Input type="time" value={d.startTime} onChange={(e) => set('startTime', e.target.value)} />
            </Field>
            <Field label="Duration (minutes)" required error={errors.durationMin}>
              <Input type="number" min={5} max={720} step={5} value={d.durationMin} onChange={(e) => set('durationMin', e.target.value)} />
            </Field>
            <Field label="Starts" required error={errors.startDate}>
              <Input type="date" value={d.startDate} onChange={(e) => set('startDate', e.target.value)} />
            </Field>
            <Field label="Ends" hint="Optional" error={errors.endDate}>
              <Input type="date" value={d.endDate} onChange={(e) => set('endDate', e.target.value)} />
            </Field>
            <Field label="Reminder" error={errors.reminderMin}>
              <Select options={REMINDER_OPTIONS} placeholder="No reminder" value={d.reminderMin} onChange={(e) => set('reminderMin', e.target.value)} />
            </Field>
          </div>
          <ConflictNotice result={conflicts} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Goal">
              <Select options={(targets?.items ?? []).map((t) => ({ value: t.id, label: t.title }))} placeholder="None" value={d.targetId} onChange={(e) => set('targetId', e.target.value)} />
            </Field>
            <Field label="Study topic">
              <Select options={(topics?.items ?? []).map((t) => ({ value: t.id, label: t.name }))} placeholder="None" value={d.studyTopicId} onChange={(e) => set('studyTopicId', e.target.value)} />
            </Field>
          </div>
          <Field label="Notes">
            <Textarea rows={2} value={d.notes} onChange={(e) => set('notes', e.target.value)} />
          </Field>
          <label className="flex items-center gap-2.5 text-sm">
            <Switch checked={d.active} onCheckedChange={(v) => set('active', v)} /> Active
          </label>
          {recurrence && (
            <p className="text-xs text-muted-foreground">
              Saving replaces upcoming occurrences that have not been started. Completed and started occurrences are kept.
            </p>
          )}
        </form>
      )}
    </Sheet>
  );
}
