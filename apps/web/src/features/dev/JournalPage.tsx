import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { UseFormReturn } from 'react-hook-form';
import { addDays, endOfMonth, format, parseISO, startOfMonth } from 'date-fns';
import { ChevronLeft, ChevronRight, Code2, Lightbulb, ListChecks, MountainSnow, NotebookPen, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { JOURNAL_CATEGORIES, JOURNAL_ITEM_KINDS, MOODS, journalEntrySchema, labelOf, type JournalEntry, type JournalItem } from '@progressstack/shared';
import { api } from '@/lib/api';
import { fmtDate, fmtDateTime, todayStr } from '@/lib/format';
import { useApiQuery, useInvalidate } from '@/lib/queries';
import { codeChangesApi, journalApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/misc';
import { StatusBadge, TagList } from '@/components/shared/badges';
import { DonutChart } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { FormSheet, formDefaults, type FieldDef } from '@/components/shared/FormSheet';
import { MiniCalendar } from '@/components/shared/MiniCalendar';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader } from '@/components/shared/StatCard';

const MOOD_EMOJI: Record<string, string> = { great: '🤩', good: '🙂', okay: '😐', low: '😕', bad: '😞' };
const KIND_META: Record<string, { label: string; icon: React.ReactNode; tone: string }> = {
  learned: { label: 'What I learned', icon: <Lightbulb className="size-4" />, tone: 'text-emerald-600 dark:text-emerald-400' },
  challenge: { label: 'Challenges', icon: <MountainSnow className="size-4" />, tone: 'text-orange-500' },
  next_step: { label: 'Next steps', icon: <ListChecks className="size-4" />, tone: 'text-blue-600 dark:text-blue-400' },
};

type ItemDraft = { kind: string; text: string; done: boolean };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ItemsEditor({ form }: { form: UseFormReturn<any> }) {
  const items = (form.watch('items') as ItemDraft[]) ?? [];
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const set = (next: ItemDraft[]) => form.setValue('items', next, { shouldDirty: true });
  const add = (kind: string) => {
    const text = drafts[kind]?.trim();
    if (!text) return;
    set([...items, { kind, text, done: false }]);
    setDrafts({ ...drafts, [kind]: '' });
  };
  return (
    <div className="space-y-4">
      {JOURNAL_ITEM_KINDS.map((kind) => (
        <div key={kind} className="space-y-1.5">
          <p className={cn('flex items-center gap-1.5 text-xs font-medium', KIND_META[kind].tone)}>
            {KIND_META[kind].icon} {KIND_META[kind].label}
          </p>
          {items.map((it, i) =>
            it.kind === kind ? (
              <div key={i} className="flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-sm">
                <span className="flex-1">{it.text}</span>
                <button type="button" onClick={() => set(items.filter((_, idx) => idx !== i))} aria-label="Remove" className="text-muted-foreground hover:text-destructive">
                  <X className="size-4" />
                </button>
              </div>
            ) : null,
          )}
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
        </div>
      ))}
    </div>
  );
}

function EntryFormSheet({ open, onOpenChange, entry, date }: { open: boolean; onOpenChange: (o: boolean) => void; entry?: JournalEntry | null; date: string }) {
  const save = journalApi.useSave();
  const { data: changes } = codeChangesApi.useList({ limit: 50 });
  const fields: FieldDef[] = [
    { name: 'title', label: 'Title', required: true, placeholder: 'e.g. Debugged the payment retry flow' },
    { name: 'entryDate', label: 'Date', type: 'date', required: true, span: 1 },
    { name: 'category', label: 'Category', type: 'select', required: true, options: toOptions(JOURNAL_CATEGORIES), span: 1 },
    { name: 'mood', label: 'Mood', type: 'select', options: MOODS.map((m) => ({ value: m, label: `${MOOD_EMOJI[m]} ${labelOf(m)}` })), span: 1 },
    {
      name: 'codeChangeId',
      label: 'Linked Code Change',
      type: 'select',
      options: (changes?.items ?? []).map((c) => ({ value: c.id, label: `${c.microserviceName}: ${c.purpose.slice(0, 50)}` })),
      placeholder: 'None',
      span: 1,
    },
    { name: 'body', label: 'Notes', type: 'textarea', rows: 5, placeholder: 'What happened today?', optional: true },
    { name: 'items', type: 'custom', render: (form) => <ItemsEditor form={form} /> },
    { name: 'tags', label: 'Tags', type: 'tags', optional: true },
  ];
  const defaults = formDefaults(
    entry ? { ...entry, items: entry.items.map((i) => ({ kind: i.kind, text: i.text, done: i.done })) } : null,
    { title: '', entryDate: date, category: 'work', mood: '', codeChangeId: '', body: '', items: [], tags: [] },
  );
  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={entry ? 'Edit Entry' : 'New Journal Entry'}
      icon={<NotebookPen />}
      schema={journalEntrySchema}
      fields={fields}
      defaultValues={defaults}
      loading={save.isPending}
      submitLabel={entry ? 'Save Changes' : 'Save Entry'}
      onSubmit={async (data) => {
        await save.mutateAsync({ id: entry?.id, data });
        onOpenChange(false);
      }}
    />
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
      {entry.codeChange && (
        <Link to={`/code-changes?id=${entry.codeChange.id}`} className="mb-3 flex items-center gap-3 rounded-xl border bg-muted/30 p-3 hover:bg-muted/60">
          <Code2 className="size-4 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{entry.codeChange.purpose}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {entry.codeChange.microserviceName} · {entry.codeChange.environment.toUpperCase()} · {fmtDateTime(entry.codeChange.changedAt)}
            </p>
          </div>
          <span className="font-mono text-xs">
            <span className="text-emerald-600 dark:text-emerald-400">+{entry.codeChange.additions}</span> <span className="text-red-500">-{entry.codeChange.deletions}</span>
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
                      <span className={cn(i.done && 'text-muted-foreground line-through')}>{i.text}</span>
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
  const { creating, setCreating } = useUrlDrawer();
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
                  <span className={cn(d === date ? 'opacity-90' : 'text-muted-foreground')}>{fmtDate(d, 'EEE')}</span>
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

      <EntryFormSheet
        open={creating || Boolean(editing)}
        entry={editing}
        date={date}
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
