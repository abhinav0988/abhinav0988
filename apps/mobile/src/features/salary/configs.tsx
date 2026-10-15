import {
  benchmarkFreshness,
  benchmarkSchema,
  benchmarkUpdateSchema,
  BENCHMARK_CONFIDENCE,
  COMPANY_TYPES,
  fmtLpa,
  fromLpa,
  jobPostSchema,
  jobPostUpdateSchema,
  NEGOTIATION_OUTCOMES,
  negotiationSchema,
  negotiationUpdateSchema,
  OFFER_STATUSES,
  offerFirstYear,
  offerSchema,
  offerUpdateSchema,
  SALARY_SOURCES,
  SALARY_TYPES,
  salaryLabel,
  toLpa,
  WORK_MODES,
} from '@progressstack/shared';
import { fmtDate, isoDate } from '@/core/format';
import type { FieldDef, FormValues, ResourceConfig } from '../resources/types';
import type { Benchmark, JobPost, Negotiation, Offer } from './api';
import { toneOf } from '../resources/tones';
import { Card, Row, Stack, Text } from '@/ui/primitives';

const opts = (values: readonly string[]) => values.map((v) => ({ value: v, label: salaryLabel(v) }));
const money = (name: string, label: string, extra: Partial<FieldDef> = {}): FieldDef => ({ name, label: `${label} (LPA)`, type: 'number', hint: 'In lakhs per annum, e.g. 12.5', ...extra });

/** Money is edited in LPA and stored in whole rupees, like the website. */
function moneyCodec(names: string[]) {
  return {
    toForm: (item: Record<string, unknown>) => {
      const out = { ...item };
      for (const n of names) if (typeof item[n] === 'number') out[n] = toLpa(item[n] as number);
      return out;
    },
    beforeParse: (v: FormValues) => {
      const out = { ...v };
      for (const n of names) {
        const raw = v[n];
        if (raw === '' || raw === null || raw === undefined) continue;
        const num = Number(raw);
        out[n] = Number.isFinite(num) ? fromLpa(num) : raw;
      }
      return out;
    },
  };
}


const benchmarkMoney = moneyCodec(['minAnnual', 'medianAnnual', 'maxAnnual']);
export const benchmarks: ResourceConfig<Benchmark> = {
  key: 'salary-benchmarks',
  endpoint: '/salary/benchmarks',
  searchable: false,
  title: 'Market benchmarks',
  singular: 'Benchmark',
  icon: 'stats-chart-outline',
  schema: benchmarkSchema,
  updateSchema: benchmarkUpdateSchema,
  fields: [
    { name: 'role', label: 'Role', type: 'text', required: true },
    { name: 'location', label: 'Location', type: 'text', required: true },
    { name: 'source', label: 'Source', type: 'select', options: opts(SALARY_SOURCES), required: true },
    {
      name: 'sourceUrl',
      label: 'Source URL',
      type: 'url',
      hint: 'Required for published sources so the number stays traceable',
      visible: (v) => v.source !== 'recruiter' && v.source !== 'user_offer',
    },
    { name: 'retrievedDate', label: 'Retrieved on', type: 'date', required: true, initial: () => isoDate() },
    { name: 'salaryType', label: 'Salary type', type: 'select', options: opts(SALARY_TYPES), required: true, initial: 'total_cash' },
    money('minAnnual', 'Minimum'),
    money('medianAnnual', 'Median'),
    money('maxAnnual', 'Maximum'),
    { name: 'experienceMin', label: 'Experience from (years)', type: 'number' },
    { name: 'experienceMax', label: 'Experience to (years)', type: 'number' },
    { name: 'company', label: 'Company', type: 'text' },
    { name: 'companyType', label: 'Company type', type: 'select', options: opts(COMPANY_TYPES) },
    { name: 'level', label: 'Level', type: 'text' },
    { name: 'specialization', label: 'Specialisation', type: 'text', placeholder: 'e.g. Backend, Node.js' },
    { name: 'sampleSize', label: 'Sample size', type: 'number' },
    { name: 'confidence', label: 'Confidence', type: 'select', options: opts(BENCHMARK_CONFIDENCE), initial: 'low', required: true },
    { name: 'periodLabel', label: 'Period', type: 'text', placeholder: 'e.g. 2026 H1' },
    { name: 'limitations', label: 'Limitations', type: 'textarea' },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ],
  ...benchmarkMoney,
  row: (b) => {
    const fresh = benchmarkFreshness(b.retrievedDate, isoDate());
    return {
      title: `${b.role} · ${b.location}`,
      subtitle: `${salaryLabel(b.source)} · ${salaryLabel(b.salaryType)}`,
      meta: `${fmtLpa(b.minAnnual)} – ${fmtLpa(b.maxAnnual)} · median ${fmtLpa(b.medianAnnual)} · ${fmtDate(b.retrievedDate)}`,
      badge: { label: fresh, tone: fresh === 'fresh' ? 'success' : fresh === 'aging' ? 'warning' : 'danger' },
    };
  },
  empty: { title: 'No benchmarks yet', body: 'Add salary data you looked up yourself, with its source and date. Nothing is estimated for you.' },
};

const offerMoney = moneyCodec(['fixedAnnual', 'variableAnnual', 'joiningBonus', 'retentionBonus', 'equityAnnualValue']);

function OfferYearOne({ item }: { item: Offer }) {
  const y = offerFirstYear(item as never);
  return (
    <Card>
      <Stack gap={6}>
        <Text variant="title">First-year value</Text>
        {(
          [
            ['Guaranteed first-year cash', y.guaranteed],
            ['Conditional first-year pay', y.conditional],
            ['Equity estimate / year', y.equity],
            ['Quoted CTC (fixed + variable)', y.quotedCtc],
          ] as const
        ).map(([label, v]) => (
          <Row key={label} style={{ justifyContent: 'space-between' }}>
            <Text tone="muted">{label}</Text>
            <Text weight="600">{label.startsWith('Equity') && !v ? '—' : fmtLpa(v)}</Text>
          </Row>
        ))}
      </Stack>
    </Card>
  );
}

export const offers: ResourceConfig<Offer> = {
  key: 'salary-offers',
  endpoint: '/salary/offers',
  searchable: false,
  title: 'Offers',
  singular: 'Offer',
  icon: 'document-attach-outline',
  schema: offerSchema,
  updateSchema: offerUpdateSchema,
  filters: [{ param: 'status', label: 'Statuses', options: opts(OFFER_STATUSES) }],
  fields: [
    { name: 'company', label: 'Company', type: 'text', required: true },
    { name: 'role', label: 'Role', type: 'text', required: true },
    { name: 'status', label: 'Status', type: 'select', options: opts(OFFER_STATUSES), initial: 'received', required: true },
    { name: 'applicationId', label: 'Application', type: 'relation', relation: 'applications' },
    money('fixedAnnual', 'Fixed', { required: true }),
    money('variableAnnual', 'Variable'),
    money('joiningBonus', 'Joining bonus'),
    { name: 'joiningBonusClawback', label: 'Joining bonus clawback', type: 'text' },
    money('retentionBonus', 'Retention bonus'),
    { name: 'retentionAfterMonths', label: 'Retention paid after (months)', type: 'number' },
    money('equityAnnualValue', 'Equity per year'),
    { name: 'vestingSchedule', label: 'Vesting schedule', type: 'text' },
    { name: 'equityNotes', label: 'Equity notes', type: 'textarea' },
    { name: 'location', label: 'Location', type: 'text', section: 'Details' },
    { name: 'workMode', label: 'Work mode', type: 'select', options: WORK_MODES, section: 'Details' },
    { name: 'expiryDate', label: 'Offer expires', type: 'date', section: 'Details' },
    { name: 'benefits', label: 'Benefits', type: 'textarea', section: 'Details' },
    { name: 'joiningConstraints', label: 'Notice or joining constraints', type: 'textarea', section: 'Details' },
    { name: 'wlbNotes', label: 'Work-life balance notes', type: 'textarea', section: 'Details' },
    { name: 'pros', label: 'Pros', type: 'list', section: 'Details' },
    { name: 'cons', label: 'Cons', type: 'list', section: 'Details' },
    { name: 'notes', label: 'Notes', type: 'textarea', section: 'Details' },
  ],
  ...offerMoney,
  row: (o) => ({
    title: `${o.company} · ${o.role}`,
    subtitle: `Fixed ${fmtLpa(o.fixedAnnual)}${o.variableAnnual ? ` + variable ${fmtLpa(o.variableAnnual)}` : ''}`,
    meta: o.expiryDate ? `Expires ${fmtDate(o.expiryDate)}` : null,
    badge: { label: salaryLabel(o.status), tone: toneOf(o.status) },
  }),
  DetailExtras: OfferYearOne,
  empty: { title: 'No offers yet', body: 'Record offers exactly as written in the letter to compare them side by side.' },
};

const negotiationMoney = moneyCodec(['initialExpectation', 'companyBudget', 'firstOffer', 'counterOffer', 'finalOffer']);
export const negotiations: ResourceConfig<Negotiation> = {
  key: 'salary-negotiations',
  endpoint: '/salary/negotiations',
  searchable: false,
  title: 'Negotiation log',
  singular: 'Negotiation',
  icon: 'swap-horizontal-outline',
  schema: negotiationSchema,
  updateSchema: negotiationUpdateSchema,
  fields: [
    { name: 'company', label: 'Company', type: 'text', required: true },
    { name: 'discussionDate', label: 'Discussion date', type: 'date', required: true, initial: () => isoDate() },
    { name: 'recruiterName', label: 'Recruiter', type: 'text' },
    { name: 'outcome', label: 'Outcome', type: 'select', options: opts(NEGOTIATION_OUTCOMES), initial: 'open', required: true },
    money('initialExpectation', 'My expectation'),
    money('companyBudget', 'Company budget'),
    money('firstOffer', 'First offer'),
    money('counterOffer', 'My counter'),
    money('finalOffer', 'Final offer'),
    { name: 'nextFollowUp', label: 'Next follow-up', type: 'date' },
    { name: 'offerId', label: 'Offer', type: 'relation', relation: 'salary-offers' },
    { name: 'applicationId', label: 'Application', type: 'relation', relation: 'applications' },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ],
  ...negotiationMoney,
  row: (n) => ({
    title: n.company,
    subtitle: [n.firstOffer ? `Offer ${fmtLpa(n.firstOffer)}` : null, n.counterOffer ? `Counter ${fmtLpa(n.counterOffer)}` : null, n.finalOffer ? `Final ${fmtLpa(n.finalOffer)}` : null].filter(Boolean).join(' · ') || null,
    meta: fmtDate(n.discussionDate),
    badge: { label: salaryLabel(n.outcome), tone: toneOf(n.outcome) },
  }),
  empty: { title: 'No negotiations logged', body: 'Log each salary conversation so you remember what was said.' },
};

const jobPostMoney = moneyCodec(['salaryMin', 'salaryMax']);
export const jobPosts: ResourceConfig<JobPost> = {
  key: 'salary-job-posts',
  endpoint: '/salary/job-posts',
  searchable: false,
  title: 'Saved job posts',
  singular: 'Job post',
  icon: 'newspaper-outline',
  schema: jobPostSchema,
  updateSchema: jobPostUpdateSchema,
  fields: [
    { name: 'role', label: 'Role', type: 'text', required: true },
    { name: 'company', label: 'Company', type: 'text' },
    { name: 'url', label: 'Posting URL', type: 'url' },
    { name: 'location', label: 'Location', type: 'text' },
    { name: 'retrievedDate', label: 'Saved on', type: 'date', required: true, initial: () => isoDate() },
    money('salaryMin', 'Listed minimum'),
    money('salaryMax', 'Listed maximum'),
    { name: 'salaryType', label: 'Salary type', type: 'select', options: opts(SALARY_TYPES) },
    { name: 'description', label: 'Job description', type: 'textarea', required: true, hint: 'Paste the full description (used to measure skill demand)' },
    { name: 'applicationId', label: 'Application', type: 'relation', relation: 'applications' },
  ],
  ...jobPostMoney,
  row: (p) => ({
    title: `${p.role}${p.company ? ` · ${p.company}` : ''}`,
    subtitle: p.salaryMin || p.salaryMax ? `${fmtLpa(p.salaryMin)} – ${fmtLpa(p.salaryMax)}` : 'No salary listed',
    meta: fmtDate(p.retrievedDate),
  }),
  empty: { title: 'No job posts saved', body: 'Paste real job descriptions to see which skills the market asks for.' },
};
