import {
  SCHEDULE_TEMPLATE_KEYS,
  scheduleKindOf,
  type ScheduleKind,
  type ScheduleState,
  type ScheduleTemplateKey,
} from '@progressstack/shared';
import { addDays, localParts, zonedTimeToUtc } from './dates';
import { newId } from './http';

export type Template = {
  workStart: string | null;
  workEnd: string | null;
  commuteMin: number;
  studyStart: string;
  studyEnd: string;
  maxTasks: number;
  studyTargetMin: number;
  blocks: { start: string; end: string; label: string }[];
};

export type ScheduleSettings = {
  autoRecover: boolean;
  templates: Record<ScheduleTemplateKey, Template>;
  dayMap: ScheduleTemplateKey[];
  overrides: Record<string, ScheduleTemplateKey>;
};

export const DEFAULT_TEMPLATES: Record<ScheduleTemplateKey, Template> = {
  weekday: {
    workStart: '09:00',
    workEnd: '20:30',
    commuteMin: 0,
    studyStart: '21:00',
    studyEnd: '23:59',
    maxTasks: 6,
    studyTargetMin: 120,
    blocks: [{ start: '20:30', end: '21:00', label: 'Dinner' }],
  },
  saturday: {
    workStart: null,
    workEnd: null,
    commuteMin: 0,
    studyStart: '09:00',
    studyEnd: '19:30',
    maxTasks: 8,
    studyTargetMin: 300,
    blocks: [{ start: '13:00', end: '15:00', label: 'Lunch and personal time' }],
  },
  sunday: {
    workStart: null,
    workEnd: null,
    commuteMin: 0,
    studyStart: '09:30',
    studyEnd: '19:30',
    maxTasks: 8,
    studyTargetMin: 180,
    blocks: [{ start: '12:15', end: '16:00', label: 'Rest and family' }],
  },
  leave: {
    workStart: null,
    workEnd: null,
    commuteMin: 0,
    studyStart: '10:00',
    studyEnd: '18:00',
    maxTasks: 6,
    studyTargetMin: 180,
    blocks: [],
  },
  interview: {
    workStart: '09:00',
    workEnd: '18:00',
    commuteMin: 0,
    studyStart: '20:00',
    studyEnd: '22:00',
    maxTasks: 2,
    studyTargetMin: 60,
    blocks: [],
  },
  busy: {
    workStart: '09:00',
    workEnd: '22:00',
    commuteMin: 0,
    studyStart: '22:30',
    studyEnd: '23:30',
    maxTasks: 3,
    studyTargetMin: 45,
    blocks: [],
  },
  recovery: {
    workStart: null,
    workEnd: null,
    commuteMin: 0,
    studyStart: '17:00',
    studyEnd: '18:00',
    maxTasks: 2,
    studyTargetMin: 30,
    blocks: [],
  },
};

export const DEFAULT_DAY_MAP: ScheduleTemplateKey[] = ['sunday', 'weekday', 'weekday', 'weekday', 'weekday', 'weekday', 'saturday'];

export function defaultSettings(): ScheduleSettings {
  return { autoRecover: false, templates: structuredClone(DEFAULT_TEMPLATES), dayMap: [...DEFAULT_DAY_MAP], overrides: {} };
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw == null) return fallback;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return raw as T;
}

export async function getSettings(db: D1Database, userId: string): Promise<ScheduleSettings> {
  const row = await db
    .prepare('SELECT auto_recover AS autoRecover, templates, day_map AS dayMap, overrides FROM schedule_settings WHERE user_id = ?')
    .bind(userId)
    .first<{ autoRecover: number; templates: string; dayMap: string; overrides: string }>();
  const base = defaultSettings();
  if (!row) return base;
  const templates = parseJson<Partial<Record<ScheduleTemplateKey, Template>>>(row.templates, {});
  for (const key of SCHEDULE_TEMPLATE_KEYS) if (templates[key]) base.templates[key] = templates[key]!;
  const dayMap = parseJson<ScheduleTemplateKey[]>(row.dayMap, base.dayMap);
  return {
    autoRecover: row.autoRecover === 1,
    templates: base.templates,
    dayMap: dayMap.length === 7 ? dayMap : base.dayMap,
    overrides: parseJson<Record<string, ScheduleTemplateKey>>(row.overrides, {}),
  };
}

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
export const fromMin = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export type LocalNow = { date: string; minutes: number };
export function localNow(tz: string, nowMs = Date.now()): LocalNow {
  const p = localParts(nowMs, tz);
  return { date: p.date, minutes: toMin(p.time) };
}

export const dayOfWeek = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const isWeekendDate = (date: string) => {
  const d = dayOfWeek(date);
  return d === 0 || d === 6;
};

export function templateKeyFor(settings: ScheduleSettings, date: string, interviewDay: boolean): ScheduleTemplateKey {
  return settings.overrides[date] ?? (interviewDay ? 'interview' : settings.dayMap[dayOfWeek(date)]);
}

export type TaskRow = {
  id: string;
  title: string;
  category: string | null;
  priority: string | null;
  dueDate: string | null;
  dueTime: string | null;
  durationMin: number | null;
  status: string;
  done: number | boolean;
  targetId: string | null;
  studyTopicId: string | null;
  startedAt: number | null;
  actualMin: number;
  completedAt: number | null;
  skipReason: string | null;
  missCount: number;
  notes: string | null;
  recurrenceId: string | null;
  originalDueDate: string | null;
  reminderMin?: number | null;
  createdAt: number;
};

export const TASK_SELECT = `SELECT t.id, t.title, t.category, t.priority, t.due_date AS dueDate, t.due_time AS dueTime,
  t.duration_min AS durationMin, t.status, t.done, t.target_id AS targetId, t.study_topic_id AS studyTopicId,
  t.started_at AS startedAt, t.actual_min AS actualMin, t.completed_at AS completedAt, t.skip_reason AS skipReason,
  t.miss_count AS missCount, t.notes, t.recurrence_id AS recurrenceId, t.original_due_date AS originalDueDate,
  t.reminder_min AS reminderMin, t.created_at AS createdAt
  FROM tasks t`;

/** Minutes after the day's midnight when the task's window closes. Untimed tasks close at end of day. */
export function windowEnd(task: Pick<TaskRow, 'dueTime' | 'durationMin'>): number {
  if (!task.dueTime) return 1440;
  return toMin(task.dueTime) + (task.durationMin && task.durationMin > 0 ? task.durationMin : 30);
}

export const isStarted = (t: Pick<TaskRow, 'startedAt' | 'actualMin'>) => t.startedAt != null || (t.actualMin ?? 0) > 0;

/** Live minutes including a running segment, capped so a forgotten timer cannot add more than 12 hours. */
export function liveActualMin(t: Pick<TaskRow, 'startedAt' | 'actualMin'>, nowMs = Date.now()): number {
  return (t.actualMin ?? 0) + (t.startedAt ? elapsedMin(t.startedAt, nowMs) : 0);
}

export function elapsedMin(startedAt: number, nowMs = Date.now()): number {
  return Math.min(720, Math.max(0, Math.round((nowMs - startedAt) / 60_000)));
}

export function deriveState(t: TaskRow, now: LocalNow): { state: ScheduleState; overdue: boolean } {
  if (t.status === 'complete') return { state: 'completed', overdue: false };
  if (t.status === 'cancel') return { state: t.skipReason ? 'skipped' : 'cancelled', overdue: false };
  const end = windowEnd(t);
  // A block that runs past midnight (e.g. 23:30 for 60 min) is still open early the next day.
  const runningOvernight = Boolean(t.dueDate) && t.dueDate === addDays(now.date, -1) && end - 1440 > now.minutes;
  const overdue = Boolean(t.dueDate && t.dueDate < now.date) && !runningOvernight;
  if (t.startedAt) return { state: 'in_progress', overdue };
  if ((t.actualMin ?? 0) > 0) return { state: 'paused', overdue };
  if (!t.dueDate) return { state: 'pending', overdue: false };
  const passed = !runningOvernight && (t.dueDate < now.date || (t.dueDate === now.date && end <= now.minutes));
  return { state: passed ? 'missed' : 'pending', overdue };
}

export type ScheduleItem = TaskRow & {
  kind: ScheduleKind;
  state: ScheduleState;
  overdue: boolean;
  liveMin: number;
  targetTitle: string | null;
  topicName: string | null;
};

export function toItem(t: TaskRow, now: LocalNow, names: { targets: Map<string, string>; topics: Map<string, string> }, nowMs = Date.now()): ScheduleItem {
  const { state, overdue } = deriveState(t, now);
  return {
    ...t,
    done: Boolean(t.done),
    kind: scheduleKindOf(t.title, t.category),
    state,
    overdue,
    liveMin: liveActualMin(t, nowMs),
    targetTitle: t.targetId ? (names.targets.get(t.targetId) ?? null) : null,
    topicName: t.studyTopicId ? (names.topics.get(t.studyTopicId) ?? null) : null,
  };
}

export async function nameMaps(db: D1Database, userId: string) {
  const [targets, topics] = await db.batch([
    db.prepare('SELECT id, title AS name FROM targets WHERE user_id = ?').bind(userId),
    db.prepare('SELECT id, name FROM study_topics WHERE user_id = ?').bind(userId),
  ]);
  return {
    targets: new Map((targets.results as { id: string; name: string }[]).map((r) => [r.id, r.name])),
    topics: new Map((topics.results as { id: string; name: string }[]).map((r) => [r.id, r.name])),
  };
}

export async function loadTasks(db: D1Database, userId: string, from: string, to: string): Promise<TaskRow[]> {
  const res = await db
    .prepare(`${TASK_SELECT} WHERE t.user_id = ? AND t.due_date BETWEEN ? AND ? ORDER BY t.due_date, COALESCE(t.due_time, '99:99'), t.created_at`)
    .bind(userId, from, to)
    .all<TaskRow>();
  return res.results;
}

type Interval = { start: number; end: number; label: string; kind: 'office' | 'block' | 'task' };

export function protectedIntervals(tpl: Template): Interval[] {
  const out: Interval[] = [];
  if (tpl.workStart && tpl.workEnd) {
    out.push({
      start: Math.max(0, toMin(tpl.workStart) - tpl.commuteMin),
      end: Math.min(1440, toMin(tpl.workEnd) + tpl.commuteMin),
      label: 'Office and commute',
      kind: 'office',
    });
  }
  for (const b of tpl.blocks) out.push({ start: toMin(b.start), end: toMin(b.end), label: b.label, kind: 'block' });
  return out;
}

const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) => a.start < b.end && b.start < a.end;

const blockMin = (t: Pick<TaskRow, 'durationMin'>) => (t.durationMin && t.durationMin > 0 ? t.durationMin : 30);

/** Real-time interval of a timed task in the user's timezone, so blocks on different dates compare correctly. */
export function taskInterval(t: Pick<TaskRow, 'dueDate' | 'dueTime' | 'durationMin'>, tz: string): { start: number; end: number } | null {
  if (!t.dueDate || !t.dueTime) return null;
  const start = zonedTimeToUtc(t.dueDate, t.dueTime, tz);
  return { start, end: start + blockMin(t) * 60_000 };
}

/**
 * Conflicts for a proposed block. `nearbyTasks` should cover the day before through the day after `date`
 * (durations are capped at 24h), so blocks that cross midnight in either direction are compared.
 */
export function conflictsFor(
  settings: ScheduleSettings,
  date: string,
  start: number,
  duration: number,
  busyDays: Set<string>,
  nearbyTasks: Pick<TaskRow, 'id' | 'title' | 'dueDate' | 'dueTime' | 'durationMin' | 'status'>[],
  tz: string,
  excludeId?: string | null,
) {
  const tplKey = templateKeyFor(settings, date, busyDays.has(date));
  const slot = { start, end: start + duration };
  const found: { kind: 'office' | 'block' | 'task'; label: string }[] = [];
  for (const iv of protectedIntervals(settings.templates[tplKey])) if (overlaps(slot, iv)) found.push({ kind: iv.kind, label: iv.label });
  if (slot.end > 1440) {
    const next = addDays(date, 1);
    const spill = { start: 0, end: slot.end - 1440 };
    for (const iv of protectedIntervals(settings.templates[templateKeyFor(settings, next, busyDays.has(next))])) {
      if (overlaps(spill, iv)) found.push({ kind: iv.kind, label: `${iv.label} (next day)` });
    }
  }
  const at = zonedTimeToUtc(date, fromMin(start), tz);
  const real = { start: at, end: at + duration * 60_000 };
  for (const t of nearbyTasks) {
    if (t.id === excludeId || t.status === 'cancel') continue;
    const iv = taskInterval(t, tz);
    if (iv && overlaps(real, iv)) found.push({ kind: 'task', label: t.title });
  }
  return { template: tplKey, conflicts: found };
}

/** Recoverable categories; meals and personal activities are never moved automatically. */
export const MOVABLE_KINDS: readonly ScheduleKind[] = ['study', 'dsa', 'system_design', 'revision', 'project', 'interview', 'communication', 'application'];

const PRIORITY_RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };
export const LOOKAHEAD = 14;

export type Proposal = { taskId: string; title: string; fromDate: string | null; date: string | null; time: string | null; template: string | null; reason: string };

type DayState = { count: number; busy: Interval[] };

export async function interviewDays(db: D1Database, userId: string, tz: string, from: string, to: string): Promise<Set<string>> {
  const start = Date.parse(`${addDays(from, -1)}T00:00:00Z`);
  const end = Date.parse(`${addDays(to, 2)}T00:00:00Z`);
  const [iv, ev] = await db.batch([
    db.prepare(`SELECT scheduled_at AS at FROM interviews WHERE user_id = ? AND status = 'upcoming' AND scheduled_at BETWEEN ? AND ?`).bind(userId, start, end),
    db.prepare(`SELECT starts_at AS at FROM calendar_events WHERE user_id = ? AND type = 'interview' AND starts_at BETWEEN ? AND ?`).bind(userId, start, end),
  ]);
  const days = new Set<string>();
  for (const r of [...(iv.results as { at: number }[]), ...(ev.results as { at: number }[])]) {
    const d = localParts(r.at, tz).date;
    if (d >= from && d <= to) days.add(d);
  }
  return days;
}

/**
 * Proposes a new date and time for each task, highest priority first. A slot must sit inside the day's study
 * window, avoid office, commute, breaks and other timed tasks, and the day must be under its task cap.
 */
export async function proposeRecovery(
  db: D1Database,
  userId: string,
  tz: string,
  settings: ScheduleSettings,
  tasks: TaskRow[],
  opts: { weekendOnly?: boolean; nowMs?: number } = {},
): Promise<Proposal[]> {
  const now = localNow(tz, opts.nowMs);
  const horizon = addDays(now.date, LOOKAHEAD);
  const ids = new Set(tasks.map((t) => t.id));
  const pending = (await loadTasks(db, userId, addDays(now.date, -1), horizon)).filter((t) => t.status === 'pending' && !ids.has(t.id));
  const busyDays = await interviewDays(db, userId, tz, now.date, horizon);
  const days = new Map<string, DayState>();
  const dayState = (date: string): DayState => {
    let s = days.get(date);
    if (!s) {
      const tpl = settings.templates[templateKeyFor(settings, date, busyDays.has(date))];
      s = { count: 0, busy: protectedIntervals(tpl) };
      for (const t of pending.filter((p) => p.dueDate === date)) {
        s.count += 1;
        if (t.dueTime) s.busy.push({ start: toMin(t.dueTime), end: windowEnd(t), label: t.title, kind: 'task' });
      }
      // The previous evening's blocks that run past midnight still occupy the start of this day.
      for (const t of pending.filter((p) => p.dueDate === addDays(date, -1) && p.dueTime && windowEnd(p) > 1440)) {
        s.busy.push({ start: 0, end: windowEnd(t) - 1440, label: t.title, kind: 'task' });
      }
      days.set(date, s);
    }
    return s;
  };

  const ordered = [...tasks].sort(
    (a, b) => (PRIORITY_RANK[a.priority ?? ''] ?? 3) - (PRIORITY_RANK[b.priority ?? ''] ?? 3) || String(a.dueDate).localeCompare(String(b.dueDate)),
  );
  const out: Proposal[] = [];
  for (const t of ordered) {
    const duration = t.durationMin && t.durationMin > 0 ? t.durationMin : 30;
    let placed: Proposal | null = null;
    for (let i = 0; i <= LOOKAHEAD && !placed; i++) {
      const date = addDays(now.date, i);
      if (opts.weekendOnly && !isWeekendDate(date)) continue;
      const key = templateKeyFor(settings, date, busyDays.has(date));
      const tpl = settings.templates[key];
      const state = dayState(date);
      if (state.count >= tpl.maxTasks) continue;
      const earliest = i === 0 ? Math.ceil((now.minutes + 15) / 15) * 15 : 0;
      for (let s = Math.max(toMin(tpl.studyStart), earliest); s + duration <= toMin(tpl.studyEnd) + 1; s += 15) {
        const slot = { start: s, end: s + duration };
        if (state.busy.some((b) => overlaps(slot, b))) continue;
        state.count += 1;
        state.busy.push({ ...slot, label: t.title, kind: 'task' });
        placed = { taskId: t.id, title: t.title, fromDate: t.dueDate, date, time: fromMin(s), template: key, reason: `Free slot in the ${key} study window` };
        break;
      }
    }
    out.push(
      placed ?? {
        taskId: t.id,
        title: t.title,
        fromDate: t.dueDate,
        date: null,
        time: null,
        template: null,
        reason: opts.weekendOnly ? 'No free weekend slot in the next two weeks' : 'No free slot in the next two weeks',
      },
    );
  }
  return out;
}

/** Missed tasks that recovery may move: open, not started, past their window, and in a movable category. */
export async function recoverableMissed(db: D1Database, userId: string, now: LocalNow): Promise<TaskRow[]> {
  const res = await db
    .prepare(`${TASK_SELECT} WHERE t.user_id = ? AND t.status = 'pending' AND t.started_at IS NULL AND t.actual_min = 0 AND t.due_date <= ?`)
    .bind(userId, now.date)
    .all<TaskRow>();
  return res.results.filter((t) => deriveState(t, now).state === 'missed' && MOVABLE_KINDS.includes(scheduleKindOf(t.title, t.category)));
}

export async function applyReschedule(db: D1Database, userId: string, taskId: string, date: string, time: string | null, missed: boolean) {
  return db
    .prepare(
      `UPDATE tasks SET original_due_date = COALESCE(original_due_date, due_date), due_date = ?, due_time = ?,
         miss_count = miss_count + ?
       WHERE id = ? AND user_id = ? AND status = 'pending'`,
    )
    .bind(date, time, missed ? 1 : 0, taskId, userId)
    .run();
}

export type RecurrenceRow = {
  id: string;
  userId: string;
  title: string;
  category: string;
  priority: string | null;
  daysOfWeek: string;
  startTime: string;
  durationMin: number;
  startDate: string;
  endDate: string | null;
  targetId: string | null;
  studyTopicId: string | null;
  notes: string | null;
  reminderMin?: number | null;
  active: number | boolean;
  generatedUntil: string | null;
};

export const RECURRENCE_HORIZON = 28;

/** Inserts missing occurrences after `generatedUntil` up to `until`. The unique (recurrence, day) index makes reruns safe. */
export async function generateOccurrences(db: D1Database, r: RecurrenceRow, today: string, until: string): Promise<number> {
  if (!r.active) return 0;
  const days = new Set(r.daysOfWeek.split(',').map(Number));
  const from = [r.startDate, today, r.generatedUntil ? addDays(r.generatedUntil, 1) : r.startDate].sort().at(-1)!;
  const last = r.endDate && r.endDate < until ? r.endDate : until;
  const stmts: D1PreparedStatement[] = [];
  for (let d = from; d <= last; d = addDays(d, 1)) {
    if (!days.has(dayOfWeek(d))) continue;
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO tasks (id, user_id, title, category, priority, due_date, due_time, duration_min, status, done,
             target_id, study_topic_id, notes, recurrence_id, reminder_min, actual_min, miss_count, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, ?, ?, ?, ?, ?, 0, 0, ?)`,
        )
        .bind(
          newId(),
          r.userId,
          r.title,
          r.category,
          r.priority,
          d,
          r.startTime,
          r.durationMin,
          r.targetId,
          r.studyTopicId,
          r.notes,
          r.id,
          r.reminderMin ?? null,
          Date.now(),
        ),
    );
  }
  const newUntil = [r.generatedUntil ?? '', last].sort().at(-1)!;
  stmts.push(db.prepare('UPDATE schedule_recurrences SET generated_until = ? WHERE id = ?').bind(newUntil, r.id));
  for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
  return stmts.length - 1;
}
