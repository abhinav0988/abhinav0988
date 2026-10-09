import { useEffect, useId } from 'react';
import { useForm } from '@/lib/useSubmitOnce';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarPlus, Trash2 } from 'lucide-react';
import { PRIORITIES, TASK_CATEGORIES, TASK_STATUSES, taskSchema } from '@progressstack/shared';
import { ApiError } from '@/lib/api';
import { studyTopicsApi, targetsApi, tasksApi } from '@/lib/resources';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea, toOptions } from '@/components/ui/form';
import { Sheet } from '@/components/ui/overlay';
import { useConfirm } from '@/components/shared/confirm';
import { formDefaults } from '@/components/shared/FormSheet';
import type { ScheduleItem } from './api';
import { ConflictNotice, REMINDER_OPTIONS, useConflictCheck } from './shared';

export type SheetPreset = { title?: string; category?: string; dueDate?: string; dueTime?: string; durationMin?: number };

export function ScheduleTaskSheet({
  open,
  onOpenChange,
  item,
  preset,
  heading,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  item?: ScheduleItem | null;
  preset?: SheetPreset;
  heading?: string;
}) {
  const save = tasksApi.useSave();
  const remove = tasksApi.useRemove();
  const confirm = useConfirm();
  const { data: targets } = targetsApi.useList({ limit: 200 });
  const { data: topics } = studyTopicsApi.useList({ limit: 200 });
  const formId = useId();
  const defaults = formDefaults(item, {
    title: preset?.title ?? '',
    category: preset?.category ?? '',
    priority: 'medium',
    dueDate: preset?.dueDate ?? '',
    dueTime: preset?.dueTime ?? '',
    durationMin: preset?.durationMin ?? '',
    targetId: '',
    studyTopicId: '',
    status: 'pending',
    notes: '',
    reminderMin: '',
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({ resolver: zodResolver(taskSchema as any), defaultValues: defaults });
  const { register, handleSubmit, formState, reset, watch, setError } = form;
  useEffect(() => {
    if (open) reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.id]);
  const [date, time, duration] = watch(['dueDate', 'dueTime', 'durationMin']);
  const conflicts = useConflictCheck(open ? String(date ?? '') : '', String(time ?? ''), Number(duration) || 30, item?.id);
  const errorOf = (name: string) => (formState.errors[name]?.message ? String(formState.errors[name]?.message) : undefined);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={heading ?? (item ? 'Edit task' : 'Add task')}
      description="Tasks appear on My Schedule, Tasks and the linked goal."
      icon={<CalendarPlus />}
      className="sm:max-w-[480px]"
      footer={
        <>
          {item && (
            <Button
              variant="destructive-outline"
              className="mr-auto"
              onClick={async () => {
                if (await confirm({ message: `Delete "${item.title}"? Its history and tracked time are removed.` })) {
                  await remove.mutateAsync(item.id);
                  onOpenChange(false);
                }
              }}
            >
              <Trash2 /> Delete
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button form={formId} type="submit" variant="gradient" loading={save.isPending}>
            {item ? 'Save changes' : 'Add to schedule'}
          </Button>
        </>
      }
    >
      {open && (
        <form
          id={formId}
          className="space-y-5"
          onSubmit={handleSubmit(async (data) => {
            try {
              await save.mutateAsync({ id: item?.id, data });
              onOpenChange(false);
            } catch (e) {
              if (e instanceof ApiError && e.fields) for (const [k, v] of Object.entries(e.fields)) if (v?.[0]) setError(k, { message: v[0] });
            }
          })}
        >
          <Field label="Title" required error={errorOf('title')}>
            <Input placeholder="e.g. [DSA] Sliding window practice" {...register('title')} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <Select options={toOptions(TASK_CATEGORIES)} placeholder="Select category" {...register('category')} />
            </Field>
            <Field label="Priority">
              <Select options={toOptions(PRIORITIES)} {...register('priority')} />
            </Field>
            <Field label="Date" error={errorOf('dueDate')}>
              <Input type="date" {...register('dueDate')} />
            </Field>
            <Field label="Start time" error={errorOf('dueTime')}>
              <Input type="time" {...register('dueTime')} />
            </Field>
            <Field label="Duration (minutes)" error={errorOf('durationMin')}>
              <Input type="number" min={5} step={5} placeholder="30" {...register('durationMin')} />
            </Field>
            <Field label="Reminder" error={errorOf('reminderMin')}>
              <Select options={REMINDER_OPTIONS} placeholder="No reminder" {...register('reminderMin')} />
            </Field>
            {item && (
              <Field label="Status">
                <Select options={toOptions(TASK_STATUSES)} {...register('status')} />
              </Field>
            )}
          </div>
          <ConflictNotice result={conflicts} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Goal">
              <Select options={(targets?.items ?? []).map((t) => ({ value: t.id, label: t.title }))} placeholder="None" {...register('targetId')} />
            </Field>
            <Field label="Study topic">
              <Select options={(topics?.items ?? []).map((t) => ({ value: t.id, label: t.name }))} placeholder="None" {...register('studyTopicId')} />
            </Field>
          </div>
          <Field label="Notes" error={errorOf('notes')}>
            <Textarea rows={3} {...register('notes')} />
          </Field>
        </form>
      )}
    </Sheet>
  );
}
