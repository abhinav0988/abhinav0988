import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { CheckCircle2, Code2, FileCode, GitPullRequest, Pencil, Plus, Rocket, Search, Server, Settings2, Trash2, X } from 'lucide-react';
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
import { fmtDateTime } from '@/lib/format';
import { useApiQuery } from '@/lib/queries';
import { codeChangesApi, microservicesApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { Button } from '@/components/ui/button';
import { Input, Select, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/misc';
import { Dialog, DialogContent, Sheet } from '@/components/ui/overlay';
import { StatusBadge } from '@/components/shared/badges';
import { DonutChart } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { DataTable, Pagination, RowMenu, type Column } from '@/components/shared/DataTable';
import { FormSheet, formDefaults, type FieldDef } from '@/components/shared/FormSheet';
import { PageHeader, StatCard } from '@/components/shared/StatCard';

type FileDraft = { path: string; additions: string | number; deletions: string | number; note: string; changeKind: string };
type Stats = { byService: { name: string; n: number }[]; byEnvironment: { environment: string; n: number }[]; byStatus: { status: string; n: number }[] };

function Diff({ add, del }: { add: number | null; del: number | null }) {
  return (
    <span className="font-mono text-xs whitespace-nowrap">
      <span className="text-emerald-600 dark:text-emerald-400">+{add ?? 0}</span> <span className="text-red-500">-{del ?? 0}</span>
    </span>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function FilesEditor({ form }: { form: UseFormReturn<any> }) {
  const files = (form.watch('files') as FileDraft[]) ?? [];
  const set = (next: FileDraft[]) => form.setValue('files', next, { shouldDirty: true });
  const update = (i: number, patch: Partial<FileDraft>) => set(files.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground/80">Files Changed</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => set([...files, { path: '', additions: '', deletions: '', note: '', changeKind: 'modified' }])}>
          <Plus /> Add file
        </Button>
      </div>
      {files.map((f, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_6.5rem_4.5rem_4.5rem_auto] gap-2">
          <Input placeholder="src/main/java/.../OrderService.java" value={f.path} onChange={(e) => update(i, { path: e.target.value })} className="font-mono text-xs" />
          <Select options={toOptions(FILE_CHANGE_KINDS)} value={f.changeKind} onChange={(e) => update(i, { changeKind: e.target.value })} placeholder="Kind" />
          <Input type="number" placeholder="+" value={f.additions} onChange={(e) => update(i, { additions: e.target.value })} />
          <Input type="number" placeholder="-" value={f.deletions} onChange={(e) => update(i, { deletions: e.target.value })} />
          <Button type="button" variant="ghost" size="icon" onClick={() => set(files.filter((_, idx) => idx !== i))} aria-label="Remove file">
            <X />
          </Button>
        </div>
      ))}
      {!files.length && <p className="text-xs text-muted-foreground">Optional: list the files you touched. Totals are computed automatically.</p>}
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
  const [openedAt] = useState(() => Date.now());
  const fields: FieldDef[] = [
    { name: 'microserviceId', label: 'Microservice', type: 'select', required: true, options: (services?.items ?? []).map((m) => ({ value: m.id, label: m.name })), span: 1 },
    { name: 'environment', label: 'Environment', type: 'radio', options: toOptions(ENVIRONMENTS), span: 1 },
    { name: 'purpose', label: 'Purpose', type: 'textarea', required: true, rows: 2, placeholder: 'e.g. Fix NPE when order has no shipping address' },
    { name: 'ticket', label: 'Ticket', placeholder: 'e.g. JIRA-1234', span: 1 },
    { name: 'changeType', label: 'Type', type: 'select', options: toOptions(CODE_CHANGE_TYPES), span: 1 },
    { name: 'status', label: 'Status', type: 'select', required: true, options: toOptions(CODE_CHANGE_STATUSES), span: 1 },
    { name: 'changedAt', label: 'Changed At', type: 'datetime', required: true, span: 1 },
    { name: 'commitRef', label: 'Commit', placeholder: 'e.g. a1b2c3d', span: 1 },
    { name: 'prNumber', label: 'PR #', placeholder: 'e.g. 482', span: 1 },
    { name: 'deployedAt', label: 'Deployed At', type: 'datetime', span: 1, hidden: (v) => v.status !== 'deployed' },
    { name: 'files', type: 'custom', render: (form) => <FilesEditor form={form} /> },
  ];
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
      purpose: '',
      ticket: '',
      changeType: 'feature',
      status: 'in_progress',
      changedAt: openedAt,
      commitRef: '',
      prNumber: '',
      deployedAt: null,
      files: [],
    },
  );
  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={change ? 'Edit Code Change' : 'Log Code Change'}
      icon={<Code2 />}
      schema={codeChangeSchema}
      fields={fields}
      defaultValues={defaults}
      loading={save.isPending}
      submitLabel={change ? 'Save Changes' : 'Log Change'}
      onSubmit={async (data) => {
        const files = ((data.files as FileDraft[]) ?? []).filter((f) => f.path.trim());
        await save.mutateAsync({ id: change?.id, data: { ...data, files } });
        onOpenChange(false);
      }}
    />
  );
}

function CodeChangeDrawer({ id, onClose, onEdit }: { id: string | null; onClose: () => void; onEdit: (c: CodeChange) => void }) {
  const { data: c } = codeChangesApi.useItem(id);
  const save = codeChangesApi.useSave();
  return (
    <Sheet
      open={Boolean(id)}
      onOpenChange={(o) => !o && onClose()}
      title={c?.purpose ?? 'Code change'}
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
  const { selectedId, select, creating, setCreating } = useUrlDrawer();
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
      header: 'Purpose',
      cell: (c) => (
        <div className="max-w-72">
          <p className="line-clamp-1 font-medium">{c.purpose}</p>
          {c.ticket && <p className="font-mono text-xs text-muted-foreground">{c.ticket}</p>}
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
            <Button variant="gradient" onClick={() => (services?.items.length ? setCreating(true) : setManage(true))}>
              <Plus /> Log Change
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
              options={(services?.items ?? []).map((m) => ({ value: m.id, label: m.name }))}
              placeholder="All services"
              value={microserviceId}
              onChange={(e) => { setMicroserviceId(e.target.value); setPage(1); }}
            />
          </div>
          <div className="w-32">
            <Select options={toOptions(ENVIRONMENTS)} placeholder="All envs" value={environment} onChange={(e) => { setEnvironment(e.target.value); setPage(1); }} />
          </div>
          <div className="w-36">
            <Select options={toOptions(CODE_CHANGE_STATUSES)} placeholder="Any status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} />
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
            setCreating(false);
            setEditing(null);
          }
        }}
      />
      <MicroservicesDialog open={manage} onOpenChange={setManage} />
    </>
  );
}
