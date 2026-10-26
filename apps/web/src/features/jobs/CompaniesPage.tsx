import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Building2, CalendarClock, CheckCircle2, Eye, Filter, Globe, MapPin, Pencil, Plus, Search, Send, StickyNote, Trash2, Trophy, Users, XCircle } from 'lucide-react';
import { companySchema, type Company, type CompanySummary } from '@progressstack/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { applicationsApi, companiesApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Select } from '@/components/ui/form';
import { Card, EmptyState, PillTabs, Progress } from '@/components/ui/misc';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/overlay';
import { CompanyLogo, StatusBadge, colorFor } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { DataTable, Pagination, RowMenu, type Column } from '@/components/shared/DataTable';
import { FormSheet, formDefaults } from '@/components/shared/FormSheet';
import { PageHeader, StatCard } from '@/components/shared/StatCard';
import { ApplicationCharts, ApplicationDrawer, ApplicationFormSheet, LogoPicker, STATUS_OPTIONS, progressBarColor, useApplicationStats, useUpdateStatus } from './shared';
import type { Application } from '@progressstack/shared';

const TABS = [
  { value: '', label: 'All' },
  { value: 'applied', label: 'Applied' },
  { value: 'oa', label: 'OA' },
  { value: 'technical,hr', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'selected', label: 'Selected' },
  { value: 'rejected', label: 'Rejected' },
];

function CompanyEditSheet({ company, onClose }: { company: Company | null; onClose: () => void }) {
  const save = companiesApi.useSave();
  return (
    <FormSheet
      open={Boolean(company)}
      onOpenChange={(o) => !o && onClose()}
      title="Edit Company"
      icon={<Building2 />}
      schema={companySchema}
      loading={save.isPending}
      defaultValues={formDefaults(company, { name: '', logoKey: '', website: '', industry: '', size: '', notes: '' })}
      fields={[
        { name: 'name', label: 'Company Name', required: true },
        {
          name: 'logoKey',
          type: 'custom',
          render: (form) => <LogoPicker value={form.watch('logoKey') as string} onChange={(k) => form.setValue('logoKey', k ?? '')} />,
        },
        { name: 'website', label: 'Website', type: 'url', icon: <Globe />, optional: true },
        { name: 'industry', label: 'Industry', span: 1, optional: true },
        { name: 'size', label: 'Company Size', span: 1, placeholder: 'e.g. 1000-5000', optional: true },
        { name: 'notes', label: 'Notes', type: 'textarea', optional: true, rows: 4 },
      ]}
      onSubmit={async (data) => {
        await save.mutateAsync({ id: company!.id, data });
        onClose();
      }}
    />
  );
}

export function CompaniesPage() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { selectedId, select, creating, setCreating, close } = useUrlDrawer();
  const [tab, setTab] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('applied');
  const [page, setPage] = useState(1);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [drawerAppId, setDrawerAppId] = useState<string | null>(null);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);

  const list = companiesApi.useList({ status: tab, q, sort, page, limit: 10 });
  const { data: stats } = useApplicationStats();
  const { data: interviewStats } = useQuery({
    queryKey: ['stats', 'interviews'],
    queryFn: () => api.get<{ total: number; upcomingNext7Days: number }>('/interviews/stats'),
  });
  const remove = companiesApi.useRemove();
  const updateStatus = useUpdateStatus();
  const rows = (list.data?.items ?? []) as unknown as CompanySummary[];
  const sc = stats?.statusCounts ?? {};

  // A search hit for a company opens its latest application.
  const hitCompany = selectedId ? rows.find((r) => r.id === selectedId) : undefined;
  const { data: hitApps } = applicationsApi.useList({ companyId: selectedId, limit: 1 }, { enabled: Boolean(selectedId) && !hitCompany });
  const openAppId = drawerAppId ?? hitCompany?.latestApplicationId ?? (selectedId ? hitApps?.items[0]?.id : null) ?? null;

  const columns: Column<CompanySummary>[] = [
    {
      key: 'select',
      header: (
        <Checkbox
          checked={rows.length > 0 && rows.every((r) => selectedRows.includes(r.id))}
          onChange={(e) => setSelectedRows(e.target.checked ? rows.map((r) => r.id) : [])}
          aria-label="Select all companies"
        />
      ),
      className: 'w-10 !px-3',
      headerClassName: 'w-10 !px-3',
      cell: (c) => (
        <Checkbox
          checked={selectedRows.includes(c.id)}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setSelectedRows((ids) => (e.target.checked ? [...ids, c.id] : ids.filter((id) => id !== c.id)))}
          aria-label={`Select ${c.name}`}
        />
      ),
    },
    {
      key: 'company',
      header: 'Company',
      cell: (c) => (
        <div className="flex items-center gap-2.5">
          <CompanyLogo name={c.name} logoKey={c.logoKey} size={30} />
          <div>
            <p className="font-medium">{c.name}</p>
            {c.applicationCount > 1 && <p className="text-[11px] text-muted-foreground">{c.applicationCount} applications</p>}
          </div>
        </div>
      ),
    },
    { key: 'role', header: 'Role', cell: (c) => <span className="text-muted-foreground">{c.latestRole ?? '-'}</span> },
    {
      key: 'location',
      header: 'Location',
      cell: (c) => (
        <span className="flex items-center gap-1 text-muted-foreground">
          <MapPin className="size-3.5" /> {c.latestLocation ?? '-'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (c) =>
        c.latestApplicationId ? (
          <DropdownMenu>
            <DropdownMenuTrigger onClick={(e) => e.stopPropagation()} className="rounded-md">
              <StatusBadge value={c.latestStatus} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
              {STATUS_OPTIONS.map((o) => (
                <DropdownMenuItem key={o.value} onSelect={() => updateStatus.mutate({ id: c.latestApplicationId!, status: o.value })}>
                  <span className="size-2.5 rounded-full" style={{ background: colorFor(o.value) }} />
                  {o.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <span className="text-xs text-muted-foreground">No application</span>
        ),
    },
    { key: 'applied', header: 'Applied Date', cell: (c) => <span className="whitespace-nowrap text-muted-foreground">{fmtDate(c.latestAppliedDate)}</span> },
    {
      key: 'next',
      header: 'Next Step / Date',
      cell: (c) =>
        c.nextStep || c.nextStepDate ? (
          <div className="flex items-start gap-1.5 text-xs">
            <CalendarClock className="mt-0.5 size-3.5 text-muted-foreground" />
            <div>
              <p>{c.nextStep ?? 'Follow-up'}</p>
              <p className="text-muted-foreground">{fmtDate(c.nextStepDate)}</p>
            </div>
          </div>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: 'progress',
      header: 'Progress',
      cell: (c) => (
        <div className="w-28">
          <div className="mb-1 text-[11px] text-muted-foreground">{c.progress ?? 0}%</div>
          <Progress value={c.progress ?? 0} barClassName={progressBarColor(c.latestStatus ?? '')} />
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      cell: (c) => (
        <RowMenu
          actions={[
            ...(c.latestApplicationId ? [{ label: 'View Details', icon: <Eye />, onClick: () => setDrawerAppId(c.latestApplicationId) }] : []),
            { label: 'Edit Company', icon: <Pencil />, onClick: () => setEditingCompany(c) },
            ...(c.latestApplicationId
              ? [
                  { label: 'Add Interview', icon: <Users />, onClick: () => navigate(`/interviews?new=1&applicationId=${c.latestApplicationId}`) },
                  { label: 'Add Note', icon: <StickyNote />, onClick: () => navigate(`/notes?new=1&companyId=${c.id}`) },
                ]
              : []),
            {
              label: 'Delete',
              icon: <Trash2 />,
              destructive: true,
              onClick: async () =>
                (await confirm({ message: `Delete ${c.name}? All its applications and interviews will be deleted too.` })) && remove.mutate(c.id),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Companies"
        subtitle="Track all the companies you've applied to and manage your job search pipeline."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
            <Building2 /> Add Company
          </Button>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={<Building2 />} label="Total Companies" value={list.data?.total ?? 0} tone="blue" />
        <StatCard icon={<Send />} label="Total Applications" value={stats?.total ?? 0} sub={`+${stats?.newThisMonth ?? 0} this month`} subTone="up" tone="blue" />
        <StatCard icon={<Users />} label="Interviews" value={interviewStats?.total ?? 0} sub={`${interviewStats?.upcomingNext7Days ?? 0} upcoming`} subTone="primary" tone="violet" />
        <StatCard icon={<Trophy />} label="Offers" value={sc.offer ?? 0} tone="amber" />
        <StatCard icon={<CheckCircle2 />} label="Selected" value={sc.selected ?? 0} tone="green" />
        <StatCard icon={<XCircle />} label="Rejected" value={sc.rejected ?? 0} tone="red" />
      </div>

      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <PillTabs
            value={tab}
            onChange={(v) => {
              setTab(v);
              setPage(1);
            }}
            items={TABS.map((t) => ({ ...t, count: t.value ? t.value.split(',').reduce((s, k) => s + (sc[k] ?? 0), 0) : list.data?.total }))}
          />
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
            <div className="min-w-0 basis-full sm:w-56 sm:basis-auto">
              <Input icon={<Search />} placeholder="Search companies..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-10">
                  <Filter /> Filter
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {TABS.map((item) => (
                  <DropdownMenuItem
                    key={item.value || 'all'}
                    onSelect={() => {
                      setTab(item.value);
                      setPage(1);
                    }}
                  >
                    {item.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Select
              aria-label="Sort companies"
              className="min-w-0 flex-1 sm:w-32 sm:flex-none"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              options={[
                { value: 'applied', label: 'Sort' },
                { value: 'name', label: 'Sort: Name' },
                { value: 'status', label: 'Sort: Status' },
                { value: 'updated', label: 'Sort: Updated' },
              ]}
            />
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          loading={list.isLoading}
          error={list.isError ? list.error : undefined}
          onRetry={() => list.refetch()}
          onRowClick={(c) => c.latestApplicationId && setDrawerAppId(c.latestApplicationId)}
          empty={
            <EmptyState
              icon={<Building2 />}
              title="No companies yet"
              description="Add a company and the role you applied for."
              action={<Button onClick={() => setCreating(true)}><Plus /> Add Company</Button>}
            />
          }
        />
        <Pagination page={page} limit={10} total={list.data?.total ?? 0} onPage={setPage} label="companies" />
      </Card>

      <ApplicationCharts />

      <ApplicationDrawer
        id={openAppId}
        onClose={() => {
          setDrawerAppId(null);
          select(null);
        }}
        onEdit={(a) => setEditingApp(a)}
      />
      <ApplicationFormSheet
        mode="company"
        open={creating || Boolean(editingApp)}
        application={editingApp}
        onOpenChange={(o) => {
          if (!o) {
            setEditingApp(null);
            close();
          }
        }}
      />
      <CompanyEditSheet company={editingCompany} onClose={() => setEditingCompany(null)} />
    </>
  );
}
