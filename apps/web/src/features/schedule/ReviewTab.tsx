import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { NotebookPen } from 'lucide-react';
import { MOODS, labelOf } from '@progressstack/shared';
import { fmtMinutes } from '@/lib/format';
import { journalApi } from '@/lib/resources';
import { useSubmitOnce } from '@/lib/useSubmitOnce';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea, toOptions } from '@/components/ui/form';
import { Card, CardHeader, Skeleton } from '@/components/ui/misc';
import { QueryError } from '@/components/shared/QueryState';
import { useReview, type Review } from './api';
import { KindDot, dayLabel } from './shared';

type Draft = { wins: string; challenges: string; learned: string; tomorrow: string; mood: string };
const lines = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 30);

function summary(r: Review) {
  const list = (title: string, items: Review['completed']) => (items.length ? `${title}:\n${items.map((i) => `- ${i.title}${i.skipReason ? ` (${i.skipReason})` : ''}`).join('\n')}` : '');
  return [
    `Study time tracked: ${fmtMinutes(r.studyMin)}`,
    list('Completed', r.completed),
    list('Missed', r.missed),
    list('Skipped', r.skipped),
    list('Still open', r.pending),
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** Saves one journal entry per day; reopening the review edits that entry instead of creating another. */
export function ReviewTab({ today }: { today: string }) {
  const [date, setDate] = useState(today);
  const { data, isLoading, isError, error, refetch } = useReview(date);
  const { data: existing, isLoading: loadingEntry } = journalApi.useItem(data?.entryId);
  const save = journalApi.useSave();
  const once = useSubmitOnce();
  const [d, setD] = useState<Draft>({ wins: '', challenges: '', learned: '', tomorrow: '', mood: '' });
  const [savedId, setSavedId] = useState<string | null>(null);
  useEffect(() => setSavedId(null), [date]);

  useEffect(() => {
    if (!data) return;
    if (existing) {
      const of = (k: string) => existing.items.filter((i) => i.kind === k).map((i) => i.text).join('\n');
      setD({ wins: existing.reflectionSummary ?? '', challenges: of('challenge'), learned: of('learned'), tomorrow: of('next_step'), mood: existing.mood ?? '' });
    } else if (!data.entryId) {
      setD({ wins: '', challenges: '', learned: '', tomorrow: data.tomorrowPriorities.map((t) => t.title).join('\n'), mood: '' });
    }
  }, [data, existing]);

  if (isError) return <QueryError error={error} onRetry={() => refetch()} />;
  if (isLoading || !data || (data.entryId && loadingEntry)) return <Skeleton className="h-96" />;
  const set = (k: keyof Draft, v: string) => setD((p) => ({ ...p, [k]: v }));

  return (
    <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Card>
        <CardHeader title="The day in tasks" subtitle={dayLabel(data.date, 'EEEE, d MMMM')} />
        <div className="space-y-4 px-3 pb-4 text-sm sm:px-5">
          <Field label="Review date">
            <Input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </Field>
          <p>
            Study time tracked: <span className="font-semibold">{fmtMinutes(data.studyMin)}</span>
          </p>
          <Group title="Completed" items={data.completed} />
          <Group title="Missed" items={data.missed} />
          <Group title="Skipped" items={data.skipped} />
          <Group title="Still open" items={data.pending} />
        </div>
      </Card>
      <Card>
        <CardHeader
          title="Daily review"
          subtitle={data.entryId ? 'Editing the journal entry saved for this day.' : 'Saved to your Daily Journal as one entry per day.'}
          icon={<NotebookPen className="size-5 text-primary" />}
          action={
            data.entryId && (
              <Link to={`/journal?id=${data.entryId}`} className="text-xs text-primary hover:underline">
                Open in journal
              </Link>
            )
          }
        />
        <form
          className="space-y-4 px-3 pb-5 sm:px-5"
          onSubmit={once(async (e: React.FormEvent) => {
            e.preventDefault();
            const items = [
              ...lines(d.learned).map((text) => ({ kind: 'learned', text })),
              ...lines(d.challenges).map((text) => ({ kind: 'challenge', text })),
              ...lines(d.tomorrow).map((text) => ({ kind: 'next_step', text })),
            ];
            const saved = await save.mutateAsync({
              id: data.entryId ?? savedId ?? undefined,
              data: {
                entryDate: data.date,
                title: data.title,
                category: 'learning',
                body: summary(data),
                reflectionSummary: d.wins.trim() || null,
                mood: d.mood || null,
                items,
              },
            });
            setSavedId(saved.id);
            refetch();
          })}
        >
          <Field label="What went well">
            <Textarea rows={3} value={d.wins} onChange={(e) => set('wins', e.target.value)} maxLength={2000} />
          </Field>
          <Field label="What I learned" hint="One per line">
            <Textarea rows={3} value={d.learned} onChange={(e) => set('learned', e.target.value)} />
          </Field>
          <Field label="What blocked me" hint="One per line">
            <Textarea rows={3} value={d.challenges} onChange={(e) => set('challenges', e.target.value)} />
          </Field>
          <Field label="Top priorities for tomorrow" hint="One per line">
            <Textarea rows={3} value={d.tomorrow} onChange={(e) => set('tomorrow', e.target.value)} />
          </Field>
          <Field label="Mood">
            <Select options={toOptions(MOODS)} placeholder="Not set" value={d.mood} onChange={(e) => set('mood', e.target.value)} />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" variant="gradient" loading={save.isPending}>
              {data.entryId ? 'Update review' : 'Save review'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function Group({ title, items }: { title: string; items: Review['completed'] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {title} ({items.length})
      </p>
      <ul className="space-y-1">
        {items.map((i) => (
          <li key={i.id} className="flex items-center gap-2">
            <KindDot kind={i.kind} />
            <span className="min-w-0 flex-1 truncate">{i.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{i.skipReason ?? labelOf(i.state)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
