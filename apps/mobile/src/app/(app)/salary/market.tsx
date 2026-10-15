import { COMPANY_TYPES, daysBetween, fmtLpa, locationMatches, MARKET_ROLE_LABELS, MARKET_ROLES, marketRolesOf, SALARY_TYPES, salaryLabel, type MarketRole } from '@progressstack/shared';
import { Stack as RouterStack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { fmtDate, isoDate } from '@/core/format';
import { getResource } from '@/features/resources/registry';
import { useDeleteResource } from '@/features/resources/hooks';
import { useBenchmarks, useJobPosts, useSalaryFilters, useSummary, type Benchmark, type JobPost } from '@/features/salary/api';
import { FreshnessBadge, KeyValue, Notice, rangeText, SourceLink } from '@/features/salary/components';
import { space } from '@/theme/tokens';
import { confirm } from '@/ui/confirm';
import { SelectField, TextField } from '@/ui/fields';
import { Badge, Button, Card, Chip, IconButton, Row, SectionHeader, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

type ListFilter = { experience: string; location: string; company: string; companyType: string; salaryType: string; recency: string };
const NO_FILTER: ListFilter = { experience: '', location: '', company: '', companyType: '', salaryType: '', recency: '' };
const RECENCY = [
  { value: '90', label: 'Last 3 months' },
  { value: '180', label: 'Last 6 months' },
  { value: '365', label: 'Last 12 months' },
];
const opt = (values: readonly string[]) => values.map((v) => ({ value: v, label: salaryLabel(v) }));

const RESEARCH_SOURCES = [
  { name: 'Levels.fyi', url: 'https://www.levels.fyi/t/software-engineer/locations/india', note: 'Mostly product companies; separates base, bonus and stock.' },
  { name: 'Glassdoor', url: 'https://www.glassdoor.co.in/Salaries/index.htm', note: 'Self-reported; check the sample size and date shown.' },
  { name: 'AmbitionBox', url: 'https://www.ambitionbox.com/salaries', note: 'Broad Indian coverage, including service companies.' },
  { name: 'Naukri / LinkedIn postings', url: 'https://www.naukri.com/nodejs-developer-jobs-in-hyderabad', note: 'Use postings that state a salary range.' },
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

function BenchmarkCard({ b, used, reason, onEdit, onDelete }: { b: Benchmark; used: boolean; reason?: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <Card>
      <Stack gap={space.sm}>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text weight="700">
              {b.role}
              {b.level ? <Text tone="muted"> · {b.level}</Text> : null}
            </Text>
            <Text variant="caption" tone="muted">
              {[b.company, b.companyType && salaryLabel(b.companyType), b.location, b.specialization].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <IconButton icon="create-outline" label="Edit benchmark" onPress={onEdit} />
          <IconButton icon="trash-outline" label="Delete benchmark" onPress={onDelete} />
        </Row>
        <Text variant="title">{rangeText(b.minAnnual, b.maxAnnual)}</Text>
        <Row wrap gap={6}>
          <Badge label={salaryLabel(b.salaryType)} tone="primary" />
          <FreshnessBadge value={b.freshness} />
          <Badge label={`${salaryLabel(b.confidence)} confidence`} tone={b.confidence === 'high' ? 'success' : b.confidence === 'medium' ? 'info' : 'neutral'} />
          {used ? <Badge label="Used in estimate" tone="success" /> : reason ? <Badge label={`Not used: ${reason}`} /> : null}
        </Row>
        <KeyValue label="Source" value={<SourceLink b={b} />} />
        <KeyValue label="Retrieved" value={fmtDate(b.retrievedDate)} />
        <KeyValue label="Period" value={b.periodLabel || 'Not stated'} />
        <KeyValue label="Experience band" value={b.experienceMin != null || b.experienceMax != null ? `${b.experienceMin ?? '?'}–${b.experienceMax ?? '?'} yrs` : 'Not stated'} />
        <KeyValue label="Median" value={fmtLpa(b.medianAnnual)} />
        <KeyValue label="Sample size" value={b.sampleSize != null ? String(b.sampleSize) : 'Not stated'} />
        {b.limitations ? (
          <Text variant="caption" tone="muted">
            Limitations: {b.limitations}
          </Text>
        ) : null}
      </Stack>
    </Card>
  );
}

function JobPostRow({ p, onEdit, onDelete }: { p: JobPost; onEdit: () => void; onDelete: () => void }) {
  return (
    <Row style={{ alignItems: 'flex-start', paddingVertical: space.xs }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="small" weight="600">
          {p.role}
          {p.company ? <Text tone="muted"> · {p.company}</Text> : null}
        </Text>
        <Text variant="caption" tone="muted">
          Saved {fmtDate(p.retrievedDate)}
          {p.location ? ` · ${p.location}` : ''}
          {p.salaryMin || p.salaryMax ? ` · posted ${rangeText(p.salaryMin, p.salaryMax)}${p.salaryType ? ` (${salaryLabel(p.salaryType)})` : ''}` : ''}
        </Text>
        <Text variant="caption">{p.skills.length ? p.skills.join(', ') : 'No catalogue skills detected'}</Text>
        {p.url ? (
          <Text variant="caption" tone="primary" accessibilityRole="link" onPress={() => Linking.openURL(p.url!)}>
            Open posting ↗
          </Text>
        ) : null}
      </View>
      <IconButton icon="create-outline" label="Edit job description" onPress={onEdit} />
      <IconButton icon="trash-outline" label="Delete job description" onPress={onDelete} />
    </Row>
  );
}

/** Website Market Research tab: role filter feeding the estimate, list filters, benchmarks and job descriptions. */
export default function SalaryMarket() {
  const router = useRouter();
  const { type, roles, setRoles } = useSalaryFilters();
  const summary = useSummary(type, roles);
  const benchmarks = useBenchmarks();
  const posts = useJobPosts();
  const removeBench = useDeleteResource(getResource('salary-benchmarks')!);
  const removePost = useDeleteResource(getResource('salary-job-posts')!);
  const [filter, setFilter] = useState<ListFilter>(NO_FILTER);
  const [showFilters, setShowFilters] = useState(false);

  const engine = summary.data?.engine;
  const today = summary.data?.today ?? isoDate();
  const used = new Set(engine?.used ?? []);
  const excluded = new Map((engine?.excluded ?? []).map((e) => [e.id, e.reason]));
  const all = benchmarks.data?.items ?? [];
  const shown = all.filter((b) => matchesFilter(b, roles, filter, today));
  const active = roles.length > 0 || Object.values(filter).some(Boolean);
  const set = (k: keyof ListFilter) => (v: string) => setFilter((f) => ({ ...f, [k]: v }));
  const edit = (resource: string, id?: string) => router.push({ pathname: '/r/[resource]/edit', params: id ? { resource, id } : { resource } });

  return (
    <Screen testID="salary-market-screen" onRefresh={() => Promise.all([benchmarks.refetch(), posts.refetch(), summary.refetch()])}>
      <RouterStack.Screen options={{ title: 'Market research' }} />
      <Notice title="How market data works here">
        ProgressStack does not scrape salary sites. Open a source yourself, then record what it shows with its URL, date, salary type and sample size. Estimates only use benchmarks of the
        selected salary type from the last 12 months that match your experience and locations.
      </Notice>

      <Card>
        <Stack gap={space.sm}>
          <Text variant="small" weight="700">
            Roles used for the market estimate
          </Text>
          <Row wrap gap={6} style={{ flexWrap: 'wrap' }}>
            {MARKET_ROLES.map((r) => {
              const on = roles.includes(r);
              return <Chip key={r} label={MARKET_ROLE_LABELS[r]} selected={on} onPress={() => setRoles(on ? roles.filter((x) => x !== r) : [...roles, r])} />;
            })}
          </Row>
          <Text variant="caption" tone="muted">
            {roles.length ? 'Only benchmarks matching these roles feed the estimate.' : 'No role selected: every role is considered.'}
          </Text>
          <Button small variant="ghost" icon="options-outline" title={showFilters ? 'Hide list filters' : 'List filters'} onPress={() => setShowFilters((v) => !v)} style={{ alignSelf: 'flex-start' }} />
          {showFilters ? (
            <Stack gap={space.sm}>
              <TextField label="Experience (years)" value={filter.experience} onChangeText={set('experience')} keyboardType="decimal-pad" placeholder="Any" />
              <TextField label="Location" value={filter.location} onChangeText={set('location')} placeholder="Any" />
              <TextField label="Company" value={filter.company} onChangeText={set('company')} placeholder="Any" />
              <SelectField label="Company type" value={filter.companyType} options={opt(COMPANY_TYPES)} onChange={set('companyType')} placeholder="Any" />
              <SelectField label="Salary type" value={filter.salaryType} options={opt(SALARY_TYPES)} onChange={set('salaryType')} placeholder="Any" />
              <SelectField label="Retrieved" value={filter.recency} options={RECENCY} onChange={set('recency')} placeholder="Any time" />
            </Stack>
          ) : null}
          {active ? (
            <Button
              small
              variant="ghost"
              title="Clear filters"
              onPress={() => {
                setRoles([]);
                setFilter(NO_FILTER);
              }}
              style={{ alignSelf: 'flex-start' }}
            />
          ) : null}
        </Stack>
      </Card>

      <SectionHeader title="Salary benchmarks" action="Add benchmark" onAction={() => edit('salary-benchmarks')} />
      <Text variant="caption" tone="muted">
        {all.length !== shown.length ? `${shown.length} of ` : ''}
        {benchmarks.data?.total ?? 0} recorded · {used.size} used for {engine ? salaryLabel(engine.salaryType).toLowerCase() : 'the estimate'}
      </Text>
      {benchmarks.isLoading ? (
        <LoadingState rows={3} />
      ) : benchmarks.isError ? (
        <ErrorState error={benchmarks.error} onRetry={() => benchmarks.refetch()} />
      ) : !all.length ? (
        <EmptyState
          icon="stats-chart-outline"
          title="No benchmarks yet"
          body="Add at least two dated benchmarks for the same salary type to see a market range."
          actionLabel="Add benchmark"
          onAction={() => edit('salary-benchmarks')}
        />
      ) : !shown.length ? (
        <EmptyState compact icon="filter-outline" title="No benchmarks match these filters" body="Clear or widen the filters to see your recorded benchmarks." />
      ) : (
        <Stack gap={space.sm}>
          {shown.map((b) => (
            <BenchmarkCard
              key={b.id}
              b={b}
              used={used.has(b.id)}
              reason={excluded.get(b.id)}
              onEdit={() => edit('salary-benchmarks', b.id)}
              onDelete={async () => {
                if (await confirm('Delete benchmark?', `Delete the ${b.role} benchmark from ${salaryLabel(b.source)}?`)) removeBench.mutate(b.id);
              }}
            />
          ))}
        </Stack>
      )}

      <Card>
        <SectionHeader title="Job descriptions" action="Add" onAction={() => edit('salary-job-posts')} />
        <Text variant="caption" tone="muted">
          Used to measure which skills employers ask for
        </Text>
        {posts.isLoading ? (
          <LoadingState rows={2} />
        ) : posts.isError ? (
          <ErrorState error={posts.error} onRetry={() => posts.refetch()} compact />
        ) : !posts.data?.items.length ? (
          <Text tone="muted" style={{ paddingVertical: space.sm }}>
            No job descriptions saved. Paste a few real postings for roles you want.
          </Text>
        ) : (
          posts.data.items.map((p) => (
            <JobPostRow
              key={p.id}
              p={p}
              onEdit={() => edit('salary-job-posts', p.id)}
              onDelete={async () => {
                if (await confirm('Delete job description?', `Delete the saved ${p.role} job description?`)) removePost.mutate(p.id);
              }}
            />
          ))
        )}
      </Card>

      <Card>
        <SectionHeader title="Where to research" />
        <Text variant="caption" tone="muted" style={{ marginBottom: space.sm }}>
          Respect each site&apos;s terms; copy figures manually.
        </Text>
        <Stack gap={space.sm}>
          {RESEARCH_SOURCES.map((s) => (
            <View key={s.name}>
              <Text weight="600" tone="primary" accessibilityRole="link" onPress={() => Linking.openURL(s.url)}>
                {s.name} ↗
              </Text>
              <Text variant="caption" tone="muted">
                {s.note}
              </Text>
            </View>
          ))}
        </Stack>
      </Card>
    </Screen>
  );
}
