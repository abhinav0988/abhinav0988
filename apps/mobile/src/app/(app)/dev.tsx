import { IllustratedHeader } from '@/ui/IllustratedHeader';
import { labelOf, type Target } from '@progressstack/shared';
import { Stack as RouterStack, useRouter } from 'expo-router';
import { View } from 'react-native';
import { useGet } from '@/core/api/useGet';
import { fmtDate, fmtDateTime, fmtMinutes, pct } from '@/core/format';
import { webLinkToHref } from '@/core/navigation';
import { toneOf } from '@/features/resources/tones';
import { useTheme } from '@/theme/ThemeProvider';
import { categoryColor, space } from '@/theme/tokens';
import { BarChart, HBarList } from '@/ui/charts';
import { Badge, Card, Icon, ProgressBar, Row, SectionHeader, Stack, StatCard, Text, type IconName } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, LoadingState } from '@/ui/states';

type DevDashboard = {
  today: string;
  kpis: { codeChangesThisWeek: number; microservicesThisWeek: number; environments: number; tasksDone: number; tasksTotal: number; studyTodayMin: number };
  todayGlance: {
    codeChangesToday: number;
    studyTodayMin: number;
    tasksCompletedToday: number;
    tasksTotalToday: number;
    journalToday: number;
    weakPointPracticeToday: number;
    communicationToday: number;
  };
  todayFocus: { id: string; kind: string; title: string; href: string }[];
  weekStats: { codeChanges: number; filesChanged: number; studyMin: number; tasksCompleted: number; journalEntries: number; communication: number };
  streaks: { coding: number; study: number; journaling: number; communication: number; taskCompletion: number };
  weeklyActivity: { date: string; codeChanges: number; filesChanged: number }[];
  studyProgress: { todayMin: number; weekMin: number; goalMin: number; streak: number };
  communicationPractice: { today: number; week: number; streak: number; dueReview: number };
  recentChanges: { id: string; environment: string; title: string; changeType: string; status: string; additions: number | null; deletions: number | null; changedAt: number; microserviceName: string; fileCount: number }[];
  byService: { name: string; n: number }[];
  byEnvironment: { environment: string; n: number }[];
  recentJournal: { id: string; entryDate: string; title: string; category: string }[];
  goals: (Target & { currentValue: number })[];
  weakPoints: { id: string; title: string; progress: number; status: string; priority: string | null; nextReviewDate: string | null }[];
  upcomingTasks: { id: string; title: string; priority: string | null; dueDate: string | null }[];
};

const FOCUS_ICON: Record<string, IconName> = {
  overdue_task: 'alert-circle-outline',
  due_today: 'checkbox-outline',
  weak_review: 'fitness-outline',
  comm_review: 'chatbubbles-outline',
  study_gap: 'book-outline',
  missing_journal: 'journal-outline',
};
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function Half({ children }: { children: React.ReactNode }) {
  return <View style={{ flexBasis: '47%', flexGrow: 1 }}>{children}</View>;
}

/** Developer growth dashboard (`GET /dashboard/dev`), same data as the website's Dev Dashboard. */
export default function DevDashboardScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const q = useGet<DevDashboard>('/dashboard/dev');
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingState />;
  const d = q.data;
  const g = d.todayGlance;

  return (
    <Screen testID="dev-screen" onRefresh={() => q.refetch()}>
      <IllustratedHeader title="Developer Dashboard" category="dev" />
      <RouterStack.Screen options={{ title: 'Dev dashboard' }} />
      <Row wrap gap={space.sm}>
        <StatCard label="Code changes this week" value={d.kpis.codeChangesThisWeek} icon="git-commit-outline" onPress={() => router.push('/r/code-changes')} />
        <StatCard label="Services touched" value={d.kpis.microservicesThisWeek} icon="server-outline" onPress={() => router.push('/r/microservices')} />
        <StatCard label="Tasks today" value={`${d.kpis.tasksDone}/${d.kpis.tasksTotal}`} icon="checkbox-outline" onPress={() => router.push('/schedule')} />
        <StatCard label="Study today" value={fmtMinutes(d.kpis.studyTodayMin)} icon="book-outline" onPress={() => router.push('/r/daily-logs')} />
      </Row>

      <Card>
        <Text variant="title">Today at a glance</Text>
        <Stack gap={4} style={{ marginTop: space.sm }}>
          {[
            ['Code changes', g.codeChangesToday],
            ['Study', fmtMinutes(g.studyTodayMin)],
            ['Tasks', `${g.tasksCompletedToday} / ${g.tasksTotalToday}`],
            ['Journal entries', g.journalToday],
            ['Weak-point practice', g.weakPointPracticeToday],
            ['Communication practice', g.communicationToday],
          ].map(([label, v]) => (
            <Row key={String(label)} style={{ justifyContent: 'space-between' }}>
              <Text variant="small" tone="muted">
                {label}
              </Text>
              <Text variant="small" weight="700">
                {String(v)}
              </Text>
            </Row>
          ))}
        </Stack>
      </Card>

      <Card>
        <Text variant="title">Today's focus</Text>
        {d.todayFocus.length ? (
          <Stack gap={space.sm} style={{ marginTop: space.sm }}>
            {d.todayFocus.map((f) => {
              const href = webLinkToHref(f.href);
              return (
                <Row key={f.id}>
                  <Icon name={FOCUS_ICON[f.kind] ?? 'ellipse-outline'} size={18} color={colors.primary} />
                  <Text variant="small" style={{ flex: 1 }} onPress={href ? () => router.push(href) : undefined}>
                    {f.title}
                  </Text>
                  {href ? <Icon name="chevron-forward" size={16} /> : null}
                </Row>
              );
            })}
          </Stack>
        ) : (
          <Text variant="small" tone="muted">
            Nothing pressing. Nice work.
          </Text>
        )}
      </Card>

      <Card>
        <Text variant="title">Streaks</Text>
        <Row wrap gap={space.sm} style={{ marginTop: space.sm }}>
          {(
            [
              ['Coding', d.streaks.coding, 'code-slash-outline'],
              ['Study', d.streaks.study, 'book-outline'],
              ['Journaling', d.streaks.journaling, 'journal-outline'],
              ['Communication', d.streaks.communication, 'chatbubbles-outline'],
              ['Tasks', d.streaks.taskCompletion, 'checkbox-outline'],
            ] as [string, number, IconName][]
          ).map(([label, n, icon]) => (
            <View key={label} style={{ flexBasis: '30%', flexGrow: 1, alignItems: 'center', padding: space.sm, borderRadius: 12, backgroundColor: colors.muted }}>
              <Icon name={icon} size={18} color={colors.primary} />
              <Text weight="700">{n}d</Text>
              <Text variant="caption" tone="muted">
                {label}
              </Text>
            </View>
          ))}
        </Row>
      </Card>

      <Card>
        <Text variant="title">This week</Text>
        <Text variant="caption" tone="muted">
          {d.weekStats.codeChanges} changes · {d.weekStats.filesChanged} files · {fmtMinutes(d.weekStats.studyMin)} study · {d.weekStats.tasksCompleted} tasks · {d.weekStats.journalEntries} journal · {d.weekStats.communication} communication
        </Text>
        <View style={{ marginTop: space.md }}>
          <BarChart title="Code changes per day" data={d.weeklyActivity.map((w) => ({ label: WEEKDAY[new Date(`${w.date}T00:00:00`).getDay()], value: w.codeChanges }))} />
        </View>
      </Card>

      <Row wrap gap={space.sm}>
        <Half>
          <Card>
            <Text variant="title">Study</Text>
            <Text variant="caption" tone="muted">
              {fmtMinutes(d.studyProgress.todayMin)} of {fmtMinutes(d.studyProgress.goalMin)} today
            </Text>
            <View style={{ marginTop: space.sm }}>
              <ProgressBar value={pct(d.studyProgress.todayMin, d.studyProgress.goalMin)} label="Study goal today" />
            </View>
            <Text variant="caption" tone="muted" style={{ marginTop: space.sm }}>
              Week {fmtMinutes(d.studyProgress.weekMin)} · streak {d.studyProgress.streak}d
            </Text>
          </Card>
        </Half>
        <Half>
          <Card onPress={() => router.push('/r/communication')}>
            <Text variant="title">Communication</Text>
            <Text variant="caption" tone="muted">
              {d.communicationPractice.today} today · {d.communicationPractice.week} this week
            </Text>
            <Text variant="caption" tone="muted">
              Streak {d.communicationPractice.streak}d · {d.communicationPractice.dueReview} due for review
            </Text>
          </Card>
        </Half>
      </Row>

      <Card>
        <SectionHeader title="Recent code changes" action="View all" onAction={() => router.push('/r/code-changes')} />
        {d.recentChanges.length ? (
          <Stack gap={space.sm}>
            {d.recentChanges.map((c) => (
              <Card key={c.id} onPress={() => router.push(`/r/code-changes/${c.id}`)} style={{ padding: space.md }}>
                <Row>
                  <View style={{ flex: 1 }}>
                    <Text weight="600" numberOfLines={1}>
                      {c.title}
                    </Text>
                    <Text variant="caption" tone="muted">
                      {c.microserviceName} · {labelOf(c.changeType)} · {c.fileCount} files{c.additions || c.deletions ? ` · +${c.additions ?? 0} −${c.deletions ?? 0}` : ''}
                    </Text>
                    <Text variant="caption" tone="faint">
                      {fmtDateTime(c.changedAt)}
                    </Text>
                  </View>
                  <Stack gap={4} style={{ alignItems: 'flex-end' }}>
                    <Badge label={c.environment.toUpperCase()} />
                    <Badge label={labelOf(c.status)} tone={toneOf(c.status)} />
                  </Stack>
                </Row>
              </Card>
            ))}
          </Stack>
        ) : (
          <Text variant="small" tone="muted">
            No code changes yet.
          </Text>
        )}
      </Card>

      <Card>
        <Text variant="title">Changes by service (this week)</Text>
        <View style={{ marginTop: space.sm }}>
          {d.byService.length ? <HBarList items={d.byService.map((s) => ({ key: s.name, label: s.name, value: s.n }))} /> : <Text variant="small" tone="muted">No changes this week.</Text>}
        </View>
        <Row wrap style={{ marginTop: space.md }}>
          {d.byEnvironment.map((e) => (
            <Badge key={e.environment} label={`${e.environment.toUpperCase()}: ${e.n}`} />
          ))}
        </Row>
      </Card>

      <Card>
        <SectionHeader title="Weak points" action="View all" onAction={() => router.push('/r/weak-points')} />
        {d.weakPoints.length ? (
          <Stack gap={space.sm}>
            {d.weakPoints.map((w) => (
              <View key={w.id} style={{ gap: 4 }}>
                <Row>
                  <Text variant="small" weight="600" style={{ flex: 1 }} onPress={() => router.push(`/r/weak-points/${w.id}`)}>
                    {w.title}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {w.nextReviewDate ? `Review ${fmtDate(w.nextReviewDate)}` : labelOf(w.status)}
                  </Text>
                </Row>
                <ProgressBar value={w.progress} label={`${w.title} progress`} />
              </View>
            ))}
          </Stack>
        ) : (
          <Text variant="small" tone="muted">
            No open weak points.
          </Text>
        )}
      </Card>

      <Card>
        <SectionHeader title="Goals" action="View all" onAction={() => router.push('/r/targets')} />
        {d.goals.length ? (
          <Stack gap={space.sm}>
            {d.goals.map((t) => (
              <View key={t.id} style={{ gap: 4 }}>
                <Row>
                  <Text variant="small" weight="600" style={{ flex: 1 }} onPress={() => router.push(`/r/targets/${t.id}`)}>
                    {t.title}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {t.currentValue} / {t.targetValue}
                  </Text>
                </Row>
                <ProgressBar value={pct(t.currentValue, t.targetValue)} color={categoryColor(t.category)} label={`${t.title} progress`} />
              </View>
            ))}
          </Stack>
        ) : (
          <Text variant="small" tone="muted">
            No active goals.
          </Text>
        )}
      </Card>

      <Card>
        <SectionHeader title="Upcoming tasks" action="Schedule" onAction={() => router.push('/schedule')} />
        {d.upcomingTasks.length ? (
          d.upcomingTasks.map((t) => (
            <Row key={t.id} style={{ minHeight: 40 }}>
              <Text variant="small" style={{ flex: 1 }} numberOfLines={1} onPress={() => router.push(t.dueDate ? `/schedule/task/${t.id}` : `/r/tasks/${t.id}`)}>
                {t.title}
              </Text>
              <Text variant="caption" tone="muted">
                {t.dueDate ? fmtDate(t.dueDate) : 'No date'}
              </Text>
            </Row>
          ))
        ) : (
          <Text variant="small" tone="muted">
            No upcoming tasks.
          </Text>
        )}
      </Card>

      <Card>
        <SectionHeader title="Recent journal" action="View all" onAction={() => router.push('/r/journal')} />
        {d.recentJournal.length ? (
          d.recentJournal.map((j) => (
            <Row key={j.id} style={{ minHeight: 40 }}>
              <Text variant="small" style={{ flex: 1 }} numberOfLines={1} onPress={() => router.push(`/r/journal/${j.id}`)}>
                {j.title}
              </Text>
              <Text variant="caption" tone="muted">
                {fmtDate(j.entryDate)}
              </Text>
            </Row>
          ))
        ) : (
          <Text variant="small" tone="muted">
            No journal entries yet.
          </Text>
        )}
      </Card>
    </Screen>
  );
}
