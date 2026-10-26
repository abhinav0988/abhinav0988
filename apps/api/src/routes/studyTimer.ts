import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../env';
import { tasks, targets } from '../db/schema';
import { getOwned } from '../lib/crud';
import { badRequest, conflict, validate } from '../lib/http';
import { localParts } from '../lib/dates';
import { completionUnits } from '../lib/learningLoop';
const input = z.object({
  version: z.number().int().min(0),
  action: z.enum(['start', 'pause', 'complete', 'mode']),
  mode: z.enum(['Focus', 'Short Break', 'Long Break']).optional(),
  expected: z.object({ startedAt: z.number().nullable(), actualMin: z.number().int().min(0), status: z.string() }).optional(),
});
type Control = {
  taskId: string;
  mode: 'Focus' | 'Short Break' | 'Long Break';
  breakStartedAt: number | null;
  breakSeconds: number;
  version: number;
};
const SELECT =
  'SELECT task_id AS taskId,mode,break_started_at AS breakStartedAt,break_seconds AS breakSeconds,version FROM study_timer_controls';
export const studyTimerRoutes = new Hono<AppEnv>();
studyTimerRoutes.get('/:id', async (c) => {
  const t = await getOwned(c, tasks, c.req.param('id'), 'study task');
  if (!t.studyTopicId && !['study', 'revision', 'dsa', 'system_design'].includes(t.category)) throw badRequest('Choose a study task');
  const control = await c.env.DB.prepare(`${SELECT} WHERE task_id=?`).bind(t.id).first<Control>();
  return c.json({ task: t, control: control ?? { taskId: t.id, mode: 'Focus', breakStartedAt: null, breakSeconds: 0, version: 0 } });
});
studyTimerRoutes.post('/:id', validate('json', input), async (c) => {
  const t = await getOwned(c, tasks, c.req.param('id'), 'study task'),
    b = c.req.valid('json'),
    DB = c.env.DB,
    user = c.get('userId');
  if (!t.studyTopicId && !['study', 'revision', 'dsa', 'system_design'].includes(t.category)) throw badRequest('Choose a study task');
  if (
    b.expected &&
    (b.expected.startedAt !== (t.startedAt ?? null) || b.expected.actualMin !== (t.actualMin ?? 0) || b.expected.status !== t.status)
  )
    throw conflict('The Schedule timer changed. Reload before retrying.');
  if (t.status !== 'pending' && b.action !== 'complete') throw conflict('Reopen the task before starting another session');
  if (b.action === 'mode' && !b.mode) throw badRequest('Choose a timer mode');
  await DB.prepare('INSERT OR IGNORE INTO study_timer_controls(task_id) VALUES(?)').bind(t.id).run();
  const control = (await DB.prepare(`${SELECT} WHERE task_id=?`).bind(t.id).first<Control>())!;
  if (control.version !== b.version) throw conflict('Timer changed on another device. Reload before retrying.');
  if (t.status === 'complete' && b.action === 'complete') return c.json({ task: t, control });
  const now = Date.now(),
    mode = b.action === 'mode' ? b.mode! : control.mode,
    start = b.action === 'start' || b.action === 'mode',
    focusRunning = start && mode === 'Focus',
    breakRunning = start && mode !== 'Focus',
    accrue = t.startedAt ? Math.min(720, Math.max(0, Math.round((now - t.startedAt) / 60000))) : 0,
    guard = 'EXISTS(SELECT 1 FROM study_timer_controls WHERE task_id=? AND version=?)',
    statements = [];
  if (focusRunning)
    statements.push(
      DB.prepare(
        `UPDATE tasks SET actual_min=actual_min+MIN(720,MAX(0,ROUND((?-started_at)/60000.0))),started_at=NULL WHERE user_id=? AND id!=? AND started_at IS NOT NULL AND ${guard} AND EXISTS(SELECT 1 FROM tasks WHERE id=? AND user_id=? AND started_at IS ? AND actual_min=? AND status=?)`,
      ).bind(now, user, t.id, t.id, b.version, t.id, user, t.startedAt ?? null, t.actualMin ?? 0, t.status),
    );
  statements.push(
    DB.prepare(
      `UPDATE tasks SET started_at=?,actual_min=actual_min+?,status=?,done=?,completed_at=? WHERE id=? AND user_id=? AND started_at IS ? AND actual_min=? AND status=? AND ${guard}`,
    ).bind(
      focusRunning ? now : null,
      accrue,
      b.action === 'complete' ? 'complete' : t.status,
      b.action === 'complete' ? 1 : t.done ? 1 : 0,
      b.action === 'complete' ? now : (t.completedAt ?? null),
      t.id,
      user,
      t.startedAt ?? null,
      t.actualMin ?? 0,
      t.status,
      t.id,
      b.version,
    ),
  );
  // The guard also checks canonical timer values so a concurrent My Schedule action cannot be overwritten.
  const taskIndex = statements.length - 1;
  const seconds =
    b.action === 'mode'
      ? 0
      : control.breakSeconds + (control.breakStartedAt ? Math.max(0, Math.floor((now - control.breakStartedAt) / 1000)) : 0);
  statements.push(
    DB.prepare(
      `UPDATE study_timer_controls SET mode=?,break_started_at=?,break_seconds=?,version=version+1 WHERE task_id=? AND version=? AND changes()=1`,
    ).bind(mode, breakRunning ? now : null, seconds, t.id, b.version),
  );
  if (b.action === 'complete' && t.targetId) {
    const goal = await getOwned(c, targets, t.targetId, 'target');
    const delta =
      (goal.type === 'hours'
        ? Math.round(((t.actualMin ?? 0) + accrue) / 6) / 10
        : completionUnits('complete', goal.type, t.durationMin, (t.actualMin ?? 0) + accrue)) -
      completionUnits(t.status, goal.type, t.durationMin, t.actualMin);
    if (delta)
      statements.push(
        DB.prepare(
          `UPDATE targets SET current_value=MAX(0,ROUND(current_value+?,1)),updated_at=? WHERE id=? AND user_id=? AND auto_track=0 AND ${guard}`,
        ).bind(delta, now, t.targetId, user, t.id, b.version + 1),
      );
  }
  if (b.action === 'complete') {
    const local = localParts(now, c.get('tz')),
      end = local.time,
      minute = Number(end.slice(0, 2)) * 60 + Number(end.slice(3, 5)),
      total = (t.actualMin ?? 0) + accrue,
      startMin = (((minute - total) % 1440) + 1440) % 1440,
      startTime = `${String(Math.floor(startMin / 60)).padStart(2, '0')}:${String(startMin % 60).padStart(2, '0')}`;
    statements.push(
      DB.prepare(
        `INSERT INTO daily_logs(id,user_id,log_date,start_time,end_time,duration_min,category,topic_id,description,important,created_at) SELECT ?,?,?,?,?,?,'study',?,?,0,? WHERE ${guard} AND ?>0 ON CONFLICT(id) DO NOTHING`,
      ).bind(
        `study-task-${t.id.slice(0, 48)}`,
        user,
        local.date,
        startTime,
        end,
        total,
        t.studyTopicId ?? null,
        `Tracked focus time: ${t.title}. Aggregate logged on completion date; breaks excluded.`,
        now,
        t.id,
        b.version + 1,
        total,
      ),
    );
  }
  const results = await DB.batch(statements);
  if (!results[taskIndex].meta.changes || !results[taskIndex + 1].meta.changes)
    throw conflict('Timer changed on another device. Reload before retrying.');
  const row = await getOwned(c, tasks, t.id, 'study task');
  return c.json({ task: row, control: await DB.prepare(`${SELECT} WHERE task_id=?`).bind(t.id).first<Control>() });
});
