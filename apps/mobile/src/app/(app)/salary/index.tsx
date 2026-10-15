import { IllustratedHeader } from '@/ui/IllustratedHeader';
import { fmtLpa, pctIncrease, SALARY_TYPES, salaryLabel, type SalaryType } from '@progressstack/shared';
import { Stack as RouterStack, useRouter, type Href } from 'expo-router';
import { View } from 'react-native';
import { fmtDate } from '@/core/format';
import { useBenchmarks, useOffers, useRoadmap, useSalaryFilters, useSummary, type Summary } from '@/features/salary/api';
import { Bullets, Calculator, FreshnessBadge, KeyValue, Notice, OFFER_TONE, pctText, RangeChart, ScenarioCard, signedLpa, SourceLink } from '@/features/salary/components';
import { HubList } from '@/features/shell/HubList';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { HBarList } from '@/ui/charts';
import { Badge, Button, Card, Divider, Icon, Row, SectionHeader, Segmented, Stack, StatCard, Text, type IconName } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

const SHORT_TYPE: Record<SalaryType, string> = { fixed: 'Fixed', total_cash: 'Total cash', total_comp: 'Total comp' };

function Kpis({ s }: { s: Summary }) {
  const router = useRouter();
  const e = s.engine;
  const type = e.salaryType;
  // Targets and current pay are only subtracted when they measure the same thing (website rule).
  const ownTarget = type === 'total_cash' ? (s.profile?.targetCtc ?? null) : null;
  const target = ownTarget ?? e.scenarios.find((x) => x.key === 'target')?.annual ?? null;
  const base = ownTarget ? (s.profile?.currentCtc ?? null) : e.current;
  const increase = target != null && base ? target - base : null;
  const cards: { key: string; label: string; value: string; hint: string; icon: IconName; href: Href }[] = [
    {
      key: 'current',
      label: type === 'fixed' && e.current ? e.currentLabel : 'Current CTC',
      value: e.current ? fmtLpa(e.current) : 'Not set',
      hint: s.profile ? (s.profile.confirmed ? 'Confirmed by you' : 'Unconfirmed') : 'Add your profile',
      icon: 'wallet-outline',
      href: '/salary/profile',
    },
    {
      key: 'target',
      label: type === 'fixed' ? 'Target fixed pay' : 'Target CTC',
      value: target ? fmtLpa(target) : 'Not set',
      hint: !ownTarget && target != null ? 'Market-based target scenario' : ownTarget ? 'Your target' : 'Set a target or add benchmarks',
      icon: 'flag-outline',
      href: '/salary/profile',
    },
    {
      key: 'increase',
      label: 'Potential increase',
      value: increase != null ? signedLpa(increase) : '—',
      hint: increase != null ? `${pctText(pctIncrease(base, target))} vs current` : 'Needs current and target',
      icon: 'trending-up-outline',
      href: '/salary/profile',
    },
    {
      key: 'market',
      label: 'Market benchmark range',
      value: e.market ? `${fmtLpa(e.market.low)} – ${fmtLpa(e.market.high)}` : 'Insufficient data',
      hint: e.market ? `${e.market.count} comparable · ${salaryLabel(type)}` : `${s.benchmarkCount} benchmark${s.benchmarkCount === 1 ? '' : 's'} recorded`,
      icon: 'stats-chart-outline',
      href: '/salary/market',
    },
    { key: 'offers', label: 'Active offers', value: String(s.offers.active), hint: `${s.offers.total} offer${s.offers.total === 1 ? '' : 's'} recorded`, icon: 'briefcase-outline', href: '/salary/offers' },
    { key: 'readiness', label: 'Negotiation readiness', value: `${s.readiness.done}/${s.readiness.total}`, hint: 'Preparation steps done', icon: 'trophy-outline', href: '/salary/practice' },
  ];
  return (
    <Row wrap gap={space.sm}>
      {cards.map((c) => (
        <StatCard key={c.key} testID={`salary-card-${c.key}`} label={c.label} value={c.value} hint={c.hint} icon={c.icon} onPress={() => router.push(c.href)} />
      ))}
    </Row>
  );
}

function Comparison({ s }: { s: Summary }) {
  const router = useRouter();
  const benchmarks = useBenchmarks();
  const e = s.engine;
  const used = new Set(e.used);
  const usedRows = (benchmarks.data?.items ?? []).filter((b) => used.has(b.id));
  return (
    <Card>
      <Stack gap={space.md}>
        <SectionHeader title="Salary comparison" action="Market research" onAction={() => router.push('/salary/market')} />
        <Text variant="caption" tone="muted">
          {salaryLabel(e.salaryType)} · your pay against comparable benchmarks
        </Text>
        {benchmarks.isLoading ? (
          <LoadingState rows={2} />
        ) : !usedRows.length ? (
          <EmptyState
            compact
            icon="stats-chart-outline"
            title="Insufficient market data"
            body={e.reasons.join(' ') || 'Add dated benchmarks to compare your pay.'}
            actionLabel="Add benchmarks"
            onAction={() => router.push('/salary/market')}
          />
        ) : (
          <RangeChart
            current={e.current}
            target={e.salaryType === 'total_cash' ? s.profile?.targetCtc : null}
            rows={[
              ...usedRows.map((b) => ({
                key: b.id,
                label: `${b.role}${b.company ? ` · ${b.company}` : ''}`,
                sub: `${salaryLabel(b.source)} · ${b.location} · ${fmtDate(b.retrievedDate)}`,
                min: b.minAnnual,
                mid: b.medianAnnual,
                max: b.maxAnnual,
              })),
              ...(e.market
                ? [{ key: 'market', label: 'Comparable range', sub: `Median of ${e.market.count} benchmarks`, min: e.market.low, mid: e.market.mid, max: e.market.high, highlight: true }]
                : []),
            ]}
          />
        )}
        {e.status === 'ok' ? (
          <Row wrap gap={space.sm}>
            {e.scenarios.map((sc) => (
              <ScenarioCard key={sc.key} s={sc} />
            ))}
          </Row>
        ) : usedRows.length > 0 ? (
          <Notice tone="warn" title="Not enough evidence for salary scenarios">
            {e.reasons.join(' ')}
          </Notice>
        ) : null}
        {e.manualTarget ? (
          <Text variant="small" tone="muted">
            Your own target of {fmtLpa(e.manualTarget.annual)} ({pctText(e.manualTarget.pct)}) is {e.manualTarget.position}.
          </Text>
        ) : null}
        {e.verified.length || e.assumptions.length ? (
          <Stack gap={space.xs}>
            <Text variant="small" weight="700">
              Verified by you
            </Text>
            {e.verified.length ? <Bullets items={e.verified} /> : <Text variant="caption" tone="muted">Nothing confirmed yet.</Text>}
            <Text variant="small" weight="700">
              Assumptions
            </Text>
            {e.assumptions.length ? <Bullets items={e.assumptions} tone="warning" /> : <Text variant="caption" tone="muted">None.</Text>}
          </Stack>
        ) : null}
      </Stack>
    </Card>
  );
}

function Insights({ s }: { s: Summary }) {
  const router = useRouter();
  const offers = useOffers();
  const roadmap = useRoadmap();
  const gaps = (roadmap.data?.items ?? []).filter((i) => i.status !== 'strong').slice(0, 4);
  return (
    <>
      <Card onPress={() => router.push('/salary/profile')} accessibilityLabel="Resume analysis">
        <SectionHeader title="Resume analysis" />
        {s.resume ? (
          <>
            <Text variant="display">
              {s.resume.alignment.employer}
              <Text tone="muted">/{s.resume.alignment.coreTotal}</Text>
            </Text>
            <Text variant="caption" tone="muted">
              core backend skills with employer evidence
            </Text>
            <Text variant="caption" tone="muted">
              {s.resume.alignment.projectOnly} projects only · {s.resume.alignment.listedOnly} listed only · {s.resume.alignment.missing} not found
            </Text>
          </>
        ) : (
          <Text tone="muted">Analyse your resume to see strengths and gaps.</Text>
        )}
      </Card>

      <Card>
        <SectionHeader title="Market insights" />
        {s.demand.skills.length ? (
          <>
            <Text variant="caption" tone="muted" style={{ marginBottom: space.sm }}>
              Skills in {s.demand.posts} saved job descriptions
            </Text>
            <HBarList items={s.demand.skills.slice(0, 7).map((x) => ({ key: x.key, label: x.label, value: x.pct, right: `${x.pct}%` }))} max={100} />
          </>
        ) : (
          <Text tone="muted">Save real job descriptions in Market research to see which skills employers ask for.</Text>
        )}
      </Card>

      <Card>
        <SectionHeader title="Negotiation practice" action="Start practice" onAction={() => router.push('/salary/practice')} />
        <Text variant="heading">
          {s.practice.scenariosPracticed}
          <Text tone="muted">/10 scenarios practised</Text>
        </Text>
        <Text variant="caption" tone="muted">
          {s.practice.attempts} attempts · {s.practice.strongScenarios} scenarios with a best score of 70+
        </Text>
      </Card>

      <Card>
        <SectionHeader title="Offer comparison" action="Compare" onAction={() => router.push('/salary/offers')} />
        {!offers.data?.items.length ? (
          <Text tone="muted">No offers recorded.</Text>
        ) : (
          <Stack gap={space.sm}>
            {offers.data.items.slice(0, 5).map((o) => (
              <Row key={o.id}>
                <View style={{ flex: 1 }}>
                  <Text weight="600" numberOfLines={1}>
                    {o.company}
                  </Text>
                  <Text variant="caption" tone="muted">
                    Fixed {fmtLpa(o.fixedAnnual)} · guaranteed yr 1 {fmtLpa(o.yearOne.guaranteed)}
                  </Text>
                </View>
                <Badge label={salaryLabel(o.status)} tone={OFFER_TONE[o.status] ?? 'neutral'} />
              </Row>
            ))}
          </Stack>
        )}
      </Card>

      <Card>
        <SectionHeader title="Career growth roadmap" action="Open" onAction={() => router.push('/salary/roadmap')} />
        {roadmap.isLoading ? (
          <LoadingState rows={2} />
        ) : !gaps.length ? (
          <Text tone="muted">No open skill gaps.</Text>
        ) : (
          <Stack gap={space.sm}>
            {gaps.map((i, n) => (
              <Row key={i.key} style={{ alignItems: 'flex-start' }}>
                <Text weight="700" tone="primary">
                  {n + 1}.
                </Text>
                <View style={{ flex: 1 }}>
                  <Text weight="600">{i.label}</Text>
                  <Text variant="caption" tone="muted">
                    {i.reason}
                  </Text>
                </View>
              </Row>
            ))}
          </Stack>
        )}
      </Card>

      <Card>
        <SectionHeader title="Latest market research" />
        <Text variant="caption" tone="muted" style={{ marginBottom: space.sm }}>
          {s.benchmarkCount} benchmark{s.benchmarkCount === 1 ? '' : 's'} recorded
        </Text>
        {!s.latestBenchmarks.length ? (
          <Text tone="muted">No benchmarks recorded yet.</Text>
        ) : (
          <Stack gap={space.sm}>
            {s.latestBenchmarks.map((b) => (
              <Row key={b.id} style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text weight="600" numberOfLines={1}>
                    {b.role}
                  </Text>
                  <Row gap={4} wrap>
                    <SourceLink b={b} />
                    <Text variant="caption" tone="muted">
                      · {b.location} · {fmtDate(b.retrievedDate)}
                    </Text>
                  </Row>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text variant="small" weight="600">
                    {fmtLpa(b.medianAnnual ?? b.maxAnnual ?? b.minAnnual)}
                  </Text>
                  <FreshnessBadge value={b.freshness} />
                </View>
              </Row>
            ))}
          </Stack>
        )}
      </Card>

      <Card>
        <SectionHeader title="Negotiation history" action="All" onAction={() => router.push('/salary/offers')} />
        {!s.negotiations.length ? (
          <Text tone="muted">No discussions logged.</Text>
        ) : (
          <Stack gap={space.sm}>
            {s.negotiations.map((n) => (
              <Row key={n.id}>
                <View style={{ flex: 1 }}>
                  <Text weight="600" numberOfLines={1}>
                    {n.company}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {fmtDate(n.discussionDate)} · quoted {fmtLpa(n.initialExpectation)} · offered {fmtLpa(n.finalOffer ?? n.firstOffer)}
                  </Text>
                </View>
                <Badge label={salaryLabel(n.outcome)} tone={OFFER_TONE[n.outcome] ?? 'neutral'} />
              </Row>
            ))}
          </Stack>
        )}
      </Card>
    </>
  );
}

function Readiness({ s }: { s: Summary }) {
  const { colors } = useTheme();
  return (
    <Card>
      <SectionHeader title="Negotiation readiness" />
      <Stack gap={space.sm}>
        {s.readiness.items.map((r, i) => (
          <View key={r.key}>
            {i ? <Divider /> : null}
            <Row style={{ alignItems: 'flex-start', paddingTop: i ? space.sm : 0 }}>
              <Icon name={r.done ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={r.done ? colors.success : colors.textFaint} />
              <View style={{ flex: 1 }}>
                <Text variant="small" weight="600">
                  {r.label}
                </Text>
                <Text variant="caption" tone="muted">
                  {r.detail}
                </Text>
              </View>
            </Row>
          </View>
        ))}
      </Stack>
    </Card>
  );
}

/** Salary Intelligence hub: the website Overview tab plus links to the other five tabs. */
export default function SalaryHome() {
  const router = useRouter();
  const { type, roles, setType } = useSalaryFilters();
  const q = useSummary(type, roles);
  const s = q.data;

  return (
    <Screen testID="salary-screen" onRefresh={() => q.refetch()}>
      <IllustratedHeader title="Salary Intelligence" category="salary-intelligence" />
      <RouterStack.Screen options={{ title: 'Salary Intelligence' }} />
      <Text tone="muted">Understand your market value, prepare for HR discussions and plan the skills behind your next raise.</Text>
      <Stack gap={4}>
        <Text variant="caption" tone="muted">
          Compare
        </Text>
        <Segmented value={type} options={SALARY_TYPES.map((t) => ({ value: t, label: SHORT_TYPE[t] }))} onChange={setType} />
        <Text variant="caption" tone="faint">
          {salaryLabel(type)}
        </Text>
        {roles.length ? (
          <Text variant="caption" tone="muted">
            Market roles filtered in Market research ({roles.length}).
          </Text>
        ) : null}
      </Stack>

      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !s ? (
        <LoadingState rows={6} />
      ) : (
        <>
          <Kpis s={s} />
          {!s.profile ? (
            <Notice tone="warn" title="Start with your salary profile">
              Nothing here is pre-filled from guesses. Enter your current pay and confirm it in My profile so calculations use your verified numbers.
            </Notice>
          ) : null}
          {!s.profile ? <Button title="Add salary profile" icon="person-add-outline" onPress={() => router.push('/salary/profile')} /> : null}
          <HubList
            title="Salary tools"
            links={[
              { label: 'My profile & resume', description: 'Current pay, targets and resume evidence', icon: 'person-circle-outline', href: '/salary/profile', testID: 'salary-profile-link' },
              { label: 'Market research', description: 'Benchmarks, filters and job descriptions', icon: 'stats-chart-outline', href: '/salary/market' },
              { label: 'HR negotiation practice', description: '10 scenarios with rule-based feedback', icon: 'chatbubbles-outline', href: '/salary/practice' },
              { label: 'Offers & history', description: 'Compare offers and log discussions', icon: 'git-compare-outline', href: '/salary/offers' },
              { label: 'Growth roadmap', description: 'Plan the skills behind your next raise', icon: 'trail-sign-outline', href: '/salary/roadmap' },
            ]}
          />
          <Comparison s={s} />
          <Calculator profile={s.profile} scenarios={s.engine.scenarios} />
          <Insights s={s} />
          <Readiness s={s} />
          <KeyValue label="Data as of" value={fmtDate(s.today)} />
        </>
      )}
    </Screen>
  );
}
