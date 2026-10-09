import { useState } from 'react';
import { z } from 'zod';
import { BarChart3, ExternalLink, FileSearch, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  BENCHMARK_CONFIDENCE,
  COMPANY_TYPES,
  daysBetween,
  fmtLpa,
  locationMatches,
  MARKET_ROLE_LABELS,
  MARKET_ROLES,
  marketRolesOf,
  SALARY_SOURCES,
  SALARY_TYPES,
  salaryLabel,
  type MarketRole,
} from '@progressstack/shared';
import { fmtDate } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/misc';
import { Badge } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { FormSheet, type FieldDef } from '@/components/shared/FormSheet';
import { QueryError } from '@/components/shared/QueryState';
import { useBenchmarks, useJobPosts, useSalaryCrud, type Benchmark, type Engine, type JobPost } from './api';
import { FreshnessBadge, lpaFieldsOf, Notice, range, SourceLink, toPayload } from './shared';

const opt = (values: readonly string[]) => values.map((v) => ({ value: v, label: salaryLabel(v) }));
const passthrough = z.object({}).passthrough();
const BENCH_MONEY = ['minAnnual', 'medianAnnual', 'maxAnnual'];
const BENCH_NUM = ['experienceMin', 'experienceMax', 'sampleSize'];

const BENCH_FIELDS: FieldDef[] = [
  { name: 'source', label: 'Source', type: 'select', options: opt(SALARY_SOURCES), required: true, span: 1 },
  { name: 'retrievedDate', label: 'Date retrieved', type: 'date', required: true, span: 1 },
  { name: 'sourceUrl', label: 'Source URL', type: 'url', placeholder: 'https://…', hidden: (v) => v.source === 'recruiter' || v.source === 'user_offer' },
  { name: 'salaryType', label: 'Salary type', type: 'select', options: opt(SALARY_TYPES), required: true, span: 1 },
  { name: 'periodLabel', label: 'Reporting period', span: 1, optional: true, placeholder: 'e.g. Last 12 months' },
  { name: 'role', label: 'Role', required: true, span: 1, placeholder: 'e.g. Node.js Developer' },
  { name: 'level', label: 'Level', span: 1, optional: true, placeholder: 'e.g. SDE-2' },
  { name: 'company', label: 'Company', span: 1, optional: true },
  { name: 'companyType', label: 'Company type', type: 'select', options: opt(COMPANY_TYPES), span: 1, optional: true },
  { name: 'location', label: 'Location', required: true, span: 1, placeholder: 'City, or India / Remote' },
  { name: 'specialization', label: 'Specialisation', span: 1, optional: true, placeholder: 'e.g. Backend, Node.js' },
  { name: 'experienceMin', label: 'Experience from (years)', type: 'number', step: '0.5', span: 1, optional: true },
  { name: 'experienceMax', label: 'Experience to (years)', type: 'number', step: '0.5', span: 1, optional: true },
  { name: 'minAnnual', label: 'Minimum (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
  { name: 'medianAnnual', label: 'Median / average (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
  { name: 'maxAnnual', label: 'Maximum (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
  { name: 'sampleSize', label: 'Sample size', type: 'number', step: '1', span: 1, optional: true },
  { name: 'confidence', label: 'Your confidence in this data', type: 'select', options: opt(BENCHMARK_CONFIDENCE), required: true, span: 1 },
  { name: 'limitations', label: 'Limitations', type: 'textarea', rows: 2, optional: true, placeholder: 'e.g. Self-reported, small sample, mixes service and product companies' },
  { name: 'notes', label: 'Notes', type: 'textarea', rows: 2, optional: true },
];

const POST_FIELDS: FieldDef[] = [
  { name: 'role', label: 'Role', required: true, span: 1 },
  { name: 'company', label: 'Company', span: 1, optional: true },
  { name: 'url', label: 'Posting URL', type: 'url', optional: true },
  { name: 'location', label: 'Location', span: 1, optional: true },
  { name: 'retrievedDate', label: 'Date saved', type: 'date', required: true, span: 1 },
  { name: 'salaryMin', label: 'Posted salary from (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
  { name: 'salaryMax', label: 'Posted salary to (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
  { name: 'salaryType', label: 'Posted salary type', type: 'select', options: opt(SALARY_TYPES), optional: true },
  { name: 'description', label: 'Job description', type: 'textarea', rows: 8, required: true, placeholder: 'Paste the full job description. Skills are counted to show what employers ask for.' },
];

const RESEARCH_SOURCES = [
  { name: 'Levels.fyi', url: 'https://www.levels.fyi/t/software-engineer/locations/india', note: 'Mostly product companies; separates base, bonus and stock.' },
  { name: 'Glassdoor', url: 'https://www.glassdoor.co.in/Salaries/index.htm', note: 'Self-reported; check the sample size and date shown.' },
  { name: 'AmbitionBox', url: 'https://www.ambitionbox.com/salaries', note: 'Broad Indian coverage, including service companies.' },
  { name: 'Naukri / LinkedIn postings', url: 'https://www.naukri.com/nodejs-developer-jobs-in-hyderabad', note: 'Use postings that state a salary range.' },
];

function BenchmarkCard({ b, used, reason, onEdit, onDelete }: { b: Benchmark; used: boolean; reason?: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <li className="rounded-xl border p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium">
            {b.role}
            {b.level && <span className="text-muted-foreground"> · {b.level}</span>}
          </p>
          <p className="text-xs text-muted-foreground">
            {[b.company, b.companyType && salaryLabel(b.companyType), b.location, b.specialization].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <p className="mr-2 text-lg font-bold tabular-nums">{range(b.minAnnual, b.maxAnnual)}</p>
          <Button size="icon-sm" variant="ghost" aria-label="Edit benchmark" onClick={onEdit}>
            <Pencil />
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Delete benchmark" onClick={onDelete}>
            <Trash2 />
          </Button>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Badge tone="violet">{salaryLabel(b.salaryType)}</Badge>
        <FreshnessBadge value={b.freshness} />
        <Badge tone={b.confidence === 'high' ? 'green' : b.confidence === 'medium' ? 'blue' : 'slate'}>{salaryLabel(b.confidence)} confidence</Badge>
        {used ? <Badge tone="green">Used in estimate</Badge> : reason ? <Badge tone="slate">Not used: {reason}</Badge> : null}
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Source</dt>
          <dd>
            <SourceLink b={b} />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Retrieved</dt>
          <dd>{fmtDate(b.retrievedDate)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Period</dt>
          <dd>{b.periodLabel || 'Not stated'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Experience band</dt>
          <dd>{b.experienceMin != null || b.experienceMax != null ? `${b.experienceMin ?? '?'}–${b.experienceMax ?? '?'} yrs` : 'Not stated'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Median</dt>
          <dd>{fmtLpa(b.medianAnnual)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Sample size</dt>
          <dd>{b.sampleSize ?? 'Not stated'}</dd>
        </div>
      </dl>
      {b.limitations && <p className="mt-2 text-xs text-muted-foreground">Limitations: {b.limitations}</p>}
    </li>
  );
}

function JobPostRow({ p, onEdit, onDelete }: { p: JobPost; onEdit: () => void; onDelete: () => void }) {
  return (
    <li className="flex items-start justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-sm font-medium">
          {p.role}
          {p.company && <span className="text-muted-foreground"> · {p.company}</span>}
          {p.url && (
            <a href={p.url} target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex text-primary" aria-label="Open posting">
              <ExternalLink className="size-3.5" />
            </a>
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          Saved {fmtDate(p.retrievedDate)}
          {p.location && ` · ${p.location}`}
          {(p.salaryMin || p.salaryMax) && ` · posted ${range(p.salaryMin, p.salaryMax)}${p.salaryType ? ` (${salaryLabel(p.salaryType)})` : ''}`}
        </p>
        <p className="mt-1 text-xs">{p.skills.length ? p.skills.join(', ') : 'No catalogue skills detected'}</p>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button size="icon-sm" variant="ghost" aria-label="Edit job description" onClick={onEdit}>
          <Pencil />
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Delete job description" onClick={onDelete}>
          <Trash2 />
        </Button>
      </div>
    </li>
  );
}

type ListFilter = { experience: string; location: string; company: string; companyType: string; salaryType: string; recency: string };
const NO_FILTER: ListFilter = { experience: '', location: '', company: '', companyType: '', salaryType: '', recency: '' };
const RECENCY = [
  { value: '90', label: 'Last 3 months' },
  { value: '180', label: 'Last 6 months' },
  { value: '365', label: 'Last 12 months' },
];

function matchesFilter(b: Benchmark, roles: MarketRole[], f: ListFilter, today: string): boolean {
  if (roles.length && !marketRolesOf(b.role, b.level).some((r) => roles.includes(r))) return false;
  if (f.salaryType && b.salaryType !== f.salaryType) return false;
  if (f.companyType && b.companyType !== f.companyType) return false;
  if (f.company && !(b.company ?? '').toLowerCase().includes(f.company.trim().toLowerCase())) return false;
  if (f.location && !locationMatches(b.location, [f.location])) return false;
  if (f.recency) {
    const age = daysBetween(b.retrievedDate, today);
    if (age < 0 || age > Number(f.recency)) return false;
  }
  if (f.experience !== '') {
    const y = Number(f.experience);
    if (b.experienceMin == null && b.experienceMax == null) return false;
    if ((b.experienceMin != null && y < b.experienceMin) || (b.experienceMax != null && y > b.experienceMax)) return false;
  }
  return true;
}

function MarketFilters({
  roles,
  onRolesChange,
  filter,
  onFilterChange,
}: {
  roles: MarketRole[];
  onRolesChange: (r: MarketRole[]) => void;
  filter: ListFilter;
  onFilterChange: (f: ListFilter) => void;
}) {
  const set = (k: keyof ListFilter) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onFilterChange({ ...filter, [k]: e.target.value });
  const active = roles.length > 0 || Object.values(filter).some(Boolean);
  return (
    <Card>
      <div className="space-y-3 p-3 sm:p-5">
        <fieldset>
          <legend className="text-xs font-medium text-foreground/80">Roles used for the market estimate</legend>
          <div className="mt-1.5 flex flex-wrap gap-1.5" data-testid="market-roles">
            {MARKET_ROLES.map((r) => {
              const on = roles.includes(r);
              return (
                <Button
                  key={r}
                  size="sm"
                  variant={on ? 'default' : 'outline'}
                  aria-pressed={on}
                  onClick={() => onRolesChange(on ? roles.filter((x) => x !== r) : [...roles, r])}
                >
                  {MARKET_ROLE_LABELS[r]}
                </Button>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{roles.length ? 'Only benchmarks matching these roles feed the estimate.' : 'No role selected: every role is considered.'}</p>
        </fieldset>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Field label="Experience (years)">
            <Input type="number" min={0} step="0.5" inputMode="decimal" value={filter.experience} onChange={set('experience')} placeholder="Any" />
          </Field>
          <Field label="Location">
            <Input value={filter.location} onChange={set('location')} placeholder="Any" />
          </Field>
          <Field label="Company">
            <Input value={filter.company} onChange={set('company')} placeholder="Any" />
          </Field>
          <Field label="Company type">
            <Select value={filter.companyType} onChange={set('companyType')} options={opt(COMPANY_TYPES)} placeholder="Any" />
          </Field>
          <Field label="Salary type">
            <Select value={filter.salaryType} onChange={set('salaryType')} options={opt(SALARY_TYPES)} placeholder="Any" />
          </Field>
          <Field label="Retrieved">
            <Select value={filter.recency} onChange={set('recency')} options={RECENCY} placeholder="Any time" />
          </Field>
        </div>
        {active && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              onRolesChange([]);
              onFilterChange(NO_FILTER);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>
    </Card>
  );
}

export function MarketTab({
  engine,
  today,
  roles = [],
  onRolesChange = () => {},
}: {
  engine: Engine | undefined;
  today: string;
  roles?: MarketRole[];
  onRolesChange?: (r: MarketRole[]) => void;
}) {
  const [filter, setFilter] = useState<ListFilter>(NO_FILTER);
  const benchmarks = useBenchmarks();
  const posts = useJobPosts();
  const bench = useSalaryCrud('benchmarks', 'Benchmark');
  const post = useSalaryCrud('job-posts', 'Job description');
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Benchmark | null | undefined>(undefined);
  const [editingPost, setEditingPost] = useState<JobPost | null | undefined>(undefined);
  const used = new Set(engine?.used ?? []);
  const excluded = new Map((engine?.excluded ?? []).map((e) => [e.id, e.reason]));
  const all = benchmarks.data?.items ?? [];
  const shown = all.filter((b) => matchesFilter(b, roles, filter, today));

  return (
    <div className="space-y-5">
      <Notice title="How market data works here">
        ProgressStack does not scrape salary sites. Open a source yourself, then record what it shows with its URL, date, salary type and sample size. Estimates only use benchmarks of the selected salary type from the last 12 months that match your experience and locations.
      </Notice>

      <MarketFilters roles={roles} onRolesChange={onRolesChange} filter={filter} onFilterChange={setFilter} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Salary benchmarks"
            subtitle={`${all.length !== shown.length ? `${shown.length} of ` : ''}${benchmarks.data?.total ?? 0} recorded · ${used.size} used for ${engine ? salaryLabel(engine.salaryType).toLowerCase() : 'the estimate'}`}
            icon={<BarChart3 className="size-5 text-primary" />}
            action={
              <Button size="sm" variant="gradient" onClick={() => setEditing(null)}>
                <Plus /> Add benchmark
              </Button>
            }
          />
          <div className="px-3 pb-5 sm:px-5">
            {benchmarks.isLoading ? (
              <Skeleton className="h-48" />
            ) : benchmarks.isError ? (
              <QueryError error={benchmarks.error} onRetry={() => benchmarks.refetch()} />
            ) : !benchmarks.data?.items.length ? (
              <EmptyState icon={<BarChart3 />} title="No benchmarks yet" description="Add at least two dated benchmarks for the same salary type to see a market range." />
            ) : !shown.length ? (
              <EmptyState icon={<BarChart3 />} title="No benchmarks match these filters" description="Clear or widen the filters to see your recorded benchmarks." />
            ) : (
              <ul className="space-y-3" data-testid="benchmark-list">
                {shown.map((b) => (
                  <BenchmarkCard
                    key={b.id}
                    b={b}
                    used={used.has(b.id)}
                    reason={excluded.get(b.id)}
                    onEdit={() => setEditing(b)}
                    onDelete={async () => {
                      if (await confirm({ message: `Delete the ${b.role} benchmark from ${salaryLabel(b.source)}?` })) bench.remove.mutate(b.id);
                    }}
                  />
                ))}
              </ul>
            )}
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Where to research" subtitle="Respect each site's terms; copy figures manually." icon={<FileSearch className="size-5 text-primary" />} />
            <ul className="space-y-2 px-3 pb-5 sm:px-5">
              {RESEARCH_SOURCES.map((s) => (
                <li key={s.name} className="text-sm">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                    {s.name} <ExternalLink className="size-3" />
                  </a>
                  <p className="text-xs text-muted-foreground">{s.note}</p>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader
              title="Job descriptions"
              subtitle="Used to measure which skills employers ask for"
              action={
                <Button size="sm" variant="outline" onClick={() => setEditingPost(null)}>
                  <Plus /> Add
                </Button>
              }
            />
            <div className="px-3 pb-5 sm:px-5">
              {posts.isLoading ? (
                <Skeleton className="h-24" />
              ) : posts.isError ? (
                <QueryError error={posts.error} onRetry={() => posts.refetch()} />
              ) : !posts.data?.items.length ? (
                <p className="py-4 text-sm text-muted-foreground">No job descriptions saved. Paste a few real postings for roles you want.</p>
              ) : (
                <ul className="divide-y">
                  {posts.data.items.map((p) => (
                    <JobPostRow
                      key={p.id}
                      p={p}
                      onEdit={() => setEditingPost(p)}
                      onDelete={async () => {
                        if (await confirm({ message: `Delete the saved ${p.role} job description?` })) post.remove.mutate(p.id);
                      }}
                    />
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      </div>

      <FormSheet
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        title={editing ? 'Edit benchmark' : 'Add salary benchmark'}
        description="Record exactly what the source shows. Never mix fixed pay with total compensation."
        schema={passthrough}
        fields={BENCH_FIELDS}
        loading={bench.save.isPending}
        defaultValues={{
          source: editing?.source ?? 'glassdoor',
          sourceUrl: editing?.sourceUrl ?? '',
          retrievedDate: editing?.retrievedDate ?? today,
          periodLabel: editing?.periodLabel ?? '',
          salaryType: editing?.salaryType ?? 'total_cash',
          role: editing?.role ?? '',
          company: editing?.company ?? '',
          companyType: editing?.companyType ?? '',
          location: editing?.location ?? '',
          experienceMin: editing?.experienceMin ?? '',
          experienceMax: editing?.experienceMax ?? '',
          level: editing?.level ?? '',
          specialization: editing?.specialization ?? '',
          sampleSize: editing?.sampleSize ?? '',
          confidence: editing?.confidence ?? 'low',
          limitations: editing?.limitations ?? '',
          notes: editing?.notes ?? '',
          ...lpaFieldsOf(editing, BENCH_MONEY),
        }}
        onSubmit={async (values) => {
          const data = toPayload(values, BENCH_MONEY, BENCH_NUM);
          if (data.source === 'recruiter' || data.source === 'user_offer') data.sourceUrl = data.sourceUrl || null;
          await bench.save.mutateAsync({ id: editing?.id, data });
          setEditing(undefined);
        }}
      />

      <FormSheet
        open={editingPost !== undefined}
        onOpenChange={(o) => !o && setEditingPost(undefined)}
        title={editingPost ? 'Edit job description' : 'Save a job description'}
        schema={passthrough}
        fields={POST_FIELDS}
        loading={post.save.isPending}
        defaultValues={{
          role: editingPost?.role ?? '',
          company: editingPost?.company ?? '',
          url: editingPost?.url ?? '',
          location: editingPost?.location ?? '',
          retrievedDate: editingPost?.retrievedDate ?? today,
          salaryType: editingPost?.salaryType ?? '',
          description: editingPost?.description ?? '',
          ...lpaFieldsOf(editingPost, ['salaryMin', 'salaryMax']),
        }}
        onSubmit={async (values) => {
          await post.save.mutateAsync({ id: editingPost?.id, data: toPayload(values, ['salaryMin', 'salaryMax']) });
          setEditingPost(undefined);
        }}
      />
    </div>
  );
}
