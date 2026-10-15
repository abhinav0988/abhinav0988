import { labelOf } from '@progressstack/shared';
import { Stack as RouterStack, useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { fmtDate, fmtMinutes, fmtTime } from '@/core/format';
import { toneOf } from '@/features/resources/tones';
import { useInsights } from '@/features/schedule/api';
import type { ScheduleItem } from '@/features/schedule/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { BarChart } from '@/ui/charts';
import { Badge, Card, Row, SectionHeader, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, LoadingState } from '@/ui/states';

function Num({ label, value, tone }: { label: string; value: number; tone?: 'success' | 'danger' | 'warning' }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexGrow: 1, minWidth: '30%', backgroundColor: colors.muted, borderRadius: radius.sm, padding: space.sm, alignItems: 'center' }}>
      <Text variant="title" tone={tone}>
        {value}
      </Text>
      <Text variant="caption" tone="muted" center>
        {label}
      </Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap={6}>
      <Text variant="caption" weight="700" tone="muted" style={{ textTransform: 'uppercase' }}>
        {title}
      </Text>
      {children}
    </Stack>
  );
}

function Line({ left, right, href }: { left: string; right: ReactNode; href?: Href }) {
  const router = useRouter();
  return (
    <Pressable disabled={!href} onPress={() => href && router.push(href)} accessibilityRole={href ? 'button' : 'text'} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 32 }}>
      <Text variant="small" numberOfLines={1} style={{ flex: 1 }} tone={href ? 'primary' : 'default'}>
        {left}
      </Text>
      {typeof right === 'string' ? (
        <Text variant="caption" tone="muted">
          {right}
        </Text>
      ) : (
        right
      )}
    </Pressable>
  );
}

const Muted = ({ children }: { children: string }) => (
  <Text variant="small" tone="muted">
    {children}
  </Text>
);

function NextTask({ label, item }: { label: string; item: ScheduleItem | null }) {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.muted, borderRadius: radius.md, padding: space.md }}>
      <Text variant="caption" tone="muted">
        {label}
      </Text>
      {item ? (
        <Text weight="600" onPress={() => router.push(`/schedule/task/${item.id}`)}>
          {item.title}{' '}
          <Text variant="caption" tone="muted">
            {item.dueDate ? fmtDate(item.dueDate) : ''} {item.dueTime ? fmtTime(item.dueTime) : ''}
          </Text>
        </Text>
      ) : (
        <Muted>Nothing scheduled in the next two weeks.</Muted>
      )}
    </View>
  );
}

export default function Insights() {
  const router = useRouter();
  const q = useInsights();
  return (
    <Screen testID="insights-screen" onRefresh={() => q.refetch()}>
      <RouterStack.Screen options={{ title: 'Progress' }} />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data ? (
        <LoadingState />
      ) : (
        (() => {
          const { weakPoints: wp, communication: cm, interview: iv } = q.data;
          return (
            <>
              <Card>
                <SectionHeader title="Weak points" action="Open" onAction={() => router.push('/r/weak-points')} />
                <Text variant="caption" tone="muted">
                  Progress only changes through recorded assessments.
                </Text>
                <Stack style={{ marginTop: space.md }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
                    <Num label="Total" value={wp.total} />
                    <Num label="Active" value={wp.active} tone="warning" />
                    <Num label="Improving" value={wp.improving} tone="success" />
                    <Num label="Resolved" value={wp.resolved} tone="success" />
                    <Num label="Reassess (7d)" value={wp.pendingReassessments} tone="danger" />
                    <Num label="Revisions due" value={wp.upcomingRevisions.length} />
                  </View>
                  {wp.reviseNext ? (
                    <Card style={{ padding: space.md }} onPress={() => router.push(`/r/weak-points/${wp.reviseNext!.id}`)} accessibilityLabel={`Revise next: ${wp.reviseNext.title}`}>
                      <Text variant="caption" tone="muted">
                        Revise next
                      </Text>
                      <Text weight="600">{wp.reviseNext.title}</Text>
                      <Row wrap style={{ marginTop: 4 }}>
                        {wp.reviseNext.priority ? <Badge label={labelOf(wp.reviseNext.priority)} tone={toneOf(wp.reviseNext.priority)} /> : null}
                        <Badge label={labelOf(wp.reviseNext.status)} tone={toneOf(wp.reviseNext.status)} />
                        {wp.reviseNext.nextReviewDate ? <Text variant="caption" tone="muted">Review {fmtDate(wp.reviseNext.nextReviewDate)}</Text> : null}
                      </Row>
                    </Card>
                  ) : (
                    <Muted>No open weak points.</Muted>
                  )}
                  <Section title="Upcoming revision sessions">
                    {wp.upcomingRevisions.length ? (
                      wp.upcomingRevisions.map((r) => <Line key={r.id} left={r.title} right={`${fmtDate(r.date)}${r.time ? ` ${fmtTime(r.time)}` : ''}`} href={`/schedule/task/${r.id}`} />)
                    ) : (
                      <Muted>No revision tasks scheduled.</Muted>
                    )}
                  </Section>
                  <Section title="Score change (first → latest assessment)">
                    {wp.improvement.length ? (
                      wp.improvement.slice(0, 5).map((p) => (
                        <Line
                          key={p.id}
                          left={p.title}
                          href={`/r/weak-points/${p.id}`}
                          right={
                            <Text variant="caption" tone={p.last >= p.first ? 'success' : 'danger'}>
                              {p.first} → {p.last}
                            </Text>
                          }
                        />
                      ))
                    ) : (
                      <Muted>Not assessed yet. Two or more scored attempts on a weak point are needed.</Muted>
                    )}
                  </Section>
                </Stack>
              </Card>

              <Card>
                <SectionHeader title="Communication · this week" action="Open" onAction={() => router.push('/r/communication')} />
                <Stack style={{ marginTop: space.md }}>
                  <View style={{ flexDirection: 'row', gap: space.xs }}>
                    <Num label="Planned" value={cm.planned} />
                    <Num label="Completed" value={cm.completed} tone="success" />
                    <Num label="Missed" value={cm.missed} tone="danger" />
                  </View>
                  <Text variant="small">
                    Practice time: <Text weight="700">{fmtMinutes(cm.taskMinutes + cm.entryMinutes)}</Text>
                    <Text variant="small" tone="muted">
                      {' '}
                      ({fmtMinutes(cm.taskMinutes)} from tasks, {fmtMinutes(cm.entryMinutes)} from {cm.entriesPracticed} practice entries)
                    </Text>
                  </Text>
                  <Section title="Recent assessments">
                    {cm.recentAssessments.length ? cm.recentAssessments.map((a) => <Line key={a.id} left={a.concept} right={`${a.score}/100`} />) : <Muted>Not assessed</Muted>}
                  </Section>
                  <Section title="Weekly average score">
                    {cm.trend ? <BarChart title="Weekly average communication score" data={cm.trend.map((t) => ({ label: fmtDate(t.week).slice(0, 6), value: t.avg, color: '#06B6D4' }))} /> : <Muted>Not assessed</Muted>}
                  </Section>
                  <NextTask label="Next communication task" item={cm.next} />
                </Stack>
              </Card>

              <Card>
                <SectionHeader title="Interview preparation" action="Open" onAction={() => router.push('/r/interviews')} />
                <Stack style={{ marginTop: space.md }}>
                  <View>
                    <Text variant="caption" tone="muted">
                      Readiness (last 30 days of scored answers)
                    </Text>
                    {iv.readiness ? (
                      <Text variant="heading">
                        {iv.readiness.avgScore}
                        <Text variant="small" tone="muted">
                          /100 average · {iv.readiness.passRate}% scored 70+ · {iv.readiness.attempts} attempts
                        </Text>
                      </Text>
                    ) : (
                      <Text weight="600">Not assessed. Record at least 3 interview answers on Weak Points to see readiness.</Text>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', gap: space.xs }}>
                    <Num label="Mocks done (28 days)" value={iv.completedMocks30} tone="success" />
                    <Num label="Mocks pending" value={iv.pendingMocks} tone="warning" />
                  </View>
                  <Section title="Upcoming interviews">
                    {iv.upcomingInterviews.length ? (
                      iv.upcomingInterviews.map((i) => <Line key={i.id} left={`${i.company} · ${labelOf(i.round)}`} right={`${fmtDate(i.date)} ${fmtTime(i.time)}`} href={`/r/interviews/${i.id}`} />)
                    ) : (
                      <Muted>No upcoming interviews.</Muted>
                    )}
                  </Section>
                  <Section title="Answers to revise (scored below 70)">
                    {iv.needsRevision.length ? (
                      iv.needsRevision.map((a) => <Line key={a.id} left={a.question} right={`${a.score}/100`} href={a.weakPointId ? `/r/weak-points/${a.weakPointId}` : undefined} />)
                    ) : (
                      <Muted>Not assessed or nothing below 70.</Muted>
                    )}
                  </Section>
                  <NextTask label="Next mock or interview practice" item={iv.nextMock} />
                </Stack>
              </Card>
            </>
          );
        })()
      )}
    </Screen>
  );
}
