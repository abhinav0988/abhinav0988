import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Briefcase, CalendarClock, CheckCircle2, ClipboardList, Eye, MapPin, Pencil, Plus, Search, Send, Trash2, Trophy, Users, XCircle } from 'lucide-react';
import { APPLICATION_SOURCES, WORK_MODES, labelOf, type Application } from '@progressstack/shared';
import { fmtDate } from '@/lib/format';
import { applicationsApi } from '@/lib/resources';
import { useDebounced } from '@/lib/useDebounced';
import { useUrlDrawer } from '@/lib/useUrlState';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Select, toOptions } from '@/components/ui/form';
import { Card, EmptyState, PillTabs, Progress } from '@/components/ui/misc';
import { CompanyLogo, StatusBadge } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { DataTable, Pagination, RowMenu, type Column } from '@/components/shared/DataTable';
import { PageHeader, StatCard } from '@/components/shared/StatCard';
import { ApplicationCharts, ApplicationDrawer, ApplicationFormSheet, progressBarColor, useApplicationStats } from './shared';

const TABS = [
  { value: '', label: 'All' },
  { value: 'applied', label: 'Applied' },
  { value: 'oa', label: 'OA' },
  { value: 'technical,hr', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'selected', label: 'Selected' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

export function ApplicationsPage() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { selectedId, select, creating, setCreating, close } = useUrlDrawer();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(() => searchParams.get('status') ?? '');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q);
  const [workMode, setWorkMode] = useState('');
  const [source, setSource] = useState('');
  const [sort, setSort] = useState('applied');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Application | null>(null);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);

  const { data, isLoading, isError, error, refetch } = applicationsApi.useList({ status: tab, q: debouncedQ, workMode, source, sort, page, limit: 10 });
  const { data: stats } = useApplicationStats();
  const remove = applicationsApi.useRemove();
  const sc = stats?.statusCounts ?? {};
  const md = stats?.monthDeltas ?? {};
  const countFor = (v: string) => (v ? v.split(',').reduce((s, k) => s + (sc[k] ?? 0), 0) : (stats?.total ?? 0));

  const columns: Column<Application>[] = [
    {
      key: 'select',
      header: (
        <Checkbox
          checked={(data?.items.length ?? 0) > 0 && data!.items.every((a) => selectedRows.includes(a.id))}
          onChange={(e) => setSelectedRows(e.target.checked ? (data?.items ?? []).map((a) => a.id) : [])}
          aria-label="Select all applications"
        />
      ),
      className: 'w-10 !px-3',
      headerClassName: 'w-10 !px-3',
      cell: (a) => (
        <Checkbox
          checked={selectedRows.includes(a.id)}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setSelectedRows((ids) => (e.target.checked ? [...ids, a.id] : ids.filter((id) => id !== a.id)))}
          aria-label={`Select ${a.companyName}`}
        />
      ),
    },
    {
      key: 'company',
      header: 'Company',
      cell: (a) => (
        <div className="flex items-center gap-2.5">
          <CompanyLogo name={a.companyName} logoKey={a.companyLogoKey} size={30} />
          <span className="font-medium">{a.companyName}</span>
        </div>
      ),
    },
    { key: 'role', header: 'Role', cell: (a) => <span className="text-muted-foreground">{a.role}</span> },
    {
      key: 'location',
      header: 'Location',
      cell: (a) => (
        <span className="flex items-center gap-1 text-muted-foreground">
          <MapPin className="size-3.5" /> {a.location || labelOf(a.workMode) || '-'}
        </span>
      ),
    },
    { key: 'status', header: 'Status', cell: (a) => <StatusBadge value={a.status} /> },
    { key: 'applied', header: 'Applied Date', cell: (a) => <span className="whitespace-nowrap text-muted-foreground">{fmtDate(a.appliedDate)}</span> },
    {
      key: 'next',
      header: 'Next Step / Date',
      cell: (a) =>
        a.nextStep || a.nextStepDate ? (
          <div className="flex items-start gap-1.5 text-xs">
            <CalendarClock className="mt-0.5 size-3.5 text-muted-foreground" />
            <div>
              <p>{a.nextStep ?? 'Follow-up'}</p>
              <p className="text-muted-foreground">{fmtDate(a.nextStepDate)}</p>
            </div>
          </div>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: 'progress',
      header: 'Progress',
      cell: (a) => (
        <div className="w-28">
          <div className="mb-1 text-[11px] text-muted-foreground">{a.progress ?? 0}%</div>
          <Progress value={a.progress ?? 0} barClassName={progressBarColor(a.status)} />
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      cell: (a) => (
        <RowMenu
          actions={[
            { label: 'View Details', icon: <Eye />, onClick: () => select(a.id) },
            { label: 'Edit', icon: <Pencil />, onClick: () => setEditing(a) },
            { label: 'Add Interview', icon: <Users />, onClick: () => navigate(`/interviews?new=1&applicationId=${a.id}`) },
            { label: 'Prepare for role', icon: <ClipboardList />, onClick: () => navigate(`/career-intelligence?application=${encodeURIComponent(a.id)}`) },
            {
              label: 'Delete',
              icon: <Trash2 />,
              destructive: true,
              onClick: async () => (await confirm({ message: `Delete the ${a.role} application at ${a.companyName}?` })) && remove.mutate(a.id),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Applications"
        subtitle="Track and manage all your job applications in one place."
        actions={<><Button variant="outline" onClick={() => navigate("/career-intelligence")}>Career Intelligence</Button><Button variant="gradient" onClick={() => setCreating(true)}><Plus /> Add Application</Button></>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <StatCard icon={<Send />} label="Total" value={stats?.total ?? 0} tone="blue" />
        <StatCard icon={<Briefcase />} label="Applied" value={sc.applied ?? 0} sub={`+${stats?.newThisMonth ?? 0} this month`} subTone="up" tone="blue" />
        <StatCard icon={<ClipboardList />} label="OA / Assessment" value={sc.oa ?? 0} tone="violet" />
        <StatCard icon={<Users />} label="Interviews" value={(sc.technical ?? 0) + (sc.hr ?? 0)} sub={`+${(md.technical ?? 0) + (md.hr ?? 0)} this month`} subTone="up" tone="amber" />
        <StatCard icon={<Trophy />} label="Offers" value={sc.offer ?? 0} tone="green" />
        <StatCard icon={<CheckCircle2 />} label="Selected" value={sc.selected ?? 0} tone="green" />
        <StatCard icon={<XCircle />} label="Rejected" value={sc.rejected ?? 0} sub={`+${md.rejected ?? 0} this month`} subTone="down" tone="red" />
      </div>

      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <PillTabs
            value={tab}
            onChange={(v) => {
              setTab(v);
              setPage(1);
            }}
            items={TABS.map((t) => ({ ...t, count: countFor(t.value) }))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 px-4 py-3">
          <div className="w-full sm:w-64">
            <Input icon={<Search />} placeholder="Search applications..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <Select aria-label="Filter by work mode" className="w-36" value={workMode} onChange={(e) => setWorkMode(e.target.value)} options={toOptions(WORK_MODES)} placeholder="Work mode" />
          <Select aria-label="Filter by source" className="w-36" value={source} onChange={(e) => setSource(e.target.value)} options={toOptions(APPLICATION_SOURCES)} placeholder="Source" />
          <Select
            aria-label="Sort applications"
            className="w-40"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            options={[
              { value: 'applied', label: 'Sort: Applied Date' },
              { value: 'nextStep', label: 'Sort: Next Step' },
              { value: 'role', label: 'Sort: Role' },
              { value: 'updated', label: 'Sort: Last Updated' },
            ]}
          />
        </div>
        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          error={isError ? error : undefined}
          onRetry={() => refetch()}
          onRowClick={(a) => select(a.id)}
          selectedId={selectedId}
          empty={
            <EmptyState
              icon={<Briefcase />}
              title="No applications yet"
              description="Add your first application to start tracking your pipeline."
              action={<Button onClick={() => setCreating(true)}><Plus /> Add Application</Button>}
            />
          }
        />
        <Pagination page={page} limit={10} total={data?.total ?? 0} onPage={setPage} label="applications" />
      </Card>

      <ApplicationCharts />

      <ApplicationDrawer id={selectedId} onClose={() => select(null)} onEdit={(a) => setEditing(a)} />
      <ApplicationFormSheet open={creating || Boolean(editing)} application={editing} onOpenChange={(o) => { if (!o) { setEditing(null); close(); } }} />
    </>
  );
}
