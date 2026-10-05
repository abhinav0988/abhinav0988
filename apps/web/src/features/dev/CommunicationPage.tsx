import { useEffect, useState } from 'react';
import { BookOpen, Check, Heart, Lightbulb, MessageSquare, Mic, Plus, Search, Sparkles, Trash2, Volume2 } from 'lucide-react';
import type { CommunicationEntry, CommunicationKind, CommunicationStats } from '@progressstack/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, PillTabs, Skeleton } from '@/components/ui/misc';
import { cn } from '@/lib/utils';
import { useApiQuery } from '@/lib/queries';
import { communicationApi } from '@/lib/resources';
import { PageHeader, StatCard } from '@/components/shared/StatCard';
import { useConfirm } from '@/components/shared/confirm';

const SECTIONS: { value: CommunicationKind; label: string; icon: typeof MessageSquare }[] = [
  { value: 'sentence', label: 'Sentence Practice', icon: MessageSquare },
  { value: 'thought', label: 'Daily Thoughts', icon: Lightbulb },
  { value: 'speaking', label: 'Speaking Practice', icon: Mic },
  { value: 'vocabulary', label: 'Vocabulary', icon: BookOpen },
  { value: 'grammar', label: 'Grammar Notes', icon: Sparkles },
];

const PLACEHOLDERS: Record<CommunicationKind, { title: string; body?: string }> = {
  sentence: { title: 'Add a sentence...' },
  thought: { title: 'Thought title', body: "What's on your mind?" },
  speaking: { title: 'Speaking topic', body: 'Notes from the session' },
  vocabulary: { title: 'Word or phrase', body: 'Meaning / example' },
  grammar: { title: 'Grammar topic', body: 'Rule or notes' },
};

function useDebounced(value: string, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function CommunicationPage() {
  const confirm = useConfirm();
  const [kind, setKind] = useState<CommunicationKind>('sentence');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'practice' | 'practiced' | 'favorites'>('all');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [durationMin, setDurationMin] = useState('');
  const debouncedQ = useDebounced(query);

  const listParams: Record<string, string | number | boolean | undefined> = {
    kind,
    q: debouncedQ || undefined,
    limit: 50,
    sort: 'created',
  };
  if (filter === 'favorites') listParams.favorite = true;
  if (filter === 'practice') listParams.done = false;
  if (filter === 'practiced') listParams.done = true;

  const { data, isLoading, isError, refetch, error } = communicationApi.useList(listParams);
  const { data: stats, isError: statsError, refetch: refetchStats } = useApiQuery<CommunicationStats>(
    ['stats', 'communication'],
    '/communication/stats',
  );
  const save = communicationApi.useSave({ silent: true });
  const remove = communicationApi.useRemove();

  const items = data?.items ?? [];
  const add = async () => {
    if (!title.trim()) return;
    await save.mutateAsync({
      data: {
        kind,
        title: title.trim(),
        body: body.trim() || null,
        durationMin: kind === 'speaking' && durationMin ? Number(durationMin) : null,
      },
    });
    setTitle('');
    setBody('');
    setDurationMin('');
  };
  const toggle = (item: CommunicationEntry, patch: Partial<CommunicationEntry>) =>
    save.mutate({ id: item.id, data: patch as Record<string, unknown> });

  return (
    <>
      <PageHeader
        title="Communication"
        subtitle="Practice sentences, thoughts, vocabulary, speaking and grammar — synced to your account."
        actions={
          <Button variant="gradient" onClick={() => document.getElementById('comm-title')?.focus()}>
            <Plus /> Add Entry
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <button
            key={s.value}
            onClick={() => {
              setKind(s.value);
              setFilter('all');
              setQuery('');
            }}
            className={cn(
              'flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium',
              kind === s.value ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
            )}
          >
            <s.icon className="size-4" />
            {s.label}
          </button>
        ))}
      </div>

      {(statsError || isError) && (
        <div className="mb-4 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm">
          Could not load communication data. {(error as Error)?.message}
          <Button size="sm" variant="outline" className="ml-3" onClick={() => { refetch(); refetchStats(); }}>
            Retry
          </Button>
        </div>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<BookOpen />} label="Sentences" value={stats?.sentences ?? 0} sub={`${stats?.practicedSentences ?? 0} practiced`} tone="blue" />
        <StatCard icon={<Heart />} label="Favorites" value={stats?.favoriteSentences ?? 0} tone="red" />
        <StatCard icon={<Lightbulb />} label="Thoughts" value={stats?.thoughts ?? 0} tone="amber" />
        <StatCard
          icon={<Sparkles />}
          label="Streak"
          value={`${stats?.streak ?? 0} ${(stats?.streak ?? 0) === 1 ? 'day' : 'days'}`}
          sub={`${stats?.vocabularyLearned ?? 0} words · ${stats?.speakingSessions ?? 0} speaking · ${stats?.grammarCompleted ?? 0} grammar`}
          tone="violet"
        />
      </div>

      <Card>
        <CardHeader
          title={SECTIONS.find((s) => s.value === kind)?.label ?? 'Entries'}
          subtitle="Saved to your account and available on every device."
          action={
            <div className="flex flex-wrap items-end gap-2">
              <Input
                id="comm-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !PLACEHOLDERS[kind].body && add()}
                placeholder={PLACEHOLDERS[kind].title}
                className="h-8 w-48"
              />
              {kind === 'speaking' && (
                <Input
                  type="number"
                  min={1}
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                  placeholder="Min"
                  className="h-8 w-20"
                />
              )}
              <Button size="sm" onClick={add} loading={save.isPending}>
                <Plus /> Add
              </Button>
            </div>
          }
        />
        {PLACEHOLDERS[kind].body && (
          <div className="px-5 pb-3">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={PLACEHOLDERS[kind].body}
              className="min-h-20 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>
        )}
        <div className="px-5 pb-3">
          <PillTabs
            value={filter}
            onChange={setFilter}
            items={[
              { value: 'all', label: 'All', count: data?.total },
              { value: 'practice', label: 'To Practice' },
              { value: 'practiced', label: 'Done' },
              { value: 'favorites', label: 'Favorites' },
            ]}
          />
          <div className="mt-3 flex items-center gap-2 rounded-lg border px-3">
            <Search className="size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            />
          </div>
        </div>
        <div className="divide-y px-5 pb-3">
          {isLoading &&
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="my-3 h-12 w-full" />)}
          {!isLoading &&
            items.map((item) => (
              <div key={item.id} className="flex items-start gap-3 py-3">
                <button
                  aria-label={item.done ? 'Mark not done' : 'Mark done'}
                  onClick={() => toggle(item, { done: !item.done })}
                  className={cn(
                    'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border',
                    item.done && 'border-emerald-500 bg-emerald-500 text-white',
                  )}
                >
                  <Check className="size-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className={cn('text-sm font-medium', item.done && 'text-muted-foreground line-through')}>{item.title}</p>
                  {item.body && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.body}</p>}
                  <span className="text-xs text-muted-foreground">
                    {item.entryDate}
                    {item.durationMin != null ? ` · ${item.durationMin} min` : ''}
                    {item.category ? ` · ${item.category}` : ''}
                  </span>
                </div>
                <button aria-label={item.favorite ? 'Unfavourite' : 'Favourite'} onClick={() => toggle(item, { favorite: !item.favorite })}>
                  <Heart className={cn('size-4', item.favorite && 'fill-rose-500 text-rose-500')} />
                </button>
                {kind === 'sentence' && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Speak"
                    onClick={() => speechSynthesis.speak(new SpeechSynthesisUtterance(item.title))}
                  >
                    <Volume2 />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete"
                  onClick={async () => {
                    if (await confirm({ message: `Delete "${item.title}"?` })) remove.mutate(item.id);
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          {!isLoading && !items.length && (
            <EmptyState title="No entries yet" description="Add your first item to start practicing." />
          )}
        </div>
      </Card>
    </>
  );
}
