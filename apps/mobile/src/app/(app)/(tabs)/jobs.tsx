import { labelOf } from '@progressstack/shared';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useGet } from '@/core/api/useGet';
import { fmtDateTime } from '@/core/format';
import type { DashboardData } from '@/features/dashboard/types';
import { STATUS_GROUPS } from '@/features/dashboard/types';
import { HubList } from '@/features/shell/HubList';
import { TabHeader } from '@/features/shell/TabHeader';
import { space } from '@/theme/tokens';
import { ShareBar } from '@/ui/charts';
import { Badge, Card, SectionHeader, Stack, StatCard, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, Skeleton } from '@/ui/states';

export default function JobTracker() {
  const router = useRouter();
  const q = useGet<DashboardData>('/dashboard');
  const d = q.data;
  const parts = d ? STATUS_GROUPS.map((g) => ({ label: g.label, color: g.color, value: g.statuses.reduce((s, st) => s + (d.statusCounts[st] ?? 0), 0) })) : [];
  return (
    <Screen topInset testID="jobs-screen" onRefresh={() => q.refetch()}>
      <TabHeader title="Job Tracker" subtitle="Companies, applications, interviews and offers." />
      {q.isError && !d ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : null}
      {d ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <StatCard icon="business-outline" label="Companies applied" value={d.kpis.companiesApplied} onPress={() => router.push('/r/companies')} />
            <StatCard icon="people-outline" label="Upcoming interviews" value={d.kpis.upcomingInterviews} onPress={() => router.push('/r/interviews')} />
            <StatCard icon="trophy-outline" label="Offers / selected" value={d.kpis.offers} onPress={() => router.push('/salary/offers')} />
            <StatCard icon="close-circle-outline" label="Rejected" value={d.kpis.rejected} />
          </View>
          {parts.some((p) => p.value) ? (
            <Card>
              <SectionHeader title="Pipeline" action="Analytics" onAction={() => router.push('/analytics?section=applications')} />
              <View style={{ marginTop: space.md }}>
                <ShareBar parts={parts} />
              </View>
            </Card>
          ) : null}
          {d.upcomingInterviews.length ? (
            <Card>
              <SectionHeader title="Next interviews" action="View all" onAction={() => router.push('/r/interviews')} />
              <Stack gap={space.sm} style={{ marginTop: space.sm }}>
                {d.upcomingInterviews.map((i) => (
                  <Card key={i.id} style={{ padding: space.md }} onPress={() => router.push(`/r/interviews/${i.id}`)} accessibilityLabel={`Interview with ${i.companyName}`}>
                    <Text weight="600">{i.companyName}</Text>
                    <Text variant="caption" tone="muted">
                      {labelOf(i.round)} · {fmtDateTime(i.scheduledAt)}
                    </Text>
                    <View style={{ marginTop: 4 }}>
                      <Badge label={labelOf(i.mode)} tone="info" />
                    </View>
                  </Card>
                ))}
              </Stack>
            </Card>
          ) : null}
        </>
      ) : !q.isError ? (
        <Skeleton height={120} />
      ) : null}
      <HubList
        title="Pipeline"
        links={[
          { label: 'Companies', description: 'Targets, ratings and contacts', icon: 'business-outline', href: '/r/companies', testID: 'hub-companies' },
          { label: 'Applications', description: 'Status, timeline and documents', icon: 'document-text-outline', href: '/r/applications', testID: 'hub-applications' },
          { label: 'Interviews', description: 'Rounds, prep and outcomes', icon: 'people-outline', href: '/r/interviews', testID: 'hub-interviews' },
        ]}
      />
      <HubList
        title="Compensation"
        links={[
          { label: 'Salary Intelligence', description: 'Profile, market data, offers and negotiation', icon: 'cash-outline', href: '/salary', testID: 'hub-salary' },
          { label: 'Offers', description: 'Compare offers side by side', icon: 'git-compare-outline', href: '/salary/offers' },
        ]}
      />
    </Screen>
  );
}
