import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpDown, Briefcase, CalendarDays, CheckCircle2, Clock, ExternalLink, Filter, Link2, MapPin, Pencil, Plus, Search, Trash2, Trophy, User, Users, Video, XCircle } from 'lucide-react';
import { INTERVIEW_MODES, INTERVIEW_ROUNDS, INTERVIEW_STATUSES, interviewSchema, labelOf, type Interview } from '@progressstack/shared';
import { api } from '@/lib/api';
import { fmtDateTime, fmtMinutes } from '@/lib/format';
import { applicationsApi, interviewsApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Textarea, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, PillTabs, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/misc';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Sheet } from '@/components/ui/overlay';
import { Badge, CompanyLogo, StatusBadge, TagList } from '@/components/shared/badges';
import { DonutChart } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { DataTable, Pagination, RowMenu, type Column } from '@/components/shared/DataTable';
import { FormSheet, formDefaults, type FieldDef } from '@/components/shared/FormSheet';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader, StatCard } from '@/components/shared/StatCard';
import { DocumentsPanel } from './shared';

const TABS = [
  { value: '', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'selected', label: 'Selected' },
  { value: 'rejected', label: 'Rejected' },
];

function ModeBadge({ mode }: { mode: string }) {
  return (
    <Badge tone={mode === 'online' ? 'blue' : 'orange'}>
      {mode === 'online' ? <Video className="size-3" /> : <MapPin className="size-3" />}
      {labelOf(mode)}
    </Badge>
  );
}

function useInterviewStats() {
  return useQuery({
    queryKey: ['stats', 'interviews'],
    queryFn: () => api.get<{ total: number; statusCounts: Record<string, number>; upcomingNext7Days: number }>('/interviews/stats'),
  });
}

export function InterviewFormSheet({ open, onOpenChange, interview, presetApplicationId }: { open: boolean; onOpenChange: (o: boolean) => void; interview?: Interview | null; presetApplicationId?: string | null }) {
  const save = interviewsApi.useSave();
  const { data: apps } = applicationsApi.useList({ limit: 500, sort: 'updated' });
  const appOptions = (apps?.items ?? []).map((a) => ({ value: a.id, label: `${a.companyName} - ${a.role}` }));
  const [tomorrow] = useState(() => Date.now() + 86_400_000);

  const fields: FieldDef[] = [
    { name: 'applicationId', label: 'Application', type: 'select', options: appOptions, placeholder: 'New company / role...' },
    { name: 'companyName', label: 'Company', span: 1, required: true, placeholder: 'e.g. Google', hidden: (v) => Boolean(v.applicationId) },
    { name: 'role', label: 'Role', span: 1, required: true, placeholder: 'e.g. SDE Intern', hidden: (v) => Boolean(v.applicationId) },
    { name: 'round', label: 'Round', type: 'select', required: true, options: toOptions(INTERVIEW_ROUNDS), span: 1 },
    { name: 'status', label: 'Status', type: 'select', required: true, options: toOptions(INTERVIEW_STATUSES), span: 1 },
    { name: 'mode', label: 'Interview Type', type: 'radio', options: toOptions(INTERVIEW_MODES), span: 1 },
    {
      name: 'durationMin',
      label: 'Duration',
      type: 'select',
      span: 1,
      options: [30, 45, 60, 90, 120, 180].map((m) => ({ value: String(m), label: fmtMinutes(m) })),
    },
    { name: 'scheduledAt', label: 'Date & Time', type: 'datetime', required: true, span: 1 },
    { name: 'interviewer', label: 'Interviewer', placeholder: 'e.g. John Doe', span: 1, optional: true },
    { name: 'meetingLink', label: 'Meeting Link', type: 'url', placeholder: 'https://meet.google.com/...', icon: <Link2 />, optional: true },
    { name: 'prepTopics', label: 'Preparation Topics', placeholder: 'e.g. DSA, System Design, SQL', optional: true },
    { name: 'tags', label: 'Tags', type: 'tags', optional: true },
    { name: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Add any notes for this interview...', optional: true },
  ];

  const defaults = formDefaults(interview ? { ...interview, durationMin: interview.durationMin ? String(interview.durationMin) : '' } : null, {
    applicationId: presetApplicationId ?? '',
    companyName: '',
    role: '',
    round: 'technical',
    status: 'upcoming',
    mode: 'online',
    durationMin: '60',
    scheduledAt: tomorrow,
    interviewer: '',
    meetingLink: '',
    prepTopics: '',
    tags: [],
    notes: '',
  });

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={interview ? 'Edit Interview' : 'Add Interview'}
      icon={<Users />}
      schema={interviewSchema}
      fields={fields}
      defaultValues={defaults}
      loading={save.isPending}
      submitLabel={interview ? 'Save Changes' : 'Add Interview'}
      onSubmit={async (data) => {
        const payload = { ...data };
        if (payload.applicationId) {
          delete payload.companyName;
          delete payload.role;
        }
        await save.mutateAsync({ id: interview?.id, data: payload });
        onOpenChange(false);
      }}
    />
  );
}

function InterviewDrawer({ id, onClose, onEdit }: { id: string | null; onClose: () => void; onEdit: (i: Interview) => void }) {
  const { data: it, isError, error, refetch } = interviewsApi.useItem(id);
  const save = interviewsApi.useSave();
  const [prep, setPrep] = useState<string | null>(null);
  const [notes, setNotes] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const row = (icon: React.ReactNode, label: string, value: React.ReactNode) => (
    <div className="grid grid-cols-[1.5rem_7rem_1fr] items-center gap-2 py-2 text-sm">
      <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>
      <span className="text-muted-foreground">{label}</span>
      <div className="min-w-0">{value}</div>
    </div>
  );

  const saveText = (field: string, value: string | null, original: string | null, reset: (v: null) => void) => {
    if (it && value !== null && value !== (original ?? '')) save.mutate({ id: it.id, data: { [field]: value } });
    reset(null);
  };

  return (
    <Sheet
      open={Boolean(id)}
      onOpenChange={(o) => !o && onClose()}
      title={it ? `${it.companyName} interview` : isError ? 'Not found' : 'Interview'}
      className="sm:max-w-[380px]"
      header={
        it && (
          <div className="flex items-start gap-3 pr-8">
            <CompanyLogo name={it.companyName} logoKey={it.companyLogoKey} size={44} />
            <div className="flex-1">
              <p className="text-lg font-semibold">{it.companyName}</p>
              <p className="text-sm text-muted-foreground">{it.role}</p>
            </div>
            <StatusBadge value={it.status} />
          </div>
        )
      }
      footer={
        it && (
          <>
            <Button variant="outline" onClick={() => onEdit(it)}>
              <Pencil /> Edit
            </Button>
            {it.status === 'upcoming' && (
              <Button variant="gradient" onClick={() => save.mutate({ id: it.id, data: { status: 'completed' } })}>
                <CheckCircle2 /> Mark as Completed
              </Button>
            )}
          </>
        )
      }
    >
      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} title="Interview not found" />
      ) : it ? (
        <Tabs defaultValue="details">
          <TabsList className="mb-4">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="prep">Preparation</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="divide-y">
            {row(<Briefcase />, 'Company', it.companyName)}
            {row(<User />, 'Role', it.role)}
            {row(<MapPin />, 'Round', labelOf(it.round))}
            {row(<Video />, 'Interview Type', <ModeBadge mode={it.mode} />)}
            {row(<CalendarDays />, 'Date & Time', fmtDateTime(it.scheduledAt))}
            {row(<Clock />, 'Duration', it.durationMin ? fmtMinutes(it.durationMin) : '-')}
            {row(<User />, 'Interviewer', it.interviewer ?? 'Not Assigned')}
            {row(
              <Link2 />,
              'Meeting Link',
              it.meetingLink ? (
                <a href={it.meetingLink} target="_blank" rel="noreferrer" className="flex items-center gap-1 truncate text-primary">
                  <span className="truncate">{it.meetingLink}</span> <ExternalLink className="size-3.5 shrink-0" />
                </a>
              ) : (
                '-'
              ),
            )}
            {row(<Trophy />, 'Tags', <TagList tags={it.tags} max={6} />)}
          </TabsContent>
          <TabsContent value="prep" className="space-y-3">
            {it.prepTopics && (
              <div className="flex flex-wrap gap-1.5">
                {it.prepTopics.split(',').map((t) => (
                  <Badge key={t} tone="violet">
                    {t.trim()}
                  </Badge>
                ))}
              </div>
            )}
            <Textarea
              rows={10}
              value={prep ?? it.preparation ?? ''}
              onChange={(e) => setPrep(e.target.value)}
              onBlur={() => saveText('preparation', prep, it.preparation, setPrep)}
              placeholder="Preparation plan, questions to practice, company research..."
            />
          </TabsContent>
          <TabsContent value="notes" className="space-y-3">
            <label className="text-xs font-medium">Notes</label>
            <Textarea rows={5} value={notes ?? it.notes ?? ''} onChange={(e) => setNotes(e.target.value)} onBlur={() => saveText('notes', notes, it.notes, setNotes)} />
            <label className="text-xs font-medium">Feedback / reflection (questions asked, what went well)</label>
            <Textarea rows={5} value={feedback ?? it.feedback ?? ''} onChange={(e) => setFeedback(e.target.value)} onBlur={() => saveText('feedback', feedback, it.feedback, setFeedback)} />
          </TabsContent>
          <TabsContent value="documents">
            <DocumentsPanel interviewId={it.id} />
          </TabsContent>
        </Tabs>
      ) : (
        <p className="text-sm text-muted-foreground">Loading...</p>
      )}
    </Sheet>
  );
}

export function InterviewsPage() {
  const confirm = useConfirm();
  const [params] = useSearchParams();
  const { selectedId, select, creating, setCreating, close } = useUrlDrawer();
  const [tab, setTab] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('scheduled');
  const [editing, setEditing] = useState<Interview | null>(null);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const { data, isLoading, isError, error, refetch } = interviewsApi.useList({ status: tab, q, page, limit: 10, sort });
  const [upcomingFrom] = useState(() => Date.now() - 3_600_000);
  const { data: upcoming } = interviewsApi.useList({ status: 'upcoming', from: upcomingFrom, sort: 'scheduled', dir: 'asc', limit: 4 });
  const { data: stats } = useInterviewStats();
  const remove = interviewsApi.useRemove();
  const statusSave = interviewsApi.useSave();
  const markCompleted = (id: string) => statusSave.mutate({ id, data: { status: 'completed' } });
  const sc = stats?.statusCounts ?? {};
  const done = (sc.completed ?? 0) + (sc.selected ?? 0) + (sc.rejected ?? 0);
  const successRate = done ? Math.round((((sc.completed ?? 0) + (sc.selected ?? 0)) / done) * 100) : 0;

  const columns: Column<Interview>[] = [
    {
      key: 'select',
      header: (
        <Checkbox
          checked={(data?.items.length ?? 0) > 0 && data!.items.every((i) => selectedRows.includes(i.id))}
          onChange={(e) => setSelectedRows(e.target.checked ? (data?.items ?? []).map((i) => i.id) : [])}
          aria-label="Select all interviews"
        />
      ),
      className: 'w-10 !px-3',
      headerClassName: 'w-10 !px-3',
      cell: (i) => (
        <Checkbox
          checked={selectedRows.includes(i.id)}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setSelectedRows((ids) => (e.target.checked ? [...ids, i.id] : ids.filter((id) => id !== i.id)))}
          aria-label={`Select ${i.companyName}`}
        />
      ),
    },
    {
      key: 'company',
      header: 'Company',
      cell: (i) => (
        <div className="flex items-center gap-2.5">
          <CompanyLogo name={i.companyName} logoKey={i.companyLogoKey} size={28} />
          <span className="font-medium">{i.companyName}</span>
        </div>
      ),
    },
    { key: 'role', header: 'Role', cell: (i) => <span className="text-muted-foreground">{i.role}</span> },
    { key: 'round', header: 'Round', cell: (i) => labelOf(i.round) },
    { key: 'mode', header: 'Interview Type', cell: (i) => <ModeBadge mode={i.mode} /> },
    { key: 'date', header: 'Date & Time', cell: (i) => <span className="text-xs whitespace-nowrap">{fmtDateTime(i.scheduledAt)}</span> },
    { key: 'status', header: 'Status', cell: (i) => <StatusBadge value={i.status} /> },
    { key: 'notes', header: 'Notes', cell: (i) => <span className="line-clamp-1 max-w-48 text-xs text-muted-foreground">{i.notes ?? '-'}</span> },
    {
      key: 'actions',
      header: 'Actions',
      cell: (i) => (
        <RowMenu
          actions={[
            { label: 'Edit', icon: <Pencil />, onClick: () => setEditing(i) },
            { label: 'Mark as Completed', icon: <CheckCircle2 />, onClick: () => markCompleted(i.id) },
            { label: 'Delete', icon: <Trash2 />, destructive: true, onClick: async () => (await confirm({ message: 'Delete this interview?' })) && remove.mutate(i.id) },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Interviews"
        subtitle="Manage your interviews, prepare better and track your progress."
        actions={<><Link className="text-sm font-medium text-primary" to="/career-intelligence">Career Intelligence →</Link><Button variant="gradient" onClick={() => setCreating(true)}><Plus /> Add Interview</Button></>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard icon={<Briefcase />} label="Total Interviews" value={stats?.total ?? 0} tone="violet" />
        <StatCard icon={<CalendarDays />} label="Upcoming" value={sc.upcoming ?? 0} sub={`${stats?.upcomingNext7Days ?? 0} in next 7 days`} tone="violet" />
        <StatCard icon={<CheckCircle2 />} label="Completed" value={sc.completed ?? 0} sub={`${successRate}% success rate`} tone="green" />
        <StatCard icon={<Trophy />} label="Selected" value={sc.selected ?? 0} tone="green" />
        <StatCard icon={<XCircle />} label="Rejected" value={sc.rejected ?? 0} tone="red" />
      </div>

      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <PillTabs value={tab} onChange={(v) => { setTab(v); setPage(1); }} items={TABS.map((t) => ({ ...t, count: t.value ? (sc[t.value] ?? 0) : stats?.total }))} />
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
          <div className="min-w-0 basis-full sm:w-60 sm:basis-auto">
            <Input icon={<Search />} placeholder="Search interviews..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-10"><Filter /> Filter</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {TABS.map((item) => <DropdownMenuItem key={item.value || 'all'} onSelect={() => { setTab(item.value); setPage(1); }}>{item.label}</DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-10"><ArrowUpDown /> Sort</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setSort('scheduled')}>Date &amp; time</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setSort('round')}>Interview round</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setSort('status')}>Status</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          error={isError ? error : undefined}
          onRetry={() => refetch()}
          onRowClick={(i) => select(i.id)}
          selectedId={selectedId}
          empty={<EmptyState icon={<Users />} title="No interviews" description="Schedule interviews to prepare and track outcomes." />}
        />
        <Pagination page={page} limit={10} total={data?.total ?? 0} onPage={setPage} label="interviews" />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Interview Status" />
          <div className="px-5 pb-5">
            <DonutChart
              data={['upcoming', 'completed', 'selected', 'rejected'].map((k) => ({ key: k, value: sc[k] ?? 0 }))}
              centerValue={stats?.total ?? 0}
              centerLabel="Total"
              size={150}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Upcoming Interviews" />
          <div className="space-y-1 px-3 pb-4">
            {!upcoming?.items.length && <p className="px-2 py-6 text-center text-sm text-muted-foreground">No upcoming interviews</p>}
            {upcoming?.items.map((i) => (
              <button key={i.id} onClick={() => select(i.id)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-muted">
                <CompanyLogo name={i.companyName} logoKey={i.companyLogoKey} size={32} />
                <div className="flex-1">
                  <p className="text-sm font-medium">{i.companyName}</p>
                  <p className="text-xs text-muted-foreground">
                    {labelOf(i.round)} · {fmtDateTime(i.scheduledAt)}
                  </p>
                </div>
                <ModeBadge mode={i.mode} />
              </button>
            ))}
          </div>
        </Card>
      </div>

      <InterviewDrawer id={selectedId} onClose={() => select(null)} onEdit={setEditing} />
      <InterviewFormSheet
        open={creating || Boolean(editing)}
        interview={editing}
        presetApplicationId={params.get('applicationId')}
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
