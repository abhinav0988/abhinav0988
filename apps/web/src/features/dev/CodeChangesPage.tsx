import { useEffect, useId, useState, type ReactNode } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { useForm } from '@/lib/useSubmitOnce';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, CheckCircle2, Code2, FileCode, GitBranch, GitPullRequest, Pencil, Plus, Rocket, Search, Server, Settings2, Ticket, Trash2 } from 'lucide-react';
import {
  CODE_CHANGE_STATUSES,
  CODE_CHANGE_TYPES,
  ENVIRONMENTS,
  FILE_CHANGE_KINDS,
  codeChangeSchema,
  labelOf,
  type CodeChange,
  type CodeChangeFile,
} from '@progressstack/shared';
import { ApiError } from '@/lib/api';
import { fmtDateTime, fromLocalInput, toLocalInput } from '@/lib/format';
import { useApiQuery } from '@/lib/queries';
import { codeChangesApi, microservicesApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/misc';
import { Dialog, DialogContent, Sheet } from '@/components/ui/overlay';
import { StatusBadge } from '@/components/shared/badges';
import { DonutChart } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { DataTable, Pagination, RowMenu, type Column } from '@/components/shared/DataTable';
import { formDefaults } from '@/components/shared/FormSheet';
import { TagInput } from '@/components/shared/TagInput';
import { PageHeader, StatCard } from '@/components/shared/StatCard';

type FileDraft = { path: string; additions: string | number; deletions: string | number; note: string; changeKind: string };
type Stats = { byService: { name: string; n: number }[]; byEnvironment: { environment: string; n: number }[]; byStatus: { status: string; n: number }[] };

function Diff({ add, del }: { add: number | null; del: number | null }) {
  return (
    <span className="font-mono text-xs whitespace-nowrap">
      <span className="text-emerald-700 dark:text-emerald-400">+{add ?? 0}</span> <span className="text-red-600 dark:text-red-400">-{del ?? 0}</span>
    </span>
  );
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
function FilesEditor({ form }: { form: UseFormReturn<any> }) {
  const files = (form.watch('files') as FileDraft[]) ?? [];
  const set = (next: FileDraft[]) => form.setValue('files', next, { shouldDirty: true });
  const update = (i: number, patch: Partial<FileDraft>) => set(files.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));
  const add = () => set([...files, { path: '', additions: '', deletions: '', note: '', changeKind: 'modified' }]);

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Files Changed</p>
          <p className="text-xs text-muted-foreground">Optional — totals are computed automatically.</p>
        </div>
        <Button type="button" size="sm" variant="gradient" onClick={add}>
          <Plus /> Add File
        </Button>
      </div>

      {!files.length && (
        <button
          type="button"
          onClick={add}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-4 py-8 text-sm text-muted-foreground transition hover:border-ring/50 hover:bg-muted/40"
        >
          <FileCode className="size-5" />
          No files listed yet. Click to add one.
        </button>
      )}

      {/* Mobile: stacked cards */}
      <ul className="space-y-3 md:hidden">
        {files.map((f, i) => (
          <li key={i} className="min-w-0 space-y-2 rounded-xl border p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">#{i + 1}</span>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => set(files.filter((_, idx) => idx !== i))} aria-label={`Remove file ${i + 1}`}>
                <Trash2 />
              </Button>
            </div>
            <Field label="File Path / Name">
              <Input placeholder="src/services/appointmentTimer.ts" value={f.path} onChange={(e) => update(i, { path: e.target.value })} className="font-mono text-xs" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Change Type">
                <Select options={toOptions(FILE_CHANGE_KINDS)} value={f.changeKind} onChange={(e) => update(i, { changeKind: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="+ Lines">
                  <Input type="number" min={0} placeholder="0" value={f.additions} onChange={(e) => update(i, { additions: e.target.value })} />
                </Field>
                <Field label="- Lines">
                  <Input type="number" min={0} placeholder="0" value={f.deletions} onChange={(e) => update(i, { deletions: e.target.value })} />
                </Field>
              </div>
            </div>
            <Field label="Purpose / Notes" hint="Optional">
              <Input placeholder="What changed in this file?" value={f.note} onChange={(e) => update(i, { note: e.target.value })} />
            </Field>
          </li>
        ))}
      </ul>

      {/* Desktop: table */}
      {files.length > 0 && (
        <div className="hidden min-w-0 overflow-x-auto rounded-xl border md:block">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="w-10 px-3 py-2.5 font-medium">#</th>
                <th className="px-3 py-2.5 font-medium">File Path / Name</th>
                <th className="w-32 px-3 py-2.5 font-medium">Change Type</th>
                <th className="w-28 px-3 py-2.5 font-medium">Lines (+ / -)</th>
                <th className="px-3 py-2.5 font-medium">Purpose / Notes</th>
                <th className="w-12 px-2 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {files.map((f, i) => (
                <tr key={i} className="border-b last:border-0">
                  <td className="px-3 py-2 text-xs text-muted-foreground">{i + 1}</td>
                  <td className="px-3 py-2">
                    <Input placeholder="src/services/appointmentTimer.ts" value={f.path} onChange={(e) => update(i, { path: e.target.value })} className="h-9 font-mono text-xs" />
                  </td>
                  <td className="px-3 py-2">
                    <Select options={toOptions(FILE_CHANGE_KINDS)} value={f.changeKind} onChange={(e) => update(i, { changeKind: e.target.value })} className="h-9" />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1.5">
                      <Input type="number" min={0} placeholder="+" value={f.additions} onChange={(e) => update(i, { additions: e.target.value })} className="h-9" />
                      <Input type="number" min={0} placeholder="-" value={f.deletions} onChange={(e) => update(i, { deletions: e.target.value })} className="h-9" />
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <Input placeholder="What changed?" value={f.note} onChange={(e) => update(i, { note: e.target.value })} className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => set(files.filter((_, idx) => idx !== i))} aria-label={`Remove file ${i + 1}`}>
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

function MicroservicesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const confirm = useConfirm();
  const { data } = microservicesApi.useList({ limit: 200 });
  const save = microservicesApi.useSave();
  const remove = microservicesApi.useRemove();
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Microservices" description="Services you log code changes against." icon={<Server />}>
        <div className="mb-4 flex gap-2">
          <Input placeholder="e.g. order-service" value={name} onChange={(e) => setName(e.target.value)} className="font-mono" />
          <Button
            variant="gradient"
            disabled={!name.trim()}
            onClick={async () => {
              await save.mutateAsync({ data: { name: name.trim() } });
              setName('');
            }}
          >
            <Plus /> Add
          </Button>
        </div>
        <ul className="max-h-80 divide-y overflow-y-auto rounded-xl border">
          {!data?.items.length && <li className="p-4 text-center text-sm text-muted-foreground">No microservices yet.</li>}
          {data?.items.map((m) => (
            <li key={m.id} className="flex items-center gap-2 px-3 py-2">
              {editing?.id === m.id ? (
                <Input
                  autoFocus
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter' && editing.name.trim()) {
                      await save.mutateAsync({ id: m.id, data: { name: editing.name.trim() } });
                      setEditing(null);
                    }
                    if (e.key === 'Escape') setEditing(null);
                  }}
                  className="h-8 font-mono"
                />
              ) : (
                <span className="flex-1 font-mono text-sm">{m.name}</span>
              )}
              <span className="text-xs text-muted-foreground">{m.changeCount ?? 0} changes</span>
              <Button variant="ghost" size="icon-sm" onClick={() => setEditing({ id: m.id, name: m.name })} aria-label="Rename">
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Delete"
                onClick={async () => (await confirm({ message: `Delete ${m.name} and all of its code changes?` })) && remove.mutate(m.id)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function CodeChangeFormSheet({ open, onOpenChange, change }: { open: boolean; onOpenChange: (o: boolean) => void; change?: CodeChange | null }) {
  const save = codeChangesApi.useSave();
  const { data: services } = microservicesApi.useList({ limit: 200 });
  const saveMicroservice = microservicesApi.useSave();
  const [newMicroservice, setNewMicroservice] = useState('');
  const [openedAt] = useState(() => Date.now());
  const formId = useId();
  const defaults = formDefaults(
    change
      ? {
          ...change,
          files: change.files.map((f: CodeChangeFile) => ({
            path: f.path,
            additions: f.additions ?? '',
            deletions: f.deletions ?? '',
            note: f.note ?? '',
            changeKind: f.changeKind ?? 'modified',
          })),
        }
      : null,
    {
      microserviceId: services?.items[0]?.id ?? '',
      environment: 'dev',
      title: '',
      purpose: '',
      ticket: '',
      changeType: 'feature',
      status: 'in_progress',
      sprint: '',
      changedAt: openedAt,
      commitRef: '',
      commitMessage: '',
      prNumber: '',
      additionalNotes: '',
      deployedAt: null,
      tags: [],
      files: [],
    },
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(codeChangeSchema as any),
    defaultValues: defaults,
  });
  const { register, control, handleSubmit, formState, setError, reset, setValue, watch } = form;
  const purpose = String(watch('purpose') ?? '');
  const status = String(watch('status') ?? '');
  const selectedMicroserviceId = String(watch('microserviceId') ?? '');

  useEffect(() => {
    if (open) reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, change?.id]);

  useEffect(() => {
    if (open && !change && !selectedMicroserviceId && services?.items[0]) {
      setValue('microserviceId', services.items[0].id);
    }
  }, [change, open, selectedMicroserviceId, services?.items, setValue]);

  const errorOf = (name: string) => {
    const err = formState.errors[name];
    return err?.message ? String(err.message) : undefined;
  };

  const onSubmit = handleSubmit(async (data) => {
    try {
      const files = ((data.files as FileDraft[]) ?? []).filter((f) => f.path.trim());
      await save.mutateAsync({ id: change?.id, data: { ...data, files } });
      onOpenChange(false);
    } catch (e) {
      if (e instanceof ApiError && e.fields) {
        for (const [name, msgs] of Object.entries(e.fields)) if (msgs?.[0]) setError(name, { message: msgs[0] });
      }
    }
  });

  const serviceOptions = (services?.items ?? []).map((m) => ({ value: m.id, label: m.name }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={change ? 'Edit Code Change' : 'Add Code Change'}
        description="Log a code change across your microservices and environments."
        icon={<Code2 />}
        className="max-h-[92vh] w-[calc(100vw-1rem)] max-w-4xl overflow-y-auto sm:w-[calc(100vw-2rem)]"
      >
        <form id={formId} onSubmit={onSubmit} className="space-y-6">
          <Section title="General Information">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Title" required error={errorOf('title')} className="sm:col-span-2">
                <Input placeholder="e.g. Fix appointment timer session close" {...register('title')} />
              </Field>
              <Field label="Microservice" required error={errorOf('microserviceId')}>
                <Select options={serviceOptions} placeholder="Select microservice" {...register('microserviceId')} />
                {serviceOptions.length ? (
                  <p className="text-[11px] text-muted-foreground">Service this change belongs to.</p>
                ) : (
                  <div className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-2.5">
                    <p className="mb-2 text-[11px] text-muted-foreground">Create your first microservice to continue.</p>
                    <div className="flex gap-2">
                      <Input
                        aria-label="New microservice name"
                        placeholder="e.g. appointment-service"
                        value={newMicroservice}
                        onChange={(e) => setNewMicroservice(e.target.value)}
                        onKeyDown={async (e) => {
                          if (e.key !== 'Enter' || !newMicroservice.trim()) return;
                          e.preventDefault();
                          const service = await saveMicroservice.mutateAsync({ data: { name: newMicroservice.trim() } });
                          setValue('microserviceId', service.id, { shouldDirty: true, shouldValidate: true });
                          setNewMicroservice('');
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        loading={saveMicroservice.isPending}
                        disabled={!newMicroservice.trim()}
                        onClick={async () => {
                          const service = await saveMicroservice.mutateAsync({ data: { name: newMicroservice.trim() } });
                          setValue('microserviceId', service.id, { shouldDirty: true, shouldValidate: true });
                          setNewMicroservice('');
                        }}
                      >
                        <Plus /> Add
                      </Button>
                    </div>
                  </div>
                )}
              </Field>
              <Field label="Environment" required error={errorOf('environment')}>
                <Select options={toOptions(ENVIRONMENTS)} {...register('environment')} />
                <p className="text-[11px] text-muted-foreground">Environment where this change was deployed.</p>
              </Field>
              <Field label="Change Type" error={errorOf('changeType')}>
                <Select options={toOptions(CODE_CHANGE_TYPES)} {...register('changeType')} />
              </Field>
              <Field label="Status" required error={errorOf('status')}>
                <Select options={toOptions(CODE_CHANGE_STATUSES)} {...register('status')} />
              </Field>
              <Field label="Sprint" hint="Optional" error={errorOf('sprint')}>
                <Input placeholder="Sprint 24 / Q2 Week 3" {...register('sprint')} />
              </Field>
              <Field label="Changed At" required error={errorOf('changedAt')}>
                <Controller
                  name="changedAt"
                  control={control}
                  render={({ field }) => (
                    <Input type="datetime-local" value={toLocalInput(field.value as number)} onChange={(e) => field.onChange(fromLocalInput(e.target.value))} />
                  )}
                />
              </Field>
            </div>
          </Section>

          <Section title="Description & Context">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <Field label="Purpose / Description" required error={errorOf('purpose')}>
                <Textarea
                  rows={5}
                  placeholder="Fixed the appointment timer issue where the session was not closing after 15 minutes..."
                  {...register('purpose')}
                  maxLength={1000}
                  className="min-h-28"
                />
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span>Describe what changed, why it changed, and the impact.</span>
                  <span className="tabular-nums">{purpose.length}/1000</span>
                </div>
              </Field>
              <div className="space-y-3">
                <Field label="Related Ticket" hint="Optional" error={errorOf('ticket')}>
                  <Input icon={<Ticket />} placeholder="BUG-1243" {...register('ticket')} />
                  <p className="text-[11px] text-muted-foreground">JIRA ticket, issue number or reference.</p>
                </Field>
                {status === 'deployed' && (
                  <Field label="Deployed At" hint="Optional" error={errorOf('deployedAt')}>
                    <Controller
                      name="deployedAt"
                      control={control}
                      render={({ field }) => (
                        <Input
                          type="datetime-local"
                          value={field.value ? toLocalInput(field.value as number) : ''}
                          onChange={(e) => field.onChange(e.target.value ? fromLocalInput(e.target.value) : null)}
                        />
                      )}
                    />
                  </Field>
                )}
              </div>
            </div>
          </Section>

          <FilesEditor form={form} />

          <Section title="Commit Details">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="PR Number" hint="Optional" error={errorOf('prNumber')}>
                <Input icon={<GitPullRequest />} placeholder="#4521" {...register('prNumber')} />
              </Field>
              <Field label="Commit Hash" hint="Optional" error={errorOf('commitRef')}>
                <Input icon={<GitBranch />} placeholder="a1b2c3d" {...register('commitRef')} className="font-mono" />
              </Field>
              <Field label="Commit Message" hint="Optional" error={errorOf('commitMessage')} className="sm:col-span-2">
                <Textarea rows={2} placeholder="fix(timer): close session after 15 minutes idle" {...register('commitMessage')} />
              </Field>
            </div>
          </Section>

          <Section title="Additional Notes">
            <Field label="Notes" hint="Optional" error={errorOf('additionalNotes')}>
              <Textarea rows={3} placeholder="Anything else worth remembering about this change..." {...register('additionalNotes')} />
            </Field>
            <Field label="Tags" hint="Optional" error={errorOf('tags')}>
              <Controller name="tags" control={control} render={({ field }) => <TagInput value={(field.value as string[]) ?? []} onChange={field.onChange} />} />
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
              <Check /> {change ? 'Save Changes' : 'Add Code Change'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CodeChangeDrawer({ id, onClose, onEdit }: { id: string | null; onClose: () => void; onEdit: (c: CodeChange) => void }) {
  const { data: c } = codeChangesApi.useItem(id);
  const save = codeChangesApi.useSave();
  return (
    <Sheet
      open={Boolean(id)}
      onOpenChange={(o) => !o && onClose()}
      title={c?.title || c?.purpose || 'Code change'}
      icon={<Code2 />}
      description={c ? `${c.microserviceName} · ${c.environment.toUpperCase()}` : undefined}
      footer={
        c && (
          <>
            <Button variant="outline" onClick={() => onEdit(c)}>
              <Pencil /> Edit
            </Button>
            {c.status !== 'deployed' && (
              <Button variant="gradient" onClick={() => save.mutate({ id: c.id, data: { status: 'deployed', deployedAt: Date.now() } })}>
                <Rocket /> Mark Deployed
              </Button>
            )}
          </>
        )
      }
    >
      {!c ? (
        <Skeleton className="h-40" />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <StatusBadge value={c.status} />
            <StatusBadge value={c.environment} />
            {c.changeType && <StatusBadge value={c.changeType} />}
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ['Ticket', c.ticket ?? '-'],
              ['Changed', fmtDateTime(c.changedAt)],
              ['Commit', c.commitRef ?? '-'],
              ['PR', c.prNumber ? `#${c.prNumber}` : '-'],
              ['Deployed', c.deployedAt ? fmtDateTime(c.deployedAt) : '-'],
              ['Diff', <Diff key="d" add={c.additions} del={c.deletions} />],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-xl border p-3">
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <div>
            <p className="mb-2 text-sm font-medium">Files ({c.files.length})</p>
            <ul className="divide-y rounded-xl border">
              {!c.files.length && <li className="p-3 text-sm text-muted-foreground">No files listed.</li>}
              {c.files.map((f) => (
                <li key={f.id} className="flex items-center gap-2 px-3 py-2">
                  <FileCode className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate font-mono text-xs" title={f.path}>
                    {f.path}
                  </span>
                  {f.changeKind && <StatusBadge value={f.changeKind} />}
                  <Diff add={f.additions} del={f.deletions} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Sheet>
  );
}

export function CodeChangesPage() {
  const confirm = useConfirm();
  const { selectedId, select, creating, setCreating, close } = useUrlDrawer();
  const [microserviceId, setMicroserviceId] = useState('');
  const [environment, setEnvironment] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CodeChange | null>(null);
  const [manage, setManage] = useState(false);
  const { data, isLoading, isError, error, refetch } = codeChangesApi.useList({ microserviceId, environment, status, q, page, limit: 15 });
  const { data: services } = microservicesApi.useList({ limit: 200 });
  const { data: stats } = useApiQuery<Stats>(['stats', 'code-changes'], '/code-changes/stats');
  const remove = codeChangesApi.useRemove();
  const save = codeChangesApi.useSave();
  const statusCount = (s: string) => stats?.byStatus.find((x) => x.status === s)?.n ?? 0;
  const total = stats?.byStatus.reduce((s, x) => s + x.n, 0) ?? 0;

  const columns: Column<CodeChange>[] = [
    { key: 'date', header: 'Date', cell: (c) => <span className="text-xs whitespace-nowrap">{fmtDateTime(c.changedAt)}</span> },
    { key: 'service', header: 'Microservice', cell: (c) => <span className="font-mono text-xs">{c.microserviceName}</span> },
    {
      key: 'purpose',
      header: 'Title',
      cell: (c) => (
        <div className="max-w-72">
          <p className="line-clamp-1 font-medium">{c.title || c.purpose}</p>
          {c.ticket && <p className="font-mono text-xs text-muted-foreground">{c.ticket}</p>}
          {c.sprint && <p className="text-xs text-muted-foreground">{c.sprint}</p>}
        </div>
      ),
    },
    { key: 'env', header: 'Env', cell: (c) => <StatusBadge value={c.environment} /> },
    { key: 'type', header: 'Type', cell: (c) => (c.changeType ? <StatusBadge value={c.changeType} /> : '-') },
    { key: 'status', header: 'Status', cell: (c) => <StatusBadge value={c.status} /> },
    {
      key: 'diff',
      header: 'Changes',
      cell: (c) => (
        <span className="whitespace-nowrap">
          <Diff add={c.additions} del={c.deletions} /> <span className="text-xs text-muted-foreground">· {c.files.length} files</span>
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      cell: (c) => (
        <RowMenu
          actions={[
            { label: 'Edit', icon: <Pencil />, onClick: () => setEditing(c) },
            { label: 'Mark Deployed', icon: <Rocket />, onClick: () => save.mutate({ id: c.id, data: { status: 'deployed', deployedAt: Date.now() } }) },
            { label: 'Delete', icon: <Trash2 />, destructive: true, onClick: async () => (await confirm({ message: 'Delete this code change?' })) && remove.mutate(c.id) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Code Change Log"
        subtitle="Keep a record of what you changed, where, and why."
        actions={
          <>
            <Button variant="outline" onClick={() => setManage(true)}>
              <Settings2 /> Microservices
            </Button>
            <Button variant="gradient" onClick={() => setCreating(true)}>
              <Plus /> Add Code Change
            </Button>
          </>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<Code2 />} label="Total Changes" value={total} tone="blue" />
        <StatCard icon={<GitPullRequest />} label="In Review" value={statusCount('in_review')} tone="amber" />
        <StatCard icon={<CheckCircle2 />} label="Completed" value={statusCount('completed')} tone="violet" />
        <StatCard icon={<Rocket />} label="Deployed" value={statusCount('deployed')} tone="green" />
      </div>

      <Card className="mb-5">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <div className="w-44">
            <Select
              aria-label="Filter by microservice"
              options={(services?.items ?? []).map((m) => ({ value: m.id, label: m.name }))}
              placeholder="All services"
              value={microserviceId}
              onChange={(e) => { setMicroserviceId(e.target.value); setPage(1); }}
            />
          </div>
          <div className="w-32">
            <Select aria-label="Filter by environment" options={toOptions(ENVIRONMENTS)} placeholder="All envs" value={environment} onChange={(e) => { setEnvironment(e.target.value); setPage(1); }} />
          </div>
          <div className="w-36">
            <Select aria-label="Filter by status" options={toOptions(CODE_CHANGE_STATUSES)} placeholder="Any status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} />
          </div>
          <div className="ml-auto w-56">
            <Input icon={<Search />} placeholder="Purpose, ticket, commit..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          error={isError ? error : undefined}
          onRetry={() => refetch()}
          onRowClick={(c) => select(c.id)}
          selectedId={selectedId}
          empty={<EmptyState icon={<Code2 />} title="No code changes" description="Add a microservice, then log what you changed." />}
        />
        <Pagination page={page} limit={15} total={data?.total ?? 0} onPage={setPage} label="changes" />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="By Microservice" />
          <div className="px-5 pb-5">
            <DonutChart data={(stats?.byService ?? []).map((s) => ({ key: s.name, value: s.n }))} centerValue={total} centerLabel="Changes" size={140} />
          </div>
        </Card>
        <Card>
          <CardHeader title="By Environment" />
          <div className="px-5 pb-5">
            <DonutChart data={(stats?.byEnvironment ?? []).map((e) => ({ key: e.environment, label: labelOf(e.environment), value: e.n }))} centerValue={total} centerLabel="Changes" size={140} />
          </div>
        </Card>
      </div>

      <CodeChangeDrawer id={selectedId} onClose={() => select(null)} onEdit={setEditing} />
      <CodeChangeFormSheet
        open={creating || Boolean(editing)}
        change={editing}
        onOpenChange={(o) => {
          if (!o) {
            setEditing(null);
            close();
          }
        }}
      />
      <MicroservicesDialog open={manage} onOpenChange={setManage} />
    </>
  );
}
