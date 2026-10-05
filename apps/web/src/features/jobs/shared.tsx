import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parseISO, subDays } from 'date-fns';
import { toast } from 'sonner';
import {
  Building2,
  Calendar,
  Clock,
  Download,
  ExternalLink,
  FileText,
  IndianRupee,
  Link2,
  MapPin,
  Pencil,
  Plus,
  Radio,
  StickyNote,
  Tag,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  JOB_TYPES,
  PRIORITIES,
  WORK_MODES,
  applicationSchema,
  labelOf,
  type Application,
  type ApplicationEvent,
  type DocumentFile,
  type Note,
} from '@progressstack/shared';
import { api, fileUrl } from '@/lib/api';
import { fmtDate, fmtDateTime, timeAgo, todayStr } from '@/lib/format';
import { useInvalidate } from '@/lib/queries';
import { QueryError } from '@/components/shared/QueryState';
import { applicationsApi, companiesApi, notesApi } from '@/lib/resources';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/misc';
import { Sheet } from '@/components/ui/overlay';
import { CompanyLogo, StatusBadge, TagList, colorFor } from '@/components/shared/badges';
import { BarChart, DonutChart, HBarList } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { FormSheet, formDefaults, type FieldDef } from '@/components/shared/FormSheet';
import { useAuth } from '@/features/auth/AuthProvider';

export const STATUS_OPTIONS = toOptions(APPLICATION_STATUSES);

export function useApplicationStats(days = 30) {
  return useQuery({
    queryKey: ['stats', 'applications', days],
    queryFn: () =>
      api.get<{
        total: number;
        statusCounts: Record<string, number>;
        monthDeltas: Record<string, number>;
        newThisMonth: number;
        timeline: { date: string; status: string; n: number }[];
        topCompanies: { id: string; name: string; logoKey: string | null; n: number }[];
      }>('/applications/stats', { days }),
  });
}

export function useUpdateStatus() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: string; note?: string }) => api.patch<Application>(`/applications/${id}/status`, { status, note }),
    onSuccess: (row) => {
      invalidate('applications', 'companies', 'interviews', 'targets');
      toast.success(`Status updated to ${labelOf(row.status)}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function LogoPicker({ value, onChange }: { value?: string | null; onChange: (key: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file: File) => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('purpose', 'logos');
      const res = await api.upload<{ key: string }>('/uploads', form);
      onChange(res.key);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="flex h-24 flex-1 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-input text-xs text-muted-foreground hover:border-ring"
      >
        {value ? (
          <img src={fileUrl(value)!} alt="Logo" className="h-14 w-14 rounded-lg object-contain" />
        ) : (
          <>
            <Upload className="size-5" />
            <span className="font-medium text-foreground">{busy ? 'Uploading...' : 'Upload Logo'}</span>
            <span>PNG, JPG (Max 2MB)</span>
          </>
        )}
      </button>
      {value && (
        <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
          Remove
        </Button>
      )}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
    </div>
  );
}

const appFormSchema = applicationSchema;

export function ApplicationFormSheet({
  open,
  onOpenChange,
  application,
  mode = 'application',
  presetCompany,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  application?: Application | null;
  mode?: 'application' | 'company';
  presetCompany?: string;
}) {
  const save = applicationsApi.useSave();
  const { preferences } = useAuth();
  const { data: companies } = companiesApi.useList({ limit: 500 });
  const companyNames = (companies?.items ?? []).map((c) => c.name);
  const isCompany = mode === 'company';

  const fields: FieldDef[] = [
    {
      name: 'companyName',
      label: 'Company Name',
      required: true,
      type: 'custom',
      render: (form) => (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-foreground/80">
            Company Name <span className="text-destructive">*</span>
          </label>
          <Input icon={<Building2 />} list="company-names" placeholder="e.g. Google" {...form.register('companyName')} />
          <datalist id="company-names">
            {companyNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          {form.formState.errors.companyName && <p className="text-xs text-destructive">{String(form.formState.errors.companyName.message)}</p>}
        </div>
      ),
    },
    {
      name: 'companyLogoKey',
      type: 'custom',
      render: (form) => (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-foreground/80">
            Logo <span className="font-normal text-muted-foreground">(Optional)</span>
          </label>
          <LogoPicker value={form.watch('companyLogoKey') as string} onChange={(k) => form.setValue('companyLogoKey', k ?? '')} />
        </div>
      ),
    },
    { name: 'role', label: 'Role / Position', required: true, placeholder: 'e.g. Software Engineer', icon: <User /> },
    { name: 'location', label: 'Location', placeholder: 'e.g. Bangalore', icon: <MapPin />, span: 1 },
    { name: 'status', label: 'Application Status', type: 'select', required: true, options: STATUS_OPTIONS, span: 1 },
    { name: 'appliedDate', label: 'Applied Date', type: 'date', span: 1 },
    { name: 'workMode', label: 'Work Mode', type: 'select', options: toOptions(WORK_MODES), span: 1 },
    { name: 'jobType', label: 'Job Type', type: 'select', options: toOptions(JOB_TYPES), span: 1 },
    { name: 'nextStep', label: 'Next Step', placeholder: 'e.g. Technical Round', span: 1, optional: true },
    { name: 'nextStepDate', label: 'Next Step / Follow-up Date', type: 'date', span: 1 },
    { name: 'jobUrl', label: 'Job URL', type: 'url', placeholder: 'https://...', icon: <Link2 />, optional: true },
    { name: 'companyWebsite', label: 'Company Website', type: 'url', placeholder: 'https://...', icon: <Link2 />, optional: true },
    { name: 'expectedCtc', label: 'Expected Salary / CTC', placeholder: 'e.g. 8 - 12 LPA', icon: <IndianRupee />, span: 1, optional: true },
    { name: 'source', label: 'Source', type: 'select', options: toOptions(APPLICATION_SOURCES), span: 1, optional: true },
    { name: 'priority', label: 'Priority', type: 'select', options: toOptions(PRIORITIES), span: 1, optional: true },
    { name: 'tags', label: 'Tags', type: 'tags', optional: true },
    { name: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Add any notes about this company...', optional: true },
  ];

  const appDefaults = preferences?.applicationDefaults ?? {};
  const defaults = formDefaults(application, {
    companyName: presetCompany ?? '',
    companyLogoKey: '',
    companyWebsite: '',
    role: '',
    location: appDefaults.location ?? '',
    status: 'applied',
    appliedDate: todayStr(),
    workMode: appDefaults.workMode ?? '',
    jobType: appDefaults.jobType ?? '',
    nextStep: '',
    nextStepDate: '',
    jobUrl: '',
    expectedCtc: appDefaults.expectedCtc ?? '',
    source: '',
    priority: '',
    tags: [],
    notes: '',
  });

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={application ? 'Edit Application' : isCompany ? 'Add Company' : 'Add Application'}
      description={isCompany ? 'Add a new company to your tracking list.' : 'Track a new job application.'}
      icon={<Building2 />}
      schema={appFormSchema}
      fields={fields}
      defaultValues={defaults}
      submitLabel={application ? 'Save Changes' : isCompany ? 'Add Company' : 'Add Application'}
      loading={save.isPending}
      className={isCompany ? 'sm:max-w-[370px]' : undefined}
      onSubmit={async (data) => {
        const payload = { ...data };
        if (application) delete payload.companyId;
        await save.mutateAsync({ id: application?.id, data: payload });
        onOpenChange(false);
      }}
    />
  );
}

function DetailRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[1.5rem_8rem_1fr] items-center gap-2 py-2 text-sm">
      <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>
      <span className="text-muted-foreground">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function DocumentsPanel({ applicationId, interviewId }: { applicationId?: string; interviewId?: string }) {
  const qc = useQueryClient();
  const confirm = useConfirm();
  const input = useRef<HTMLInputElement>(null);
  const key = ['documents', applicationId ?? '', interviewId ?? ''];
  const { data } = useQuery({ queryKey: key, queryFn: () => api.get<{ items: DocumentFile[] }>('/documents', { applicationId, interviewId }) });
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      if (applicationId) form.append('applicationId', applicationId);
      if (interviewId) form.append('interviewId', interviewId);
      return api.upload('/documents', form);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      toast.success('Document uploaded');
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del(`/documents/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
  return (
    <div className="space-y-3">
      <Button variant="outline" className="w-full" onClick={() => input.current?.click()} loading={upload.isPending}>
        <Upload /> Upload resume, cover letter or offer (PDF, DOCX, image)
      </Button>
      <input ref={input} type="file" hidden onChange={(e) => e.target.files?.[0] && upload.mutate(e.target.files[0])} />
      {!data?.items.length && <EmptyState icon={<FileText />} title="No documents yet" />}
      {data?.items.map((d) => (
        <div key={d.id} className="flex items-center gap-3 rounded-xl border p-3">
          <FileText className="size-5 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{d.fileName}</p>
            <p className="text-xs text-muted-foreground">
              {d.size ? `${Math.max(1, Math.round(d.size / 1024))} KB · ` : ''}
              {timeAgo(d.createdAt)}
            </p>
          </div>
          <a href={`${fileUrl(d.r2Key)}?download=1`} className="rounded-lg p-1.5 hover:bg-muted" aria-label="Download">
            <Download className="size-4" />
          </a>
          <button
            className="rounded-lg p-1.5 text-destructive hover:bg-destructive/10"
            aria-label="Delete document"
            onClick={async () => (await confirm({ message: `Delete ${d.fileName}?` })) && remove.mutate(d.id)}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function LinkedNotes({ applicationId, companyId }: { applicationId: string; companyId: string }) {
  const { data } = notesApi.useList({ applicationId, limit: 50 });
  const save = notesApi.useSave({ silent: true });
  const [text, setText] = useState('');
  return (
    <div className="space-y-3">
      <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a quick note about this application..." />
      <Button
        size="sm"
        disabled={!text.trim()}
        loading={save.isPending}
        onClick={async () => {
          await save.mutateAsync({
            data: { title: text.trim().slice(0, 60), content: text.trim(), category: 'company', applicationId, companyId },
          });
          setText('');
        }}
      >
        <Plus /> Add Note
      </Button>
      {data?.items.map((n: Note) => (
        <div key={n.id} className="rounded-xl border p-3">
          <p className="text-sm font-medium">{n.title}</p>
          {n.content !== n.title && !n.content.startsWith('{') && <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{n.content}</p>}
          <p className="mt-1 text-xs text-muted-foreground">{fmtDateTime(n.updatedAt)}</p>
        </div>
      ))}
    </div>
  );
}

export function ApplicationDrawer({ id, onClose, onEdit }: { id: string | null; onClose: () => void; onEdit: (a: Application) => void }) {
  const { data: app, isError, isLoading, error, refetch } = applicationsApi.useItem(id);
  const updateStatus = useUpdateStatus();
  const save = applicationsApi.useSave({ silent: true });
  const { data: timeline } = useQuery({
    queryKey: ['applications', 'timeline', id],
    queryFn: () => api.get<{ items: ApplicationEvent[] }>(`/applications/${id}/timeline`),
    enabled: Boolean(id) && Boolean(app),
  });
  const [notesDraft, setNotesDraft] = useState<string | null>(null);

  return (
    <Sheet
      open={Boolean(id)}
      onOpenChange={(o) => !o && onClose()}
      title={app ? `${app.companyName} - ${app.role}` : isError ? 'Not found' : 'Application'}
      className="sm:max-w-[380px]"
      header={
        app && (
          <div className="flex items-start gap-3 pr-8">
            <CompanyLogo name={app.companyName} logoKey={app.companyLogoKey} size={48} />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold">{app.companyName}</p>
              <p className="text-sm text-muted-foreground">{app.role}</p>
            </div>
            <StatusBadge value={app.status} />
            <button onClick={onClose} className="absolute top-5 right-5 rounded-lg p-1 text-muted-foreground hover:bg-muted" aria-label="Close">
              <X className="size-5" />
            </button>
          </div>
        )
      }
      footer={
        app && (
          <>
            <Button variant="outline" onClick={() => onEdit(app)}>
              <Pencil /> Edit
            </Button>
            <Select
              className="w-44 border-primary bg-primary text-primary-foreground"
              value={app.status}
              options={STATUS_OPTIONS}
              onChange={(e) => updateStatus.mutate({ id: app.id, status: e.target.value })}
            />
          </>
        )
      }
    >
      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} title="Application not found" />
      ) : !app || isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <Tabs defaultValue="overview">
          <TabsList className="mb-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">
            <div className="divide-y">
              <DetailRow icon={<Building2 />} label="Company">
                {app.companyName}
              </DetailRow>
              <DetailRow icon={<User />} label="Role">
                {app.role}
              </DetailRow>
              <DetailRow icon={<MapPin />} label="Location">
                {app.location ?? '-'}
                {app.workMode && ` (${labelOf(app.workMode)})`}
              </DetailRow>
              <DetailRow icon={<Calendar />} label="Applied Date">
                {fmtDate(app.appliedDate)}
              </DetailRow>
              <DetailRow icon={<Radio />} label="Application Status">
                <Select value={app.status} options={STATUS_OPTIONS} onChange={(e) => updateStatus.mutate({ id: app.id, status: e.target.value })} />
              </DetailRow>
              <DetailRow icon={<Clock />} label="Next Step Date">
                <Input type="date" defaultValue={app.nextStepDate ?? ''} onBlur={(e) => e.target.value !== (app.nextStepDate ?? '') && save.mutate({ id: app.id, data: { nextStepDate: e.target.value } })} />
              </DetailRow>
              <DetailRow icon={<Link2 />} label="Job URL">
                {app.jobUrl ? (
                  <a href={app.jobUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 truncate text-primary">
                    <span className="truncate">{app.jobUrl}</span> <ExternalLink className="size-3.5 shrink-0" />
                  </a>
                ) : (
                  '-'
                )}
              </DetailRow>
              <DetailRow icon={<IndianRupee />} label="Expected Salary">
                {app.expectedCtc ?? '-'}
              </DetailRow>
              <DetailRow icon={<Radio />} label="Source">
                {labelOf(app.source) || '-'}
              </DetailRow>
              <DetailRow icon={<Tag />} label="Tags">
                <TagList tags={app.tags} max={6} />
              </DetailRow>
              <DetailRow icon={<StickyNote />} label="Notes">
                <Textarea
                  value={notesDraft ?? app.notes ?? ''}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  onBlur={() => {
                    if (notesDraft !== null && notesDraft !== (app.notes ?? '')) save.mutate({ id: app.id, data: { notes: notesDraft } });
                    setNotesDraft(null);
                  }}
                  placeholder="Add notes..."
                />
              </DetailRow>
            </div>
          </TabsContent>
          <TabsContent value="timeline">
            <ol className="relative ml-2 space-y-5 border-l pl-6">
              {(timeline?.items ?? []).map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute top-1 -left-[31px] flex size-4 items-center justify-center rounded-full ring-4 ring-card" style={{ background: colorFor(e.toStatus ?? '') }} />
                  <p className="text-sm font-medium">{e.fromStatus ? `Moved to ${labelOf(e.toStatus)}` : `Created as ${labelOf(e.toStatus)}`}</p>
                  {e.note && <p className="text-sm text-muted-foreground">{e.note}</p>}
                  <p className="text-xs text-muted-foreground">{fmtDateTime(e.occurredAt)}</p>
                </li>
              ))}
            </ol>
          </TabsContent>
          <TabsContent value="notes">
            <LinkedNotes applicationId={app.id} companyId={app.companyId} />
          </TabsContent>
          <TabsContent value="documents">
            <DocumentsPanel applicationId={app.id} />
          </TabsContent>
        </Tabs>
      )}
    </Sheet>
  );
}

export function ApplicationCharts() {
  const [days, setDays] = useState(30);
  const { data } = useApplicationStats(days);
  const statusSlices = APPLICATION_STATUSES.filter((s) => s !== 'wishlist' || (data?.statusCounts[s] ?? 0) > 0).map((s) => ({
    key: s,
    value: data?.statusCounts[s] ?? 0,
  }));
  const series = ['applied', 'oa', 'technical', 'offer', 'selected', 'rejected'];
  const byDate = new Map<string, Record<string, number | string>>();
  for (let i = days - 1; i >= 0; i--) {
    const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
    byDate.set(d, { date: d });
  }
  for (const row of data?.timeline ?? []) {
    const bucket = byDate.get(row.date);
    if (bucket) bucket[row.status] = row.n;
  }
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_1fr_1.4fr]">
      <Card>
        <CardHeader title="Application Status" />
        <div className="px-5 pb-5">
          <DonutChart data={statusSlices} centerValue={data?.total ?? 0} centerLabel="Total" size={150} />
        </div>
      </Card>
      <Card>
        <CardHeader title={<>Top Companies <span className="text-xs font-normal text-muted-foreground">(By Applications)</span></>} />
        <div className="px-5 pb-5">
          {data?.topCompanies.length ? (
            <HBarList
              items={data.topCompanies.map((c) => ({
                key: c.id,
                label: (
                  <span className="flex items-center gap-2">
                    <CompanyLogo name={c.name} logoKey={c.logoKey} size={20} /> {c.name}
                  </span>
                ),
                value: c.n,
                color: '#3b82f6',
              }))}
            />
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">No applications yet</p>
          )}
        </div>
      </Card>
      <Card>
        <CardHeader
          title="Applications Over Time"
          action={
            <Select
              className="h-8 w-36 text-xs"
              value={String(days)}
              onChange={(e) => setDays(Number(e.target.value))}
              options={[
                { value: '7', label: 'Last 7 Days' },
                { value: '30', label: 'Last 30 Days' },
                { value: '90', label: 'Last 90 Days' },
              ]}
            />
          }
        />
        <div className="px-3 pb-4">
          <BarChart
            data={[...byDate.values()]}
            xKey="date"
            series={series.map((key) => ({ key }))}
            stacked
            legend
            height={200}
            formatX={(d) => format(parseISO(d), 'MMM d')}
          />
        </div>
      </Card>
    </div>
  );
}

export const progressBarColor = (status: string) =>
  cn(
    status === 'selected' && 'bg-emerald-500',
    status === 'rejected' && 'bg-red-400',
    ['offer'].includes(status) && 'bg-amber-500',
    !['selected', 'rejected', 'offer'].includes(status) && 'bg-blue-500',
  );
