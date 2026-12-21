import { careerRoutes } from './routes/career';
import { revisionRoutes } from './routes/revision';
import { interviewCoachRoutes } from './routes/interviewCoach';
import { interviewPracticeRoutes } from './routes/interviewPractice';
import { codingAssessmentRoutes } from './routes/codingAssessments';
import { learningHubRoutes } from './routes/learningHub';
import { studyTimerRoutes } from './routes/studyTimer';
import { studyPracticeRoutes } from './routes/studyPractice';
import { selfCareRoutes } from './routes/selfCare';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import { createDb } from './db/client';
import type { AppEnv, Bindings } from './env';
import { authMiddleware } from './middleware/auth';
import { analyticsRoutes } from './routes/analytics';
import { applicationRoutes } from './routes/applications';
import { authRoutes } from './routes/auth';
import { communicationRoutes } from './routes/communication';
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
import { assessmentRoutes } from './routes/assessments';
import { salaryRoutes } from './routes/salary';
import { scheduleRoutes } from './routes/schedule';
import { taskRoutes } from './routes/tasks';
import { isHourlyTick, runScheduled } from './scheduled';
import {
  attachD1Budget,
  d1BudgetRetryAfterSec,
  isD1BudgetExemptPath,
} from './lib/d1Budget';

const app = new Hono<AppEnv>();

app.use('/api/*', secureHeaders());
app.use('/api/*', async (c, next) => {
  c.set('db', createDb(c.env.DB));
  await next();
});

app.onError((err, c) => {
  if (err instanceof HTTPException) return err.res ? err.getResponse() : c.json({ error: err.message }, err.status);
  // Drizzle wraps D1 errors; walk the cause chain so UNIQUE/FK still map to 409/400.
  const parts: string[] = [];
  for (let cur: unknown = err; cur && typeof cur === 'object'; cur = 'cause' in cur ? (cur as { cause: unknown }).cause : null) {
    if ('message' in cur && typeof (cur as Error).message === 'string') parts.push((cur as Error).message);
  }
  const message = parts.join(' ') || String(err);
  if (message.includes('CARE_DUPLICATE_DOSE')) return c.json({ error: 'A dose already exists for this medicine, date and time. Correct the existing dose instead.' }, 409);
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
api.route('/self-care', selfCareRoutes);
api.route('/companies', companyRoutes);
api.route('/applications', applicationRoutes);
api.route('/interviews', interviewRoutes);
api.route('/documents', documentRoutes);
api.route('/uploads', uploadRoutes);
api.route('/files', fileRoutes);
api.route('/study-topics', studyTopicRoutes);
api.route('/study-practice', studyPracticeRoutes);
api.route('/learning-hub', learningHubRoutes);
api.route('/revision',revisionRoutes);
api.route('/career',careerRoutes);
api.route('/coding-assessments',codingAssessmentRoutes);
api.route('/interview-practice',interviewPracticeRoutes);
api.route('/interview-coach',interviewCoachRoutes);
api.route('/study-timer', studyTimerRoutes);
api.route('/daily-logs', dailyLogRoutes);
api.route('/targets', targetRoutes);
api.route('/tasks', taskRoutes);
api.route('/assessments', assessmentRoutes);
api.route('/schedule', scheduleRoutes);
api.route('/salary', salaryRoutes);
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
api.route('/communication', communicationRoutes);
app.route('/api', api);

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404));
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export { app };

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    if (isD1BudgetExemptPath(path)) return app.fetch(request, env, ctx);

    const budget = attachD1Budget(env);
    if (await budget.isOverHardLimit()) {
      return Response.json(
        { error: 'Daily database read budget reached. Try again after UTC midnight.' },
        { status: 503, headers: { 'Retry-After': String(d1BudgetRetryAfterSec()) } },
      );
    }
    try {
      return await app.fetch(request, budget.env, ctx);
    } finally {
      ctx.waitUntil(budget.flush());
    }
  },
  async scheduled(event: ScheduledController, env: Bindings, ctx: ExecutionContext) {
    ctx.waitUntil(
      (async () => {
        const budget = attachD1Budget(env);
        if (await budget.isOverSoftLimit()) {
          console.warn('[d1-budget] soft limit reached — skipping scheduled jobs', {
            softLimit: budget.softLimit,
            usage: await budget.getUsage(),
          });
          return;
        }
        try {
          await runScheduled(budget.env, event.scheduledTime, { hourly: isHourlyTick(event.scheduledTime) });
        } finally {
          await budget.flush();
        }
      })(),
    );
  },
} satisfies ExportedHandler<Bindings>;
