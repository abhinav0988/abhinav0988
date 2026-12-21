import { d1Files } from '../lib/fileStore';
import { Hono, type Context } from 'hono';
import { and, desc, eq } from 'drizzle-orm';
import { applications, documents, interviews } from '../db/schema';
import type { AppEnv } from '../env';
import { getOwned } from '../lib/crud';
import { badRequest, newId, notFound, now } from '../lib/http';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const ALLOWED =
  /^(image\/(png|jpe?g|gif|webp|svg\+xml)|application\/pdf|text\/plain|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|audio\/(mpeg|wav|webm|mp4|x-wav|wave))$/;
const PURPOSES = new Set(['logos', 'avatars', 'resources', 'docs', 'audio', 'misc']);

async function readFile(c: Context<AppEnv>) {
  const form = await c.req.parseBody();
  const file = form.file;
  if (!(file instanceof File)) throw badRequest('Missing file');
  const isAudio = file.type.startsWith('audio/');
  const limit = isAudio ? MAX_AUDIO_BYTES : MAX_BYTES;
  if (file.size > limit) throw badRequest(`File is larger than ${isAudio ? 25 : 10} MB`);
  if (!ALLOWED.test(file.type)) throw badRequest(`Unsupported file type: ${file.type || 'unknown'}`);
  return { file, form };
}

const safeName = (name: string) => name.replace(/[^\w.\-]+/g, '_').slice(-120);

async function putFile(c: Context<AppEnv>, key: string, file: File) {
  await d1Files(c.env.DB).put(key, file.stream(), {
    httpMetadata: { contentType: file.type },
    customMetadata: { fileName: file.name },
  });
}

// ---------- Generic uploads (logos, avatars, resource PDFs) ----------
export const uploadRoutes = new Hono<AppEnv>();

uploadRoutes.post('/', async (c) => {
  const { file, form } = await readFile(c);
  const purpose = typeof form.purpose === 'string' && PURPOSES.has(form.purpose) ? form.purpose : 'misc';
  const key = `${c.get('userId')}/${purpose}/${newId()}-${safeName(file.name)}`;
  await putFile(c, key, file);
  return c.json({ key, url: `/api/files/${key}`, size: file.size, mime: file.type, fileName: file.name }, 201);
});

// ---------- File download (ownership = key prefix) ----------
export const fileRoutes = new Hono<AppEnv>();

fileRoutes.get('/*', async (c) => {
  const key = decodeURIComponent(c.req.path.replace(/^\/api\/files\//, ''));
  if (!key.startsWith(`${c.get('userId')}/`)) throw notFound('File');
  const obj = await d1Files(c.env.DB).get(key);
  if (!obj) throw notFound('File');
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  headers.set('Cache-Control', 'private, max-age=3600');
  // SVGs can carry script; opened directly they would run on this origin without a sandbox.
  if (headers.get('content-type')?.includes('svg')) {
    headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  }
  const fileName = obj.customMetadata?.fileName;
  if (fileName && c.req.query('download') === '1') {
    headers.set('Content-Disposition', `attachment; filename="${safeName(fileName)}"`);
  }
  return new Response(obj.body, { headers });
});

// ---------- Documents attached to applications / interviews ----------
export const documentRoutes = new Hono<AppEnv>();

documentRoutes.get('/', async (c) => {
  const userId = c.get('userId');
  const applicationId = c.req.query('applicationId');
  const interviewId = c.req.query('interviewId');
  const conds = [eq(documents.userId, userId)];
  if (applicationId) conds.push(eq(documents.applicationId, applicationId));
  if (interviewId) conds.push(eq(documents.interviewId, interviewId));
  const rows = await c
    .get('db')
    .select()
    .from(documents)
    .where(and(...conds))
    .orderBy(desc(documents.createdAt))
    .limit(200);
  return c.json({ items: rows, total: rows.length });
});

documentRoutes.post('/', async (c) => {
  const { file, form } = await readFile(c);
  const userId = c.get('userId');
  const applicationId = typeof form.applicationId === 'string' && form.applicationId ? form.applicationId : null;
  const interviewId = typeof form.interviewId === 'string' && form.interviewId ? form.interviewId : null;
  if (!applicationId && !interviewId) throw badRequest('applicationId or interviewId is required');
  if (applicationId) await getOwned(c, applications, applicationId, 'application');
  if (interviewId) await getOwned(c, interviews, interviewId, 'interview');

  const id = newId();
  const key = `${userId}/docs/${id}-${safeName(file.name)}`;
  await putFile(c, key, file);
  const [row] = await c
    .get('db')
    .insert(documents)
    .values({
      id,
      userId,
      applicationId,
      interviewId,
      kind: typeof form.kind === 'string' ? form.kind : null,
      fileName: file.name,
      r2Key: key,
      size: file.size,
      mime: file.type,
      createdAt: now(),
    })
    .returning();
  return c.json(row, 201);
});

documentRoutes.delete('/:id', async (c) => {
  const doc = await getOwned(c, documents, c.req.param('id'), 'document');
  await d1Files(c.env.DB).delete(doc.r2Key);
  await c.get('db').delete(documents).where(eq(documents.id, doc.id));
  return c.json({ ok: true });
});
