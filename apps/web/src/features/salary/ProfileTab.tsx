import { useMemo, useState } from 'react';
import { z } from 'zod';
import { BadgeCheck, CircleDashed, UserRound } from 'lucide-react';
import { fmtLpa, labelOf } from '@progressstack/shared';
import { fmtDateTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, Skeleton } from '@/components/ui/misc';
import { Badge } from '@/components/shared/badges';
import { EntityForm, type FieldDef } from '@/components/shared/FormSheet';
import { QueryError } from '@/components/shared/QueryState';
import { useProfile, useSaveProfile } from './api';
import { ResumeSection } from './ResumeSection';
import { lpaFieldsOf, Notice, toPayload } from './shared';

const MONEY = ['currentCtc', 'fixedAnnual', 'variableAnnual', 'annualBonus', 'minAcceptable', 'targetCtc', 'aspirationalCtc'];
const NUMBERS = ['experienceYears', 'noticePeriodDays', 'lastIncrementPct', 'monthlyDeductions'];
const lpa = (name: string, label: string, opt = true): FieldDef => ({ name, label: `${label} (LPA)`, type: 'number', step: '0.01', placeholder: 'e.g. 5.5', span: 1, optional: opt });

const FIELDS: FieldDef[] = [
  { name: 'currentCompany', label: 'Current company', span: 1, optional: true },
  { name: 'currentTitle', label: 'Current job title', span: 1, optional: true, placeholder: 'e.g. Node.js Backend Developer' },
  { name: 'experienceYears', label: 'Total professional experience (years)', type: 'number', step: '0.1', span: 1, optional: true },
  { name: 'noticePeriodDays', label: 'Notice period (days)', type: 'number', step: '1', span: 1, optional: true },
  lpa('currentCtc', 'Current annual CTC'),
  lpa('fixedAnnual', 'Fixed annual salary'),
  lpa('variableAnnual', 'Variable compensation'),
  lpa('annualBonus', 'Annual bonus'),
  { name: 'otherBenefits', label: 'Other benefits', type: 'textarea', rows: 2, optional: true, placeholder: 'Insurance, meal cards, ESOPs, allowances…' },
  { name: 'currentLocation', label: 'Current location', span: 1, optional: true },
  { name: 'expectedJoiningDate', label: 'Expected joining date', type: 'date', span: 1, optional: true },
  { name: 'preferredLocations', label: 'Preferred job locations', type: 'tags' },
  { name: 'preferredRoles', label: 'Preferred roles', type: 'tags' },
  lpa('minAcceptable', 'Minimum acceptable salary'),
  lpa('targetCtc', 'Target salary'),
  lpa('aspirationalCtc', 'Aspirational salary'),
  { name: 'lastIncrementPct', label: 'Last salary increment (%)', type: 'number', step: '0.1', span: 1, optional: true },
  { name: 'lastIncrementDate', label: 'Last increment date', type: 'date', span: 1, optional: true },
  {
    name: 'monthlyDeductions',
    label: 'Monthly deductions in ₹ (PF, professional tax, TDS)',
    type: 'number',
    step: '1',
    span: 1,
    optional: true,
    placeholder: 'Used only for take-home estimates',
  },
  { name: 'confirmed', label: 'I confirm these values are accurate', type: 'checkbox' },
];

const formSchema = z.object({}).passthrough();

export function ProfileTab() {
  const q = useProfile();
  const save = useSaveProfile();
  const [seed, setSeed] = useState<Record<string, unknown> | null>(null);
  const p = q.data?.profile ?? null;
  const s = q.data?.suggestions;

  const defaults = useMemo(() => {
    const base: Record<string, unknown> = {
      currentCompany: p?.currentCompany ?? '',
      currentTitle: p?.currentTitle ?? '',
      experienceYears: p?.experienceYears ?? '',
      noticePeriodDays: p?.noticePeriodDays ?? '',
      otherBenefits: p?.otherBenefits ?? '',
      currentLocation: p?.currentLocation ?? '',
      expectedJoiningDate: p?.expectedJoiningDate ?? '',
      preferredLocations: p?.preferredLocations ?? [],
      preferredRoles: p?.preferredRoles ?? [],
      lastIncrementPct: p?.lastIncrementPct ?? '',
      lastIncrementDate: p?.lastIncrementDate ?? '',
      monthlyDeductions: p?.monthlyDeductions ?? '',
      confirmed: p?.confirmed ?? false,
      ...lpaFieldsOf(p, MONEY),
    };
    return { ...base, ...(seed ?? {}) };
  }, [p, seed]);

  if (q.isLoading) return <Skeleton className="h-96" />;
  if (q.isError) return <QueryError error={q.error} onRetry={() => q.refetch()} />;

  const hasSuggestions = Boolean(!p && s && (s.currentTitle || s.currentLocation));

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader
          title="My salary profile"
          subtitle="Private to your account. Amounts are annual, in lakhs per annum (LPA)."
          icon={<UserRound className="size-5 text-primary" />}
          action={
            p ? (
              p.confirmed ? (
                <Badge tone="green">
                  <BadgeCheck className="mr-1 inline size-3.5" />
                  Confirmed {p.confirmedAt ? fmtDateTime(p.confirmedAt) : ''}
                </Badge>
              ) : (
                <Badge tone="amber">
                  <CircleDashed className="mr-1 inline size-3.5" />
                  Not confirmed
                </Badge>
              )
            ) : null
          }
        />
        <div className="space-y-4 px-3 pb-5 sm:px-5">
          {!p && <Notice title="Nothing saved yet">Enter only figures you can verify from your offer letter or payslips. Values stay marked as unconfirmed until you tick the confirmation box.</Notice>}
          {p && !p.confirmed && <Notice tone="warn">These values are saved but unconfirmed, so estimates treat them as assumptions. Review them and tick the confirmation box.</Notice>}
          {hasSuggestions && (
            <Notice title="From your account profile">
              {[s?.currentTitle && `Title: ${s.currentTitle}`, s?.currentLocation && `Location: ${s.currentLocation}`, s?.experience && `Experience: ${labelOf(s.experience)}`].filter(Boolean).join(' · ')}
              <div className="mt-2">
                <Button size="sm" variant="outline" onClick={() => setSeed({ currentTitle: s?.currentTitle ?? '', currentLocation: s?.currentLocation ?? '', confirmed: false })}>
                  Fill these in (unconfirmed)
                </Button>
              </div>
            </Notice>
          )}
          <EntityForm
            id="salary-profile"
            schema={formSchema}
            fields={FIELDS}
            defaultValues={defaults}
            onSubmit={async (values) => {
              await save.mutateAsync(toPayload(values, MONEY, NUMBERS));
              setSeed(null);
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
            <p className="text-xs text-muted-foreground">{p?.currentCtc ? `Saved current CTC: ${fmtLpa(p.currentCtc)}` : 'Salary details are never shown in activity feeds or search.'}</p>
            <Button type="submit" form="salary-profile" variant="gradient" loading={save.isPending}>
              Save profile
            </Button>
          </div>
        </div>
      </Card>
      <ResumeSection />
    </div>
  );
}
