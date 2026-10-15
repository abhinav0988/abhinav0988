import { labelOf } from '@progressstack/shared';
import { useRouter, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { api } from '@/core/api/client';
import { useGet } from '@/core/api/useGet';
import { useSession } from '@/core/auth/session';
import { fmtDate, fmtDateTime, fmtMinutes, fmtTime, greeting, pct, relativeTime } from '@/core/format';
import { entityHref } from '@/core/navigation';
import { useApiMutation } from '@/features/resources/hooks';
import { toneOf } from '@/features/resources/tones';
import { TabHeader } from '@/features/shell/TabHeader';
import { useTheme } from '@/theme/ThemeProvider';
import { categoryColor, radius, space } from '@/theme/tokens';
import { Ring, ShareBar } from '@/ui/charts';
import { Badge, Button, Card, Dot, Icon, IconButton, ProgressBar, Row, SectionHeader, Stack, StatCard, Text, type IconName } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, LoadingState } from '@/ui/states';
import { STATUS_GROUPS, TIME_CATEGORIES, type DashboardData, type DashTask } from './types';

const QUICK_ACTIONS: { label: string; icon: IconName; resource: string }[] = [
  { label: 'Add Company', icon: 'business-outline', resource: 'companies' },
  { label: 'Log Application', icon: 'document-text-outline', resource: 'applications' },
  { label: 'Add Interview', icon: 'people-outline', resource: 'interviews' },
  { label: 'Log Study Time', icon: 'book-outline', resource: 'daily-logs' },
  { label: 'Set Target', icon: 'flag-outline', resource: 'targets' },
  { label: 'Add Note', icon: 'create-outline', resource: 'notes' },
];

const newHref = (resource: string): Href => ({ pathname: '/r/[resource]/edit', params: { resource } });

function TaskRow({ task }: { task: DashTask }) {
  const router = useRouter();
  const { colors } = useTheme();
  const toggle = useApiMutation((done: boolean) => api.patch(`/tasks/${task.id}`, { done }));
  const done = task.done || task.status === 'complete';
  return (
    <Row style={{ borderLeftWidth: 3, borderLeftColor: categoryColor(task.category), paddingLeft: space.sm, minHeight: 48 }}>
      <Pressable
        testID={`dash-task-toggle-${task.id}`}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done, busy: toggle.isPending }}
        accessibilityLabel={`Mark ${task.title} ${done ? 'not done' : 'done'}`}
        hitSlop={8}
        disabled={toggle.isPending}
        onPress={() => toggle.mutate(!done)}
      >
        <Icon name={done ? 'checkbox' : 'square-outline'} size={24} color={done ? colors.success : colors.textMuted} />
      </Pressable>
      <Pressable style={{ flex: 1 }} onPress={() => router.push(`/schedule/task/${task.id}`)} accessibilityRole="button">
        <Text weight="600" numberOfLines={1} style={done ? { textDecorationLine: 'line-through', color: colors.textMuted } : undefined}>
          {task.title}
        </Text>
        <Text variant="caption" tone="muted">
          {[task.dueTime ? fmtTime(task.dueTime) : 'Any time', task.durationMin ? fmtMinutes(task.durationMin) : null, task.category ? labelOf(task.category) : null].filter(Boolean).join(' · ')}
        </Text>
      </Pressable>
      {task.priority ? <Badge label={labelOf(task.priority)} tone={task.priority === 'high' ? 'danger' : task.priority === 'medium' ? 'warning' : 'neutral'} /> : null}
    </Row>
  );
}

function Empty({ children }: { children: string }) {
  return (
    <Text variant="small" tone="muted" style={{ paddingVertical: space.sm }}>
      {children}
    </Text>
  );
}

export function DashboardScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const user = useSession((s) => s.user);
  const prefs = useSession((s) => s.preferences);
  const q = useGet<DashboardData>('/dashboard');
  const show = (key: string) => prefs?.dashboardWidgets?.[key] !== false;
  const firstName = user?.fullName?.split(' ')[0] ?? '';

  const header = (
    <TabHeader
      title={`${greeting()}${firstName ? `, ${firstName}` : ''}!`}
      subtitle="Track your job applications, learning progress and daily goals."
      actions={<IconButton testID="dashboard-customise" icon="options-outline" label="Customise dashboard" onPress={() => router.push('/dashboard/customise')} />}
    />
  );

  if (!q.data) {
    return (
      <Screen topInset testID="dashboard-screen">
        {header}
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : <LoadingState rows={5} />}
      </Screen>
    );
  }

  const d = q.data;
  const k = d.kpis;
  const todayBy = Object.fromEntries(d.todayTime.map((r) => [r.category, r.minutes]));
  const todayTotal = d.todayTime.reduce((s, r) => s + r.minutes, 0);
  const weekBy = Object.fromEntries(d.weekTime.map((r) => [r.category, r.minutes]));
  const weekTotal = d.weekTime.reduce((s, r) => s + r.minutes, 0);
  const statusParts = STATUS_GROUPS.map((g) => ({ label: g.label, color: g.color, value: g.statuses.reduce((s, st) => s + (d.statusCounts[st] ?? 0), 0) }));
  const statusTotal = statusParts.reduce((s, p) => s + p.value, 0);
  const totalApps = Object.values(d.statusCounts).reduce((s, n) => s + n, 0);
  const weekly = d.targets.filter((t) => t.period === 'weekly');
  const goals = (weekly.length ? weekly : d.targets).slice(0, 4);

  return (
    <Screen topInset testID="dashboard-screen" onRefresh={() => q.refetch()}>
      {header}

      {!totalApps && !d.topics.length ? (
        <Card testID="dashboard-welcome">
          <Text variant="title">Welcome to ProgressStack!</Text>
          <Text tone="muted" style={{ marginVertical: space.sm }}>
            Start by adding your first application or study topic.
          </Text>
          <Row>
            <Button small title="Add Application" icon="add" onPress={() => router.push(newHref('applications'))} />
            <Button small variant="ghost" title="Add Topic" icon="book-outline" onPress={() => router.push(newHref('study-topics'))} />
          </Row>
        </Card>
      ) : null}

      {show('kpis') ? (
        <View testID="dashboard-kpis" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          <StatCard
            icon="business-outline"
            color="#3B82F6"
            label="Companies Applied"
            value={k.companiesApplied}
            hint={k.companiesThisWeek > 0 ? `+${k.companiesThisWeek} this week` : 'No change this week'}
            onPress={() => router.push('/r/companies')}
          />
          <StatCard icon="people-outline" color="#8B5CF6" label="Interviews" value={k.interviews} hint={`${k.upcomingInterviews} upcoming`} onPress={() => router.push('/r/interviews')} />
          <StatCard
            icon="trophy-outline"
            color="#F59E0B"
            label="Offers / Selected"
            value={k.offers}
            hint={k.offersThisMonth > 0 ? `+${k.offersThisMonth} this month` : 'No new offers this month'}
          />
          <StatCard
            icon="close-circle-outline"
            color="#EF4444"
            label="Rejected"
            value={k.rejected}
            hint="View all"
            onPress={() => router.push({ pathname: '/r/[resource]', params: { resource: 'applications', query: JSON.stringify({ status: 'rejected' }) } })}
          />
          <StatCard icon="book-outline" color="#10B981" label="Study Goal (Today)" value={`${fmtMinutes(k.studyTodayMin)} / ${fmtMinutes(k.studyGoalMin)}`} hint={`${pct(k.studyTodayMin, k.studyGoalMin)}% of goal`} />
          <StatCard icon="time-outline" color="#64748B" label="Total Study Time" value={fmtMinutes(k.studyMonthMin)} hint="This month" />
        </View>
      ) : null}

      {show('schedule') ? (
        <Card testID="dashboard-schedule">
          <SectionHeader title="Today's Schedule & Tasks" action="Open schedule" onAction={() => router.push('/schedule')} />
          <Stack gap={space.sm} style={{ marginTop: space.sm }}>
            {d.todayTasks.length ? d.todayTasks.slice(0, 6).map((t) => <TaskRow key={t.id} task={t} />) : <Empty>Nothing scheduled today.</Empty>}
            <Button small variant="secondary" icon="add" title="Add Task" onPress={() => router.push(newHref('tasks'))} />
          </Stack>
        </Card>
      ) : null}

      {show('studyGoal') ? (
        <Card testID="dashboard-study-goal">
          <SectionHeader title="Study Time Goal" action="Edit goal" onAction={() => router.push('/settings/preferences')} />
          <Row gap={space.lg} style={{ marginTop: space.md }}>
            <Ring percent={pct(k.studyTodayMin, k.studyGoalMin)} size={112} label={fmtMinutes(todayTotal)} sublabel={`of ${fmtMinutes(k.studyGoalMin)}`} />
            <Stack gap={space.sm} style={{ flex: 1 }}>
              {TIME_CATEGORIES.map((c) => (
                <Row key={c.key} style={{ justifyContent: 'space-between' }}>
                  <Row gap={6}>
                    <Dot color={c.color} />
                    <Text variant="small">{c.label}</Text>
                  </Row>
                  <Text variant="small" tone="muted">
                    {fmtMinutes(todayBy[c.key] ?? 0)}
                  </Text>
                </Row>
              ))}
            </Stack>
          </Row>
        </Card>
      ) : null}

      {show('quickActions') ? (
        <Card testID="dashboard-quick-actions">
          <SectionHeader title="Quick Actions" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md }}>
            {QUICK_ACTIONS.map((a) => (
              <Pressable
                key={a.label}
                accessibilityRole="button"
                accessibilityLabel={a.label}
                onPress={() => router.push(newHref(a.resource))}
                style={({ pressed }) => ({
                  width: '31%',
                  flexGrow: 1,
                  minHeight: 78,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: space.sm,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <Icon name={a.icon} size={22} color={colors.primary} />
                <Text variant="caption" weight="600" center>
                  {a.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}

      {show('recentApplications') ? (
        <Card>
          <SectionHeader title="Recent Applications" action="View all" onAction={() => router.push('/r/applications')} />
          <Stack gap={space.sm} style={{ marginTop: space.sm }}>
            {d.recentApplications.length ? (
              d.recentApplications.map((a) => (
                <Pressable key={a.id} accessibilityRole="button" onPress={() => router.push(`/r/applications/${a.id}`)} style={{ minHeight: 48, justifyContent: 'center' }}>
                  <Row>
                    <View style={{ flex: 1 }}>
                      <Text weight="600" numberOfLines={1}>
                        {a.companyName}
                      </Text>
                      <Text variant="caption" tone="muted" numberOfLines={1}>
                        {a.role}
                        {a.appliedDate ? ` · ${fmtDate(a.appliedDate)}` : ''}
                      </Text>
                    </View>
                    <Badge label={labelOf(a.status)} tone={toneOf(a.status)} />
                  </Row>
                </Pressable>
              ))
            ) : (
              <Empty>No applications yet.</Empty>
            )}
          </Stack>
        </Card>
      ) : null}

      {show('topics') ? (
        <Card>
          <SectionHeader title="Study Topics Progress" action="View all" onAction={() => router.push('/r/study-topics')} />
          <Stack gap={space.md} style={{ marginTop: space.sm }}>
            {d.topics.length ? (
              d.topics.map((t) => {
                const byMilestones = t.milestonesTotal > 0;
                const p = byMilestones ? pct(t.milestonesDone, t.milestonesTotal) : t.estimatedHours ? pct(t.completedMinutes, t.estimatedHours * 60) : 0;
                return (
                  <Pressable key={t.id} accessibilityRole="button" onPress={() => router.push(`/r/study-topics/${t.id}`)}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text variant="small" weight="600" numberOfLines={1} style={{ flex: 1 }}>
                        {t.name}
                      </Text>
                      <Text variant="caption" tone="muted">
                        {byMilestones ? `${t.milestonesDone}/${t.milestonesTotal} milestones` : `${fmtMinutes(t.completedMinutes)}${t.estimatedHours ? ` / ${t.estimatedHours}h` : ''}`} · {p}%
                      </Text>
                    </Row>
                    <View style={{ marginTop: 6 }}>
                      <ProgressBar value={p} height={6} color={categoryColor(t.category)} label={`${t.name} progress`} />
                    </View>
                  </Pressable>
                );
              })
            ) : (
              <Empty>No active topics.</Empty>
            )}
          </Stack>
        </Card>
      ) : null}

      {show('targets') ? (
        <Card>
          <SectionHeader title={weekly.length ? 'Weekly Goals' : 'Active Goals'} action="View all" onAction={() => router.push('/r/targets')} />
          <Stack gap={space.md} style={{ marginTop: space.sm }}>
            {goals.length ? (
              goals.map((t) => {
                const p = pct(t.currentValue, t.targetValue);
                const behind = t.status === 'behind' || t.status === 'overdue';
                return (
                  <Pressable key={t.id} accessibilityRole="button" onPress={() => router.push(`/r/targets/${t.id}`)}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text variant="small" weight="600" numberOfLines={1} style={{ flex: 1 }}>
                        {t.title}
                      </Text>
                      <Text variant="caption" tone="muted">
                        {t.currentValue}/{t.targetValue}
                        {t.type === 'hours' ? 'h' : ''} · {p}%
                      </Text>
                    </Row>
                    <View style={{ marginTop: 6 }}>
                      <ProgressBar value={p} height={6} color={behind ? colors.danger : t.status === 'completed' ? colors.success : undefined} label={`${t.title} progress`} />
                    </View>
                  </Pressable>
                );
              })
            ) : (
              <Empty>No active goals.</Empty>
            )}
          </Stack>
        </Card>
      ) : null}

      {show('timeDistribution') ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="title">Time Distribution (This Week)</Text>
            <Text variant="small" tone="muted">
              {fmtMinutes(weekTotal)}
            </Text>
          </Row>
          <View style={{ marginTop: space.md }}>
            {weekTotal > 0 ? <ShareBar parts={TIME_CATEGORIES.map((c) => ({ label: c.label, value: weekBy[c.key] ?? 0, color: c.color }))} /> : <Empty>No time logged this week.</Empty>}
          </View>
        </Card>
      ) : null}

      {show('upcomingInterviews') ? (
        <Card>
          <SectionHeader title="Upcoming Interviews" action="View all" onAction={() => router.push('/r/interviews')} />
          <Stack gap={space.sm} style={{ marginTop: space.sm }}>
            {d.upcomingInterviews.length ? (
              d.upcomingInterviews.map((i) => (
                <Pressable key={i.id} accessibilityRole="button" onPress={() => router.push(`/r/interviews/${i.id}`)} style={{ minHeight: 48, justifyContent: 'center' }}>
                  <Row>
                    <View style={{ flex: 1 }}>
                      <Text weight="600" numberOfLines={1}>
                        {i.companyName}
                      </Text>
                      <Text variant="caption" tone="muted" numberOfLines={1}>
                        {labelOf(i.round)} · {i.role}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Text variant="caption" tone="muted">
                        {fmtDateTime(i.scheduledAt)}
                      </Text>
                      <Badge label={labelOf(i.mode)} tone={i.mode === 'onsite' ? 'warning' : 'info'} />
                    </View>
                  </Row>
                </Pressable>
              ))
            ) : (
              <Empty>No upcoming interviews.</Empty>
            )}
          </Stack>
        </Card>
      ) : null}

      {show('statusChart') ? (
        <Card>
          <SectionHeader title="Application Status" action="Analytics" onAction={() => router.push('/analytics')} />
          <View style={{ marginTop: space.md }}>{statusTotal > 0 ? <ShareBar parts={statusParts} /> : <Empty>No applications yet.</Empty>}</View>
        </Card>
      ) : null}

      {show('calendar') ? (
        <Card onPress={() => router.push('/calendar')} accessibilityLabel="Open calendar">
          <Row>
            <Icon name="calendar-outline" size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text variant="title">Calendar</Text>
              <Text variant="small" tone="muted">
                {fmtDate(d.today)} · interviews, tasks, study and deadlines in one view
              </Text>
            </View>
            <Icon name="chevron-forward" />
          </Row>
        </Card>
      ) : null}

      {show('activities') ? (
        <Card>
          <SectionHeader title="Recent Activities" action="View all" onAction={() => router.push('/analytics?section=activity')} />
          <Stack gap={space.sm} style={{ marginTop: space.sm }}>
            {d.recentActivities.length ? (
              d.recentActivities.slice(0, 6).map((a) => {
                const href = entityHref(a.entityType, a.entityId);
                return (
                  <Pressable key={a.id} disabled={!href} onPress={() => href && router.push(href)} accessibilityRole={href ? 'button' : 'text'} style={{ minHeight: 40 }}>
                    <Text variant="small" numberOfLines={2}>
                      {a.summary}
                    </Text>
                    <Text variant="caption" tone="faint">
                      {relativeTime(a.createdAt)}
                    </Text>
                  </Pressable>
                );
              })
            ) : (
              <Empty>Your activity will show up here.</Empty>
            )}
          </Stack>
        </Card>
      ) : null}
    </Screen>
  );
}
