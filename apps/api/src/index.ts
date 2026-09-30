import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import { createDb } from './db/client';
import type { AppEnv, Bindings } from './env';
import { authMiddleware } from './middleware/auth';
import { analyticsRoutes } from './routes/analytics';
import { applicationRoutes } from './routes/applications';
import { authRoutes } from './routes/auth';
import { companyRoutes } from './routes/companies';
import { calendarEventRoutes, noteRoutes, resourceRoutes, tagRoutes } from './routes/content';
import { dailyLogRoutes } from './routes/dailyLogs';
import { dashboardRoutes } from './routes/dashboard';
import { codeChangeRoutes, journalRoutes, microserviceRoutes, weakPointRoutes } from './routes/devJournal';
import { activityRoutes, calendarRoutes, notificationRoutes, searchRoutes } from './routes/feeds';
import { documentRoutes, fileRoutes, uploadRoutes } from './routes/files';
import { interviewRoutes } from './routes/interviews';
import { meRoutes } from './routes/me';
import { studyTopicRoutes } from './routes/studyTopics';
import { targetRoutes } from './routes/targets';
import { taskRoutes } from './routes/tasks';
import { runScheduled } from './scheduled';

const app = new Hono<AppEnv>();

app.use('/api/*', secureHeaders());
app.use('/api/*', async (c, next) => {
  c.set('db', createDb(c.env.DB));
  await next();
});

app.onError((err, c) => {
  if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
  const message = err instanceof Error ? err.message : String(err);
  if (/UNIQUE constraint failed/i.test(message)) return c.json({ error: 'Duplicate value' }, 409);
  if (/FOREIGN KEY constraint failed/i.test(message)) return c.json({ error: 'Related record not found' }, 400);
  console.error(err);
  return c.json({ error: 'Internal server error' }, 500);
});

app.get('/api/health', (c) => c.json({ ok: true }));
app.route('/api/auth', authRoutes);

const api = new Hono<AppEnv>();
api.use('*', authMiddleware);
api.route('/me', meRoutes);
api.route('/companies', companyRoutes);
api.route('/applications', applicationRoutes);
api.route('/interviews', interviewRoutes);
api.route('/documents', documentRoutes);
api.route('/uploads', uploadRoutes);
api.route('/files', fileRoutes);
api.route('/study-topics', studyTopicRoutes);
api.route('/daily-logs', dailyLogRoutes);
api.route('/targets', targetRoutes);
api.route('/tasks', taskRoutes);
api.route('/calendar-events', calendarEventRoutes);
api.route('/calendar', calendarRoutes);
api.route('/notes', noteRoutes);
api.route('/resources', resourceRoutes);
api.route('/tags', tagRoutes);
api.route('/activities', activityRoutes);
api.route('/notifications', notificationRoutes);
api.route('/search', searchRoutes);
api.route('/dashboard', dashboardRoutes);
api.route('/analytics', analyticsRoutes);
api.route('/microservices', microserviceRoutes);
api.route('/code-changes', codeChangeRoutes);
api.route('/journal', journalRoutes);
api.route('/weak-points', weakPointRoutes);
app.route('/api', api);

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404));
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export { app };

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledController, env: Bindings, ctx: ExecutionContext) {
    ctx.waitUntil(runScheduled(env));
  },
} satisfies ExportedHandler<Bindings>;
