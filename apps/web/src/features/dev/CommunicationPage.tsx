import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Controller, useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  BookOpen,
  Check,
  Heart,
  Lightbulb,
  MessageSquare,
  Mic,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  COMMUNICATION_DIFFICULTIES,
  COMMUNICATION_KINDS,
  COMMUNICATION_SOURCES,
  COMMUNICATION_STATUSES,
  CONFIDENCE_LEVELS,
  PARTS_OF_SPEECH,
  PRIORITIES,
  communicationEntrySchema,
  labelOf,
  type CommunicationEntry,
  type CommunicationKind,
  type CommunicationStats,
} from '@progressstack/shared';
import { ApiError, api } from '@/lib/api';
import { todayStr } from '@/lib/format';
import { useApiQuery } from '@/lib/queries';
import { communicationApi, journalApi, studyTopicsApi, tasksApi, weakPointsApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Select, Textarea, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, PillTabs, Skeleton, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/misc';
import { Dialog, DialogContent } from '@/components/ui/overlay';
import { useConfirm } from '@/components/shared/confirm';
import { formDefaults } from '@/components/shared/FormSheet';
import { PageHeader, StatCard } from '@/components/shared/StatCard';
import { TagInput } from '@/components/shared/TagInput';
import { toast } from 'sonner';

const SECTIONS: { value: CommunicationKind; label: string; icon: typeof MessageSquare }[] = [
  { value: 'sentence', label: 'Sentence Practice', icon: MessageSquare },
  { value: 'thought', label: 'Daily Thoughts', icon: Lightbulb },
  { value: 'speaking', label: 'Speaking Practice', icon: Mic },
  { value: 'vocabulary', label: 'Vocabulary', icon: BookOpen },
  { value: 'grammar', label: 'Grammar Notes', icon: Sparkles },
];

function useDebounced(value: string, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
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
function StringListEditor({ form, name, label, placeholder }: { form: UseFormReturn<any>; name: string; label: string; placeholder?: string }) {
  const items = ((form.watch(name) as string[]) ?? []).filter(Boolean);
  const [draft, setDraft] = useState('');
  const set = (next: string[]) => form.setValue(name, next, { shouldDirty: true });
  const add = () => {
    const t = draft.trim();
    if (!t || items.includes(t)) return;
    set([...items, t]);
    setDraft('');
  };
  return (
    <Field label={label} hint="Optional">
      <ul className="mb-2 space-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2 rounded-lg bg-muted/40 px-2.5 py-1.5 text-sm">
            <span className="min-w-0 flex-1">{it}</span>
            <button type="button" onClick={() => set(items.filter((_, idx) => idx !== i))} aria-label="Remove" className="text-muted-foreground hover:text-destructive">
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Input
          placeholder={placeholder ?? 'Add item...'}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="outline" size="sm" onClick={add} className="shrink-0">
          <Plus /> Add
        </Button>
      </div>
    </Field>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function AudioUploadField({ form }: { form: UseFormReturn<any> }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const key = form.watch('audioKey') as string;
  const mime = form.watch('audioMime') as string;
  const size = form.watch('audioSize') as number | string;

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('purpose', 'audio');
      const res = await api.upload<{ key: string; mime: string; size: number }>('/uploads', fd);
      form.setValue('audioKey', res.key, { shouldDirty: true });
      form.setValue('audioMime', res.mime, { shouldDirty: true });
      form.setValue('audioSize', res.size, { shouldDirty: true });
      toast.success('Audio uploaded');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Field label="Audio Recording" hint="Optional">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={() => input.current?.click()} loading={busy}>
          <Upload /> {key ? 'Replace audio' : 'Upload audio'}
        </Button>
        {key && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              form.setValue('audioKey', '', { shouldDirty: true });
              form.setValue('audioMime', '', { shouldDirty: true });
              form.setValue('audioSize', '', { shouldDirty: true });
            }}
          >
            <Trash2 /> Remove
          </Button>
        )}
      </div>
      {key && (
        <p className="text-xs text-muted-foreground">
          {key.split('/').pop()?.replace(/^[^-]+-/, '')}
          {mime ? ` · ${mime}` : ''}
          {size ? ` · ${Math.round(Number(size) / 1024)} KB` : ''}
        </p>
      )}
      <input
        ref={input}
        type="file"
        hidden
        accept="audio/mpeg,audio/wav,audio/webm,audio/mp4,audio/x-wav,audio/wave,.mp3,.wav,.webm,.m4a"
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />
    </Field>
  );
}

const EMPTY_DEFAULTS = {
  kind: 'sentence' as CommunicationKind,
  title: '',
  body: '',
  example: '',
  category: '',
  topic: '',
  situation: '',
  tone: '',
  status: 'new',
  priority: '',
  difficulty: '',
  confidenceLevel: '',
  source: '',
  favorite: false,
  done: false,
  durationMin: '',
  entryDate: todayStr(),
  nextReviewDate: '',
  notes: '',
  weakPointId: '',
  journalEntryId: '',
  studyTopicId: '',
  taskId: '',
  interviewId: '',
  tags: [] as string[],
  originalSentence: '',
  improvedSentence: '',
  nativeMeaning: '',
  usageContext: '',
  grammarPoint: '',
  grammarExplanation: '',
  commonMistakes: [] as string[],
  alternativeSentences: [] as string[],
  originalThought: '',
  improvedEnglish: '',
  reflection: '',
  word: '',
  meaning: '',
  pronunciation: '',
  partOfSpeech: '',
  exampleSentence: '',
  ownSentence: '',
  synonyms: [] as string[],
  antonyms: [] as string[],
  grammarTopic: '',
  ruleText: '',
  explanation: '',
  correctExample: '',
  incorrectExample: '',
  correctedVersion: '',
  practiceNotes: '',
  speakingTopic: '',
  speakingPrompt: '',
  wordsSpoken: '',
  pauseCount: '',
  fillerWordsCount: '',
  pronunciationScore: '',
  fluencyScore: '',
  grammarScore: '',
  confidenceBefore: '',
  confidenceAfter: '',
  whatWentWell: '',
  whatToImprove: '',
  nextPracticeGoal: '',
  audioKey: '',
  audioMime: '',
  audioSize: '',
  audioDurationSec: '',
};

function EntryFormDialog({
  open,
  onOpenChange,
  entry,
  defaultKind,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  entry?: CommunicationEntry | null;
  defaultKind: CommunicationKind;
}) {
  const save = communicationApi.useSave();
  const formId = useId();
  const { data: weakPoints } = weakPointsApi.useList({ limit: 100 });
  const { data: journals } = journalApi.useList({ limit: 50 });
  const { data: topics } = studyTopicsApi.useList({ limit: 100 });
  const { data: tasks } = tasksApi.useList({ limit: 100, done: false });

  const defaults = formDefaults(entry, { ...EMPTY_DEFAULTS, kind: entry?.kind ?? defaultKind, entryDate: entry?.entryDate ?? todayStr() });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({
    resolver: zodResolver(communicationEntrySchema as any),
    defaultValues: defaults,
  });
  const { register, control, handleSubmit, formState, setError, reset, watch, setValue } = form;
  const kind = (watch('kind') as CommunicationKind) || defaultKind;

  useEffect(() => {
    if (open) reset(formDefaults(entry, { ...EMPTY_DEFAULTS, kind: entry?.kind ?? defaultKind, entryDate: entry?.entryDate ?? todayStr() }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, entry?.id, defaultKind]);

  const errorOf = (name: string) => {
    const err = formState.errors[name];
    return err?.message ? String(err.message) : undefined;
  };

  const onSubmit = handleSubmit(async (data) => {
    try {
      await save.mutateAsync({ id: entry?.id, data: { ...data, kind: entry?.kind ?? data.kind } });
      onOpenChange(false);
    } catch (e) {
      if (e instanceof ApiError && e.fields) {
        for (const [name, msgs] of Object.entries(e.fields)) if (msgs?.[0]) setError(name, { message: msgs[0] });
      }
    }
  });

  const commonFields = (
    <Section title="Common Details">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Title" required error={errorOf('title')} className="sm:col-span-2">
          <Input placeholder="Entry title" {...register('title')} />
        </Field>
        <Field label="Category" hint="Optional" error={errorOf('category')}>
          <Input placeholder="e.g. meetings" {...register('category')} />
        </Field>
        <Field label="Situation" hint="Optional" error={errorOf('situation')}>
          <Input placeholder="e.g. standup, interview" {...register('situation')} />
        </Field>
        <Field label="Tone" hint="Optional" error={errorOf('tone')}>
          <Input placeholder="e.g. formal, casual" {...register('tone')} />
        </Field>
        <Field label="Difficulty" hint="Optional" error={errorOf('difficulty')}>
          <Select options={toOptions(COMMUNICATION_DIFFICULTIES)} placeholder="Select" {...register('difficulty')} />
        </Field>
        <Field label="Status" hint="Optional" error={errorOf('status')}>
          <Select options={toOptions(COMMUNICATION_STATUSES)} placeholder="Select" {...register('status')} />
        </Field>
        <Field label="Priority" hint="Optional" error={errorOf('priority')}>
          <Select options={toOptions(PRIORITIES)} placeholder="Select" {...register('priority')} />
        </Field>
        <Field label="Confidence" hint="Optional" error={errorOf('confidenceLevel')}>
          <Select options={toOptions(CONFIDENCE_LEVELS)} placeholder="Select" {...register('confidenceLevel')} />
        </Field>
        <Field label="Source" hint="Optional" error={errorOf('source')}>
          <Select options={toOptions(COMMUNICATION_SOURCES)} placeholder="Select" {...register('source')} />
        </Field>
        <Field label="Entry Date" hint="Optional" error={errorOf('entryDate')}>
          <Input type="date" {...register('entryDate')} />
        </Field>
        <Field label="Next Review" hint="Optional" error={errorOf('nextReviewDate')}>
          <Input type="date" {...register('nextReviewDate')} />
        </Field>
        <Controller
          name="favorite"
          control={control}
          render={({ field }) => (
            <label className="flex cursor-pointer items-center gap-2.5 text-sm sm:col-span-2">
              <Switch checked={Boolean(field.value)} onCheckedChange={field.onChange} />
              Favorite
            </label>
          )}
        />
        <Field label="Notes" hint="Optional" error={errorOf('notes')} className="sm:col-span-2">
          <Textarea rows={2} placeholder="Extra notes..." {...register('notes')} />
        </Field>
        <Field label="Tags" hint="Optional" error={errorOf('tags')} className="sm:col-span-2">
          <Controller name="tags" control={control} render={({ field }) => <TagInput value={(field.value as string[]) ?? []} onChange={field.onChange} />} />
        </Field>
      </div>
    </Section>
  );

  const linkFields = (
    <Section title="Links">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Weak Point" hint="Optional" error={errorOf('weakPointId')}>
          <Select
            options={(weakPoints?.items ?? []).map((w) => ({ value: w.id, label: w.title }))}
            placeholder="None"
            {...register('weakPointId')}
          />
        </Field>
        <Field label="Journal Entry" hint="Optional" error={errorOf('journalEntryId')}>
          <Select
            options={(journals?.items ?? []).map((j) => ({ value: j.id, label: j.title }))}
            placeholder="None"
            {...register('journalEntryId')}
          />
        </Field>
        <Field label="Study Topic" hint="Optional" error={errorOf('studyTopicId')}>
          <Select
            options={(topics?.items ?? []).map((t) => ({ value: t.id, label: t.name }))}
            placeholder="None"
            {...register('studyTopicId')}
          />
        </Field>
        <Field label="Task" hint="Optional" error={errorOf('taskId')}>
          <Select options={(tasks?.items ?? []).map((t) => ({ value: t.id, label: t.title }))} placeholder="None" {...register('taskId')} />
        </Field>
      </div>
    </Section>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={entry ? 'Edit Communication Entry' : 'Add Communication Entry'}
        description="Practice sentences, thoughts, vocabulary, speaking and grammar."
        icon={<MessageSquare />}
        className="max-h-[92vh] w-[calc(100vw-1rem)] max-w-4xl overflow-y-auto sm:w-[calc(100vw-2rem)]"
      >
        <form id={formId} onSubmit={onSubmit} className="space-y-6">
          <Tabs
            value={kind}
            onValueChange={(v) => {
              if (!entry) setValue('kind', v, { shouldDirty: true });
            }}
          >
            <TabsList className="mb-4 flex w-full flex-wrap gap-1 overflow-x-auto">
              {COMMUNICATION_KINDS.map((k) => (
                <TabsTrigger key={k} value={k} disabled={Boolean(entry) && entry?.kind !== k} className="shrink-0">
                  {labelOf(k)}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="sentence" className="space-y-6">
              <Section title="Sentence">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Original Sentence" hint="Optional" error={errorOf('originalSentence')} className="sm:col-span-2">
                    <Textarea rows={2} {...register('originalSentence')} />
                  </Field>
                  <Field label="Improved Sentence" hint="Optional" error={errorOf('improvedSentence')} className="sm:col-span-2">
                    <Textarea rows={2} {...register('improvedSentence')} />
                  </Field>
                  <Field label="Native Meaning" hint="Optional" error={errorOf('nativeMeaning')} className="sm:col-span-2">
                    <Textarea rows={2} {...register('nativeMeaning')} />
                  </Field>
                  <Field label="Usage Context" hint="Optional" error={errorOf('usageContext')} className="sm:col-span-2">
                    <Textarea rows={2} {...register('usageContext')} />
                  </Field>
                  <Field label="Grammar Point" hint="Optional" error={errorOf('grammarPoint')}>
                    <Input {...register('grammarPoint')} />
                  </Field>
                  <Field label="Body / Notes" hint="Optional" error={errorOf('body')}>
                    <Textarea rows={2} {...register('body')} />
                  </Field>
                  <Field label="Grammar Explanation" hint="Optional" error={errorOf('grammarExplanation')} className="sm:col-span-2">
                    <Textarea rows={3} {...register('grammarExplanation')} />
                  </Field>
                  <div className="sm:col-span-2">
                    <StringListEditor form={form} name="commonMistakes" label="Common Mistakes" />
                  </div>
                  <div className="sm:col-span-2">
                    <StringListEditor form={form} name="alternativeSentences" label="Alternative Sentences" />
                  </div>
                </div>
              </Section>
              {commonFields}
              {linkFields}
            </TabsContent>

            <TabsContent value="thought" className="space-y-6">
              <Section title="Thought">
                <div className="grid grid-cols-1 gap-3">
                  <Field label="Original Thought" hint="Optional" error={errorOf('originalThought')}>
                    <Textarea rows={3} {...register('originalThought')} />
                  </Field>
                  <Field label="Improved English" hint="Optional" error={errorOf('improvedEnglish')}>
                    <Textarea rows={3} {...register('improvedEnglish')} />
                  </Field>
                  <Field label="Reflection" hint="Optional" error={errorOf('reflection')}>
                    <Textarea rows={3} {...register('reflection')} />
                  </Field>
                  <Field label="Body" hint="Optional" error={errorOf('body')}>
                    <Textarea rows={2} {...register('body')} />
                  </Field>
                </div>
              </Section>
              {commonFields}
              {linkFields}
            </TabsContent>

            <TabsContent value="speaking" className="space-y-6">
              <Section title="Speaking Session">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Speaking Topic" hint="Optional" error={errorOf('speakingTopic')}>
                    <Input {...register('speakingTopic')} />
                  </Field>
                  <Field label="Duration (min)" hint="Optional" error={errorOf('durationMin')}>
                    <Input type="number" min={0} {...register('durationMin')} />
                  </Field>
                  <Field label="Prompt" hint="Optional" error={errorOf('speakingPrompt')} className="sm:col-span-2">
                    <Textarea rows={2} {...register('speakingPrompt')} />
                  </Field>
                  <div className="sm:col-span-2">
                    <AudioUploadField form={form} />
                  </div>
                  <Field label="Audio Duration (sec)" hint="Optional" error={errorOf('audioDurationSec')}>
                    <Input type="number" min={0} {...register('audioDurationSec')} />
                  </Field>
                  <Field label="Words Spoken" hint="Optional" error={errorOf('wordsSpoken')}>
                    <Input type="number" min={0} {...register('wordsSpoken')} />
                  </Field>
                  <Field label="Pause Count" hint="Optional" error={errorOf('pauseCount')}>
                    <Input type="number" min={0} {...register('pauseCount')} />
                  </Field>
                  <Field label="Filler Words" hint="Optional" error={errorOf('fillerWordsCount')}>
                    <Input type="number" min={0} {...register('fillerWordsCount')} />
                  </Field>
                  <Field label="Pronunciation Score" hint="Optional" error={errorOf('pronunciationScore')}>
                    <Input type="number" min={0} max={100} {...register('pronunciationScore')} />
                  </Field>
                  <Field label="Fluency Score" hint="Optional" error={errorOf('fluencyScore')}>
                    <Input type="number" min={0} max={100} {...register('fluencyScore')} />
                  </Field>
                  <Field label="Grammar Score" hint="Optional" error={errorOf('grammarScore')}>
                    <Input type="number" min={0} max={100} {...register('grammarScore')} />
                  </Field>
                  <Field label="Confidence Before" hint="Optional" error={errorOf('confidenceBefore')}>
                    <Select options={toOptions(CONFIDENCE_LEVELS)} placeholder="Select" {...register('confidenceBefore')} />
                  </Field>
                  <Field label="Confidence After" hint="Optional" error={errorOf('confidenceAfter')}>
                    <Select options={toOptions(CONFIDENCE_LEVELS)} placeholder="Select" {...register('confidenceAfter')} />
                  </Field>
                  <Field label="What Went Well" hint="Optional" error={errorOf('whatWentWell')} className="sm:col-span-2">
                    <Textarea rows={2} {...register('whatWentWell')} />
                  </Field>
                  <Field label="What To Improve" hint="Optional" error={errorOf('whatToImprove')} className="sm:col-span-2">
                    <Textarea rows={2} {...register('whatToImprove')} />
                  </Field>
                  <Field label="Next Practice Goal" hint="Optional" error={errorOf('nextPracticeGoal')} className="sm:col-span-2">
                    <Input {...register('nextPracticeGoal')} />
                  </Field>
                </div>
              </Section>
              {commonFields}
              {linkFields}
            </TabsContent>

            <TabsContent value="vocabulary" className="space-y-6">
              <Section title="Vocabulary">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Word" hint="Optional" error={errorOf('word')}>
                    <Input {...register('word')} />
                  </Field>
                  <Field label="Part of Speech" hint="Optional" error={errorOf('partOfSpeech')}>
                    <Select options={toOptions(PARTS_OF_SPEECH)} placeholder="Select" {...register('partOfSpeech')} />
                  </Field>
                  <Field label="Meaning" hint="Optional" error={errorOf('meaning')} className="sm:col-span-2">
                    <Textarea rows={2} {...register('meaning')} />
                  </Field>
                  <Field label="Pronunciation" hint="Optional" error={errorOf('pronunciation')}>
                    <Input {...register('pronunciation')} />
                  </Field>
                  <Field label="Example Sentence" hint="Optional" error={errorOf('exampleSentence')}>
                    <Input {...register('exampleSentence')} />
                  </Field>
                  <Field label="Your Sentence" hint="Optional" error={errorOf('ownSentence')} className="sm:col-span-2">
                    <Input {...register('ownSentence')} />
                  </Field>
                  <div className="sm:col-span-2">
                    <StringListEditor form={form} name="synonyms" label="Synonyms" />
                  </div>
                  <div className="sm:col-span-2">
                    <StringListEditor form={form} name="antonyms" label="Antonyms" />
                  </div>
                </div>
              </Section>
              {commonFields}
              {linkFields}
            </TabsContent>

            <TabsContent value="grammar" className="space-y-6">
              <Section title="Grammar">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Grammar Topic" hint="Optional" error={errorOf('grammarTopic')} className="sm:col-span-2">
                    <Input {...register('grammarTopic')} />
                  </Field>
                  <Field label="Rule" hint="Optional" error={errorOf('ruleText')} className="sm:col-span-2">
                    <Textarea rows={2} {...register('ruleText')} />
                  </Field>
                  <Field label="Explanation" hint="Optional" error={errorOf('explanation')} className="sm:col-span-2">
                    <Textarea rows={3} {...register('explanation')} />
                  </Field>
                  <Field label="Correct Example" hint="Optional" error={errorOf('correctExample')}>
                    <Input {...register('correctExample')} />
                  </Field>
                  <Field label="Incorrect Example" hint="Optional" error={errorOf('incorrectExample')}>
                    <Input {...register('incorrectExample')} />
                  </Field>
                  <Field label="Corrected Version" hint="Optional" error={errorOf('correctedVersion')} className="sm:col-span-2">
                    <Input {...register('correctedVersion')} />
                  </Field>
                  <Field label="Practice Notes" hint="Optional" error={errorOf('practiceNotes')} className="sm:col-span-2">
                    <Textarea rows={2} {...register('practiceNotes')} />
                  </Field>
                  <Controller
                    name="done"
                    control={control}
                    render={({ field }) => (
                      <label className="flex cursor-pointer items-center gap-2.5 text-sm sm:col-span-2">
                        <Checkbox checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />
                        Mark as completed / mastered practice
                      </label>
                    )}
                  />
                </div>
              </Section>
              {commonFields}
              {linkFields}
            </TabsContent>
          </Tabs>

          {typeof formState.errors.root?.message === 'string' && (
            <p className="text-sm text-destructive">{formState.errors.root.message}</p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" className="h-11 w-full sm:w-auto" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gradient" className="h-11 w-full sm:w-auto" loading={save.isPending}>
              <Check /> {entry ? 'Save Changes' : 'Add Entry'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CommunicationPage() {
  const confirm = useConfirm();
  const { creating, setCreating } = useUrlDrawer();
  const [kind, setKind] = useState<CommunicationKind>('sentence');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'practice' | 'practiced' | 'favorites'>('all');
  const [editing, setEditing] = useState<CommunicationEntry | null>(null);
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
  const { data: stats, isError: statsError, refetch: refetchStats } = useApiQuery<CommunicationStats>(['stats', 'communication'], '/communication/stats');
  const save = communicationApi.useSave({ silent: true });
  const remove = communicationApi.useRemove();

  const items = data?.items ?? [];
  const toggle = (item: CommunicationEntry, patch: Partial<CommunicationEntry>) => save.mutate({ id: item.id, data: patch as Record<string, unknown> });

  return (
    <>
      <PageHeader
        title="Communication"
        subtitle="Practice sentences, thoughts, vocabulary, speaking and grammar — synced to your account."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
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
          <Button
            size="sm"
            variant="outline"
            className="ml-3"
            onClick={() => {
              refetch();
              refetchStats();
            }}
          >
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
        <CardHeader title={SECTIONS.find((s) => s.value === kind)?.label ?? 'Entries'} subtitle="Saved to your account and available on every device." />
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
          {isLoading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="my-3 h-12 w-full" />)}
          {!isLoading &&
            items.map((item) => (
              <div key={item.id} className="flex items-start gap-3 py-3">
                <button
                  aria-label={item.done ? 'Mark not done' : 'Mark done'}
                  onClick={() => toggle(item, { done: !item.done })}
                  className={cn('mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border', item.done && 'border-emerald-500 bg-emerald-500 text-white')}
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
                  <Button variant="ghost" size="icon-sm" aria-label="Speak" onClick={() => speechSynthesis.speak(new SpeechSynthesisUtterance(item.title))}>
                    <Volume2 />
                  </Button>
                )}
                <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => setEditing(item)}>
                  <Pencil />
                </Button>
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
            <EmptyState
              title="No entries yet"
              description="Add your first item to start practicing."
              action={
                <Button variant="gradient" onClick={() => setCreating(true)}>
                  <Plus /> Add Entry
                </Button>
              }
            />
          )}
        </div>
      </Card>

      <EntryFormDialog
        open={creating || Boolean(editing)}
        entry={editing}
        defaultKind={kind}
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
