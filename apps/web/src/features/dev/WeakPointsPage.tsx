import { useEffect, useId, useState, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { useForm, useSubmitOnce } from '@/lib/useSubmitOnce';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Minus, Pencil, Plus, Target, Trash2, TrendingUp, TriangleAlert, X } from 'lucide-react';
import {
  CONFIDENCE_LEVELS,
  IDENTIFIED_SOURCES,
  PRACTICE_METHODS,
  PRIORITIES,
  REVIEW_FREQUENCIES,
  SKILL_LEVELS,
  WEAK_POINT_CATEGORIES,
  WEAK_POINT_LINK_TYPES,
  WEAK_POINT_STATUSES,
  labelOf,
  weakPointSchema,
  type WeakPoint,
} from '@progressstack/shared';
import { ApiError, api } from '@/lib/api';
import { useInvalidate } from '@/lib/queries';
import { journalApi, resourcesApi, studyTopicsApi, targetsApi, tasksApi, weakPointsApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Select, Textarea, toOptions } from '@/components/ui/form';
import { Card, EmptyState, PillTabs, Progress, Skeleton } from '@/components/ui/misc';
import { Dialog, DialogContent } from '@/components/ui/overlay';
import { StatusBadge } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { formDefaults } from '@/components/shared/FormSheet';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader, StatCard } from '@/components/shared/StatCard';
import { TagInput } from '@/components/shared/TagInput';

const STEPS = ['Details', 'Goal & Plan', 'Action Plan', 'Resources / Links', 'Review'] as const;

type ActionDraft = { id?: string; title: string; dueDate: string; completed: boolean; sortOrder?: number };
type MilestoneDraft = { id?: string; title: string; targetPercent: number | string; targetDate: string; completed: boolean; sortOrder?: number };
type LinkDraft = { id?: string; linkType: string; entityId: string; label: string; url: string };

const barColor = (p: number) => (p >= 70 ? 'bg-emerald-500' : p >= 40 ? 'bg-amber-500' : 'bg-red-500');

function statusFor(progress: number, current: string) {
  if (progress >= 100) return 'resolved';
  if (progress > 0 && current === 'not_started') return 'in_progress';
  return current;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 space-y-3">
      <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
      {children}
    </section>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ActionsEditor({ form }: { form: UseFormReturn<any> }) {
  const actions = (form.watch('actions') as ActionDraft[]) ?? [];
  const set = (next: ActionDraft[]) => form.setValue('actions', next, { shouldDirty: true });
  const update = (i: number, patch: Partial<ActionDraft>) => set(actions.map((a, idx) => (idx === i ? { ...a, ...patch } : a)));
  const add = () => set([...actions, { title: '', dueDate: '', completed: false, sortOrder: actions.length }]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Actions</p>
        <Button type="button" size="sm" variant="outline" onClick={add}>
          <Plus /> Add Action
        </Button>
      </div>
      {!actions.length && <p className="text-sm text-muted-foreground">No actions yet. Add concrete next steps.</p>}
      <ul className="space-y-3 md:hidden">
        {actions.map((a, i) => (
          <li key={i} className="space-y-2 rounded-xl border p-3">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={a.completed} onChange={(e) => update(i, { completed: e.target.checked })} />
                Done
              </label>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => set(actions.filter((_, idx) => idx !== i))} aria-label="Remove">
                <Trash2 />
              </Button>
            </div>
            <Input placeholder="Action title" value={a.title} onChange={(e) => update(i, { title: e.target.value })} />
            <Input type="date" value={a.dueDate} onChange={(e) => update(i, { dueDate: e.target.value })} />
          </li>
        ))}
      </ul>
      {actions.length > 0 && (
        <div className="hidden overflow-x-auto rounded-xl border md:block">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="w-12 px-3 py-2">Done</th>
                <th className="px-3 py-2">Title</th>
                <th className="w-40 px-3 py-2">Due</th>
                <th className="w-12 px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {actions.map((a, i) => (
                <tr key={i} className="border-b last:border-0">
                  <td className="px-3 py-2">
                    <Checkbox checked={a.completed} onChange={(e) => update(i, { completed: e.target.checked })} />
                  </td>
                  <td className="px-3 py-2">
                    <Input className="h-9" placeholder="Action title" value={a.title} onChange={(e) => update(i, { title: e.target.value })} />
                  </td>
                  <td className="px-3 py-2">
                    <Input type="date" className="h-9" value={a.dueDate} onChange={(e) => update(i, { dueDate: e.target.value })} />
                  </td>
                  <td className="px-2 py-2">
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => set(actions.filter((_, idx) => idx !== i))} aria-label="Remove">
                      <Trash2 />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function MilestonesEditor({ form }: { form: UseFormReturn<any> }) {
  const milestones = (form.watch('milestones') as MilestoneDraft[]) ?? [];
  const set = (next: MilestoneDraft[]) => form.setValue('milestones', next, { shouldDirty: true });
  const update = (i: number, patch: Partial<MilestoneDraft>) => set(milestones.map((m, idx) => (idx === i ? { ...m, ...patch } : m)));
  const add = () => set([...milestones, { title: '', targetPercent: 50, targetDate: '', completed: false, sortOrder: milestones.length }]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Milestones</p>
        <Button type="button" size="sm" variant="outline" onClick={add}>
          <Plus /> Add Milestone
        </Button>
      </div>
      {!milestones.length && <p className="text-sm text-muted-foreground">Optional progress checkpoints.</p>}
      <ul className="space-y-3">
        {milestones.map((m, i) => (
          <li key={i} className="space-y-2 rounded-xl border p-3 sm:grid sm:grid-cols-[auto_minmax(0,1fr)_6rem_9rem_auto] sm:items-center sm:gap-2 sm:space-y-0">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={m.completed} onChange={(e) => update(i, { completed: e.target.checked })} />
              <span className="sm:sr-only">Done</span>
            </label>
            <Input placeholder="Milestone title" value={m.title} onChange={(e) => update(i, { title: e.target.value })} />
            <Input type="number" min={0} max={100} placeholder="%" value={m.targetPercent} onChange={(e) => update(i, { targetPercent: e.target.value })} />
            <Input type="date" value={m.targetDate} onChange={(e) => update(i, { targetDate: e.target.value })} />
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => set(milestones.filter((_, idx) => idx !== i))} aria-label="Remove">
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function LinksEditor({ form }: { form: UseFormReturn<any> }) {
  const links = (form.watch('links') as LinkDraft[]) ?? [];
  const set = (next: LinkDraft[]) => form.setValue('links', next, { shouldDirty: true });
  const update = (i: number, patch: Partial<LinkDraft>) => set(links.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const add = () => set([...links, { linkType: 'external', entityId: '', label: '', url: '' }]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Resource Links</p>
        <Button type="button" size="sm" variant="outline" onClick={add}>
          <Plus /> Add Link
        </Button>
      </div>
      <ul className="space-y-3">
        {links.map((l, i) => (
          <li key={i} className="space-y-2 rounded-xl border p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                <Select options={toOptions(WEAK_POINT_LINK_TYPES)} value={l.linkType} onChange={(e) => update(i, { linkType: e.target.value })} />
                <Input placeholder="Label" value={l.label} onChange={(e) => update(i, { label: e.target.value })} />
                {l.linkType === 'external' ? (
                  <Input placeholder="https://..." value={l.url} onChange={(e) => update(i, { url: e.target.value })} className="sm:col-span-2" />
                ) : (
                  <Input placeholder="Entity ID" value={l.entityId} onChange={(e) => update(i, { entityId: e.target.value })} className="sm:col-span-2 font-mono text-xs" />
                )}
              </div>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => set(links.filter((_, idx) => idx !== i))} aria-label="Remove">
                <X />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function WeakPointFormDialog({ open, onOpenChange, point }: { open: boolean; onOpenChange: (o: boolean) => void; point?: WeakPoint | null }) {
  const save = weakPointsApi.useSave();
  const formId = useId();
  const [step, setStep] = useState(0);
  const { data: journals } = journalApi.useList({ limit: 50 });
  const { data: resources } = resourcesApi.useList({ limit: 100 });
  const { data: tasks } = tasksApi.useList({ limit: 100, status: 'pending' });
  const { data: topics } = studyTopicsApi.useList({ limit: 100 });

  const defaults = formDefaults(
    point
      ? {
          ...point,
          actions: (point.actions ?? []).map((a) => ({ id: a.id, title: a.title, dueDate: a.dueDate ?? '', completed: a.completed, sortOrder: a.sortOrder })),
          milestones: (point.milestones ?? []).map((m) => ({
            id: m.id,
            title: m.title,
            targetPercent: m.targetPercent,
            targetDate: m.targetDate ?? '',
            completed: m.completed,
            sortOrder: m.sortOrder,
          })),
          links: (point.links ?? []).map((l) => ({
            id: l.id,
            linkType: l.linkType,
            entityId: l.entityId ?? '',
            label: l.label ?? '',
            url: l.url ?? '',
          })),
        }
      : null,
    {
      title: '',
      category: '',
      description: '',
      actionPlan: '',
      progress: 0,
      status: 'not_started',
      priority: '',
      currentLevel: '',
      targetLevel: '',
      successCriteria: '',
      confidenceLevel: '',
      whyThisMatters: '',
      rootCause: '',
      identifiedSourceType: '',
      identifiedSourceText: '',
      practiceMethod: '',
      timeCommitment: '',
      reviewFrequency: '',
      nextReviewDate: '',
      targetDate: '',
      resolvedAt: null,
      resolutionNotes: '',
      additionalNotes: '',
      journalEntryId: '',
      resourceId: '',
      taskId: '',
      studyTopicId: '',
      tags: [],
      actions: [],
      milestones: [],
      links: [],
    },
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(weakPointSchema as any),
    defaultValues: defaults,
  });
  const { register, control, handleSubmit, formState, setError, reset, watch, trigger } = form;
  const values = watch();

  useEffect(() => {
    if (open) {
      setStep(0);
      reset(defaults);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, point?.id]);

  const errorOf = (name: string) => {
    const err = formState.errors[name];
    return err?.message ? String(err.message) : undefined;
  };

  const onSubmit = handleSubmit(async (data) => {
    try {
      const actions = ((data.actions as ActionDraft[]) ?? [])
        .filter((a) => a.title.trim())
        .map((a, i) => ({ ...a, dueDate: a.dueDate || null, sortOrder: i }));
      const milestones = ((data.milestones as MilestoneDraft[]) ?? [])
        .filter((m) => m.title.trim())
        .map((m, i) => ({ ...m, targetPercent: Number(m.targetPercent) || 0, targetDate: m.targetDate || null, sortOrder: i }));
      const links = ((data.links as LinkDraft[]) ?? [])
        .filter((l) => l.linkType && (l.url || l.entityId || l.label))
        .map((l) => ({
          ...l,
          entityId: l.entityId || null,
          label: l.label || null,
          url: l.url || null,
        }));
      await save.mutateAsync({
        id: point?.id,
        data: { ...data, actions, milestones, links },
      });
      onOpenChange(false);
    } catch (e) {
      if (e instanceof ApiError && e.fields) {
        for (const [name, msgs] of Object.entries(e.fields)) if (msgs?.[0]) setError(name, { message: msgs[0] });
      }
    }
  });

  const next = async () => {
    if (step === 0) {
      const ok = await trigger(['title', 'status']);
      if (!ok) return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={point ? 'Edit Weak Point' : 'Add Weak Point'}
        description="Identify a skill gap and plan how you will close it."
        icon={<TriangleAlert />}
        className="max-h-[92vh] w-[calc(100vw-1rem)] max-w-4xl overflow-y-auto sm:w-[calc(100vw-2rem)]"
      >
        <div className="mb-5 flex flex-wrap gap-1.5">
          {STEPS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(i)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition',
                i === step ? 'border-primary bg-primary text-primary-foreground' : i < step ? 'border-primary/40 bg-primary/10 text-primary' : 'bg-muted/40 text-muted-foreground',
              )}
            >
              {i + 1}. {label}
            </button>
          ))}
        </div>

        <form id={formId} onSubmit={onSubmit} className="space-y-6">
          {step === 0 && (
            <Section title="Details">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Weak Point" required error={errorOf('title')} className="sm:col-span-2">
                  <Input placeholder="e.g. Kafka consumer group rebalancing" {...register('title')} />
                </Field>
                <Field label="Category" hint="Optional" error={errorOf('category')}>
                  <Select options={toOptions(WEAK_POINT_CATEGORIES)} placeholder="Select" {...register('category')} />
                </Field>
                <Field label="Status" required error={errorOf('status')}>
                  <Select options={toOptions(WEAK_POINT_STATUSES)} {...register('status')} />
                </Field>
                <Field label="Priority" hint="Optional" error={errorOf('priority')}>
                  <Select options={toOptions(PRIORITIES)} placeholder="Select" {...register('priority')} />
                </Field>
                <Field label="Progress %" hint="Optional" error={errorOf('progress')}>
                  <Input type="number" min={0} max={100} step={5} {...register('progress')} />
                </Field>
                <Field label="Current Level" hint="Optional" error={errorOf('currentLevel')}>
                  <Select options={toOptions(SKILL_LEVELS)} placeholder="Select" {...register('currentLevel')} />
                </Field>
                <Field label="Target Level" hint="Optional" error={errorOf('targetLevel')}>
                  <Select options={toOptions(SKILL_LEVELS)} placeholder="Select" {...register('targetLevel')} />
                </Field>
                <Field label="Confidence" hint="Optional" error={errorOf('confidenceLevel')}>
                  <Select options={toOptions(CONFIDENCE_LEVELS)} placeholder="Select" {...register('confidenceLevel')} />
                </Field>
                <Field label="Identified From" hint="Optional" error={errorOf('identifiedSourceType')}>
                  <Select options={toOptions(IDENTIFIED_SOURCES)} placeholder="Select" {...register('identifiedSourceType')} />
                </Field>
                <Field label="Source Detail" hint="Optional" error={errorOf('identifiedSourceText')} className="sm:col-span-2">
                  <Input placeholder="e.g. System design interview at Acme" {...register('identifiedSourceText')} />
                </Field>
                <Field label="Description" hint="Optional" error={errorOf('description')} className="sm:col-span-2">
                  <Textarea rows={3} placeholder="Why is this weak?" {...register('description')} />
                </Field>
                <Field label="Why This Matters" hint="Optional" error={errorOf('whyThisMatters')} className="sm:col-span-2">
                  <Textarea rows={2} {...register('whyThisMatters')} />
                </Field>
                <Field label="Root Cause" hint="Optional" error={errorOf('rootCause')} className="sm:col-span-2">
                  <Textarea rows={2} {...register('rootCause')} />
                </Field>
              </div>
            </Section>
          )}

          {step === 1 && (
            <Section title="Goal & Plan">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Success Criteria" hint="Optional" error={errorOf('successCriteria')} className="sm:col-span-2">
                  <Textarea rows={2} placeholder="How will you know you've closed this gap?" {...register('successCriteria')} />
                </Field>
                <Field label="Practice Method" hint="Optional" error={errorOf('practiceMethod')}>
                  <Select options={toOptions(PRACTICE_METHODS)} placeholder="Select" {...register('practiceMethod')} />
                </Field>
                <Field label="Time Commitment" hint="Optional" error={errorOf('timeCommitment')}>
                  <Input placeholder="e.g. 30 min / day" {...register('timeCommitment')} />
                </Field>
                <Field label="Review Frequency" hint="Optional" error={errorOf('reviewFrequency')}>
                  <Select options={toOptions(REVIEW_FREQUENCIES)} placeholder="Select" {...register('reviewFrequency')} />
                </Field>
                <Field label="Next Review" hint="Optional" error={errorOf('nextReviewDate')}>
                  <Input type="date" {...register('nextReviewDate')} />
                </Field>
                <Field label="Target Date" hint="Optional" error={errorOf('targetDate')}>
                  <Input type="date" {...register('targetDate')} />
                </Field>
                <Field label="Action Plan Overview" hint="Optional" error={errorOf('actionPlan')} className="sm:col-span-2">
                  <Textarea rows={4} placeholder="High-level plan to close this gap" {...register('actionPlan')} />
                </Field>
              </div>
            </Section>
          )}

          {step === 2 && (
            <Section title="Action Plan">
              <ActionsEditor form={form} />
              <MilestonesEditor form={form} />
            </Section>
          )}

          {step === 3 && (
            <Section title="Resources & Links">
              <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Linked Journal" hint="Optional" error={errorOf('journalEntryId')}>
                  <Select options={(journals?.items ?? []).map((j) => ({ value: j.id, label: j.title }))} placeholder="None" {...register('journalEntryId')} />
                </Field>
                <Field label="Linked Resource" hint="Optional" error={errorOf('resourceId')}>
                  <Select options={(resources?.items ?? []).map((r) => ({ value: r.id, label: r.title }))} placeholder="None" {...register('resourceId')} />
                </Field>
                <Field label="Linked Task" hint="Optional" error={errorOf('taskId')}>
                  <Select options={(tasks?.items ?? []).map((t) => ({ value: t.id, label: t.title }))} placeholder="None" {...register('taskId')} />
                </Field>
                <Field label="Linked Study Topic" hint="Optional" error={errorOf('studyTopicId')}>
                  <Select options={(topics?.items ?? []).map((t) => ({ value: t.id, label: t.name }))} placeholder="None" {...register('studyTopicId')} />
                </Field>
              </div>
              <LinksEditor form={form} />
            </Section>
          )}

          {step === 4 && (
            <Section title="Review">
              <div className="mb-4 rounded-xl border bg-muted/30 p-4 text-sm">
                <p className="font-semibold">{String(values.title || 'Untitled')}</p>
                <p className="mt-1 text-muted-foreground">
                  {values.category ? labelOf(String(values.category)) : 'No category'} · {labelOf(String(values.status || 'not_started'))} · {Number(values.progress) || 0}%
                </p>
                <p className="mt-2 text-muted-foreground">
                  {(values.actions as ActionDraft[] | undefined)?.filter((a) => a.title.trim()).length ?? 0} actions ·{' '}
                  {(values.milestones as MilestoneDraft[] | undefined)?.filter((m) => m.title.trim()).length ?? 0} milestones ·{' '}
                  {(values.links as LinkDraft[] | undefined)?.length ?? 0} links
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3">
                <Field label="Resolution Notes" hint="Optional" error={errorOf('resolutionNotes')}>
                  <Textarea rows={2} placeholder="How did you resolve this?" {...register('resolutionNotes')} />
                </Field>
                <Field label="Additional Notes" hint="Optional" error={errorOf('additionalNotes')}>
                  <Textarea rows={2} {...register('additionalNotes')} />
                </Field>
                <Field label="Tags" hint="Optional" error={errorOf('tags')}>
                  <Controller name="tags" control={control} render={({ field }) => <TagInput value={(field.value as string[]) ?? []} onChange={field.onChange} />} />
                </Field>
              </div>
            </Section>
          )}

          {typeof formState.errors.root?.message === 'string' && (
            <p className="text-sm text-destructive">{formState.errors.root.message}</p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Button type="button" variant="outline" className="h-11 w-full sm:w-auto" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              {step > 0 && (
                <Button type="button" variant="outline" className="h-11 w-full sm:w-auto" onClick={() => setStep((s) => s - 1)}>
                  <ChevronLeft /> Back
                </Button>
              )}
              {step < STEPS.length - 1 ? (
                <Button type="button" variant="gradient" className="h-11 w-full sm:w-auto" onClick={next}>
                  Next <ChevronRight />
                </Button>
              ) : (
                <Button type="submit" variant="gradient" className="h-11 w-full sm:w-auto" loading={save.isPending}>
                  <Check /> {point ? 'Save Changes' : 'Add Weak Point'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RecordAssessment({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const invalidate = useInvalidate();
  const { data: points } = weakPointsApi.useList({ limit: 200 }, { enabled: open });
  const { data: targets } = targetsApi.useList({ limit: 200 }, { enabled: open });
  const { data: topics } = studyTopicsApi.useList({ limit: 200 }, { enabled: open });
  const [kind, setKind] = useState<'interview' | 'communication'>('interview');
  const [concept, setConcept] = useState('');
  const [question, setQuestion] = useState('');
  const [score, setScore] = useState('');
  const [myAnswer, setMyAnswer] = useState('');
  const [targetId, setTargetId] = useState('');
  const [studyTopicId, setStudyTopicId] = useState('');
  const [weakPointId, setWeakPointId] = useState('');
  const once = useSubmitOnce();
  const save = useMutation({
    mutationFn: () =>
      api.post<{ revisionDueDate: string | null; status: string; created: boolean }>('/assessments', {
        kind,
        question,
        concept,
        score: Number(score),
        myAnswer,
        category: kind === 'communication' ? 'communication' : 'backend',
        ...(targetId ? { targetId } : {}),
        ...(studyTopicId ? { studyTopicId } : {}),
        ...(weakPointId ? { weakPointId } : {}),
      }),
    onSuccess: (row) => {
      invalidate('weak-points', 'tasks', 'targets', 'assessments');
      toast.success(row.revisionDueDate ? `Saved. Follow-up on ${row.revisionDueDate}.` : `Saved. Status is ${row.status}.`);
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Record assessment" description="Scores update the matching weak point. A follow-up task is added only when a day still has room.">
        <form
          className="space-y-3"
          onSubmit={once(async (e: React.FormEvent) => {
            e.preventDefault();
            await save.mutateAsync().catch(() => undefined);
          })}
        >
          <Field label="Kind">
            <Select
              value={kind}
              onChange={(e) => setKind(e.target.value as 'interview' | 'communication')}
              options={[
                { value: 'interview', label: 'Interview' },
                { value: 'communication', label: 'Communication' },
              ]}
            />
          </Field>
          <Field label="Existing weak point">
            <Select
              value={weakPointId}
              onChange={(e) => {
                const id = e.target.value;
                setWeakPointId(id);
                const match = points?.items.find((p) => p.id === id);
                if (match) setConcept(match.title);
              }}
              options={(points?.items ?? []).map((p) => ({ value: p.id, label: p.title }))}
              placeholder="Create or match by concept"
            />
          </Field>
          <Field label="Concept" required>
            <Input value={concept} onChange={(e) => setConcept(e.target.value)} placeholder="e.g. JavaScript Closures" />
          </Field>
          <Field label="Question" required>
            <Textarea value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="The question you answered" />
          </Field>
          <Field label="Your answer">
            <Textarea value={myAnswer} onChange={(e) => setMyAnswer(e.target.value)} />
          </Field>
          <Field label="Score (0-100)" required>
            <Input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} />
          </Field>
          <Field label="Goal">
            <Select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              options={(targets?.items ?? []).map((t) => ({ value: t.id, label: t.title }))}
              placeholder="None"
            />
          </Field>
          <Field label="Study topic">
            <Select
              value={studyTopicId}
              onChange={(e) => setStudyTopicId(e.target.value)}
              options={(topics?.items ?? []).map((t) => ({ value: t.id, label: t.name }))}
              placeholder="None"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gradient" loading={save.isPending} disabled={!concept.trim() || !question.trim() || score === ''}>
              Save score
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function WeakPointsPage() {
  const confirm = useConfirm();
  const { creating, setCreating, close } = useUrlDrawer();
  const [tab, setTab] = useState('');
  const [editing, setEditing] = useState<WeakPoint | null>(null);
  const [assessing, setAssessing] = useState(false);
  const { data, isLoading, isError, error, refetch } = weakPointsApi.useList({ limit: 200 });
  const save = weakPointsApi.useSave({ silent: true });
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
          <>
            <Button variant="outline" onClick={() => setAssessing(true)}>
              Record assessment
            </Button>
            <Button variant="gradient" onClick={() => setCreating(true)}>
              <Plus /> Add Weak Point
            </Button>
          </>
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
              {(w.actions?.length ?? 0) > 0 && (
                <p className="text-xs text-muted-foreground">
                  {w.actions!.filter((a) => a.completed).length}/{w.actions!.length} actions done
                </p>
              )}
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

      <WeakPointFormDialog
        open={creating || Boolean(editing)}
        point={editing}
        onOpenChange={(o) => {
          if (!o) {
            setEditing(null);
            close();
          }
        }}
      />
      <RecordAssessment open={assessing} onOpenChange={setAssessing} />
    </>
  );
}


