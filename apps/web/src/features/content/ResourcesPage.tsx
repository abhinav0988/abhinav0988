import { AssetImage } from '@/components/shared/AssetImage';
import { useEffect, useId, useRef, useState } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { useForm } from '@/lib/useSubmitOnce';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Circle,
  Cloud,
  ExternalLink,
  FileText,
  FolderOpen,
  GraduationCap,
  Link2,
  Network,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Server,
  Trash2,
  Upload,
  Briefcase,
  type LucideIcon,
} from 'lucide-react';
import { RESOURCE_CATEGORIES, RESOURCE_TYPES, labelOf, resourceSchema, type Resource } from '@progressstack/shared';
import { api, fileUrl } from '@/lib/api';
import { fmtMinutes } from '@/lib/format';
import { useApiQuery, useInvalidate } from '@/lib/queries';
import { resourcesApi, studyTopicsApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, Input, Select, Textarea, toOptions } from '@/components/ui/form';
import { Card, EmptyState, PillTabs, Skeleton } from '@/components/ui/misc';
import { Sheet } from '@/components/ui/overlay';
import { StatusBadge, TagList } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { formDefaults } from '@/components/shared/FormSheet';
import { TagInput } from '@/components/shared/TagInput';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader } from '@/components/shared/StatCard';

const CATEGORY_META: Record<string, { icon: LucideIcon; tone: string }> = {
  backend: { icon: Server, tone: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300' },
  system_design: { icon: Network, tone: 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300' },
  devops_cloud: { icon: Cloud, tone: 'bg-teal-100 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300' },
  interview_prep: { icon: GraduationCap, tone: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300' },
  career_jobs: { icon: Briefcase, tone: 'bg-pink-100 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300' },
  others: { icon: FolderOpen, tone: 'bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300' },
};

const TYPE_ICON: Record<string, LucideIcon> = { video: PlayCircle, article: FileText, pdf: BookOpen, link: Link2 };
const TYPE_BG: Record<string, string> = {
  video: 'from-red-500 to-rose-400',
  article: 'from-blue-500 to-sky-400',
  pdf: 'from-violet-600 to-fuchsia-400',
  link: 'from-orange-500 to-amber-400',
};

const resourceHref = (r: Resource) => r.url ?? fileUrl(r.r2Key) ?? undefined;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function FileUploadField({ form }: { form: UseFormReturn<any> }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const key = form.watch('r2Key') as string;
  const upload = async (file: File) => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('purpose', 'resources');
      const res = await api.upload<{ key: string; fileName: string }>('/uploads', fd);
      form.setValue('r2Key', res.key, { shouldDirty: true });
      if (!form.getValues('title')) form.setValue('title', file.name.replace(/\.[^.]+$/, ''));
      toast.success('File uploaded');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-foreground/80">File (PDF, image or doc, max 10MB)</span>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" onClick={() => input.current?.click()} loading={busy}>
          <Upload /> {key ? 'Replace file' : 'Upload file'}
        </Button>
        {key && <span className="truncate text-xs text-muted-foreground">{key.split('/').pop()?.replace(/^[^-]+-/, '')}</span>}
      </div>
      <input ref={input} type="file" hidden accept=".pdf,image/*,.doc,.docx,.txt,.md" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
    </div>
  );
}

function ResourceFormSheet({ open, onOpenChange, resource }: { open: boolean; onOpenChange: (o: boolean) => void; resource?: Resource | null }) {
  const save = resourcesApi.useSave();
  const { data: topics } = studyTopicsApi.useList({ limit: 200, sort: 'name', dir: 'asc' });
  const formId = useId();
  const defaults = formDefaults(resource, {
    title: '',
    type: 'article',
    category: 'backend',
    url: '',
    r2Key: '',
    durationMin: '',
    pages: '',
    thumbnailUrl: '',
    description: '',
    tags: [],
    notes: '',
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({ resolver: zodResolver(resourceSchema as any), defaultValues: defaults });
  const { register, control, handleSubmit, formState, reset, setError } = form;
  const [includeStudyPlan, setIncludeStudyPlan] = useState(Boolean(resource?.topicId));

  useEffect(() => {
    if (open) {
      reset(defaults);
      setIncludeStudyPlan(Boolean(resource?.topicId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, resource?.id]);

  const errorOf = (name: string) => {
    const error = formState.errors[name];
    return error?.message ? String(error.message) : undefined;
  };

  const submit = handleSubmit(async (data) => {
    try {
      if (!includeStudyPlan) data.topicId = null;
      await save.mutateAsync({ id: resource?.id, data });
      onOpenChange(false);
    } catch (error) {
      if (error instanceof Error && 'fields' in error) {
        const fields = (error as { fields?: Record<string, string[]> }).fields;
        for (const [name, messages] of Object.entries(fields ?? {})) if (messages[0]) setError(name, { message: messages[0] });
      }
    }
  });

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={resource ? 'Edit Resource' : 'Add Resource'}
      description="Save a learning resource to your collection."
      icon={<BookOpen />}
      className="sm:max-w-[500px]"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form={formId} variant="gradient" loading={save.isPending}><Plus /> {resource ? 'Save Changes' : 'Add Resource'}</Button>
        </>
      }
    >
      {open && (
        <form id={formId} onSubmit={submit} className="space-y-6">
          <section className="space-y-3">
            <div><p className="text-sm font-semibold">1. Basic Information</p><p className="text-xs text-muted-foreground">Describe what you want to save.</p></div>
            <Field label="Title" required error={errorOf('title')}><Input placeholder="e.g. Node.js Crash Course (2024)" {...register('title')} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type" required error={errorOf('type')}><Select options={toOptions(RESOURCE_TYPES)} {...register('type')} /></Field>
              <Field label="Category" error={errorOf('category')}><Select options={toOptions(RESOURCE_CATEGORIES)} placeholder="Select category" {...register('category')} /></Field>
            </div>
            <Field label="Description" hint="Optional" error={errorOf('description')}><Textarea rows={3} maxLength={2000} placeholder="Write a short description about this resource..." {...register('description')} /></Field>
          </section>

          <section className="space-y-3 border-t pt-5">
            <div><p className="text-sm font-semibold">2. Source & File</p><p className="text-xs text-muted-foreground">Use a link, upload a file, or keep both.</p></div>
            <Field label="URL" hint="Optional" error={errorOf('url')}><Input type="url" icon={<Link2 />} placeholder="https://..." {...register('url')} /></Field>
            <FileUploadField form={form} />
            <Field label="Thumbnail URL" hint="Optional" error={errorOf('thumbnailUrl')}><Input type="url" placeholder="https://..." {...register('thumbnailUrl')} /></Field>
          </section>

          <section className="space-y-3 border-t pt-5">
            <div><p className="text-sm font-semibold">3. Learning Details</p><p className="text-xs text-muted-foreground">Track the resource in a useful, lightweight way.</p></div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Duration (minutes)" hint="Optional" error={errorOf('durationMin')}><Input type="number" min={0} placeholder="e.g. 85" {...register('durationMin')} /></Field>
              <Field label="Pages" hint="Optional" error={errorOf('pages')}><Input type="number" min={0} placeholder="e.g. 42" {...register('pages')} /></Field>
              <Field label="Status"><Controller name="isRead" control={control} render={({ field }) => <Select options={[{ value: 'false', label: 'To Read' }, { value: 'true', label: 'Read' }]} value={String(Boolean(field.value))} onChange={(e) => field.onChange(e.target.value === 'true')} />} /></Field>
              <Field label="Favorite"><Controller name="bookmarked" control={control} render={({ field }) => <button type="button" onClick={() => field.onChange(!field.value)} className={cn('flex h-10 w-full items-center gap-2 rounded-xl border px-3 text-sm', field.value ? 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'border-input')}><Bookmark className={cn('size-4', field.value && 'fill-current')} /> {field.value ? 'Saved as favorite' : 'Mark as favorite'}</button>} /></Field>
            </div>
          </section>

          <section className="space-y-3 border-t pt-5">
            <div><p className="text-sm font-semibold">4. Related Learning</p><p className="text-xs text-muted-foreground">Optionally link this resource to a study topic you own.</p></div>
            <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={includeStudyPlan} onChange={(e) => setIncludeStudyPlan(e.target.checked)} className="size-4 accent-[var(--primary)]" /> Add to Study Plan</label>
            {includeStudyPlan && <Field label="Study Topic" hint="Optional" error={errorOf('topicId')}><Select options={(topics?.items ?? []).map((topic) => ({ value: topic.id, label: topic.name }))} placeholder="Select topic" {...register('topicId')} /></Field>}
          </section>

          <section className="space-y-3 border-t pt-5">
            <div><p className="text-sm font-semibold">5. Organization</p><p className="text-xs text-muted-foreground">Add labels and private notes for later.</p></div>
            <Field label="Tags" hint="Optional" error={errorOf('tags')}><Controller name="tags" control={control} render={({ field }) => <TagInput value={field.value ?? []} onChange={field.onChange} />} /></Field>
            <Field label="Notes" hint="Optional" error={errorOf('notes')}><Textarea rows={3} maxLength={500} placeholder="Any additional notes, thoughts, or key takeaways..." {...register('notes')} /></Field>
          </section>
        </form>
      )}
    </Sheet>
  );
}

function ResourceDrawer({ id, onClose, onEdit }: { id: string | null; onClose: () => void; onEdit: (r: Resource) => void }) {
  const confirm = useConfirm();
  const invalidate = useInvalidate();
  const { data: r } = resourcesApi.useItem(id);
  const save = resourcesApi.useSave({ silent: true });
  const remove = resourcesApi.useRemove();
  const { data: topics } = studyTopicsApi.useList({ limit: 200, sort: 'name', dir: 'asc' });
  const [topicId, setTopicId] = useState('');
  const [adding, setAdding] = useState(false);
  const Icon = r ? (TYPE_ICON[r.type] ?? Link2) : Link2;
  const href = r ? resourceHref(r) : undefined;

  const addToPlan = async () => {
    if (!r) return;
    setAdding(true);
    try {
      const topic = await api.post<{ name: string }>(`/resources/${r.id}/add-to-study-plan`, topicId ? { topicId } : {});
      toast.success(`Linked to study topic "${topic.name}"`);
      invalidate('resources', 'study-topics');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <Sheet
      open={Boolean(id)}
      onOpenChange={(o) => !o && onClose()}
      title={r?.title ?? 'Resource'}
      icon={<Icon />}
      className="sm:max-w-[380px]"
      overlay={false}
      description={r ? `${labelOf(r.type)}${r.category ? ` · ${labelOf(r.category)}` : ''}` : undefined}
      footer={
        r && (
          <>
            <Button
              variant="destructive-outline"
              onClick={async () => {
                if (await confirm({ message: `Delete "${r.title}"?` })) {
                  await remove.mutateAsync(r.id);
                  onClose();
                }
              }}
            >
              <Trash2 /> Delete
            </Button>
            <Button variant="outline" onClick={() => onEdit(r)}>
              <Pencil /> Edit
            </Button>
            {href && (
              <a href={href} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'gradient' })}>
                <ExternalLink /> Open
              </a>
            )}
          </>
        )
      }
    >
      {!r ? (
        <Skeleton className="h-48" />
      ) : (
        <div className="space-y-5">
          <div className={cn('flex h-40 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br text-white', TYPE_BG[r.type])}>
            <AssetImage src={r.thumbnailUrl ?? undefined} alt="" className="size-full object-cover" fallback={<Icon className="size-14 opacity-90" />} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant={r.isRead ? 'soft' : 'outline'} size="sm" onClick={() => save.mutate({ id: r.id, data: { isRead: !r.isRead } })}>
              {r.isRead ? <CheckCircle2 /> : <Circle />} {r.isRead ? 'Read' : 'Mark as read'}
            </Button>
            <Button variant={r.bookmarked ? 'soft' : 'outline'} size="sm" onClick={() => save.mutate({ id: r.id, data: { bookmarked: !r.bookmarked } })}>
              {r.bookmarked ? <BookmarkCheck /> : <Bookmark />} {r.bookmarked ? 'Bookmarked' : 'Bookmark'}
            </Button>
          </div>
          <TagList tags={r.tags} max={8} />
          {r.description && <p className="text-sm whitespace-pre-wrap text-muted-foreground">{r.description}</p>}
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {r.durationMin ? (
              <div className="rounded-xl border p-3">
                <dt className="text-xs text-muted-foreground">Duration</dt>
                <dd className="font-medium">{fmtMinutes(r.durationMin)}</dd>
              </div>
            ) : null}
            {r.pages ? (
              <div className="rounded-xl border p-3">
                <dt className="text-xs text-muted-foreground">Pages</dt>
                <dd className="font-medium">{r.pages}</dd>
              </div>
            ) : null}
          </dl>
          {r.url && (
            <a href={r.url} target="_blank" rel="noreferrer" className="block truncate text-sm text-primary hover:underline">
              {r.url}
            </a>
          )}
          {r.notes && <p className="rounded-xl bg-muted/50 p-3 text-sm whitespace-pre-wrap">{r.notes}</p>}
          <div className="space-y-2 rounded-xl border p-4">
            <p className="text-sm font-medium">Add to Study Plan</p>
            <p className="text-xs text-muted-foreground">
              {r.topicId ? `Linked to "${topics?.items.find((t) => t.id === r.topicId)?.name ?? 'a topic'}".` : 'Link to an existing topic or create a new one from this resource.'}
            </p>
            <div className="flex gap-2">
              <Select
                options={(topics?.items ?? []).map((t) => ({ value: t.id, label: t.name }))}
                placeholder="Create new topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
              />
              <Button variant="soft" onClick={addToPlan} loading={adding}>
                <Plus /> Add
              </Button>
            </div>
          </div>
        </div>
      )}
    </Sheet>
  );
}

function ResourceCard({ r, onOpen }: { r: Resource; onOpen: () => void }) {
  const save = resourcesApi.useSave({ silent: true });
  const Icon = TYPE_ICON[r.type] ?? Link2;
  return (
    <div onClick={onOpen} className="card-surface group flex cursor-pointer flex-col overflow-hidden transition hover:shadow-md">
      <div className={cn('relative flex h-28 items-center justify-center bg-gradient-to-br text-white', TYPE_BG[r.type])}>
        <AssetImage src={r.thumbnailUrl ?? undefined} alt="" className="size-full object-cover" fallback={<Icon className="size-10 opacity-90" />} />
        <button
          className="absolute top-2 right-2 rounded-lg bg-black/25 p-1.5 backdrop-blur hover:bg-black/40"
          aria-label="Toggle bookmark"
          onClick={(e) => {
            e.stopPropagation();
            save.mutate({ id: r.id, data: { bookmarked: !r.bookmarked } });
          }}
        >
          {r.bookmarked ? <BookmarkCheck className="size-4 fill-white" /> : <Bookmark className="size-4" />}
        </button>
        {r.durationMin ? <span className="absolute right-2 bottom-2 rounded bg-black/50 px-1.5 text-[11px]">{fmtMinutes(r.durationMin)}</span> : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <p className="line-clamp-2 text-sm font-semibold">{r.title}</p>
        {r.description && <p className="line-clamp-2 text-xs text-muted-foreground">{r.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <StatusBadge value={r.type} />
          <button
            className={cn('flex items-center gap-1 text-xs', r.isRead ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground hover:text-foreground')}
            onClick={(e) => {
              e.stopPropagation();
              save.mutate({ id: r.id, data: { isRead: !r.isRead } });
            }}
          >
            {r.isRead ? <CheckCircle2 className="size-3.5" /> : <Circle className="size-3.5" />}
            {r.isRead ? 'Read' : 'Unread'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ResourcesPage() {
  const { selectedId, select, creating, setCreating, close } = useUrlDrawer();
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [view, setView] = useState('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Resource | null>(null);
  const { data, isLoading, isError, error, refetch } = resourcesApi.useList({
    type,
    category,
    q,
    bookmarked: view === 'bookmarked' ? true : undefined,
    isRead: view === 'unread' ? false : view === 'read' ? true : undefined,
    limit: 200,
  });
  const { data: stats } = useApiQuery<{ total: number; byCategory: Record<string, number> }>(['stats', 'resources'], '/resources/stats');

  return (
    <>
      <PageHeader
        title="Resources"
        subtitle="Organize all your learning resources – notes, videos, articles, docs, and useful links."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
            <Plus /> Add Resource
          </Button>
        }
      />
      <div className="mb-5 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7">
        <button
          onClick={() => setCategory('')}
          className={cn('card-surface flex items-center gap-3 p-3.5 text-left transition hover:shadow-md', !category && 'ring-2 ring-primary')}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300"><BookOpen className="size-5" /></span>
          <span className="min-w-0"><span className="block text-sm font-medium whitespace-normal break-words">All Resources</span><span className="text-xs text-muted-foreground">{stats?.total ?? 0} items</span></span>
        </button>
        {RESOURCE_CATEGORIES.map((c) => {
          const meta = CATEGORY_META[c];
          const active = category === c;
          return (
            <button
              key={c}
              onClick={() => setCategory(active ? '' : c)}
              className={cn('card-surface flex items-center gap-3 p-3.5 text-left transition hover:shadow-md', active && 'ring-2 ring-primary')}
            >
              <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', meta.tone)}>
                <meta.icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium whitespace-normal break-words">{labelOf(c)}</span>
                <span className="text-xs text-muted-foreground">{stats?.byCategory[c] ?? 0} items</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <PillTabs value={type} onChange={setType} items={[{ value: '', label: 'All' }, ...toOptions(RESOURCE_TYPES)]} />
        <div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
          <div className="min-w-0 basis-full sm:w-36 sm:basis-auto">
            <Select
              aria-label="Filter resources"
              options={[
                { value: 'bookmarked', label: 'Bookmarked' },
                { value: 'unread', label: 'Unread' },
                { value: 'read', label: 'Read' },
              ]}
              placeholder="All resources"
              value={view}
              onChange={(e) => setView(e.target.value)}
            />
          </div>
          <div className="min-w-0 basis-full sm:w-56 sm:basis-auto">
            <Input icon={<Search />} placeholder="Search resources..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : data?.items.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {data.items.map((r) => (
            <ResourceCard key={r.id} r={r} onOpen={() => select(r.id)} />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState icon={<BookOpen />} title="No resources found" description="Save videos, articles and PDFs you want to learn from." />
        </Card>
      )}

      <ResourceDrawer id={selectedId} onClose={() => select(null)} onEdit={setEditing} />
      <ResourceFormSheet
        open={creating || Boolean(editing)}
        resource={editing}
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
