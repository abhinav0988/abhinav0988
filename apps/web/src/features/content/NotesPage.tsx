import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Check, FileText, Loader2, Pin, PinOff, Plus, Search, StickyNote, Trash2, X } from 'lucide-react';
import { NOTE_CATEGORIES, labelOf, type Note } from '@progressstack/shared';
import { timeAgo } from '@/lib/format';
import { companiesApi, notesApi, studyTopicsApi } from '@/lib/resources';
import { useDebounced } from '@/lib/useDebounced';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, toOptions } from '@/components/ui/form';
import { Card, EmptyState, Skeleton } from '@/components/ui/misc';
import { StatusBadge, TagList } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { TagInput } from '@/components/shared/TagInput';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader } from '@/components/shared/StatCard';
import { noteText, parseNoteContent } from './noteContent';
import { MarkdownReader } from '@/features/learning/MarkdownReader';

const NoteEditor = lazy(() => import('./NoteEditor').then((m) => ({ default: m.NoteEditor })));

type Draft = {
  title: string;
  category: string;
  tags: string[];
  pinned: boolean;
  content: string;
  companyId: string;
  topicId: string;
  applicationId: string;
};

const draftOf = (n: Note | null, preset: Partial<Draft>): Draft => ({
  title: n?.title ?? '',
  category: n?.category ?? preset.category ?? 'study',
  tags: n?.tags ?? [],
  pinned: n?.pinned ?? false,
  content: n?.content ?? '',
  companyId: n?.companyId ?? preset.companyId ?? '',
  topicId: n?.topicId ?? preset.topicId ?? '',
  applicationId: n?.applicationId ?? preset.applicationId ?? '',
});

function NotePanel({ note, preset, onCreated, onClose }: { note: Note | null; preset: Partial<Draft>; onCreated: (id: string) => void; onClose: () => void }) {
  const confirm = useConfirm();
  const save = notesApi.useSave({ silent: true });
  const create = notesApi.useSave();
  const remove = notesApi.useRemove();
  const { data: companies } = companiesApi.useList({ limit: 500 });
  const { data: topics } = studyTopicsApi.useList({ limit: 200, sort: 'name', dir: 'asc' });
  const [draft, setDraft] = useState<Draft>(() => draftOf(note, preset));
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const revision=useRef(0), pending=useRef(false), version=useRef(note?.updatedAt);
  const [saveError,setSaveError]=useState('');
  const [preview,setPreview]=useState(()=>typeof parseNoteContent(note?.content??'')==='string'&&/^\s*(#|```|[-*] )/m.test(note?.content??''));

  const update = (patch: Partial<Draft>) => {
    revision.current++;
    setSaveError('');
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
    setSaved(false);
  };

  const payload = (d: Draft) => ({ ...d, title: d.title.trim() || 'Untitled note' });

  const persist = async () => {
    if(pending.current)return;
    pending.current=true;
    clearTimeout(timer.current);
    setSaveError('');
    const savingRevision=revision.current;
    try {
      if (note) {
        const row=await save.mutateAsync({ id: note.id, data: {...payload(draft),version:version.current} });
        version.current=row.updatedAt;
        // Keystrokes that arrived during the request remain dirty and get another save.
        if(revision.current===savingRevision){setDirty(false);setSaved(true);}
        return;
      }
      const row = await create.mutateAsync({ data: payload(draft) });
      onCreated(row.id);
    } catch(e){setSaveError(e instanceof Error?e.message:'Could not save note. Retry.');}
    finally {pending.current=false;}
  };

  useEffect(() => {
    if (!note || !dirty || save.isPending || saveError) return;
    timer.current = setTimeout(() => {void persist();}, 800);
    return () => clearTimeout(timer.current);
    // persist captures the draft belonging to this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, dirty, note?.id,save.isPending,saveError]);
  useEffect(()=>{
    if(!dirty)return;
    const hold=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};
    window.addEventListener('beforeunload',hold);
    return ()=>window.removeEventListener('beforeunload',hold);
  },[dirty]);
  const closeSafely=async()=>{if(!dirty||await confirm({message:'Leave this note with unsaved changes?'}))onClose();};

  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start gap-3 border-b px-5 py-4">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white"><FileText className="size-5" /></div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">{note ? 'Edit Note' : 'Create Note'}</h2>
          <p className="text-sm text-muted-foreground">Write and organize your thoughts, ideas, and learnings.</p>
        </div>
        {note && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            {save.isPending ? <Loader2 className="size-3.5 animate-spin" /> : saved ? <Check className="size-3.5 text-emerald-500" /> : null}
            {save.isPending ? 'Saving' : saveError ? 'Not saved' : saved ? 'Saved' : dirty ? 'Editing' : `Updated ${timeAgo(note.updatedAt)}`}
          </span>
        )}
        <Button variant="ghost" size="icon-sm" onClick={() => update({ pinned: !draft.pinned })} aria-label={draft.pinned ? 'Unpin' : 'Pin'}>
          {draft.pinned ? <PinOff /> : <Pin />}
        </Button>
        {note && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete note"
            onClick={async () => {
              if (await confirm({ message: `Delete "${note.title}"?` })) {
                await remove.mutateAsync(note.id);
                onClose();
              }
            }}
          >
            <Trash2 />
          </Button>
        )}
        <Button variant="ghost" size="icon-sm" onClick={()=>void closeSafely()} aria-label="Close">
          <X />
        </Button>
      </div>
      <div className="space-y-3 border-b px-5 py-4">
        <Field label="Title" required>
          <Input value={draft.title} onChange={(e) => update({ title: e.target.value })} placeholder="e.g. System Design Key Concepts" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Category" required><Select options={toOptions(NOTE_CATEGORIES)} value={draft.category} onChange={(e) => update({ category: e.target.value })} /></Field>
          <Field label="Company" hint="Optional"><Select options={(companies?.items ?? []).map((c) => ({ value: c.id, label: c.name }))} placeholder="No company" value={draft.companyId} onChange={(e) => update({ companyId: e.target.value })} /></Field>
          <Field label="Study Topic" hint="Optional"><Select options={(topics?.items ?? []).map((t) => ({ value: t.id, label: t.name }))} placeholder="No study topic" value={draft.topicId} onChange={(e) => update({ topicId: e.target.value })} /></Field>
        </div>
        <Field label="Tags" hint="Optional">
          <TagInput value={draft.tags} onChange={(tags) => update({ tags })} />
        </Field>
      </div>
      <div className="flex-1 p-5">
        {typeof parseNoteContent(draft.content)==='string'&&<div className="mb-3 flex justify-end"><Button variant="outline" size="sm" onClick={()=>setPreview(v=>!v)}>{preview?'Edit Markdown':'Read formatted'}</Button></div>}
        {typeof parseNoteContent(draft.content)==='string'&&preview?<MarkdownReader content={draft.content}/>:typeof parseNoteContent(draft.content)==='string'&&draft.content!==''?<textarea aria-label="Markdown content" rows={18} className="w-full rounded-xl border bg-card p-3 font-mono text-sm" value={draft.content} onChange={e=>update({content:e.target.value})}/>:<Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
          <NoteEditor key={note?.id ?? 'new'} content={draft.content} onChange={(content) => update({ content })} />
        </Suspense>}
        {saveError&&<p role="alert" className="mt-3 text-sm text-destructive">{saveError} Your current draft is still in the editor.</p>}
      </div>
      <div className="flex items-center justify-end gap-2 border-t px-5 py-3">
        {note && <span className="mr-auto text-xs text-muted-foreground">{save.isPending ? 'Saving…' : saved ? 'Saved' : saveError ? 'Not saved — retry or copy your draft' : 'Changes are saved automatically'}</span>}
        <Button variant="outline" onClick={()=>void closeSafely()}>Cancel</Button>
        <Button variant="gradient" loading={note ? save.isPending : create.isPending} onClick={persist}><FileText /> Save Note</Button>
      </div>
    </Card>
  );
}

function NoteCard({ note, active, onClick }: { note: Note; active: boolean; onClick: () => void }) {
  const text = useMemo(() => noteText(note.content), [note.content]);
  return (
    <button
      onClick={onClick}
      className={cn('card-surface flex h-full flex-col gap-2 p-4 text-left transition hover:shadow-md', active && 'ring-2 ring-primary')}
    >
      <div className="flex items-start gap-2">
        <p className="line-clamp-1 flex-1 font-semibold">{note.title}</p>
        {note.pinned && <Pin className="size-4 shrink-0 fill-amber-400 text-amber-500" />}
      </div>
      <p className="line-clamp-3 flex-1 text-sm text-muted-foreground">{text || 'Empty note'}</p>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-hidden">
          <StatusBadge value={note.category} />
          <TagList tags={note.tags} max={2} />
        </div>
        <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(note.updatedAt)}</span>
      </div>
    </button>
  );
}

export function NotesPage() {
  const [params] = useSearchParams();
  const { selectedId, select, creating, setCreating, close } = useUrlDrawer();
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q);
  const companyFilter = params.get('companyId') ?? '';
  const { data, isLoading, isError, error, refetch } = notesApi.useList({ category, q: debouncedQ, companyId: companyFilter, limit: 200 });
  const { data: selected, isError: selectedMissing } = notesApi.useItem(selectedId);
  const items = useMemo(() => {
    const list = data?.items ?? [];
    return [...list.filter((n) => n.pinned), ...list.filter((n) => !n.pinned)];
  }, [data]);

  const preset: Partial<Draft> = {
    companyId: params.get('companyId') ?? undefined,
    topicId: params.get('topicId') ?? undefined,
    applicationId: params.get('applicationId') ?? undefined,
    category: params.get('companyId') || params.get('applicationId') ? 'company' : undefined,
  };
  const panelOpen = creating || Boolean(selectedId);

  return (
    <>
      <PageHeader
        title="Notes"
        subtitle="Capture ideas, interview notes, study notes and important information."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
            <Plus /> New Note
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['', ...NOTE_CATEGORIES].map((c) => (
            <button
              key={c || 'all'}
              onClick={() => setCategory(c)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-sm transition',
                category === c ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
              )}
            >
              {c ? labelOf(c) : 'All Notes'}
            </button>
          ))}
        </div>
        <div className="w-64">
          <Input icon={<Search />} placeholder="Search notes..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className={cn('grid gap-4', panelOpen && 'xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1.15fr)]')}>
        <div className={cn(panelOpen && 'hidden xl:block')}>
          {isError ? (
            <QueryError error={error} onRetry={() => refetch()} />
          ) : isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-36" />
              ))}
            </div>
          ) : items.length ? (
            <div className={cn('grid gap-3 sm:grid-cols-2', panelOpen ? 'xl:grid-cols-3' : 'lg:grid-cols-3 2xl:grid-cols-4')}>
              {items.map((n) => (
                <NoteCard
                  key={n.id}
                  note={n}
                  active={n.id === selectedId}
                  onClick={() => select(n.id)}
                />
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState icon={<StickyNote />} title="No notes yet" description="Write down what you learn, interview questions, and ideas." />
            </Card>
          )}
        </div>
        {panelOpen && (
          <div className="xl:sticky xl:top-20 xl:self-start">
            {creating ? (
              <NotePanel
                note={null}
                preset={preset}
                onCreated={select}
                onClose={() => close()}
              />
            ) : selected ? (
              <NotePanel key={selected.id} note={selected} preset={preset} onCreated={() => {}} onClose={() => select(null)} />
            ) : selectedMissing ? (
              <Card>
                <QueryError title="Note not found" onRetry={() => select(null)} />
              </Card>
            ) : (
              <Card className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                <FileText className="mr-2 size-4" /> Loading note...
              </Card>
            )}
          </div>
        )}
      </div>
    </>
  );
}
