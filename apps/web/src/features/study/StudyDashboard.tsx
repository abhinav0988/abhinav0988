import { StudyTaskForm } from './StudyTaskForm';
import { StudyPractice } from './StudyPractice';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useUrlDrawer } from '@/lib/useUrlState';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Clock, Flame, Code, Database, Cloud, FileText, Play, Plus, Target, Server, CheckCircle, Pause } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  studyPercent,
  studySubject,
  STUDY_COLORS,
  studyHours,
  studyBuckets,
  type StudyStats,
  type StudyTopic,
  type Target as Goal,
  type ListResponse,
} from '@progressstack/shared';
import type { ScheduleItem, ItemsResponse } from '@/features/schedule/api';
import { api } from '@/lib/api';
import { todayStr } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/overlay';
import { TopicFormSheet, TopicDrawer, StudyPlanLibrary } from './StudyPlanPage';
import hero from '@/assets/illustrations/study-plan.svg';
import './study.css';
export function SubjectIcon({ category }: { category: string }) {
  const subject = studySubject(category);
  const I = { database: Database, cloud: Cloud, server: Server, code: Code, book: BookOpen }[subject.kind];
  return (
    <span className="study-icon" style={{ '--subject-color': subject.color } as CSSProperties}>
      <I size={22} />
    </span>
  );
}
function Panel({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="study-panel">
      <header>
        <h2>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}
export function StudyDashboard() {
  const {selectedId:selected,select:setSelected}=useUrlDrawer();
  const nav = useNavigate(),
    qc = useQueryClient(),
    today = todayStr(),
    [taskForm, setTaskForm] = useState(false),
    [practice, setPractice] = useState(false),
    [library, setLibrary] = useState(false),
    [creating, setCreating] = useState(false),
    [editing, setEditing] = useState<StudyTopic | null>(null),
    [period, setPeriod] = useState<'Daily' | 'Weekly' | 'Monthly' | 'Yearly'>('Daily'),
    [timer, setTimer] = useState<ScheduleItem | null>(null);
  const practiceStats = useQuery({
    queryKey: ['study-practice', 'attempts'],
    queryFn: () => api.get<{ items: import('@progressstack/shared').StudyAttempt[] }>('/study-practice/attempts'),
    retry: false,
  });
  const topics = useQuery({
      queryKey: ['study-topics', 'dashboard'],
      queryFn: () => api.get<ListResponse<StudyTopic>>('/study-topics', { limit: 500 }),
    }),
    stats = useQuery({ queryKey: ['stats', 'study', 365], queryFn: () => api.get<StudyStats>('/study-topics/stats', { days: 365 }) }),
    tasks = useQuery({
      queryKey: ['schedule', 'study', today],
      queryFn: () => api.get<ItemsResponse>('/schedule/items', { from: today, to: today }),
      refetchInterval: 15000,
    }),
    upcoming = useQuery({
      queryKey: ['schedule', 'study-deadlines', today],
      queryFn: () => {
        const until = new Date(`${today}T12:00:00Z`);
        until.setUTCDate(until.getUTCDate() + 30);
        return api.get<ItemsResponse>('/schedule/items', { from: today, to: until.toISOString().slice(0, 10) });
      },
    }),
    goals = useQuery({ queryKey: ['targets', 'study-dashboard'], queryFn: () => api.get<ListResponse<Goal>>('/targets', { limit: 500 }) });
  const action = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) => api.post<ScheduleItem>(`/schedule/tasks/${id}/action`, { action }),
    onSuccess: async () => {
      await qc.invalidateQueries();
    },
  });
  const milestone = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => api.patch(`/study-topics/milestones/${id}`, { done }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['study-topics'] }),
  });
  const ts = topics.data?.items ?? [],
    planned = ts.filter(t=>t.planningRole!=='reference'&&t.planningRole!=='rollup'),
    s = stats.data,
    items = (tasks.data?.items ?? []).filter(
      (t) =>
        t.studyTopicId || t.category === 'study' || t.category === 'revision' || t.category === 'dsa' || t.category === 'system_design',
    ),
    testsDue = (upcoming.data?.items ?? []).filter((t) => t.status === 'pending' &&
      (t.studyTopicId || t.category === 'study') && /^(Test|Practice):/i.test(t.title)),
    current = ts.find((t) => t.status === 'in_progress') ?? ts[0],
    studyGoals = (goals.data?.items ?? []).filter((g) => g.category === 'study' || /study|learning|practice|reading/i.test(g.title)),
    overall = planned.length ? Math.round(planned.reduce((n, t) => n + studyPercent(t), 0) / planned.length) : 0;
  if (library)
    return (
      <>
        <Button variant="outline" onClick={() => setLibrary(false)}>
          ← Study Tracker
        </Button>
        <StudyPlanLibrary />
      </>
    );
  const error = topics.error ?? stats.error ?? tasks.error ?? goals.error;
  if (error)
    return (
      <div role="alert">
        {error.message}
        <Button onClick={() => void qc.invalidateQueries()}>Retry</Button>
      </div>
    );
  const openTask = () => setTaskForm(true),
    timerTask = timer ? (items.find((t) => t.id === timer.id) ?? timer) : undefined;
  return (
    <div className="study-dashboard" style={{ '--study-purple': STUDY_COLORS.purple, '--study-blue': STUDY_COLORS.blue,
      '--study-green': STUDY_COLORS.green, '--study-amber': STUDY_COLORS.amber, '--study-coral': STUDY_COLORS.coral } as CSSProperties}>
      <div className="study-hero">
        <span className="study-icon">
          <BookOpen />
        </span>
        <div>
          <h1>Study Tracker</h1>
          <p>Learn today. Build tomorrow. Track your study time, topics, goals and progress.</p>
        </div>
        <img src={hero} alt="Person studying at a desk with books and a laptop" />
      </div>
      <div className="flex flex-wrap gap-2 mb-4"><Button onClick={()=>nav('/learning-hub')}><BookOpen/> Learning Hub</Button><Button variant="outline" onClick={()=>nav('/practice-arena')}><Code/> Practice Arena</Button></div>
      <div className="study-kpis">
        {[
          [
            BookOpen,
            "Today's Study",
            studyHours(s?.todayMinutes ?? 0),
            s?.goalMin ? `of ${studyHours(s.goalMin)} goal` : 'No daily goal set',
          ],
          [Clock, 'This Week', studyHours(s?.weekMinutes ?? 0), 'Recorded study time'],
          [Flame, 'Study Streak', `${s?.streak ?? 0} days`, 'Recorded activity'],
          [CheckCircle, 'Topics Completed', `${s?.totals.completed ?? 0} / ${ts.length}`, 'Canonical Study Plan'],
          [
            Code,
            'Practice Questions',
            practiceStats.data
              ? String(practiceStats.data.items.filter((a) => a.status === 'submitted').reduce((n, a) => n + a.questions.length, 0))
              : 'Unavailable',
            practiceStats.data ? 'Submitted answers' : 'Storage migration pending',
          ],
          [Target, 'Overall Progress', `${overall}%`, 'Mean daily and independent topic progress'],
        ].map(([Icon, label, value, caption]) => {
          const I = Icon as typeof BookOpen;
          return (
            <div key={String(label)}>
              <I />
              <span>
                <small>{String(label)}</small>
                <strong>{String(value)}</strong>
                <small>{String(caption)}</small>
                {label === "Today's Study" && !!s?.goalMin && <progress aria-label="Daily study goal" max={s.goalMin} value={s.todayMinutes} />}
                {label === 'Topics Completed' && ts.length > 0 && <progress aria-label="Completed topics" max={ts.length} value={s?.totals.completed ?? 0} />}
                {label === 'Overall Progress' && <progress aria-label="Overall topic progress" max={100} value={overall} />}
              </span>
            </div>
          );
        })}
      </div>
      <div className="study-grid">
        <Panel title="Today's Study Plan" action={<Button size="sm" variant="gradient" onClick={openTask}>+ Add Task</Button>}>
          <small>{today}</small>
          <div className="study-timeline">
            {items.map((t) => (
              <div key={t.id} className="study-task">
                <time>{t.dueTime ?? 'Any time'}</time>
                <button
                  className="study-topic-button"
                  onClick={() => {
                    if (t.studyTopicId) setSelected(t.studyTopicId);
                    else nav('/schedule');
                  }}
                >
                  <SubjectIcon category={t.category ?? 'other'} />
                  <span>
                    <strong>{t.title}</strong>
                    <small>
                      {t.topicName ?? 'Study task'} · {studyHours(t.durationMin ?? 0)}
                    </small>
                  </span>
                </button>
                <button
                  aria-label={`${t.startedAt ? 'Pause' : 'Start'} ${t.title}`}
                  disabled={action.isPending || t.status !== 'pending'}
                  onClick={() => {
                    setTimer(t);
                    action.mutate({ id: t.id, action: t.startedAt ? 'pause' : 'start' });
                  }}
                >
                  {t.startedAt ? <Pause size={18} /> : <Play size={18} />}
                </button>
                <button
                  aria-label={`${t.status === 'complete' ? 'Reopen' : 'Complete'} ${t.title}`}
                  disabled={action.isPending}
                  onClick={() => action.mutate({ id: t.id, action: t.status === 'complete' ? 'reopen' : 'complete' })}
                >
                  <CheckCircle size={20} className={t.status === 'complete' ? 'study-done' : ''} />
                </button>
              </div>
            ))}
          </div>
          {!items.length && <p className="study-empty">No study tasks scheduled today.</p>}
          <Button variant="outline" onClick={openTask}>
            + Add Study Task
          </Button>
          {action.error && <p role="alert">{action.error.message}</p>}
        </Panel>
        <div className="study-stack">
          <Panel title="Study Progress">
            <div className="study-tabs">
              {(['Daily', 'Weekly', 'Monthly', 'Yearly'] as const).map((p) => (
                <button className={p === period ? 'selected' : ''} key={p} onClick={() => setPeriod(p)}>
                  {p}
                </button>
              ))}
            </div>
            <div style={{ width: '100%', height: 190 }}>
              <ResponsiveContainer>
                <BarChart data={studyBuckets(s?.daily ?? [], period, s?.today ?? today, s?.goalMin ?? 0)}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} unit="h" />
                  <Tooltip />
                  <Bar dataKey="goalHours" name="Study goal" fill="var(--primary-soft)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="hours" name="Recorded hours" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <small>Recorded hours and saved daily goal · {period.toLowerCase()} totals</small>
          </Panel>
          <Panel title="Subject-wise Progress" action={<button onClick={() => setLibrary(true)}>View All</button>}>
            {ts.slice(0, 7).map((t) => (
              <button className="study-subject" key={t.id} onClick={() => setSelected(t.id)}>
                <SubjectIcon category={t.category} />
                <span>{t.name}</span>
                <progress max="100" value={studyPercent(t)} />
                <small>{studyPercent(t)}%</small>
              </button>
            ))}
            {!ts.length && <p className="study-empty">Add a topic to begin.</p>}
          </Panel>
        </div>
        <div className="study-stack">
          <Panel title="Quick Actions">
            <div className="study-actions">
              {[
                [BookOpen, 'Add Topic', () => setCreating(true)],
                [Plus, 'Add Task', openTask],
                [
                  Play,
                  'Start Timer',
                  () => {
                    const t = items.find((i) => i.status === 'pending');
                    if (t) setTimer(t);
                    else openTask();
                  },
                ],
                [FileText, 'Take Notes', () => nav('/notes?new=1')],
                [Code, 'Practice Test', () => setPractice(true)],
                [BookOpen, 'View Resources', () => nav('/resources')],
              ].map(([Icon, label, fn]) => {
                const I = Icon as typeof BookOpen;
                return (
                  <button key={String(label)} onClick={fn as () => void}>
                    <I />
                    <span>{String(label)}</span>
                  </button>
                );
              })}
            </div>
          </Panel>
          <Panel title="Study Goals" action={<button onClick={() => nav('/targets')}>Edit</button>}>
            {studyGoals.map((g) => (
              <button className="study-goal" key={g.id} onClick={() => nav(`/targets?id=${g.id}`)}>
                <Target />
                <span>
                  <strong>{g.title}</strong>
                  <small>
                    {g.currentValue} / {g.targetValue} {g.type}
                  </small>
                  <progress max={g.targetValue || 1} value={g.currentValue} />
                </span>
              </button>
            ))}
            {!studyGoals.length && <p className="study-empty">No saved study goals. Add one in Targets.</p>}
          </Panel>
        </div>
        <div className="study-stack">
          <Panel title="Current Topic" action={current && <button onClick={() => setEditing(current)}>Edit</button>}>
            {current ? (
              <>
                <button className="study-topic-button" onClick={() => setSelected(current.id)}>
                  <SubjectIcon category={current.category} />
                  <span>
                    <strong>{current.name}</strong>
                    <small>{current.description ?? current.category}</small>
                  </span>
                </button>
                <progress max="100" value={studyPercent(current)} />
                <small>
                  {studyPercent(current)}% · {current.status.replaceAll('_', ' ')}
                </small>
                <h3>
                  Subtopics ({current.milestones?.filter((m) => m.done).length ?? 0}/{current.milestones?.length ?? 0})
                </h3>
                {current.milestones?.slice(0, 6).map((m) => (
                  <button className="study-milestone" key={m.id} aria-pressed={m.done} disabled={milestone.isPending}
                    onClick={() => milestone.mutate({ id: m.id, done: !m.done })}>
                    <CheckCircle size={17} className={m.done ? 'study-done' : ''} />
                    {m.title}
                  </button>
                ))}
                {milestone.error && <p role="alert">{milestone.error.message}</p>}
                <Button variant="outline" onClick={() => setSelected(current.id)}>
                  + Add Subtopic
                </Button>
              </>
            ) : (
              <Button onClick={() => setCreating(true)}>+ Add Topic</Button>
            )}
          </Panel>
          <Panel title="Upcoming Tests & Deadlines" action={<button onClick={() => nav('/schedule')}>View All</button>}>
            {upcoming.error && <p role="alert">{upcoming.error.message}</p>}
            {testsDue.slice(0, 5).map((t) => (
              <button className="study-deadline" key={t.id} onClick={() => nav('/schedule')}>
                <SubjectIcon category="test" />
                <span><strong>{t.title}</strong><small>{t.dueDate} · {t.dueTime ?? 'Any time'}</small></span>
              </button>
            ))}
            {ts
              .filter((t) => t.targetDate && t.targetDate >= today && t.status !== 'completed')
              .sort((a, b) => a.targetDate!.localeCompare(b.targetDate!))
              .slice(0, 5)
              .map((t) => (
                <button className="study-deadline" key={t.id} onClick={() => setSelected(t.id)}>
                  <SubjectIcon category={t.category} />
                  <span>
                    <strong>{t.name}</strong>
                    <small>{t.targetDate}</small>
                  </span>
                </button>
              ))}
            {!testsDue.length && !ts.some((t) => t.targetDate && t.targetDate >= today && t.status !== 'completed') && <p className="study-empty">No upcoming tests or topic deadlines.</p>}
          </Panel>
        </div>
      </div>
      <Sheet open={taskForm} onOpenChange={setTaskForm} title="Add Study Task">
        <StudyTaskForm topics={ts} onSaved={() => setTaskForm(false)} />
      </Sheet>
      <Sheet open={practice} onOpenChange={setPractice} title="Practice Test">
        <StudyPractice topics={ts} />
      </Sheet>
      <TopicDrawer id={selected} onClose={() => setSelected(null)} onEdit={setEditing} />
      <TopicFormSheet
        open={creating || !!editing}
        topic={editing}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
      />
      <Sheet
        open={!!timerTask}
        onOpenChange={(o) => {
          if (!o) setTimer(null);
        }}
        title="Study Timer"
      >
        {timerTask && <StudyTimer task={timerTask} />}
      </Sheet>
    </div>
  );
}
function StudyTimer({ task }: { task: ScheduleItem }) {
  const qc = useQueryClient(),
    q = useQuery({
      queryKey: ['study-timer', task.id],
      queryFn: () => api.get<import('@progressstack/shared').StudyTimer>(`/study-timer/${task.id}`),
      refetchInterval: 10000,
    }),
    write = useMutation({
      mutationFn: (b: { action: string; mode?: string }) =>
        api.post<import('@progressstack/shared').StudyTimer>(`/study-timer/${task.id}`, {
          ...b,
          version: q.data?.control.version ?? 0,
          expected: q.data
            ? { startedAt: q.data.task.startedAt ?? null, actualMin: q.data.task.actualMin ?? 0, status: q.data.task.status }
            : undefined,
        }),
      onSuccess: () => qc.invalidateQueries(),
    }),
    [now, setNow] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);
  if (q.error) return <p role="alert">{q.error.message}</p>;
  const d = q.data;
  if (!d) return <p>Loading timer…</p>;
  const t = d.task,
    c = d.control,
    focus = c.mode === 'Focus',
    running = t.status === 'pending' && (focus ? !!t.startedAt : !!c.breakStartedAt),
    elapsed = focus
      ? (t.actualMin ?? 0) * 60 + (t.startedAt ? Math.max(0, Math.floor((now - t.startedAt) / 1000)) : 0)
      : c.breakSeconds + (c.breakStartedAt ? Math.max(0, Math.floor((now - c.breakStartedAt) / 1000)) : 0),
    limit = focus ? (t.durationMin ?? 45) * 60 : c.mode === 'Short Break' ? 300 : 900,
    seconds = focus ? elapsed : Math.max(0, limit - elapsed);
  return (
    <div className="study-timer">
      <SubjectIcon category={t.category ?? 'study'} />
      <h2>{t.title}</h2>
      <div className="study-timer-ring" role="progressbar" aria-label="Session progress" aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={Math.min(100, Math.round(100 * elapsed / limit))}
        style={{ '--timer-progress': `${Math.min(100, 100 * elapsed / limit)}%` } as CSSProperties}>
        <strong>
          {Math.floor(seconds / 60)
            .toString()
            .padStart(2, '0')}
          :{(seconds % 60).toString().padStart(2, '0')}
        </strong>
        <small>{c.mode}</small>
      </div>
      <p>Session goal: {studyHours(t.durationMin ?? 0)}</p>
      <Button disabled={write.isPending || t.status !== 'pending'} onClick={() => write.mutate({ action: running ? 'pause' : 'start' })}>
        {running ? 'Pause' : elapsed ? 'Resume' : 'Start'}
      </Button>
      <Button disabled={write.isPending || t.status !== 'pending'} onClick={() => write.mutate({ action: 'complete' })}>
        Stop & Log
      </Button>
      <div className="study-tabs">
        {['Focus', 'Short Break', 'Long Break'].map((mode) => (
          <Button
            key={mode}
            disabled={write.isPending || t.status !== 'pending'}
            variant="outline"
            onClick={() => write.mutate({ action: 'mode', mode })}
          >
            {mode}
          </Button>
        ))}
      </div>
      {write.error && <p role="alert">{write.error.message}</p>}
      <p>Tracked focus minutes are logged once on completion. Breaks are excluded. Reload to recover after a connection error.</p>
      <Button variant="ghost" onClick={() => void q.refetch()}>
        Reload Timer
      </Button>
    </div>
  );
}
