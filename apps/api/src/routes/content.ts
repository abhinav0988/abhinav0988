import { Hono } from 'hono';
import { and, eq, sql } from 'drizzle-orm';
import {
  calendarEventSchema,
  calendarEventUpdateSchema,
  noteSchema,
  noteUpdateSchema,
  resourceSchema,
  resourceUpdateSchema,
  tagSchema,
} from '@progressstack/shared';
import { z } from 'zod';
import { applications, calendarEvents, companies, notes, resources, studyTopics, tags } from '../db/schema';
import type { AppEnv } from '../env';
import { logActivity } from '../lib/activity';
import { getOwned, registerCrud, type Row } from '../lib/crud';
import { assertOrdered, assertOwnFileKey, conflict, newId, notFound, now, validate } from '../lib/http';

// ---------- Calendar events (personal / custom) ----------
export const calendarEventRoutes = new Hono<AppEnv>();
registerCrud(calendarEventRoutes, {
  table: calendarEvents,
  entityType: 'calendar_event',
  noun: 'event',
  createSchema: calendarEventSchema,
  updateSchema: calendarEventUpdateSchema,
  filters: { type: calendarEvents.type },
  searchColumns: [calendarEvents.title],
  dateColumn: calendarEvents.startsAt,
  sorts: { start: calendarEvents.startsAt },
  defaultSort: 'start',
  defaultDir: 'asc',
  titleOf: (r) => r.title,
  prepare(_c, data, existing) {
    assertOrdered({ ...existing, ...data }, 'startsAt', 'endsAt', 'End must be on or after the start');
    return data;
  },
});

// ---------- Notes ----------
/** TipTap stores JSON; index only its text nodes. */
function noteText(content: string): string {
  if (!content.startsWith('{')) return content.replace(/<[^>]+>/g, ' ');
  const out: string[] = [];
  const walk = (node: { text?: string; content?: unknown[] }) => {
    if (node.text) out.push(node.text);
    node.content?.forEach((n) => walk(n as typeof node));
  };
  try {
    walk(JSON.parse(content));
  } catch {
    return content;
  }
  return out.join(' ');
}

export const noteRoutes = new Hono<AppEnv>();
registerCrud(noteRoutes, {
  table: notes,
  entityType: 'note',
  noun: 'note',
  createSchema: noteSchema,
  updateSchema: noteUpdateSchema,
  filters: {
    category: notes.category,
    companyId: notes.companyId,
    applicationId: notes.applicationId,
    topicId: notes.topicId,
  },
  boolFilters: { pinned: notes.pinned },
  searchColumns: [notes.title, notes.content],
  sorts: { updated: notes.updatedAt, created: notes.createdAt, title: notes.title },
  defaultSort: 'updated',
  taggable: true,
  hasUpdatedAt: true,
  versionColumn: notes.updatedAt,
  titleOf: (r) => r.title,
  searchBody: (r) => noteText(r.content ?? '').slice(0, 20000),
  async prepare(c, data) {
    const d = data as Row;
    if (d.companyId) await getOwned(c, companies, d.companyId, 'company');
    if (d.applicationId) await getOwned(c, applications, d.applicationId, 'application');
    if (d.topicId) await getOwned(c, studyTopics, d.topicId, 'study topic');
    return d;
  },
});

// ---------- Resources ----------
export const resourceRoutes = new Hono<AppEnv>();

resourceRoutes.get('/stats', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT COALESCE(category, \'others\') AS category, COUNT(*) AS n FROM resources WHERE user_id = ? GROUP BY COALESCE(category, \'others\')',
  )
    .bind(c.get('userId'))
    .all<{ category: string; n: number }>();
  const byCategory: Record<string, number> = {};
  let total = 0;
  for (const r of results) {
    byCategory[r.category] = r.n;
    total += r.n;
  }
  return c.json({ total, byCategory });
});

const RESOURCE_TO_STUDY_CATEGORY: Record<string, string> = {
  backend: 'backend',
  system_design: 'system_design',
  devops_cloud: 'devops_cloud',
  interview_prep: 'dsa',
};

resourceRoutes.post(
  '/:id/add-to-study-plan',
  validate('json', z.object({ topicId: z.string().optional() })),
  async (c) => {
    const db = c.get('db');
    const userId = c.get('userId');
    const resource = await getOwned(c, resources, c.req.param('id'), 'resource');
    const { topicId } = c.req.valid('json');
    let topic;
    if (topicId) {
      topic = await getOwned(c, studyTopics, topicId, 'study topic');
      if (resource.url) {
        const links = new Set<string>((topic.resourceLinks as string[] | null) ?? []);
        links.add(resource.url);
        [topic] = await db
          .update(studyTopics)
          .set({ resourceLinks: [...links], updatedAt: now() })
          .where(eq(studyTopics.id, topic.id))
          .returning();
      }
    } else {
      const ts = now();
      [topic] = await db
        .insert(studyTopics)
        .values({
          id: newId(),
          userId,
          name: resource.title,
          category: RESOURCE_TO_STUDY_CATEGORY[resource.category ?? ''] ?? 'other',
          description: resource.description,
          estimatedHours: resource.durationMin ? Math.round((resource.durationMin / 60) * 10) / 10 : null,
          resourceLinks: resource.url ? [resource.url] : null,
          createdAt: ts,
          updatedAt: ts,
        })
        .returning();
      await logActivity(db, userId, 'created', `Added study topic "${topic.name}"`, 'study_topic', topic.id);
    }
    await db.update(resources).set({ topicId: topic.id }).where(eq(resources.id, resource.id));
    return c.json(topic);
  },
);

registerCrud(resourceRoutes, {
  table: resources,
  entityType: 'resource',
  noun: 'resource',
  createSchema: resourceSchema,
  updateSchema: resourceUpdateSchema,
  filters: { type: resources.type, category: resources.category, topicId: resources.topicId },
  boolFilters: { bookmarked: resources.bookmarked, isRead: resources.isRead },
  searchColumns: [resources.title, resources.description],
  sorts: { latest: resources.createdAt, title: resources.title },
  defaultSort: 'latest',
  taggable: true,
  titleOf: (r) => r.title,
  searchBody: (r) => [r.description, r.notes, r.url].filter(Boolean).join(' '),
  async prepare(c, data) {
    const d = data as Row;
    if (d.topicId) await getOwned(c, studyTopics, d.topicId, 'study topic');
    assertOwnFileKey(c.get('userId'), d.r2Key, 'r2Key');
    return d;
  },
});

// ---------- Tags ----------
export const tagRoutes = new Hono<AppEnv>();

tagRoutes.get('/', async (c) => {
  const rows = await c
    .get('db')
    .select({
      id: tags.id,
      name: tags.name,
      color: tags.color,
      usage: sql<number>`(SELECT COUNT(*) FROM taggings tg WHERE tg.tag_id = ${tags.id})`,
    })
    .from(tags)
    .where(eq(tags.userId, c.get('userId')))
    .orderBy(tags.name);
  return c.json({ items: rows });
});

tagRoutes.post('/', validate('json', tagSchema), async (c) => {
  const db = c.get('db');
  const userId = c.get('userId');
  const { name, color } = c.req.valid('json');
  const [exists] = await db.select().from(tags).where(and(eq(tags.userId, userId), eq(tags.name, name)));
  if (exists) throw conflict('Tag already exists');
  const [row] = await db.insert(tags).values({ id: newId(), userId, name, color: color ?? null }).returning();
  return c.json(row, 201);
});

tagRoutes.patch('/:id', validate('json', tagSchema.partial()), async (c) => {
  const db = c.get('db');
  const userId = c.get('userId');
  const data = c.req.valid('json');
  const [row] = await db
    .update(tags)
    .set(data)
    .where(and(eq(tags.id, c.req.param('id')), eq(tags.userId, userId)))
    .returning();
  if (!row) throw notFound('Tag');
  return c.json(row);
});

tagRoutes.delete('/:id', async (c) => {
  const deleted = await c
    .get('db')
    .delete(tags)
    .where(and(eq(tags.id, c.req.param('id')), eq(tags.userId, c.get('userId'))))
    .returning({ id: tags.id });
  if (!deleted.length) throw notFound('Tag');
  return c.json({ ok: true });
});
