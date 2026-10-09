import { Hono } from 'hono';
import { and, desc, eq } from 'drizzle-orm';
import { assessmentSchema } from '@progressstack/shared';
import { assessmentAttempts } from '../db/schema';
import type { AppEnv } from '../env';
import { recordAssessment } from '../lib/learningLoop';
import { validate } from '../lib/http';

export const assessmentRoutes = new Hono<AppEnv>();

assessmentRoutes.get('/', async (c) => {
  const weakPointId = c.req.query('weakPointId');
  const where = weakPointId
    ? and(eq(assessmentAttempts.userId, c.get('userId')), eq(assessmentAttempts.weakPointId, weakPointId))
    : eq(assessmentAttempts.userId, c.get('userId'));
  const rows = await c.get('db').select().from(assessmentAttempts).where(where)
    .orderBy(desc(assessmentAttempts.createdAt))
    .limit(100);
  return c.json({ items: rows });
});

assessmentRoutes.post('/', validate('json', assessmentSchema), async (c) => {
  const body = c.req.valid('json');
  const result = await recordAssessment(c, body);
  return c.json(result, result.created ? 201 : 200);
});
