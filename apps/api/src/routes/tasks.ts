import { Hono } from 'hono';
import { taskSchema, taskUpdateSchema } from '@progressstack/shared';
import { targets, tasks } from '../db/schema';
import type { AppEnv } from '../env';
import { logActivity } from '../lib/activity';
import { getOwned, registerCrud, type Row } from '../lib/crud';

export const taskRoutes = new Hono<AppEnv>();

registerCrud(taskRoutes, {
  table: tasks,
  entityType: 'task',
  noun: 'task',
  createSchema: taskSchema,
  updateSchema: taskUpdateSchema,
  filters: { dueDate: tasks.dueDate, category: tasks.category, priority: tasks.priority, targetId: tasks.targetId },
  boolFilters: { done: tasks.done },
  searchColumns: [tasks.title],
  dateColumn: tasks.dueDate,
  sorts: { due: tasks.dueDate, time: tasks.dueTime, title: tasks.title, created: tasks.createdAt },
  defaultSort: 'due',
  defaultDir: 'asc',
  titleOf: (r) => r.title,
  async prepare(c, data) {
    const d = data as Row;
    if (d.targetId) await getOwned(c, targets, d.targetId, 'target');
    return d;
  },
  async afterUpdate(c, row, existing) {
    if (row.done && !existing.done) {
      await logActivity(c.get('db'), c.get('userId'), 'completed', `Completed task - ${row.title}`, 'task', row.id);
    }
  },
});
