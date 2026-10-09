import { useState } from 'react';
import { z } from 'zod';
import { Briefcase, CalendarPlus, ClipboardCopy, Handshake, Pencil, Plus, Trash2 } from 'lucide-react';
import { fmtLpa, NEGOTIATION_OUTCOMES, OFFER_STATUSES, pctIncrease, salaryLabel, WORK_MODES } from '@progressstack/shared';
import { fmtDate } from '@/lib/format';
import { applicationsApi } from '@/lib/resources';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/misc';
import { Badge } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { FormSheet, type FieldDef } from '@/components/shared/FormSheet';
import { QueryError } from '@/components/shared/QueryState';
import { useFollowUpTask, useNegotiations, useOffers, useSalaryCrud, type Negotiation, type Offer, type SalaryProfile } from './api';
import { lpaFieldsOf, Notice, OFFER_TONE, pctText, toPayload } from './shared';

const passthrough = z.object({}).passthrough();
const opt = (values: readonly string[]) => values.map((v) => ({ value: v, label: salaryLabel(v) }));
const OFFER_MONEY = ['fixedAnnual', 'variableAnnual', 'joiningBonus', 'retentionBonus', 'equityAnnualValue'];
const NEG_MONEY = ['initialExpectation', 'companyBudget', 'firstOffer', 'counterOffer', 'finalOffer'];
const lines = (v: unknown) =>
  String(v ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

function offerFields(apps: { value: string; label: string }[]): FieldDef[] {
  return [
    { name: 'company', label: 'Company', required: true, span: 1 },
    { name: 'role', label: 'Role', required: true, span: 1 },
    { name: 'applicationId', label: 'Linked application (Job Tracker)', type: 'select', options: apps, optional: true },
    { name: 'location', label: 'Location', span: 1, optional: true },
    { name: 'workMode', label: 'Work mode', type: 'select', options: opt(WORK_MODES), span: 1, optional: true },
    { name: 'status', label: 'Offer status', type: 'select', options: opt(OFFER_STATUSES), required: true, span: 1 },
    { name: 'expiryDate', label: 'Offer expiry date', type: 'date', span: 1, optional: true },
    { name: 'fixedAnnual', label: 'Annual fixed salary (LPA)', type: 'number', step: '0.01', required: true, span: 1 },
    { name: 'variableAnnual', label: 'Variable compensation (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
    { name: 'joiningBonus', label: 'Joining bonus (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
    { name: 'joiningBonusClawback', label: 'Joining bonus clawback terms', span: 1, optional: true },
    { name: 'retentionBonus', label: 'Retention bonus (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
    { name: 'retentionAfterMonths', label: 'Retention paid after (months)', type: 'number', step: '1', span: 1, optional: true },
    { name: 'equityAnnualValue', label: 'Equity / ESOP value per year (LPA, estimate)', type: 'number', step: '0.01', span: 1, optional: true },
    { name: 'vestingSchedule', label: 'Vesting schedule', span: 1, optional: true, placeholder: 'e.g. 4 years, 1-year cliff' },
    { name: 'equityNotes', label: 'Equity notes', type: 'textarea', rows: 2, optional: true },
    { name: 'benefits', label: 'Benefits', type: 'textarea', rows: 2, optional: true },
    { name: 'joiningConstraints', label: 'Notice or joining constraints', type: 'textarea', rows: 2, optional: true },
    { name: 'wlbNotes', label: 'Work-life balance notes', type: 'textarea', rows: 2, optional: true },
    { name: 'prosText', label: 'Pros (one per line)', type: 'textarea', rows: 3, optional: true },
    { name: 'consText', label: 'Cons (one per line)', type: 'textarea', rows: 3, optional: true },
    { name: 'notes', label: 'Notes', type: 'textarea', rows: 2, optional: true },
  ];
}

function negotiationFields(apps: { value: string; label: string }[], offers: { value: string; label: string }[]): FieldDef[] {
  return [
    { name: 'company', label: 'Company', required: true, span: 1 },
    { name: 'recruiterName', label: 'Recruiter', span: 1, optional: true },
    { name: 'discussionDate', label: 'Discussion date', type: 'date', required: true, span: 1 },
    { name: 'outcome', label: 'Outcome', type: 'select', options: opt(NEGOTIATION_OUTCOMES), required: true, span: 1 },
    { name: 'applicationId', label: 'Linked application (Job Tracker)', type: 'select', options: apps, optional: true, span: 1 },
    { name: 'offerId', label: 'Linked offer', type: 'select', options: offers, optional: true, span: 1 },
    { name: 'initialExpectation', label: 'Your initial quoted expectation (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
    { name: 'companyBudget', label: 'Company budget, if disclosed (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
    { name: 'firstOffer', label: 'First offer (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
    { name: 'counterOffer', label: 'Your counteroffer (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
    { name: 'finalOffer', label: 'Final offer (LPA)', type: 'number', step: '0.01', span: 1, optional: true },
    { name: 'nextFollowUp', label: 'Next follow-up', type: 'date', span: 1, optional: true },
    { name: 'notes', label: 'Notes', type: 'textarea', rows: 3, optional: true },
  ];
}

function draftFollowUp(n: Negotiation) {
  return [
    `Hi${n.recruiterName ? ` ${n.recruiterName}` : ''},`,
    '',
    `Thank you for the update on the role at ${n.company}. I'm still very interested and wanted to follow up on our compensation discussion.`,
    n.counterOffer ? `As discussed, I'd be glad to move forward at ${fmtLpa(n.counterOffer)}.` : "I'd be glad to continue the conversation whenever convenient.",
    '',
    'Looking forward to hearing from you.',
  ].join('\n');
}

export function OffersTab({ profile, today }: { profile: SalaryProfile | null; today: string }) {
  const offers = useOffers();
  const negotiations = useNegotiations();
  const apps = applicationsApi.useList({ limit: 200 });
  const offerCrud = useSalaryCrud('offers', 'Offer');
  const negCrud = useSalaryCrud('negotiations', 'Discussion');
  const followUp = useFollowUpTask();
  const confirm = useConfirm();
  const [editOffer, setEditOffer] = useState<Offer | null | undefined>(undefined);
  const [editNeg, setEditNeg] = useState<Negotiation | null | undefined>(undefined);

  const appOptions = (apps.data?.items ?? []).map((a) => ({ value: a.id, label: `${a.companyName} — ${a.role}` }));
  const offerOptions = (offers.data?.items ?? []).map((o) => ({ value: o.id, label: `${o.company} — ${o.role}` }));
  const list = offers.data?.items ?? [];
  const current = profile?.currentCtc ?? null;

  const rows: { label: string; render: (o: Offer) => React.ReactNode; strong?: boolean }[] = [
    { label: 'Status', render: (o) => <Badge tone={OFFER_TONE[o.status] ?? 'slate'}>{salaryLabel(o.status)}</Badge> },
    { label: 'Location / mode', render: (o) => [o.location, o.workMode && salaryLabel(o.workMode)].filter(Boolean).join(' · ') || '—' },
    { label: 'Fixed salary', render: (o) => fmtLpa(o.fixedAnnual) },
    { label: 'Variable', render: (o) => fmtLpa(o.variableAnnual) },
    { label: 'Quoted CTC (fixed + variable)', render: (o) => fmtLpa(o.yearOne.quotedCtc) },
    { label: 'Guaranteed first-year cash', render: (o) => <span className="font-semibold text-emerald-700 dark:text-emerald-300">{fmtLpa(o.yearOne.guaranteed)}</span>, strong: true },
    { label: 'Conditional first-year pay', render: (o) => fmtLpa(o.yearOne.conditional) },
    { label: 'Equity estimate / year', render: (o) => (o.yearOne.equity ? fmtLpa(o.yearOne.equity) : '—') },
    {
      label: current ? 'Guaranteed cash vs current CTC' : 'Change vs current CTC',
      render: (o) => (current ? pctText(pctIncrease(current, o.yearOne.guaranteed)) : 'Add current CTC'),
    },
    { label: 'Joining bonus', render: (o) => fmtLpa(o.joiningBonus) },
    { label: 'Expiry', render: (o) => (o.expiryDate ? fmtDate(o.expiryDate) : '—') },
    { label: 'Job Tracker', render: (o) => (o.application ? `${o.application.company} · ${salaryLabel(o.application.status)}` : 'Not linked') },
    {
      label: 'Pros',
      render: (o) => (
        <ul className="list-disc space-y-0.5 pl-4 text-left">
          {[...(o.pros ?? []), ...o.flags.pros].map((p) => <li key={p}>{p}</li>)}
        </ul>
      ),
    },
    {
      label: 'Cons',
      render: (o) => (
        <ul className="list-disc space-y-0.5 pl-4 text-left">
          {[...(o.cons ?? []), ...o.flags.cons].map((p) => <li key={p}>{p}</li>)}
        </ul>
      ),
    },
    {
      label: 'Assumptions',
      render: (o) => (
        <ul className="list-disc space-y-0.5 pl-4 text-left text-muted-foreground">
          {o.yearOne.notes.map((p) => <li key={p}>{p}</li>)}
        </ul>
      ),
    },
    { label: 'Work-life balance', render: (o) => o.wlbNotes || '—' },
  ];

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Offer comparison"
          subtitle="Guaranteed cash is kept separate from variable, retention and equity. The highest CTC is not automatically the best offer."
          icon={<Briefcase className="size-5 text-primary" />}
          action={
            <Button size="sm" variant="gradient" onClick={() => setEditOffer(null)}>
              <Plus /> Add offer
            </Button>
          }
        />
        <div className="px-3 pb-5 sm:px-5">
          {offers.isLoading ? (
            <Skeleton className="h-40" />
          ) : offers.isError ? (
            <QueryError error={offers.error} onRetry={() => offers.refetch()} />
          ) : !list.length ? (
            <EmptyState icon={<Briefcase />} title="No offers recorded" description="Add real offers as you receive them, including verbal ones. Only record figures stated by the company." />
          ) : (
            <div className="scrollbar-thin overflow-x-auto">
              <table className="w-full min-w-[560px] border-separate border-spacing-0 text-sm">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 w-44 bg-card py-2 pr-3 text-left text-xs font-medium text-muted-foreground" />
                    {list.map((o) => (
                      <th key={o.id} className="min-w-48 border-b px-3 py-2 text-left align-top">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{o.company}</p>
                            <p className="truncate text-xs font-normal text-muted-foreground">{o.role}</p>
                          </div>
                          <div className="flex shrink-0">
                            <Button size="icon-sm" variant="ghost" aria-label={`Edit ${o.company} offer`} onClick={() => setEditOffer(o)}>
                              <Pencil />
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Delete ${o.company} offer`}
                              onClick={async () => {
                                if (await confirm({ message: `Delete the ${o.company} offer?` })) offerCrud.remove.mutate(o.id);
                              }}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label} className={r.strong ? 'bg-emerald-50/60 dark:bg-emerald-500/5' : undefined}>
                      <th scope="row" className="sticky left-0 z-10 border-b bg-card py-2 pr-3 text-left align-top text-xs font-medium text-muted-foreground">
                        {r.label}
                      </th>
                      {list.map((o) => (
                        <td key={o.id} className="border-b px-3 py-2 align-top text-xs">
                          {r.render(o)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Negotiation history"
          subtitle="What was quoted, offered and countered, linked to your Job Tracker"
          icon={<Handshake className="size-5 text-primary" />}
          action={
            <Button size="sm" variant="outline" onClick={() => setEditNeg(null)}>
              <Plus /> Log discussion
            </Button>
          }
        />
        <div className="px-3 pb-5 sm:px-5">
          {negotiations.isLoading ? (
            <Skeleton className="h-24" />
          ) : negotiations.isError ? (
            <QueryError error={negotiations.error} onRetry={() => negotiations.refetch()} />
          ) : !negotiations.data?.items.length ? (
            <p className="py-4 text-sm text-muted-foreground">No salary discussions logged yet.</p>
          ) : (
            <div className="scrollbar-thin overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b">
                    <th className="py-2 pr-3 font-medium">Company</th>
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Quoted</th>
                    <th className="py-2 pr-3 font-medium">Budget</th>
                    <th className="py-2 pr-3 font-medium">First offer</th>
                    <th className="py-2 pr-3 font-medium">Counter</th>
                    <th className="py-2 pr-3 font-medium">Final</th>
                    <th className="py-2 pr-3 font-medium">Follow-up</th>
                    <th className="py-2 pr-3 font-medium">Outcome</th>
                    <th className="py-2 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {negotiations.data.items.map((n) => (
                    <tr key={n.id} className="border-b last:border-0">
                      <td className="py-2 pr-3">
                        <p className="font-medium">{n.company}</p>
                        {n.application && <p className="text-[11px] text-muted-foreground">Job Tracker: {salaryLabel(n.application.status)}</p>}
                      </td>
                      <td className="py-2 pr-3 text-xs">{fmtDate(n.discussionDate)}</td>
                      <td className="py-2 pr-3 text-xs tabular-nums">{fmtLpa(n.initialExpectation)}</td>
                      <td className="py-2 pr-3 text-xs tabular-nums">{fmtLpa(n.companyBudget)}</td>
                      <td className="py-2 pr-3 text-xs tabular-nums">{fmtLpa(n.firstOffer)}</td>
                      <td className="py-2 pr-3 text-xs tabular-nums">{fmtLpa(n.counterOffer)}</td>
                      <td className="py-2 pr-3 text-xs tabular-nums">{fmtLpa(n.finalOffer)}</td>
                      <td className="py-2 pr-3 text-xs">{n.nextFollowUp ? fmtDate(n.nextFollowUp) : '—'}</td>
                      <td className="py-2 pr-3">
                        <Badge tone={OFFER_TONE[n.outcome] ?? 'slate'}>{salaryLabel(n.outcome)}</Badge>
                      </td>
                      <td className="py-2">
                        <div className="flex justify-end">
                          {n.nextFollowUp && (
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label="Add follow-up to My Schedule"
                              title="Add follow-up to My Schedule"
                              onClick={async () => {
                                if (await confirm({ title: 'Add follow-up task?', message: `Add a task to My Schedule on ${fmtDate(n.nextFollowUp)} to follow up with ${n.company}?`, confirmLabel: 'Add task', destructive: false })) {
                                  followUp.mutate(n.id);
                                }
                              }}
                            >
                              <CalendarPlus />
                            </Button>
                          )}
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label="Copy follow-up message"
                            title="Copy a draft follow-up message"
                            onClick={async () => {
                              const text = draftFollowUp(n);
                              if (
                                await confirm({
                                  title: 'Copy draft message?',
                                  message: `ProgressStack never sends messages for you. This copies a draft to your clipboard so you can review and send it yourself:\n\n${text}`,
                                  confirmLabel: 'Copy draft',
                                  destructive: false,
                                })
                              ) {
                                await navigator.clipboard?.writeText(text);
                              }
                            }}
                          >
                            <ClipboardCopy />
                          </Button>
                          <Button size="icon-sm" variant="ghost" aria-label={`Edit ${n.company} discussion`} onClick={() => setEditNeg(n)}>
                            <Pencil />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label={`Delete ${n.company} discussion`}
                            onClick={async () => {
                              if (await confirm({ message: `Delete the ${n.company} discussion?` })) negCrud.remove.mutate(n.id);
                            }}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Notice className="mt-3">Draft messages are only copied to your clipboard after you confirm. Nothing is sent to recruiters from ProgressStack.</Notice>
        </div>
      </Card>

      <FormSheet
        open={editOffer !== undefined}
        onOpenChange={(o) => !o && setEditOffer(undefined)}
        title={editOffer ? 'Edit offer' : 'Add offer'}
        description="Record what the company stated. Equity values are your estimate."
        schema={passthrough}
        fields={offerFields(appOptions)}
        loading={offerCrud.save.isPending}
        defaultValues={{
          company: editOffer?.company ?? '',
          role: editOffer?.role ?? '',
          applicationId: editOffer?.applicationId ?? '',
          location: editOffer?.location ?? '',
          workMode: editOffer?.workMode ?? '',
          status: editOffer?.status ?? 'received',
          expiryDate: editOffer?.expiryDate ?? '',
          joiningBonusClawback: editOffer?.joiningBonusClawback ?? '',
          retentionAfterMonths: editOffer?.retentionAfterMonths ?? '',
          vestingSchedule: editOffer?.vestingSchedule ?? '',
          equityNotes: editOffer?.equityNotes ?? '',
          benefits: editOffer?.benefits ?? '',
          joiningConstraints: editOffer?.joiningConstraints ?? '',
          wlbNotes: editOffer?.wlbNotes ?? '',
          prosText: (editOffer?.pros ?? []).join('\n'),
          consText: (editOffer?.cons ?? []).join('\n'),
          notes: editOffer?.notes ?? '',
          ...lpaFieldsOf(editOffer, OFFER_MONEY),
        }}
        onSubmit={async (values) => {
          const { prosText, consText, ...rest } = toPayload(values, OFFER_MONEY, ['retentionAfterMonths']);
          await offerCrud.save.mutateAsync({ id: editOffer?.id, data: { ...rest, pros: lines(prosText), cons: lines(consText) } });
          setEditOffer(undefined);
        }}
      />

      <FormSheet
        open={editNeg !== undefined}
        onOpenChange={(o) => !o && setEditNeg(undefined)}
        title={editNeg ? 'Edit discussion' : 'Log salary discussion'}
        schema={passthrough}
        fields={negotiationFields(appOptions, offerOptions)}
        loading={negCrud.save.isPending}
        defaultValues={{
          company: editNeg?.company ?? '',
          recruiterName: editNeg?.recruiterName ?? '',
          discussionDate: editNeg?.discussionDate ?? today,
          outcome: editNeg?.outcome ?? 'open',
          applicationId: editNeg?.applicationId ?? '',
          offerId: editNeg?.offerId ?? '',
          nextFollowUp: editNeg?.nextFollowUp ?? '',
          notes: editNeg?.notes ?? '',
          ...lpaFieldsOf(editNeg, NEG_MONEY),
        }}
        onSubmit={async (values) => {
          await negCrud.save.mutateAsync({ id: editNeg?.id, data: toPayload(values, NEG_MONEY) });
          setEditNeg(undefined);
        }}
      />
    </div>
  );
}
