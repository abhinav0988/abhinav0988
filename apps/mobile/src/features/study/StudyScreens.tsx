import { useEffect, useState, useRef, type ReactNode } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import {
  studyPercent,
  studySubject,
  studyHours,
  studyBuckets,
  type StudyTopic,
  type StudyStats,
  type ListResponse,
  type Note,
  type Target,
} from '@progressstack/shared';
import { useGet } from '@/core/api/useGet';
import { api } from '@/core/api/client';
import { useApiMutation } from '@/features/resources/hooks';
import { useScheduleClock } from '@/features/schedule/api';
import type { ItemsResponse } from '@/features/schedule/types';
import { TabHeader } from '@/features/shell/TabHeader';
import { useTheme } from '@/theme/ThemeProvider';
import { Screen } from '@/ui/Screen';
import { Card, Text, Row, Stack, Button, Chip, SectionHeader, ProgressBar, Icon, type IconName } from '@/ui/primitives';
import { TextField, SelectField, DateField, TimeField, SwitchField } from '@/ui/fields';
import { Ring, GroupedBarChart } from '@/ui/charts';
import { EmptyState, ErrorState } from '@/ui/states';
import { toMarkdown, fromMarkdown, noteText } from '@/features/learning/noteContent';
function Subject({ category }: { category: string }) {
  const { colors } = useTheme();
  const subject = studySubject(category);
  const icon: IconName = /database/.test(category)
    ? 'server-outline'
    : /cloud/.test(category)
      ? 'cloud-outline'
      : /backend|frontend|dsa/.test(category)
        ? 'code-slash-outline'
        : /devops/.test(category)
          ? 'hardware-chip-outline'
          : 'book-outline';
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: colors.muted,
        borderWidth: 1, borderColor: subject.color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} color={subject.color} />
    </View>
  );
}
function Heading({ title, children }: { title: string; children?: ReactNode }) {
  const r = useRouter();
  return (
    <Row style={{ alignItems: 'center', gap: 8 }}>
      <Button small variant="ghost" title="Back" onPress={() => r.back()} />
      <Text variant="title" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
        {title}
      </Text>
      {children}
    </Row>
  );
}
function Tabs({ values, value, onChange }: { values: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <Row>
      {values.map((v) => (
        <Button
          key={v}
          title={v}
          small
          variant={v === value ? 'primary' : 'secondary'}
          onPress={() => onChange(v)}
          style={{ flex: 1, paddingHorizontal: 4 }}
        />
      ))}
    </Row>
  );
}
function useStudy() {
  const { today } = useScheduleClock();
  const topics = useGet<ListResponse<StudyTopic>>('/study-topics', { limit: 500 }),
    stats = useGet<StudyStats>('/study-topics/stats', { days: 365 }),
    tasks = useGet<ItemsResponse>('/schedule/items', { from: today, to: today }, { refetchInterval: 15000 });
  return {
    today,
    topics,
    stats,
    tasks,
    items: (tasks.data?.items ?? []).filter(
      (t) => t.studyTopicId || ['study', 'revision', 'dsa', 'system_design'].includes(t.category ?? ''),
    ),
  };
}
export function StudyDashboardScreen() {
  const r = useRouter(),
    { today, topics, stats, items } = useStudy(),
    [period, setPeriod] = useState('Today'),
    s = stats.data,
    ts = topics.data?.items ?? [],
    minutes = period === 'Today' ? s?.todayMinutes : period === 'Week' ? s?.weekMinutes : s?.monthMinutes,
    goal = (s?.goalMin ?? 0) * (period === 'Week' ? 7 : period === 'Month' ? new Date(`${today}T12:00:00Z`).getUTCDate() : 1);
  return (
    <Screen topInset testID="study-screen" onRefresh={() => Promise.all([topics.refetch(), stats.refetch()])}>
      <TabHeader title="Study" subtitle="Consistent learning. Bigger opportunities." />
      <Tabs values={['Today', 'Week', 'Month']} value={period} onChange={setPeriod} />
      {topics.error || stats.error ? (
        <ErrorState
          error={topics.error ?? stats.error}
          onRetry={() => {
            void topics.refetch();
            void stats.refetch();
          }}
        />
      ) : null}
      <Card>
        <View style={{ alignItems: 'center' }}>
          <Ring
            percent={goal ? (100 * (minutes ?? 0)) / goal : 0}
            size={150}
            label={studyHours(minutes ?? 0)}
            sublabel={goal ? `of ${studyHours(goal)} goal` : 'No daily goal set'}
          />
        </View>
        <Row style={{ justifyContent: 'space-around', marginTop: 18 }}>
          {[
            [`${s?.streak ?? 0}`, 'Study streak'],
            [`${s?.totals.completed ?? 0}/${ts.length}`, 'Topics'],
            [`${ts.length ? Math.round(ts.reduce((n, t) => n + studyPercent(t), 0) / ts.length) : 0}%`, 'Overall'],
          ].map(([v, l]) => (
            <View key={l}>
              <Text center weight="700" tone="primary">
                {v}
              </Text>
              <Text variant="caption" center>
                {l}
              </Text>
            </View>
          ))}
        </Row>
      </Card>
      <Card>
        <SectionHeader title="Today's Plan" action="Add Task" onAction={() => r.push('/study/task')} />
        <Text variant="caption" tone="muted">
          {today}
        </Text>
        {items.map((t) => (
          <Card
            key={t.id}
            onPress={() => r.push({ pathname: '/study/timer', params: { id: t.id } })}
            style={{ marginTop: 10, padding: 10 }}
          >
            <Row>
              <Subject category={t.category ?? 'study'} />
              <View style={{ flex: 1 }}>
                <Text weight="600" variant="small">
                  {t.title}
                </Text>
                <Text variant="caption" tone="muted">
                  {t.dueTime ?? 'Any time'} · {studyHours(t.durationMin ?? 0)} · {t.status==='complete'?'Completed':t.startedAt?'In progress':'Pending'}
                </Text>
              </View>
              <Icon name={t.status === 'complete' ? 'checkmark-circle' : 'play-circle-outline'} />
            </Row>
          </Card>
        ))}
        {!items.length && (
          <Text tone="muted" variant="small" style={{ marginVertical: 20 }}>
            No study tasks scheduled today.
          </Text>
        )}
      </Card>
      <Card>
        <SectionHeader title="Quick Actions" />
        <Row wrap>
          {[
            ['Topics', 'library-outline', '/study/topics'],
            ['Timer', 'timer-outline', '/study/timer'],
            ['Notes', 'document-text-outline', '/study/notes'],
            ['Practice Test', 'code-slash-outline', '/study/practice'],
            ['Progress', 'bar-chart-outline', '/study/progress'],
            ['Resources', 'bookmarks-outline', '/r/resources'],
            ['Daily Log', 'time-outline', '/r/daily-logs'],
            ['Task Board', 'albums-outline', '/study/board'],
            ['Weak Points', 'fitness-outline', '/r/weak-points'],
          ].map(([label, icon, path]) => (
            <Button
              key={label}
              small
              title={label}
              icon={icon as IconName}
              variant="secondary"
              style={{ minWidth: '30%', flex: 1 }}
              onPress={() => r.push(path as '/study/topics')}
            />
          ))}
        </Row>
      </Card>
    </Screen>
  );
}
export function StudyTopicsScreen() {
  const r = useRouter(),
    q = useGet<ListResponse<StudyTopic>>('/study-topics', { limit: 500 }),
    [search, setSearch] = useState(''),
    [category, setCategory] = useState('All'),
    ts = q.data?.items ?? [];
  return (
    <Screen topInset onRefresh={() => q.refetch()}>
      <Heading title="Study Topics">
        <Button small title="Add" onPress={() => r.push('/r/study-topics/edit')} />
      </Heading>
      <TextField label="Search topics" value={search} onChangeText={setSearch} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
        {['All', ...new Set(ts.map((t) => t.category))].map((value) => (
          <Chip
            key={value}
            label={value.replaceAll('_', ' ')}
            selected={category === value}
            onPress={() => setCategory(value)}
          />
        ))}
      </ScrollView>
      {q.error && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {!q.isLoading && !q.error && !ts.some((t) => (category === 'All' || t.category === category) && t.name.toLowerCase().includes(search.toLowerCase())) && (
        <EmptyState
          icon="book-outline"
          title={ts.length ? 'No matching topics' : 'No topics yet'}
          body={ts.length ? 'No topics match your search.' : 'Add your first topic to begin tracking study progress.'}
          actionLabel={ts.length ? undefined : 'Add topic'}
          onAction={ts.length ? undefined : () => r.push('/r/study-topics/edit')}
        />
      )}
      {ts
        .filter((t) => (category === 'All' || t.category === category) && t.name.toLowerCase().includes(search.toLowerCase()))
        .map((t) => (
          <Card key={t.id} onPress={() => r.push({ pathname: '/study/topic', params: { id: t.id } })}>
            <Row>
              <Subject category={t.category} />
              <View style={{ flex: 1 }}>
                <Text weight="700">{t.name}</Text>
                <Text variant="caption" tone="muted">
                  {t.milestones?.length ?? 0} subtopics · {studyPercent(t)}% complete
                </Text>
              </View>
              <Icon name="chevron-forward" />
            </Row>
          </Card>
        ))}
    </Screen>
  );
}
export function StudyTopicScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(),
    r = useRouter(),
    q = useGet<StudyTopic>(`/study-topics/${id}`),
    [tab, setTab] = useState('Overview'),
    [title, setTitle] = useState(''),
    save = useApiMutation((b: { title: string }) => api.post(`/study-topics/${id}/milestones`, b)),
    toggle = useApiMutation((m: { id: string; done: boolean }) => api.patch(`/study-topics/milestones/${m.id}`, { done: !m.done })),
    t = q.data,
    notes = useGet<ListResponse<Note>>('/notes', { topicId: id, limit: 100 });
  return (
    <Screen topInset onRefresh={() => q.refetch()}>
      <Heading title={t?.name ?? 'Topic Details'}>
        <Button small title="Edit" onPress={() => r.push({ pathname: '/r/[resource]/edit', params: { resource: 'study-topics', id } })} />
      </Heading>
      {q.error && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {t && (
        <>
          <Card>
            <Row>
              <Subject category={t.category} />
              <View style={{ flex: 1 }}>
                <Text variant="title">{t.name}</Text>
                <Text variant="caption" tone="muted">
                  {t.milestones?.length ?? 0} subtopics · {studyPercent(t)}% complete
                </Text>
              </View>
            </Row>
          </Card>
          <Tabs values={['Overview', 'Subtopics', 'Notes']} value={tab} onChange={setTab} />
          {tab === 'Overview' && (
            <Card>
              <Text>{t.description || 'No description added.'}</Text>
              <ProgressBar value={studyPercent(t)} label="Topic progress" />
              <Text tone="primary" weight="700">
                {studyPercent(t)}%
              </Text>
              <Row style={{ justifyContent: 'space-between' }}>
                {[
                  ['Completed', t.milestones?.filter((m) => m.done).length ?? 0],
                  ['Total', t.milestones?.length ?? 0],
                  ['Remaining', t.milestones?.filter((m) => !m.done).length ?? 0],
                ].map(([l, v]) => (
                  <View key={l}>
                    <Text center weight="700">
                      {v}
                    </Text>
                    <Text variant="caption">{l}</Text>
                  </View>
                ))}
              </Row>
            </Card>
          )}
          {tab !== 'Notes' && (
            <Card>
              <SectionHeader title="Subtopics" />
              {t.milestones?.map((m) => (
                <Button
                  key={m.id}
                  variant="ghost"
                  title={m.title}
                  icon={m.done ? 'checkmark-circle' : 'ellipse-outline'}
                  disabled={toggle.isPending}
                  onPress={() => toggle.mutate({ id: m.id, done: m.done })}
                />
              ))}
              <TextField label="New subtopic" value={title} onChangeText={setTitle} />
              <Button
                title="Add Subtopic"
                loading={save.isPending}
                disabled={!title.trim()}
                onPress={() => save.mutate({ title }, { onSuccess: () => setTitle('') })}
              />
            </Card>
          )}
          {tab === 'Notes' && (
            <>
              <Button title="Add Topic Note" onPress={() => r.push({ pathname: '/study/notes', params: { topicId: id } })} />
              {notes.data?.items.map((n) => (
                <Card key={n.id} onPress={() => r.push({ pathname: '/study/notes', params: { id: n.id, topicId: id } })}>
                  <Text weight="700">{n.title}</Text>
                  <Text numberOfLines={4}>{noteText(n.content)}</Text>
                </Card>
              ))}
            </>
          )}
          <Card>
            <SectionHeader title="Resources" />
            <Button title="View Learning Resources" variant="secondary" onPress={() => r.push('/r/resources')} />
            {t.resourceLinks?.map((link) => (
              <Text key={link} selectable>
                {link}
              </Text>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
export function StudyTaskScreen() {
  const operation = useRef<{ key: string; id: string } | null>(null);
  const { today } = useScheduleClock(),
    r = useRouter(),
    q = useGet<ListResponse<StudyTopic>>('/study-topics', { limit: 500 }),
    [topic, setTopic] = useState(''),
    [subtopic, setSubtopic] = useState(''),
    [date, setDate] = useState(today),
    [time, setTime] = useState('09:00'),
    [duration, setDuration] = useState('45'),
    [type, setType] = useState('Study'),
    [notes, setNotes] = useState(''),
    [reminder, setReminder] = useState(false),
    t = q.data?.items.find((t) => t.id === topic),
    save = useApiMutation(() => {
      const body = {
          title: `${type}: ${subtopic || t?.name || 'Study session'}`,
          category: type === 'Revision' ? 'revision' : 'study',
          studyTopicId: topic || null,
          dueDate: date,
          dueTime: time,
          durationMin: Number(duration),
          notes,
          reminderMin: reminder ? 0 : null,
        },
        key = JSON.stringify(body);
      if (operation.current?.key !== key)
        operation.current = {
          key,
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`,
        };
      return api.post('/tasks/study-session', { ...body, operationId: operation.current.id });
    });
  return (
    <Screen topInset>
      <Heading title="Add Study Task" />
      <SelectField
        label="Topic"
        value={topic}
        onChange={(v) => {
          setTopic(v);
          setSubtopic('');
        }}
        options={(q.data?.items ?? []).map((t) => ({ label: t.name, value: t.id }))}
      />
      <SelectField
        label="Subtopic"
        value={subtopic}
        onChange={setSubtopic}
        options={(t?.milestones ?? []).map((m) => ({ label: m.title, value: m.title }))}
      />
      <DateField label="Date" value={date} onChange={setDate} />
      <TimeField label="Start Time" value={time} onChange={setTime} />
      <TextField label="Duration (minutes)" value={duration} onChangeText={setDuration} keyboardType="number-pad" />
      <SelectField
        label="Type"
        value={type}
        onChange={setType}
        options={['Study', 'Practice', 'Revision', 'Test'].map((v) => ({ label: v, value: v }))}
      />
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
      <SwitchField label="Set Reminder" value={reminder} onChange={setReminder} />
      <Button
        title="Save Study Task"
        loading={save.isPending}
        disabled={!topic || !Number(duration) || Number(duration) > 1440}
        onPress={() => save.mutate(undefined, { onSuccess: () => r.back() })}
      />
    </Screen>
  );
}
export function StudyTimerScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>(),
    { items } = useStudy(),
    taskId = id ?? items.find((t) => t.startedAt)?.id ?? items.find((t) => t.status === 'pending')?.id,
    r = useRouter(),
    q = useGet<import('@progressstack/shared').StudyTimer>(`/study-timer/${taskId}`, undefined, {
      enabled: !!taskId,
      refetchInterval: 10000,
    }),
    [now, setNow] = useState(Date.now()),
    action = useApiMutation((b: { action: string; mode?: string }) =>
      api.post<import('@progressstack/shared').StudyTimer>(`/study-timer/${taskId}`, {
        ...b,
        version: q.data?.control.version ?? 0,
        expected: q.data
          ? { startedAt: q.data.task.startedAt ?? null, actualMin: q.data.task.actualMin ?? 0, status: q.data.task.status }
          : undefined,
      }),
    );
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);
  const d = q.data,
    t = d?.task,
    c = d?.control,
    focus = c?.mode === 'Focus',
    running = t?.status === 'pending' && (focus ? !!t.startedAt : !!c?.breakStartedAt),
    elapsed = focus
      ? (t?.actualMin ?? 0) * 60 + (t?.startedAt ? Math.max(0, Math.floor((now - t.startedAt) / 1000)) : 0)
      : (c?.breakSeconds ?? 0) + (c?.breakStartedAt ? Math.max(0, Math.floor((now - c.breakStartedAt) / 1000)) : 0),
    limit = focus ? (t?.durationMin ?? 45) * 60 : c?.mode === 'Short Break' ? 300 : 900,
    seconds = focus ? elapsed : Math.max(0, limit - elapsed);
  return (
    <Screen topInset onRefresh={() => q.refetch()}>
      <Heading title="Study Timer" />
      {q.error && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {t && c ? (
        <>
          <Card>
            <Row>
              <Subject category={t.category ?? 'study'} />
              <View style={{ flex: 1 }}>
                <Text weight="700">{t.title}</Text>
                <Text variant="caption" tone="muted">
                  {c.mode} · saved to your account
                </Text>
              </View>
            </Row>
          </Card>
          <View style={{ alignItems: 'center', paddingVertical: 25 }}>
            <Ring
              size={255}
              stroke={12}
              percent={limit ? (100 * elapsed) / limit : 0}
              label={`${Math.floor(seconds / 60)
                .toString()
                .padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`}
              sublabel={t.status === 'complete' ? 'Completed' : running ? c.mode : 'Paused'}
            />
          </View>
          <Row style={{ justifyContent: 'center' }}>
            <Button
              title={running ? 'Pause' : elapsed ? 'Resume' : 'Start'}
              icon={running ? 'pause' : 'play'}
              loading={action.isPending}
              disabled={t.status !== 'pending'}
              onPress={() => action.mutate({ action: running ? 'pause' : 'start' })}
            />
            <Button
              title="Stop & Log"
              icon="stop"
              variant="secondary"
              disabled={action.isPending || t.status !== 'pending'}
              onPress={() => action.mutate({ action: 'complete' })}
            />
          </Row>
          {action.error && <ErrorState error={action.error} onRetry={() => q.refetch()} />}
          <Text center>Session Goal: {studyHours(t.durationMin ?? 0)}</Text>
          <Row>
            {['Focus', 'Short Break', 'Long Break'].map((mode) => (
              <Button
                key={mode}
                title={mode}
                small
                variant={mode === c.mode ? 'primary' : 'secondary'}
                disabled={action.isPending || t.status !== 'pending'}
                style={{ flex: 1, paddingHorizontal: 2 }}
                onPress={() => action.mutate({ action: 'mode', mode })}
              />
            ))}
          </Row>
          <Card>
            <Text variant="small" tone="muted">
              Your focus time is saved automatically. Stop & Log adds it to Daily Log. Breaks are excluded.
            </Text>
            <Button title="Daily Log" variant="secondary" onPress={() => r.push('/r/daily-logs')} />
          </Card>
        </>
      ) : !q.error ? (
        <Card>
          <Text>{taskId ? 'Loading timer…' : 'No open study task. Add a session to begin.'}</Text>
          <Button title="Add Study Task" onPress={() => r.push('/study/task')} />
        </Card>
      ) : null}
    </Screen>
  );
}
export function StudyNotesScreen() {
  const { id, topicId } = useLocalSearchParams<{ id?: string; topicId?: string }>(),
    r = useRouter(),
    q = useGet<Note>(`/notes/${id}`, undefined, { enabled: !!id }),
    topics = useGet<ListResponse<StudyTopic>>('/study-topics', { limit: 500 }),
    [title, setTitle] = useState(''),
    [content, setContent] = useState(''),
    [topic, setTopic] = useState(topicId ?? ''),
    save = useApiMutation(() =>
      id
        ? api.patch(`/notes/${id}`, { title, content: fromMarkdown(content), topicId: topic || null })
        : api.post('/notes', { title, content: fromMarkdown(content), category: 'study', topicId: topic || null }),
    );
  useEffect(() => {
    if (q.data) {
      setTitle(q.data.title);
      setContent(toMarkdown(q.data.content));
      setTopic(q.data.topicId ?? '');
    }
  }, [q.data]);
  return (
    <Screen topInset>
      <Heading title="Study Notes" />
      <TextField label="Notes Title" value={title} onChangeText={setTitle} />
      <SelectField
        label="Topic"
        value={topic}
        onChange={setTopic}
        options={(topics.data?.items ?? []).map((t) => ({ value: t.id, label: t.name }))}
      />
      <Card style={{ minHeight: 350 }}>
        <Text variant="caption" tone="muted">Markdown · # headings · **bold** · *italic* · - lists</Text>
        <TextField label="Notes Content" value={content} onChangeText={setContent} multiline />
      </Card>
      <Button
        title="Save Note"
        loading={save.isPending}
        disabled={!title.trim()}
        onPress={() => save.mutate(undefined, { onSuccess: () => r.back() })}
      />
      <Button title="Notes History & Edit/Delete" variant="secondary" onPress={() => r.push('/r/notes')} />
    </Screen>
  );
}
export function StudyProgressScreen() {
  const attempts = useGet<{ items: import('@progressstack/shared').StudyAttempt[] }>('/study-practice/attempts', undefined, {
    retry: false,
  });
  const { colors } = useTheme();
  const { stats, topics } = useStudy(),
    goals = useGet<ListResponse<Target>>('/targets', { limit: 500 }),
    [period, setPeriod] = useState('Daily'),
    [tab, setTab] = useState('Hours'),
    r = useRouter(),
    s = stats.data;
  return (
    <Screen topInset onRefresh={() => stats.refetch()}>
      <Heading title="Progress & Goals" />
      <Tabs values={['Hours', 'Topics', 'Tests', 'Goals']} value={tab} onChange={setTab} />
      <Tabs values={['Daily', 'Weekly', 'Monthly']} value={period} onChange={setPeriod} />
      {tab === 'Hours' && (
        <Card>
          <SectionHeader title="Recorded Study Hours" />
          <GroupedBarChart
            title="Study hours and daily goal"
            rows={studyBuckets(
              s?.daily ?? [],
              period as 'Daily' | 'Weekly' | 'Monthly',
              s?.today ?? new Date().toISOString().slice(0, 10),
              s?.goalMin ?? 0,
            ).map((d) => ({ label: d.date.slice(5), hours: d.hours, goal: d.goalHours }))}
            series={[
              { key: 'hours', label: 'Recorded hours', color: colors.primary },
              { key: 'goal', label: 'Daily goal', color: colors.border },
            ]}
          />
          <Text>{studyHours(s?.weekMinutes ?? 0)} this week</Text>
        </Card>
      )}
      {tab === 'Topics' &&
        (topics.data?.items ?? []).map((t) => (
          <Card key={t.id} onPress={() => r.push({ pathname: '/study/topic', params: { id: t.id } })}>
            <Row>
              <Subject category={t.category} />
              <Text style={{ flex: 1 }}>{t.name}</Text>
              <Text>{studyPercent(t)}%</Text>
            </Row>
            <ProgressBar value={studyPercent(t)} label={`${t.name} progress`} />
          </Card>
        ))}
      {tab === 'Tests' && (
        <Card>
          <SectionHeader title="Practice Attempts" />
          {attempts.data?.items
            .filter((a) => a.status === 'submitted')
            .map((a) => (
              <Text key={a.id}>
                {a.title} · {a.score}% · {a.questions.length} questions
              </Text>
            ))}
          {attempts.error && <Text tone="danger">Practice storage unavailable; migration approval pending.</Text>}
          <Button title="Practice Tests" onPress={() => r.push('/study/practice')} />
        </Card>
      )}
      {tab === 'Goals' && <Button title="Add Goal" onPress={() => r.push('/r/targets/edit')} />}
      <Card>
        <SectionHeader title="Study Goals" />
        {(goals.data?.items ?? [])
          .filter((g) => g.category === 'study' || /study|practice|learning|reading/i.test(g.title))
          .map((g) => (
            <Stack key={g.id}>
              <Button variant="ghost" title={g.title} onPress={() => r.push(`/r/targets/${g.id}`)} />
              <Text variant="caption">
                {g.currentValue} / {g.targetValue}
                {g.type}
              </Text>
              <ProgressBar value={g.targetValue ? (100 * g.currentValue) / g.targetValue : 0} label={g.title} />
            </Stack>
          ))}
        <Button title="Manage Targets" variant="secondary" onPress={() => r.push('/r/targets')} />
      </Card>
    </Screen>
  );
}
export { StudyPracticeScreen } from './StudyPractice';
