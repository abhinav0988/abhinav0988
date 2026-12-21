import { addDays, todayIn } from '../lib/dates';
import { Hono } from 'hono';
import {
  gradeStudy,
  studyAnswerSchema,
  studySubmitSchema,
  studyTestSchema,
  studyStartSchema,
  type StudyQuestion,
} from '@progressstack/shared';
import type { AppEnv } from '../env';
import { getOwned, type Ctx } from '../lib/crud';
import { studyTopics } from '../db/schema';
import { badRequest, conflict, newId, notFound, validate } from '../lib/http';
type Attempt = {
  id: string;
  testId: string;
  topicId: string | null;
  title: string;
  questions: string;
  answers: string;
  version: number;
  status: string;
  score: number | null;
  createdAt: number;
  submittedAt: number | null;
};
const SELECT =
  'SELECT id,test_id AS testId,topic_id AS topicId,title,questions,answers,version,status,score,created_at AS createdAt,submitted_at AS submittedAt FROM study_test_attempts';
async function owned(c: Ctx, id: string) {
  const a = await c.env.DB.prepare(`${SELECT} WHERE id=? AND user_id=?`).bind(id, c.get('userId')).first<Attempt>();
  if (!a) throw notFound('Practice attempt');
  return a;
}
function output(a: Attempt) {
  const qs = JSON.parse(a.questions) as StudyQuestion[];
  return {
    ...a,
    answers: JSON.parse(a.answers),
    questions: a.status === 'submitted' ? qs : qs.map(({ prompt, concept, options }) => ({ prompt, concept, options })),
  };
}
async function operationId(user: string, operation: string | undefined) {
  if (!operation) return newId();
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${user}:${operation}`)));
  return [...bytes].map((n) => n.toString(16).padStart(2, '0')).join('');
}
export const studyPracticeRoutes = new Hono<AppEnv>();
studyPracticeRoutes.get('/', async (c) => {
  const r = await c.env.DB.prepare(
    'SELECT id,title,topic_id AS topicId,json_array_length(questions) AS count,created_at AS createdAt FROM study_tests WHERE user_id=? ORDER BY created_at DESC LIMIT 500',
  )
    .bind(c.get('userId'))
    .all();
  return c.json({ items: r.results });
});
studyPracticeRoutes.post('/', validate('json', studyTestSchema), async (c) => {
  const b = c.req.valid('json');
  if (b.topicId) await getOwned(c, studyTopics, b.topicId, 'study topic');
  const id = await operationId(c.get('userId'), b.operationId),
    at = Date.now();
  const existing = await c.env.DB.prepare('SELECT title,topic_id AS topicId,questions FROM study_tests WHERE id=? AND user_id=?')
    .bind(id, c.get('userId'))
    .first<{ title: string; topicId: string | null; questions: string }>();
  if (existing) {
    if (existing.title !== b.title || existing.topicId !== (b.topicId ?? null) || existing.questions !== JSON.stringify(b.questions))
      throw conflict('This save was already used for another test. Reload before creating another.');
    return c.json({ id, title: existing.title, topicId: existing.topicId, count: b.questions.length }, 200);
  }
  await c.env.DB.prepare('INSERT INTO study_tests(id,user_id,topic_id,title,questions,created_at) VALUES(?,?,?,?,?,?)')
    .bind(id, c.get('userId'), b.topicId ?? null, b.title, JSON.stringify(b.questions), at)
    .run();
  return c.json({ id, title: b.title, topicId: b.topicId ?? null, count: b.questions.length, createdAt: at }, 201);
});
studyPracticeRoutes.delete('/:id', async (c) => {
  const r = await c.env.DB.prepare('DELETE FROM study_tests WHERE id=? AND user_id=?').bind(c.req.param('id'), c.get('userId')).run();
  if (!r.meta.changes) throw notFound('Practice test');
  return c.json({ ok: true });
});
studyPracticeRoutes.get('/attempts', async (c) => {
  const r = await c.env.DB.prepare(`${SELECT} WHERE user_id=? ORDER BY created_at DESC LIMIT 500`).bind(c.get('userId')).all<Attempt>();
  return c.json({ items: r.results.map(output) });
});
studyPracticeRoutes.post('/:id/start', validate('json', studyStartSchema), async (c) => {
  const t = await c.env.DB.prepare('SELECT id,title,topic_id AS topicId,questions FROM study_tests WHERE id=? AND user_id=?')
    .bind(c.req.param('id'), c.get('userId'))
    .first<{ id: string; title: string; topicId: string | null; questions: string }>();
  if (!t) throw notFound('Practice test');
  const id = await operationId(c.get('userId'), c.req.valid('json').operationId);
  const existing = await c.env.DB.prepare(`${SELECT} WHERE id=? AND user_id=?`).bind(id, c.get('userId')).first<Attempt>();
  if (existing) {
    if (existing.testId !== t.id) throw conflict('This start request was used for another test.');
    return c.json(output(existing));
  }
  await c.env.DB.prepare(
    'INSERT INTO study_test_attempts(id,user_id,test_id,topic_id,title,questions,answers,created_at) VALUES(?,?,?,?,?,?,?,?)',
  )
    .bind(
      id,
      c.get('userId'),
      t.id,
      t.topicId,
      t.title,
      t.questions,
      JSON.stringify((JSON.parse(t.questions) as unknown[]).map(() => null)),
      Date.now(),
    )
    .run();
  return c.json(output(await owned(c, id)), 201);
});
studyPracticeRoutes.get('/attempts/:id', async (c) => c.json(output(await owned(c, c.req.param('id')))));
studyPracticeRoutes.patch('/attempts/:id', validate('json', studyAnswerSchema), async (c) => {
  const a = await owned(c, c.req.param('id')),
    b = c.req.valid('json'),
    qs = JSON.parse(a.questions) as StudyQuestion[];
  if (b.answers.length !== qs.length || b.answers.some((v, i) => v !== null && v >= qs[i].options.length))
    throw badRequest('Each answer must refer to a question option');
  const r = await c.env.DB.prepare(
    "UPDATE study_test_attempts SET answers=?,version=version+1 WHERE id=? AND user_id=? AND version=? AND status='draft'",
  )
    .bind(JSON.stringify(b.answers), a.id, c.get('userId'), b.version)
    .run();
  if (!r.meta.changes) throw conflict('This attempt changed. Reload before saving.');
  return c.json(output(await owned(c, a.id)));
});
studyPracticeRoutes.post('/attempts/:id/submit', validate('json', studySubmitSchema), async (c) => {
  const a = await owned(c, c.req.param('id')),
    b = c.req.valid('json');
  if (a.status === 'submitted') return c.json(output(a));
  if (a.version !== b.version) throw conflict('This attempt changed. Reload before submitting.');
  const qs = JSON.parse(a.questions) as StudyQuestion[],
    answers = JSON.parse(a.answers) as (number | null)[];
  if (answers.some((v) => v === null)) throw badRequest('Answer every question before submitting');
  const score = gradeStudy(qs, answers),
    now = Date.now();
  const statements = [
    c.env.DB.prepare(
      "UPDATE study_test_attempts SET score=?,status='submitted',submitted_at=?,version=version+1 WHERE id=? AND user_id=? AND version=? AND status='draft'",
    ).bind(score, now, a.id, c.get('userId'), b.version),
  ];
  // A maximum-size (100 question) test must not require hundreds of D1 statements.
  const missed = await Promise.all(qs.flatMap((q,i) => q.correct === answers[i] ? [] : [(async () => ({
    weakId: await operationId(c.get('userId'),`study-weak:${a.topicId??''}:${q.concept.trim().toLowerCase()}`),
    reviewId: await operationId(c.get('userId'),JSON.stringify(['learning-review',a.topicId,q.concept,q.prompt])),
    concept:q.concept,prompt:q.prompt,answer:q.options[q.correct]+' — '+q.explanation,
    description:`Practice question: ${q.prompt}\nYour answer: ${q.options[answers[i]!]}\nExpected: ${q.options[q.correct]}\n${q.explanation}`,
  }))()]));
  if (missed.length) {
    const payload=JSON.stringify(missed),user=c.get('userId');
    // changes() observes the versioned update in this atomic D1 batch. A stale submission
    // cannot reinsert cards or reopen weak points even if another submit has succeeded.
    statements.push(c.env.DB.prepare(`INSERT INTO learning_reviews(id,user_id,concept,prompt,answer,due_date,step,version,updated_at)
      SELECT json_extract(value,'$.reviewId'),?,json_extract(value,'$.concept'),json_extract(value,'$.prompt'),json_extract(value,'$.answer'),?,0,0,?
      FROM json_each(?) WHERE changes()>0
      ON CONFLICT(id) DO UPDATE SET prompt=excluded.prompt,answer=excluded.answer,due_date=excluded.due_date,step=0,version=learning_reviews.version+1,updated_at=excluded.updated_at`)
      .bind(user,addDays(todayIn(c.get('tz')),1),now,payload));
    statements.push(c.env.DB.prepare(`INSERT INTO weak_points(id,user_id,title,category,priority,status,progress,study_topic_id,description,identified_source_type,identified_source_text,created_at,updated_at)
      SELECT json_extract(value,'$.weakId'),?,json_extract(value,'$.concept'),'other','high','in_progress',0,?,json_extract(value,'$.description'),'self',?,?,?
      FROM json_each(?) WHERE changes()>0
      ON CONFLICT(id) DO UPDATE SET description=excluded.description,status='in_progress',priority='high',updated_at=excluded.updated_at`)
      .bind(user,a.topicId,`Study test: ${a.title}`,now,now,payload));
  }
  const results = await c.env.DB.batch(statements);
  if (!results[0].meta.changes) throw conflict('This attempt changed. Reload before submitting.');
  return c.json(output(await owned(c, a.id)));
});
