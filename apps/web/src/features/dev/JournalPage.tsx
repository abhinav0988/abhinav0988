import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { useForm } from '@/lib/useSubmitOnce';
import { zodResolver } from '@hookform/resolvers/zod';
import { addDays, endOfMonth, format, parseISO, startOfMonth } from 'date-fns';
import { Check, ChevronLeft, ChevronRight, Code2, Lightbulb, ListChecks, MountainSnow, NotebookPen, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { JOURNAL_CATEGORIES, JOURNAL_ITEM_KINDS, MOODS, journalEntrySchema, labelOf, type JournalEntry, type JournalItem } from '@progressstack/shared';
import { ApiError, api } from '@/lib/api';
import { fmtDate, fmtDateTime, todayStr } from '@/lib/format';
import { useApiQuery, useInvalidate } from '@/lib/queries';
import { codeChangesApi, journalApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Select, Textarea, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/misc';
import { Dialog, DialogContent } from '@/components/ui/overlay';
import { StatusBadge, TagList } from '@/components/shared/badges';
import { DonutChart } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { formDefaults } from '@/components/shared/FormSheet';
import { MiniCalendar } from '@/components/shared/MiniCalendar';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader } from '@/components/shared/StatCard';
import { TagInput } from '@/components/shared/TagInput';

const MOOD_EMOJI: Record<string, string> = { great: '🤩', good: '🙂', okay: '😐', low: '😕', bad: '😞' };
const KIND_META: Record<string, { label: string; icon: ReactNode; tone: string }> = {
  learned: { label: 'What I learned', icon: <Lightbulb className="size-4" />, tone: 'text-emerald-700 dark:text-emerald-400' },
  challenge: { label: 'Challenges', icon: <MountainSnow className="size-4" />, tone: 'text-orange-500' },
  next_step: { label: 'Next steps', icon: <ListChecks className="size-4" />, tone: 'text-blue-600 dark:text-blue-400' },
};

type ItemDraft = { kind: string; text: string; done: boolean; dueDate: string };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 space-y-3">
      <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
      {children}
    </section>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ItemsEditor({ form }: { form: UseFormReturn<any> }) {
  const items = (form.watch('items') as ItemDraft[]) ?? [];
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const set = (next: ItemDraft[]) => form.setValue('items', next, { shouldDirty: true });
  const add = (kind: string) => {
    const text = drafts[kind]?.trim();
    if (!text) return;
    set([...items, { kind, text, done: false, dueDate: '' }]);
    setDrafts({ ...drafts, [kind]: '' });
  };
  const update = (i: number, patch: Partial<ItemDraft>) => set(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  return (
    <div className="space-y-4">
      {JOURNAL_ITEM_KINDS.map((kind) => (
        <div key={kind} className="space-y-2">
          <p className={cn('flex items-center gap-1.5 text-xs font-medium', KIND_META[kind].tone)}>
            {KIND_META[kind].icon} {KIND_META[kind].label}
          </p>
          <ul className="space-y-2">
            {items.map((it, i) =>
              it.kind === kind ? (
                <li key={i} className="min-w-0 space-y-2 rounded-xl border bg-muted/30 p-2.5 sm:flex sm:items-start sm:gap-2 sm:space-y-0">
                  {kind === 'next_step' && (
                    <Checkbox checked={it.done} onChange={(e) => update(i, { done: e.target.checked })} className="mt-2.5 shrink-0" aria-label="Done" />
                  )}
                  <div className="min-w-0 flex-1 space-y-2">
                    <Input value={it.text} onChange={(e) => update(i, { text: e.target.value })} className="h-9" />
                    {kind === 'next_step' && (
                      <Input type="date" value={it.dueDate} onChange={(e) => update(i, { dueDate: e.target.value })} className="h-9 sm:max-w-44" />
                    )}
                  </div>
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => set(items.filter((_, idx) => idx !== i))} aria-label="Remove" className="shrink-0">
                    <X />
                  </Button>
                </li>
              ) : null,
            )}
          </ul>
          <div className="flex gap-2">
            <Input
              placeholder="Type and press Enter..."
              value={drafts[kind] ?? ''}
              onChange={(e) => setDrafts({ ...drafts, [kind]: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  add(kind);
                }
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={() => add(kind)} className="shrink-0">
              <Plus /> Add
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function EntryFormDialog({ open, onOpenChange, entry, date }: { open: boolean; onOpenChange: (o: boolean) => void; entry?: JournalEntry | null; date: string }) {
  const save = journalApi.useSave();
  const { data: changes } = codeChangesApi.useList({ limit: 50 });
  const formId = useId();
  const defaults = formDefaults(
    entry
      ? {
          ...entry,
          items: entry.items.map((i) => ({ kind: i.kind, text: i.text, done: i.done, dueDate: i.dueDate ?? '' })),
        }
      : null,
    {
      title: '',
      entryDate: date,
      category: 'work',
      mood: '',
      codeChangeId: '',
      body: '',
      reflectionSummary: '',
      items: [],
      tags: [],
    },
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(journalEntrySchema as any),
    defaultValues: defaults,
  });
  const { register, control, handleSubmit, formState, setError, reset } = form;

  useEffect(() => {
    if (open) reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, entry?.id, date]);

  const errorOf = (name: string) => {
    const err = formState.errors[name];
    return err?.message ? String(err.message) : undefined;
  };

  const onSubmit = handleSubmit(async (data) => {
    try {
      const items = ((data.items as ItemDraft[]) ?? [])
        .filter((i) => i.text.trim())
        .map((i) => ({ ...i, dueDate: i.dueDate || null }));
      await save.mutateAsync({ id: entry?.id, data: { ...data, items } });
      onOpenChange(false);
    } catch (e) {
      if (e instanceof ApiError && e.fields) {
        for (const [name, msgs] of Object.entries(e.fields)) if (msgs?.[0]) setError(name, { message: msgs[0] });
      }
    }
  });

  const changeOptions = (changes?.items ?? []).map((c) => ({
    value: c.id,
    label: `${c.microserviceName}: ${(c.title || c.purpose).slice(0, 50)}`,
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={entry ? 'Edit Journal Entry' : 'New Journal Entry'}
        description="Reflect on your work, learnings and challenges."
        icon={<NotebookPen />}
        className="max-h-[92vh] w-[calc(100vw-1rem)] max-w-4xl overflow-y-auto sm:w-[calc(100vw-2rem)]"
      >
        <form id={formId} onSubmit={onSubmit} className="space-y-6">
          <Section title="Basics">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Title" required error={errorOf('title')} className="sm:col-span-2">
                <Input placeholder="e.g. Debugged the payment retry flow" {...register('title')} />
              </Field>
              <Field label="Date" required error={errorOf('entryDate')}>
                <Input type="date" {...register('entryDate')} />
              </Field>
              <Field label="Category" required error={errorOf('category')}>
                <Select options={toOptions(JOURNAL_CATEGORIES)} {...register('category')} />
              </Field>
              <Field label="Mood" hint="Optional" error={errorOf('mood')}>
                <Select
                  options={MOODS.map((m) => ({ value: m, label: `${MOOD_EMOJI[m]} ${labelOf(m)}` }))}
                  placeholder="Select mood"
                  {...register('mood')}
                />
              </Field>
              <Field label="Linked Code Change" hint="Optional" error={errorOf('codeChangeId')}>
                <Select options={changeOptions} placeholder="None" {...register('codeChangeId')} />
              </Field>
            </div>
          </Section>

          <Section title="Main Notes">
            <Field label="Notes" hint="Optional" error={errorOf('body')}>
              <Textarea rows={5} placeholder="What happened today?" {...register('body')} className="min-h-28" />
            </Field>
          </Section>

          <Section title="Learnings & Next Steps">
            <ItemsEditor form={form} />
          </Section>

          <Section title="Tags">
            <Field label="Tags" hint="Optional" error={errorOf('tags')}>
              <Controller name="tags" control={control} render={({ field }) => <TagInput value={(field.value as string[]) ?? []} onChange={field.onChange} />} />
            </Field>
          </Section>

          <Section title="Today's Summary / Reflection">
            <Field label="Reflection" hint="Optional" error={errorOf('reflectionSummary')}>
              <Textarea rows={4} placeholder="A short summary of today's work and how you feel about it..." {...register('reflectionSummary')} />
            </Field>
          </Section>

          {typeof formState.errors.root?.message === 'string' && (
            <p className="text-sm text-destructive">{formState.errors.root.message}</p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" className="h-11 w-full sm:w-auto" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gradient" className="h-11 w-full sm:w-auto" loading={save.isPending}>
              <Check /> {entry ? 'Save Changes' : 'Save Entry'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EntryCard({ entry, onEdit, onDelete }: { entry: JournalEntry; onEdit: () => void; onDelete: () => void }) {
  const invalidate = useInvalidate();
  const toggle = async (item: JournalItem) => {
    await api.patch(`/journal/items/${item.id}`, { done: !item.done });
    invalidate('journal');
  };
  return (
    <Card className="group p-5">
      <div className="mb-2 flex items-start gap-3">
        {entry.mood && (
          <span className="text-2xl" title={labelOf(entry.mood)}>
            {MOOD_EMOJI[entry.mood]}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{entry.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <StatusBadge value={entry.category} />
            <span className="text-xs text-muted-foreground">{fmtDate(entry.entryDate, 'EEE, dd MMM')}</span>
            <TagList tags={entry.tags} max={4} />
          </div>
        </div>
        <div className="flex opacity-0 transition group-hover:opacity-100">
          <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label="Edit">
            <Pencil />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={onDelete} aria-label="Delete">
            <Trash2 />
          </Button>
        </div>
      </div>
      {entry.body && <p className="mb-3 text-sm whitespace-pre-wrap text-muted-foreground">{entry.body}</p>}
      {entry.reflectionSummary && (
        <p className="mb-3 rounded-xl border bg-muted/30 p-3 text-sm whitespace-pre-wrap text-muted-foreground">{entry.reflectionSummary}</p>
      )}
      {entry.codeChange && (
        <Link to={`/code-changes?id=${entry.codeChange.id}`} className="mb-3 flex items-center gap-3 rounded-xl border bg-muted/30 p-3 hover:bg-muted/60">
          <Code2 className="size-4 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{entry.codeChange.title || entry.codeChange.purpose}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {entry.codeChange.microserviceName} · {entry.codeChange.environment.toUpperCase()} · {fmtDateTime(entry.codeChange.changedAt)}
            </p>
          </div>
          <span className="font-mono text-xs">
            <span className="text-emerald-700 dark:text-emerald-400">+{entry.codeChange.additions}</span> <span className="text-red-600 dark:text-red-400">-{entry.codeChange.deletions}</span>
          </span>
        </Link>
      )}
      {entry.items.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {JOURNAL_ITEM_KINDS.map((kind) => {
            const list = entry.items.filter((i) => i.kind === kind);
            if (!list.length) return null;
            return (
              <div key={kind}>
                <p className={cn('mb-1.5 flex items-center gap-1.5 text-xs font-medium', KIND_META[kind].tone)}>
                  {KIND_META[kind].icon} {KIND_META[kind].label}
                </p>
                <ul className="space-y-1">
                  {list.map((i) => (
                    <li key={i.id} className="flex items-start gap-2 text-sm">
                      {kind === 'next_step' ? (
                        <Checkbox checked={i.done} onChange={() => toggle(i)} className="mt-0.5" />
                      ) : (
                        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
                      )}
                      <span className={cn('min-w-0', i.done && 'text-muted-foreground line-through')}>
                        {i.text}
                        {i.dueDate && <span className="ml-1 text-xs text-muted-foreground">· due {fmtDate(i.dueDate, 'dd MMM')}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export function JournalPage() {
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const date = params.get('date') ?? todayStr();
  const setDate = (d: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('date', d);
        return next;
      },
      { replace: true },
    );
  const { creating, setCreating, close } = useUrlDrawer();
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const searching = q.trim().length > 0;
  const { data, isLoading, isError, error, refetch } = journalApi.useList({ entryDate: searching ? undefined : date, category, q, limit: 100 });
  const remove = journalApi.useRemove();

  const monthFrom = format(startOfMonth(parseISO(date)), 'yyyy-MM-dd');
  const monthTo = format(endOfMonth(parseISO(date)), 'yyyy-MM-dd');
  const { data: stats } = useApiQuery<{ daily: { date: string; category: string; n: number }[]; byCategory: { category: string; n: number }[] }>(
    ['stats', 'journal', monthFrom],
    '/journal/stats',
    { from: monthFrom, to: monthTo },
  );
  const stripDays = useMemo(() => Array.from({ length: 7 }, (_, i) => format(addDays(parseISO(date), i - 3), 'yyyy-MM-dd')), [date]);
  const { data: stripStats } = useApiQuery<{ daily: { date: string; n: number }[] }>(['stats', 'journal', 'strip', stripDays[0]], '/journal/stats', {
    from: stripDays[0],
    to: stripDays[6],
  });
  const countOn = (d: string) => (stripStats?.daily ?? []).filter((x) => x.date === d).reduce((s, x) => s + x.n, 0);
  const monthTotal = (stats?.byCategory ?? []).reduce((s, x) => s + x.n, 0);

  return (
    <>
      <PageHeader
        title="Daily Journal"
        subtitle="Reflect on your work, learnings and challenges."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
            <Plus /> New Entry
          </Button>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Card className="flex items-center gap-2 p-2">
            <Button variant="ghost" size="icon" onClick={() => setDate(format(addDays(parseISO(date), -7), 'yyyy-MM-dd'))} aria-label="Previous week">
              <ChevronLeft />
            </Button>
            <div className="grid flex-1 grid-cols-7 gap-1">
              {stripDays.map((d) => (
                <button
                  key={d}
                  onClick={() => setDate(d)}
                  className={cn('flex flex-col items-center rounded-xl py-2 text-xs transition', d === date ? 'bg-primary text-primary-foreground' : 'hover:bg-muted')}
                >
                  <span className={cn(d === date ? undefined : 'text-muted-foreground')}>{fmtDate(d, 'EEE')}</span>
                  <span className="text-base font-semibold">{fmtDate(d, 'd')}</span>
                  <span className={cn('mt-0.5 size-1.5 rounded-full', countOn(d) ? (d === date ? 'bg-white' : 'bg-primary') : 'bg-transparent')} />
                </button>
              ))}
            </div>
            <Button variant="ghost" size="icon" onClick={() => setDate(format(addDays(parseISO(date), 7), 'yyyy-MM-dd'))} aria-label="Next week">
              <ChevronRight />
            </Button>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {['', ...JOURNAL_CATEGORIES].map((c) => (
                <button
                  key={c || 'all'}
                  onClick={() => setCategory(c)}
                  className={cn('rounded-full border px-3 py-1 text-sm transition', category === c ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted')}
                >
                  {c ? labelOf(c) : 'All'}
                </button>
              ))}
            </div>
            <div className="w-60">
              <Input icon={<Search />} placeholder="Search all entries..." value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>

          {searching && <p className="text-sm text-muted-foreground">Showing search results across all dates.</p>}
          {isError ? (
            <QueryError error={error} onRetry={() => refetch()} />
          ) : isLoading ? (
            <Skeleton className="h-48" />
          ) : data?.items.length ? (
            data.items.map((e) => (
              <EntryCard key={e.id} entry={e} onEdit={() => setEditing(e)} onDelete={async () => (await confirm({ message: `Delete "${e.title}"?` })) && remove.mutate(e.id)} />
            ))
          ) : (
            <Card>
              <EmptyState
                icon={<NotebookPen />}
                title={searching ? 'No matching entries' : `No entries for ${fmtDate(date, 'dd MMM')}`}
                description="Write down what you worked on, learned and what's next."
                action={
                  !searching && (
                    <Button variant="gradient" onClick={() => setCreating(true)}>
                      <Plus /> New Entry
                    </Button>
                  )
                }
              />
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <MiniCalendar selected={date} onSelect={setDate} />
          </Card>
          <Card>
            <CardHeader title={`${fmtDate(date, 'MMMM')} Summary`} subtitle={`${monthTotal} entries`} />
            <div className="px-5 pb-5">
              <DonutChart data={(stats?.byCategory ?? []).map((c) => ({ key: c.category, value: c.n }))} centerValue={monthTotal} centerLabel="Entries" size={120} />
            </div>
          </Card>
        </div>
      </div>

      <EntryFormDialog
        open={creating || Boolean(editing)}
        entry={editing}
        date={date}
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
