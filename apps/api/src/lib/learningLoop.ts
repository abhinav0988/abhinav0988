import { and, eq, sql } from 'drizzle-orm';
import { WEAK_POINT_CATEGORIES } from '@progressstack/shared';
import { assessmentAttempts, studyTopics, targets, tasks, weakPointLinks, weakPointLogs, weakPoints } from '../db/schema';
import type { Ctx, Row } from './crud';
import { getOwned } from './crud';
import { addDays, localParts, paddedEpochRange } from './dates';
import { newId } from './http';

export const WEEKDAY_TASK_CAP = 6;
export const WEEKEND_TASK_CAP = 8;
export const WEEKDAY_MINUTE_CAP = 180;
export const WEEKEND_MINUTE_CAP = 360;
export const INTERVIEW_DAY_TASK_CAP = 2;
export const INTERVIEW_DAY_MINUTE_CAP = 60;
export const LOOKAHEAD_DAYS = 14;

const MOVABLE = ['study', 'interview', 'application', 'career'] as const;

export type ScoreBand = 'high' | 'guided' | 'standard' | 'advance';
export type Slot = { count: number; minutes: number };

export function scoreBand(score: number): ScoreBand {
  if (score < 50) return 'high';
  if (score < 70) return 'guided';
  if (score < 85) return 'standard';
  return 'advance';
}

export function isWeekend(date: string): boolean {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  return dow === 0 || dow === 6;
}

export function capacityFor(date: string, interviewDay: boolean): { count: number; minutes: number } {
  if (interviewDay) return { count: INTERVIEW_DAY_TASK_CAP, minutes: INTERVIEW_DAY_MINUTE_CAP };
  if (isWeekend(date)) return { count: WEEKEND_TASK_CAP, minutes: WEEKEND_MINUTE_CAP };
  return { count: WEEKDAY_TASK_CAP, minutes: WEEKDAY_MINUTE_CAP };
}

/** A task fits when the day is under both the count cap and the minute cap. */
export function fits(slot: Slot, date: string, interviewDay: boolean, durationMin: number): boolean {
  const cap = capacityFor(date, interviewDay);
  if (slot.count >= cap.count) return false;
  const minutes = durationMin > 0 ? durationMin : 30;
  if (minutes > cap.minutes) return true;
  return slot.minutes + minutes <= cap.minutes;
}

export function conceptKeyOf(concept: string): string {
  return concept
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export function followUpTitle(score: number, concept: string): string {
  const prefix = score < 50 ? 'Revise' : score < 70 ? 'Practice' : 'Review';
  return `${prefix}: ${concept}`.slice(0, 200);
}

export function completionUnits(status: string | null | undefined, type: string, durationMin: number | null | undefined): number {
  if (status !== 'complete') return 0;
  if (type === 'hours') return Math.round(((durationMin ?? 0) / 60) * 10) / 10;
  return 1;
}

const CATEGORY_ALIASES: Record<string, (typeof WEAK_POINT_CATEGORIES)[number]> = {
  javascript: 'backend',
  typescript: 'backend',
  node: 'backend',
  nodejs: 'backend',
  mongodb: 'databases',
  postgresql: 'databases',
  postgres: 'databases',
  redis: 'databases',
  rabbitmq: 'backend',
  docker: 'devops_cloud',
  aws: 'devops_cloud',
  grammar: 'communication',
  fluency: 'communication',
  english: 'communication',
};

export function weakPointCategory(raw: string | null | undefined, kind: 'interview' | 'communication'): string {
  if (kind === 'communication') return 'communication';
  const key = (raw ?? '').trim().toLowerCase();
  if ((WEAK_POINT_CATEGORIES as readonly string[]).includes(key)) return key;
  return CATEGORY_ALIASES[key] ?? 'other';
}

type Outcome = { progress: number; status: string; priority: string; schedule: boolean; resolved: boolean };

/** Progress and status after one scored attempt. Resolved only after two scores of 85 or higher in a row. */
export function assessmentOutcome(
  currentProgress: number,
  score: number,
  previousScore: number | null,
  currentPriority: string | null,
): Outcome {
  const band = scoreBand(score);
  const repeated = score >= 85 && previousScore !== null && previousScore >= 85;
  if (repeated) {
    return { progress: Math.max(currentProgress, 90), status: 'resolved', priority: 'low', schedule: false, resolved: true };
  }
  if (score >= 85) {
    return {
      progress: Math.min(84, Math.max(currentProgress + 10, currentProgress)),
      status: 'improving',
      priority: currentPriority || 'low',
      schedule: true,
      resolved: false,
    };
  }
  const raised = score < 50 ? 'high' : score < 70 ? 'medium' : 'low';
  const rank: Record<string, number> = { high: 3, medium: 2, low: 1 };
  const priority = (rank[currentPriority ?? ''] ?? 0) > rank[raised] ? currentPriority! : raised;
  return { progress: currentProgress, status: 'in_progress', priority, schedule: true, resolved: false };
}

async function applyGoalDelta(db: D1Database, userId: string, targetId: string | null, delta: number) {
  if (!targetId || delta === 0) return;
  await db
    .prepare(
      `UPDATE targets SET current_value = MAX(0, ROUND(current_value + ?1, 1)), updated_at = ?2
       WHERE id = ?3 AND user_id = ?4 AND auto_track = 0`,
    )
    .bind(delta, Date.now(), targetId, userId)
    .run();
}

/** Moves a goal's stored progress when a linked task is completed, reopened, retargeted, or removed. */
export async function syncTaskGoalProgress(c: Ctx, row: Row, existing?: Row | null) {
  const db = c.env.DB;
  const userId = c.get('userId');
  const ids = [...new Set([existing?.targetId, row.targetId].filter((id): id is string => Boolean(id)))];
  const types = new Map<string, string>();
  if (ids.length) {
    const placeholders = ids.map(() => '?').join(',');
    const found = await db
      .prepare(`SELECT id, type FROM targets WHERE user_id = ? AND id IN (${placeholders})`)
      .bind(userId, ...ids)
      .all<{ id: string; type: string }>();
    for (const r of found.results) types.set(r.id, r.type);
  }
  const units = (targetId: string | null | undefined, status?: string | null, durationMin?: number | null) =>
    targetId && types.has(targetId) ? completionUnits(status, types.get(targetId)!, durationMin) : 0;
  const beforeId = existing?.targetId ?? null;
  const afterId = row.targetId ?? null;
  const before = units(beforeId, existing?.status, existing?.durationMin);
  const after = units(afterId, row.status, row.durationMin);
  if (beforeId && beforeId === afterId) {
    await applyGoalDelta(db, userId, afterId, after - before);
    return;
  }
  await applyGoalDelta(db, userId, beforeId, -before);
  await applyGoalDelta(db, userId, afterId, after);
}

type AttemptRow = {
  id: string;
  score: number;
  weakPointId: string | null;
  revisionTaskId: string | null;
  targetId: string | null;
  studyTopicId: string | null;
  concept: string;
  question: string;
};

export type AssessmentInput = {
  kind: 'interview' | 'communication';
  question: string;
  concept: string;
  category?: string | null;
  difficulty?: string | null;
  myAnswer?: string | null;
  expectedAnswer?: string | null;
  score: number;
  weakPointId?: string | null;
  targetId?: string | null;
  studyTopicId?: string | null;
  dedupeKey?: string | null;
};

export type AssessmentResult = {
  id: string;
  kind: 'interview' | 'communication';
  question: string;
  concept: string;
  score: number;
  band: ScoreBand;
  weakPointId: string;
  revisionTaskId: string | null;
  revisionDueDate: string | null;
  targetId: string | null;
  studyTopicId: string | null;
  status: string;
  progress: number;
  created: boolean;
};

async function readAttempt(db: D1Database, userId: string, id: string): Promise<AttemptRow | null> {
  return db
    .prepare(
      `SELECT id, score, weak_point_id AS weakPointId, revision_task_id AS revisionTaskId,
              target_id AS targetId, study_topic_id AS studyTopicId, concept, question
       FROM assessment_attempts WHERE user_id = ? AND id = ?`,
    )
    .bind(userId, id)
    .first<AttemptRow>();
}

async function loadSlots(db: D1Database, userId: string, from: string, to: string): Promise<Map<string, Slot>> {
  const rows = await db
    .prepare(
      `SELECT due_date AS dueDate, COUNT(*) AS n,
              COALESCE(SUM(CASE WHEN duration_min IS NULL OR duration_min = 0 THEN 30 ELSE duration_min END), 0) AS minutes
       FROM tasks WHERE user_id = ? AND status = 'pending' AND due_date BETWEEN ? AND ?
       GROUP BY due_date`,
    )
    .bind(userId, from, to)
    .all<{ dueDate: string; n: number; minutes: number }>();
  const slots = new Map<string, Slot>();
  for (const r of rows.results) slots.set(r.dueDate, { count: r.n, minutes: r.minutes });
  return slots;
}

async function interviewDates(db: D1Database, userId: string, tz: string, from: string, to: string): Promise<Set<string>> {
  const [start, end] = paddedEpochRange(from, to);
  const [interviews, events] = await db.batch([
    db.prepare(`SELECT scheduled_at AS at FROM interviews WHERE user_id = ? AND status = 'upcoming' AND scheduled_at BETWEEN ? AND ?`).bind(userId, start, end),
    db.prepare(`SELECT starts_at AS at FROM calendar_events WHERE user_id = ? AND type = 'interview' AND starts_at BETWEEN ? AND ?`).bind(userId, start, end),
  ]);
  const dates = new Set<string>();
  for (const row of [...(interviews.results as { at: number }[]), ...(events.results as { at: number }[])]) {
    const date = localParts(row.at, tz).date;
    if (date >= from && date <= to) dates.add(date);
  }
  return dates;
}

function place(slots: Map<string, Slot>, interviewDays: Set<string>, start: string, durationMin: number): string | null {
  for (let i = 0; i <= LOOKAHEAD_DAYS; i++) {
    const date = addDays(start, i);
    const slot = slots.get(date) ?? { count: 0, minutes: 0 };
    if (!fits(slot, date, interviewDays.has(date), durationMin)) continue;
    const minutes = durationMin > 0 ? durationMin : 30;
    slots.set(date, { count: slot.count + 1, minutes: slot.minutes + minutes });
    return date;
  }
  return null;
}

async function pendingFollowUp(db: D1Database, userId: string, concept: string): Promise<{ id: string; dueDate: string | null } | null> {
  const titles = [followUpTitle(40, concept), followUpTitle(60, concept), followUpTitle(80, concept)];
  return db
    .prepare(
      `SELECT id, due_date AS dueDate FROM tasks
       WHERE user_id = ? AND status = 'pending' AND title IN (?, ?, ?) LIMIT 1`,
    )
    .bind(userId, ...titles)
    .first<{ id: string; dueDate: string | null }>();
}

/**
 * Records a scored attempt, updates one weak point for the concept, and schedules a single revision
 * when the day still has capacity. A repeated dedupe key returns the original attempt.
 */
export async function recordAssessment(c: Ctx, input: AssessmentInput): Promise<AssessmentResult> {
  const db = c.get('db');
  const sqlDb = c.env.DB;
  const userId = c.get('userId');
  const tz = c.get('tz') || 'Asia/Kolkata';
  const today = localParts(Date.now(), tz).date;
  const key = conceptKeyOf(input.concept);
  const dedupe = input.dedupeKey?.trim() || null;

  if (dedupe) {
    const existing = await sqlDb
      .prepare(`SELECT id FROM assessment_attempts WHERE user_id = ? AND dedupe_key = ?`)
      .bind(userId, dedupe)
      .first<{ id: string }>();
    if (existing) {
      const row = await readAttempt(sqlDb, userId, existing.id);
      const point = row?.weakPointId
        ? await sqlDb
            .prepare(`SELECT status, progress, next_review_date AS nextReviewDate FROM weak_points WHERE id = ? AND user_id = ?`)
            .bind(row.weakPointId, userId)
            .first<{ status: string; progress: number; nextReviewDate: string | null }>()
        : null;
      return {
        id: existing.id,
        kind: input.kind,
        question: row?.question ?? input.question,
        concept: row?.concept ?? input.concept,
        score: row?.score ?? input.score,
        band: scoreBand(row?.score ?? input.score),
        weakPointId: row?.weakPointId ?? '',
        revisionTaskId: row?.revisionTaskId ?? null,
        revisionDueDate: point?.nextReviewDate ?? null,
        targetId: row?.targetId ?? null,
        studyTopicId: row?.studyTopicId ?? null,
        status: point?.status ?? 'in_progress',
        progress: point?.progress ?? 0,
        created: false,
      };
    }
  }

  if (input.targetId) await getOwned(c, targets, input.targetId, 'target');
  if (input.studyTopicId) await getOwned(c, studyTopics, input.studyTopicId, 'study topic');

  const owned = input.weakPointId ? await getOwned(c, weakPoints, input.weakPointId, 'weak point') : null;
  const [matched] = owned
    ? [owned]
    : await db
        .select()
        .from(weakPoints)
        .where(and(eq(weakPoints.userId, userId), sql`(${weakPoints.conceptKey} = ${key} OR lower(${weakPoints.title}) = ${input.concept.toLowerCase()})`))
        .limit(1);

  const previous = matched
    ? await sqlDb
        .prepare(`SELECT score FROM assessment_attempts WHERE user_id = ? AND weak_point_id = ? ORDER BY created_at DESC LIMIT 1`)
        .bind(userId, matched.id)
        .first<{ score: number }>()
    : null;
  const outcome = assessmentOutcome(matched?.progress ?? 0, input.score, previous?.score ?? null, matched?.priority ?? null);
  const band = scoreBand(input.score);
  const targetId = input.targetId ?? matched?.targetId ?? (await englishGoalId(sqlDb, userId, input.kind));
  const studyTopicId = input.studyTopicId ?? matched?.studyTopicId ?? null;
  const category = weakPointCategory(input.category ?? matched?.category, input.kind);

  let revisionTaskId: string | null = null;
  let revisionDueDate: string | null = null;
  if (outcome.schedule) {
    const pending = await pendingFollowUp(sqlDb, userId, input.concept);
    if (pending) {
      revisionTaskId = pending.id;
      revisionDueDate = pending.dueDate;
    } else {
      const start = addDays(today, input.score >= 85 ? 7 : 1);
      const slots = await loadSlots(sqlDb, userId, today, addDays(today, LOOKAHEAD_DAYS + 7));
      const days = await interviewDates(sqlDb, userId, tz, today, addDays(today, LOOKAHEAD_DAYS + 7));
      revisionDueDate = place(slots, days, start, 30);
      if (revisionDueDate) {
        revisionTaskId = newId();
        const title = followUpTitle(input.score, input.concept);
        await db.insert(tasks).values({
          id: revisionTaskId,
          userId,
          title,
          category: input.kind === 'communication' ? 'study' : 'interview',
          priority: outcome.priority,
          dueDate: revisionDueDate,
          durationMin: 30,
          status: 'pending',
          done: false,
          targetId,
          studyTopicId,
          createdAt: Date.now(),
        });
      }
    }
  }

  const ts = Date.now();
  const pointId = matched?.id ?? newId();
  const description = matched?.description ?? `Scored ${input.score}% on: ${input.question.slice(0, 300)}`;
  const patch = {
    conceptKey: matched?.conceptKey || key,
    category,
    description,
    priority: outcome.priority,
    progress: outcome.progress,
    status: outcome.status,
    identifiedSourceType: input.kind === 'interview' ? 'interview' : 'self',
    identifiedSourceText: input.question.slice(0, 200),
    nextReviewDate: revisionDueDate ?? matched?.nextReviewDate ?? null,
    targetId,
    studyTopicId,
    taskId: revisionTaskId ?? matched?.taskId ?? null,
    resolvedAt: outcome.resolved ? matched?.resolvedAt ?? ts : null,
    updatedAt: ts,
    lastPracticedAt: ts,
  };

  if (matched) {
    await db.update(weakPoints).set(patch).where(and(eq(weakPoints.id, matched.id), eq(weakPoints.userId, userId)));
  } else {
    await db.insert(weakPoints).values({
      id: pointId,
      userId,
      title: input.concept,
      actionPlan: 'Revise the concept, complete the follow-up task, then record another scored attempt.',
      createdAt: ts,
      ...patch,
    });
  }

  if (revisionTaskId) {
    const link = await sqlDb
      .prepare(`SELECT id FROM weak_point_links WHERE weak_point_id = ? AND link_type = 'task' AND entity_id = ?`)
      .bind(pointId, revisionTaskId)
      .first();
    if (!link) {
      await db.insert(weakPointLinks).values({
        id: newId(),
        userId,
        weakPointId: pointId,
        linkType: 'task',
        entityId: revisionTaskId,
        label: followUpTitle(input.score, input.concept),
        createdAt: ts,
      });
    }
  }

  await db.insert(weakPointLogs).values({
    id: newId(),
    userId,
    weakPointId: pointId,
    progress: outcome.progress,
    note: `Assessment ${input.score}% — ${input.question.slice(0, 180)}`,
    createdAt: ts,
  });

  const attemptId = newId();
  await db.insert(assessmentAttempts).values({
    id: attemptId,
    userId,
    kind: input.kind,
    question: input.question,
    category,
    difficulty: input.difficulty ?? null,
    myAnswer: input.myAnswer ?? null,
    expectedAnswer: input.expectedAnswer ?? null,
    score: input.score,
    concept: input.concept,
    weakPointId: pointId,
    targetId,
    studyTopicId,
    revisionTaskId,
    dedupeKey: dedupe,
    createdAt: ts,
  });

  return {
    id: attemptId,
    kind: input.kind,
    question: input.question,
    concept: input.concept,
    score: input.score,
    band,
    weakPointId: pointId,
    revisionTaskId,
    revisionDueDate,
    targetId,
    studyTopicId,
    status: outcome.status,
    progress: outcome.progress,
    created: true,
  };
}

async function englishGoalId(db: D1Database, userId: string, kind: 'interview' | 'communication'): Promise<string | null> {
  if (kind !== 'communication') return null;
  const rows = await db
    .prepare(
      `SELECT id FROM targets WHERE user_id = ? AND auto_track = 0 AND status != 'completed' AND lower(title) LIKE '%english%' LIMIT 2`,
    )
    .bind(userId)
    .all<{ id: string }>();
  return rows.results.length === 1 ? rows.results[0].id : null;
}

type MissedTask = {
  id: string;
  priority: string | null;
  dueDate: string;
  durationMin: number | null;
};

/** Moves overdue study, interview, application, and career tasks onto the next day that still has room. */
export async function rescheduleMissedTasks(db: D1Database, nowMs = Date.now()) {
  const users = await db
    .prepare(
      `SELECT u.id AS userId, COALESCE(p.timezone, 'Asia/Kolkata') AS timezone
       FROM users u LEFT JOIN user_preferences p ON p.user_id = u.id`,
    )
    .all<{ userId: string; timezone: string }>();

  for (const user of users.results) {
    const tz = user.timezone || 'Asia/Kolkata';
    const today = localParts(nowMs, tz).date;
    const horizon = addDays(today, LOOKAHEAD_DAYS);
    const missed = await db
      .prepare(
        `SELECT id, priority, due_date AS dueDate, duration_min AS durationMin
         FROM tasks
         WHERE user_id = ? AND status = 'pending' AND due_date < ? AND category IN (${MOVABLE.map(() => '?').join(',')})
         ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 WHEN 'low' THEN 2 ELSE 3 END, due_date`,
      )
      .bind(user.userId, today, ...MOVABLE)
      .all<MissedTask>();
    if (!missed.results.length) continue;

    const slots = await loadSlots(db, user.userId, today, horizon);
    const busy = await interviewDates(db, user.userId, tz, today, horizon);
    for (const task of missed.results) {
      const duration = task.durationMin ?? 30;
      const date = place(slots, busy, today, duration);
      if (!date || date === task.dueDate) continue;
      await db.prepare(`UPDATE tasks SET due_date = ? WHERE id = ? AND user_id = ? AND status = 'pending'`).bind(date, task.id, user.userId).run();
    }
  }
}
