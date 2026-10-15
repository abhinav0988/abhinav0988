import { fmtLpa, pctIncrease, salaryLabel } from '@progressstack/shared';
import { Stack as RouterStack, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, Share, View } from 'react-native';
import { describeError } from '@/core/api/client';
import { fmtDate } from '@/core/format';
import { useDeleteResource } from '@/features/resources/hooks';
import { getResource } from '@/features/resources/registry';
import { useFollowUpTask, useNegotiations, useOffers, useSalaryProfile, type Negotiation, type Offer } from '@/features/salary/api';
import { Bullets, KeyValue, Notice, OFFER_TONE, pctText } from '@/features/salary/components';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { confirm, notify } from '@/ui/confirm';
import { Badge, Card, Divider, IconButton, Row, SectionHeader, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

const COLUMN = 260;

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

function OfferColumn({ o, current, onEdit, onDelete }: { o: Offer; current: number | null; onEdit: () => void; onDelete: () => void }) {
  const { colors } = useTheme();
  const rows: [string, ReactNode][] = [
    ['Location / mode', [o.location, o.workMode && salaryLabel(o.workMode)].filter(Boolean).join(' · ') || '—'],
    ['Fixed salary', fmtLpa(o.fixedAnnual)],
    ['Variable', fmtLpa(o.variableAnnual)],
    ['Quoted CTC (fixed + variable)', fmtLpa(o.yearOne.quotedCtc)],
    ['Conditional first-year pay', fmtLpa(o.yearOne.conditional)],
    ['Equity estimate / year', o.yearOne.equity ? fmtLpa(o.yearOne.equity) : '—'],
    [current ? 'Guaranteed cash vs current CTC' : 'Change vs current CTC', current ? pctText(pctIncrease(current, o.yearOne.guaranteed)) : 'Add current CTC'],
    ['Joining bonus', fmtLpa(o.joiningBonus)],
    ['Expiry', o.expiryDate ? fmtDate(o.expiryDate) : '—'],
    ['Job Tracker', o.application ? `${o.application.company} · ${salaryLabel(o.application.status)}` : 'Not linked'],
    ['Work-life balance', o.wlbNotes || '—'],
  ];
  const pros = [...(o.pros ?? []), ...o.flags.pros];
  const cons = [...(o.cons ?? []), ...o.flags.cons];
  return (
    <Card style={{ width: COLUMN }} testID={`offer-${o.id}`}>
      <Stack gap={space.sm}>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text weight="700" numberOfLines={1}>
              {o.company}
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {o.role}
            </Text>
          </View>
          <IconButton icon="create-outline" label={`Edit ${o.company} offer`} onPress={onEdit} />
          <IconButton icon="trash-outline" label={`Delete ${o.company} offer`} onPress={onDelete} />
        </Row>
        <Badge label={salaryLabel(o.status)} tone={OFFER_TONE[o.status] ?? 'neutral'} />
        <View style={{ backgroundColor: colors.successSoft, borderRadius: 8, padding: space.sm }}>
          <Text variant="caption" tone="muted">
            Guaranteed first-year cash
          </Text>
          <Text variant="heading" tone="success">
            {fmtLpa(o.yearOne.guaranteed)}
          </Text>
        </View>
        {rows.map(([label, value]) => (
          <KeyValue key={label} label={label} value={value} />
        ))}
        <Divider />
        <Text variant="small" weight="700">
          Pros
        </Text>
        {pros.length ? <Bullets items={pros} /> : <Text variant="caption" tone="faint">—</Text>}
        <Text variant="small" weight="700">
          Cons
        </Text>
        {cons.length ? <Bullets items={cons} /> : <Text variant="caption" tone="faint">—</Text>}
        {o.yearOne.notes.length ? (
          <>
            <Text variant="small" weight="700">
              Assumptions
            </Text>
            <Bullets items={o.yearOne.notes} />
          </>
        ) : null}
      </Stack>
    </Card>
  );
}

function NegotiationCard({ n, onEdit, onDelete }: { n: Negotiation; onEdit: () => void; onDelete: () => void }) {
  const followUp = useFollowUpTask();
  return (
    <Card>
      <Stack gap={space.xs}>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text weight="700">{n.company}</Text>
            <Text variant="caption" tone="muted">
              {fmtDate(n.discussionDate)}
              {n.application ? ` · Job Tracker: ${salaryLabel(n.application.status)}` : ''}
            </Text>
          </View>
          <Badge label={salaryLabel(n.outcome)} tone={OFFER_TONE[n.outcome] ?? 'neutral'} />
        </Row>
        <KeyValue label="Quoted" value={fmtLpa(n.initialExpectation)} />
        <KeyValue label="Budget" value={fmtLpa(n.companyBudget)} />
        <KeyValue label="First offer" value={fmtLpa(n.firstOffer)} />
        <KeyValue label="Counter" value={fmtLpa(n.counterOffer)} />
        <KeyValue label="Final" value={fmtLpa(n.finalOffer)} />
        <KeyValue label="Follow-up" value={n.nextFollowUp ? fmtDate(n.nextFollowUp) : '—'} />
        <Row style={{ justifyContent: 'flex-end' }}>
          {n.nextFollowUp ? (
            <IconButton
              icon="calendar-outline"
              label="Add follow-up to My Schedule"
              onPress={async () => {
                if (await confirm('Add follow-up task?', `Add a task to My Schedule on ${fmtDate(n.nextFollowUp)} to follow up with ${n.company}?`, 'Add task', false)) {
                  followUp.mutate(n.id, { onSuccess: (r) => notify('Follow-up added', `Added to My Schedule for ${fmtDate(r.dueDate)}.`) });
                }
              }}
            />
          ) : null}
          <IconButton
            icon="share-outline"
            label="Share a draft follow-up message"
            onPress={async () => {
              const text = draftFollowUp(n);
              if (await confirm('Share draft message?', `ProgressStack never sends messages for you. This opens your share sheet so you can review and send it yourself:\n\n${text}`, 'Share draft', false)) {
                Share.share({ message: text }).catch((e) => notify('Could not share', describeError(e)));
              }
            }}
          />
          <IconButton icon="create-outline" label={`Edit ${n.company} discussion`} onPress={onEdit} />
          <IconButton icon="trash-outline" label={`Delete ${n.company} discussion`} onPress={onDelete} />
        </Row>
      </Stack>
    </Card>
  );
}

/** Website Offers & History tab: side-by-side offer comparison and the negotiation log. */
export default function SalaryOffers() {
  const router = useRouter();
  const offers = useOffers();
  const negotiations = useNegotiations();
  const profile = useSalaryProfile();
  const removeOffer = useDeleteResource(getResource('salary-offers')!);
  const removeNeg = useDeleteResource(getResource('salary-negotiations')!);
  const current = profile.data?.profile?.currentCtc ?? null;
  const list = offers.data?.items ?? [];
  const edit = (resource: string, id?: string) => router.push({ pathname: '/r/[resource]/edit', params: id ? { resource, id } : { resource } });

  return (
    <Screen testID="salary-offers-screen" onRefresh={() => Promise.all([offers.refetch(), negotiations.refetch(), profile.refetch()])}>
      <RouterStack.Screen options={{ title: 'Offers & history' }} />
      <SectionHeader title="Offer comparison" action="Add offer" onAction={() => edit('salary-offers')} />
      <Text variant="caption" tone="muted">
        Guaranteed cash is kept separate from variable, retention and equity. The highest CTC is not automatically the best offer.
      </Text>
      {offers.isLoading ? (
        <LoadingState rows={3} />
      ) : offers.isError ? (
        <ErrorState error={offers.error} onRetry={() => offers.refetch()} />
      ) : !list.length ? (
        <EmptyState
          icon="briefcase-outline"
          title="No offers recorded"
          body="Add real offers as you receive them, including verbal ones. Only record figures stated by the company."
          actionLabel="Add offer"
          onAction={() => edit('salary-offers')}
        />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={list.length > 1} contentContainerStyle={{ gap: space.sm, paddingRight: space.sm }} accessibilityLabel="Offers side by side">
          {list.map((o) => (
            <OfferColumn
              key={o.id}
              o={o}
              current={current}
              onEdit={() => edit('salary-offers', o.id)}
              onDelete={async () => {
                if (await confirm('Delete offer?', `Delete the ${o.company} offer?`)) removeOffer.mutate(o.id);
              }}
            />
          ))}
        </ScrollView>
      )}

      <SectionHeader title="Negotiation history" action="Log discussion" onAction={() => edit('salary-negotiations')} />
      <Text variant="caption" tone="muted">
        What was quoted, offered and countered, linked to your Job Tracker
      </Text>
      {negotiations.isLoading ? (
        <LoadingState rows={2} />
      ) : negotiations.isError ? (
        <ErrorState error={negotiations.error} onRetry={() => negotiations.refetch()} />
      ) : !negotiations.data?.items.length ? (
        <Text tone="muted">No salary discussions logged yet.</Text>
      ) : (
        <Stack gap={space.sm}>
          {negotiations.data.items.map((n) => (
            <NegotiationCard
              key={n.id}
              n={n}
              onEdit={() => edit('salary-negotiations', n.id)}
              onDelete={async () => {
                if (await confirm('Delete discussion?', `Delete the ${n.company} discussion?`)) removeNeg.mutate(n.id);
              }}
            />
          ))}
        </Stack>
      )}
      <Notice>Draft messages only open your share sheet after you confirm. Nothing is sent to recruiters from ProgressStack.</Notice>
    </Screen>
  );
}
