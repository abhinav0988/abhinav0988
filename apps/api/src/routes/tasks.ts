import { Hono } from 'hono';
import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { conflict, validate } from '../lib/http';
import { taskSchema, taskUpdateSchema, type TaskStatus } from '@progressstack/shared';
import { studyTopics, targets, tasks } from '../db/schema';
import type { AppEnv } from '../env';
import { logActivity } from '../lib/activity';
import { getOwned, registerCrud, type Row } from '../lib/crud';
import { syncTaskGoalProgress } from '../lib/learningLoop';
import { elapsedMin } from '../lib/schedule';
import { clearStaleStartReminders } from '../lib/scheduleJobs';

function syncTaskStatus(data: Row, isCreate: boolean, existing?: Row): Row {
  const d = { ...data };
  if (d.status !== undefined) {
    d.done = d.status === 'complete';
  } else if (d.done !== undefined) {
    if (d.done) {
      d.status = 'complete' as TaskStatus;
    } else if (existing?.status === 'cancel') {
      // Keep cancelled: a bare done:false must not reopen cancel → pending.
      d.status = 'cancel' as TaskStatus;
      d.done = false;
    } else {
      d.status = 'pending' as TaskStatus;
    }
  } else if (isCreate) {
    d.status = 'pending';
    d.done = false;
  }
  return d;
}

export const taskRoutes = new Hono<AppEnv>();

// Retry-safe creation still writes the canonical task, never a separate Study session.
taskRoutes.post(
  '/study-session',
  validate('json', taskSchema.extend({ operationId: z.string().min(8).max(120), studyTopicId: z.string().min(1).max(64) })),
  async (c) => {
    const { operationId, ...b } = c.req.valid('json'),
      userId = c.get('userId');
    await getOwned(c, studyTopics, b.studyTopicId, 'study topic');
    if (b.targetId) await getOwned(c, targets, b.targetId, 'target');
    if (!['study', 'revision', 'dsa', 'system_design'].includes(b.category ?? '')) throw conflict('Choose a study activity category');
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${userId}:study-task:${operationId}`))),
      id = [...hash].map((n) => n.toString(16).padStart(2, '0')).join(''),
      db = c.get('db');
    await db
      .insert(tasks)
      .values({ ...b, id, userId, status: 'pending', done: false, createdAt: Date.now() })
      .onConflictDoNothing();
    const [row] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
    if (!row) throw conflict('Task save conflicted; reload before retrying');
    for (const field of [
      'title',
      'category',
      'studyTopicId',
      'targetId',
      'dueDate',
      'dueTime',
      'durationMin',
      'notes',
      'reminderMin',
    ] as const) {
      if ((row[field] ?? null) !== (b[field] ?? null))
        throw conflict('This save request belongs to a different task draft. Reload before retrying.');
    }
    return c.json(row, 201);
  },
);

registerCrud(taskRoutes, {
  table: tasks,
  entityType: 'task',
  noun: 'task',
  createSchema: taskSchema,
  updateSchema: taskUpdateSchema,
  filters: { dueDate: tasks.dueDate, category: tasks.category, priority: tasks.priority, targetId: tasks.targetId, status: tasks.status },
  boolFilters: { done: tasks.done },
  searchColumns: [tasks.title],
  dateColumn: tasks.dueDate,
  sorts: { due: tasks.dueDate, time: tasks.dueTime, title: tasks.title, created: tasks.createdAt, status: tasks.status },
  defaultSort: 'due',
  defaultDir: 'asc',
  titleOf: (r) => r.title,
  async prepare(c, data, existing) {
    const d = syncTaskStatus(data as Row, !existing, existing);
    const wasComplete = existing?.status === 'complete';
    if (d.status === 'complete' && !wasComplete) {
      d.completedAt = Date.now();
      if (existing?.startedAt) {
        d.actualMin = (existing.actualMin ?? 0) + elapsedMin(existing.startedAt);
        d.startedAt = null;
      }
    } else if (d.status && d.status !== 'complete' && wasComplete) {
      d.completedAt = null;
    }
    if (d.status === 'pending' && existing?.skipReason) d.skipReason = null;
    if (d.status === 'cancel' && existing?.startedAt) {
      d.actualMin = (existing.actualMin ?? 0) + elapsedMin(existing.startedAt);
      d.startedAt = null;
    }
    if (d.targetId) await getOwned(c, targets, d.targetId, 'target');
    if (d.studyTopicId) await getOwned(c, studyTopics, d.studyTopicId, 'study topic');
    return d;
  },
  async afterCreate(c, row) {
    await syncTaskGoalProgress(c, row, null);
  },
  async afterUpdate(c, row, existing) {
    await syncTaskGoalProgress(c, row, existing);
    await clearStaleStartReminders(c.env.DB, c.get('userId'));
    if ((row.status === 'complete' || row.done) && !(existing.status === 'complete' || existing.done)) {
      await logActivity(c.get('db'), c.get('userId'), 'completed', `Completed task - ${row.title}`, 'task', row.id);
    }
  },
  async beforeDelete(c, existing) {
    await syncTaskGoalProgress(c, { ...existing, status: 'pending' }, existing);
    await c.env.DB.prepare(`DELETE FROM notifications WHERE user_id = ? AND kind = 'task_start' AND read_at IS NULL AND dedupe_key LIKE ?`)
      .bind(c.get('userId'), `task-start:${existing.id}:%`)
      .run();
  },
});
