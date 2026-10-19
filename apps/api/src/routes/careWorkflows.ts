import { Hono } from 'hono';
import { z } from 'zod';
import { careEntrySchema, normalizeCareWorkflow, parseCareArray, validateCareDetails, workoutActionSchema, workoutSetActionSchema, workoutSetsSchema, type SkincareStep, type CareInput } from '@progressstack/shared';
import { careEntries } from '../db/schema';
import type { AppEnv } from '../env';
import { getOwned, type Ctx } from '../lib/crud';
import { badRequest, conflict, validate } from '../lib/http';
import { addDays, localParts, zonedTimeToUtc } from '../lib/dates';
import { syncCareRoutines } from '../lib/selfCareRoutines';

export async function prepareCareWorkflow(c: Ctx, input: CareInput, existing?: { details: Record<string, string | number> }) {
  let data: CareInput;
  try { data = normalizeCareWorkflow(input); } catch (error) { throw badRequest(error instanceof Error ? error.message : 'Invalid workflow data'); }
  if (data.module === 'study') throw badRequest('Use Study Plan and Daily Log to record study activity');
  const issue = validateCareDetails(data); if (issue) throw badRequest(issue);
  if (data.fileKey && (!data.fileKey.startsWith(`${c.get('userId')}/`) || !(await c.env.FILES.head(data.fileKey)))) throw badRequest('Attachment not found in your account');
  if (data.parentId) {
    const parent = await getOwned(c, careEntries, data.parentId, 'library item');
    if (data.kind !== 'log' || parent.kind !== 'item' || parent.module !== data.module) throw badRequest('Choose a library item from the same tracker');
  }
  if (data.module === 'appointments' && data.details.followUpOf) {
    const prior = await getOwned(c, careEntries, String(data.details.followUpOf), 'previous appointment');
    if (prior.module !== 'appointments' || prior.kind !== 'log') throw badRequest('Follow-up must refer to an appointment in your account');
  }
  if (data.module === 'skincare' && data.details.routineSteps !== undefined) {
    for (const step of parseCareArray<SkincareStep>(data.details.routineSteps)) {
      const product = await getOwned(c, careEntries, step.productId, 'skincare product');
      if (product.module !== 'skincare' || product.kind !== 'item') throw badRequest('Choose products from your skincare library');
    }
  }
  if (data.module === 'fitness' || data.module === 'reading') {
    const stateKey = data.module === 'reading' ? 'sessionState' : 'workoutState';
    for (const key of [stateKey,'startedAt','elapsedMs','restUntil']) {
      if (data.details[key] !== existing?.details[key]) throw badRequest('Use session actions to change timer state');
    }
    if (existing?.details[stateKey]) {
      const expected = existing.details[stateKey] === 'completed' ? 'completed' : existing.details[stateKey] === 'cancelled' ? 'cancelled' : 'planned';
      if (data.status !== expected) throw badRequest('Use session actions to change the status');
      if (expected === 'completed') data.amount = Number(existing.details.elapsedMs ?? 0) / 60000;
    }
  }
  if (data.module === 'sleep' && data.kind === 'log' && data.details.bedtime && data.details.wakeTime) {
    const timezone = String(data.details.timezone || existing?.details.timezone || c.get('tz'));
    const bedDate = String(data.details.bedDate || data.date), bedtime = String(data.details.bedtime), wakeTime = String(data.details.wakeTime);
    const wakeDate = String(data.details.wakeDate || (wakeTime <= bedtime ? addDays(bedDate, 1) : bedDate));
    const start = zonedTimeToUtc(bedDate, bedtime, timezone), end = zonedTimeToUtc(wakeDate, wakeTime, timezone);
    const startParts = localParts(start, timezone), endParts = localParts(end, timezone);
    if (startParts.date !== bedDate || startParts.time !== bedtime || endParts.date !== wakeDate || endParts.time !== wakeTime) throw badRequest('Sleep time falls in a daylight-saving gap. Choose an existing local time.');
    const asleep = (end - start) / 60000 - Number(data.details.latency ?? 0);
    if (asleep <= 0 || asleep > 1440) throw badRequest('Sleep duration must be positive and at most 24 hours');
    if (Number(data.details.deep ?? 0) + Number(data.details.rem ?? 0) > asleep) throw badRequest('Reported sleep stages cannot exceed total time asleep');
    data = { ...data, amount: asleep, details: { ...data.details, timezone, bedDate, wakeDate } };
  }
  // Outcome maps Taken/Missed/Skipped onto status, but never overrides an explicit cancellation.
  if (data.module === 'medicine' && data.kind === 'log' && data.details.outcome && data.status !== 'cancelled') {
    data.status = data.details.outcome === 'Taken' ? 'completed' : 'skipped';
  }
  return data;
}
export const careWorkflowRoutes = new Hono<AppEnv>();
careWorkflowRoutes.post('/entries/:id/inventory-action', validate('json', z.object({
  delta: z.number().finite().min(-100000).max(100000).refine(value => value !== 0, 'Enter a nonzero stock adjustment'),
  reason: z.string().trim().min(1).max(500), version: z.number().int().nonnegative(),
}).strict()), async c => {
  const row = await getOwned(c, careEntries, c.req.param('id'), 'medicine');
  if (row.module !== 'medicine' || row.kind !== 'item') throw badRequest('Choose a medicine from your library');
  const { delta, reason, version } = c.req.valid('json');
  const stock = Number(row.details.stock ?? 0) + delta;
  if (stock < 0 || stock > 100000) throw badRequest('Total stock supplied must remain between 0 and 100000');
  const details = { ...row.details, stock, stockChangeReason: reason };
  const result = await c.env.DB.prepare('UPDATE care_entries SET details = ?, updated_at = ? WHERE id = ? AND user_id = ? AND updated_at = ?')
    .bind(JSON.stringify(details), Math.max(Date.now(), version + 1), row.id, c.get('userId'), version).run();
  if (!result.meta.changes) throw conflict('Medicine changed on another device. Refresh before retrying.');
  return c.json(await getOwned(c, careEntries, row.id));
});
// Stable operation IDs let retries return the original record instead of duplicating it.
careWorkflowRoutes.post('/records', validate('json', z.object({ operationId: z.string().min(8).max(100).regex(/^[a-zA-Z0-9_-]+$/), input: careEntrySchema }).strict()), async c => {
  const body = c.req.valid('json');
  const id = `operation:${c.get('userId')}:${body.operationId}`;
  const data = await prepareCareWorkflow(c, body.input);
  const now = Date.now();
  await c.env.DB.prepare(`INSERT OR IGNORE INTO care_entries(id,user_id,module,kind,repeat,title,date,time,amount,status,parent_id,notes,details,file_key,file_name,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id,c.get('userId'),data.module,data.kind,data.repeat,data.title,data.date,data.time,data.amount,data.status,data.parentId,data.notes,JSON.stringify(data.details),data.fileKey,data.fileName,now,now).run();
  const row = await getOwned(c, careEntries, id);
  const savedInput = careEntrySchema.parse(Object.fromEntries(Object.keys(careEntrySchema.shape).map(key => [key, row[key]])));
  if (JSON.stringify(savedInput) !== JSON.stringify(data)) throw conflict('Operation ID was already used for a different record');
  if (data.kind === 'item') await syncCareRoutines(c.env.DB, now, id);
  return c.json(row, 201);
});
careWorkflowRoutes.get('/entries/:id/audit', async c => {
  // Deleted medicine history is still available, always scoped to its original account.
  const result = await c.env.DB.prepare(`SELECT id, entry_id AS entryId, action, before_json AS beforeJson, after_json AS afterJson, created_at AS createdAt FROM care_audit_events WHERE user_id = ? AND entry_id = ? ORDER BY id DESC LIMIT 500`).bind(c.get('userId'),c.req.param('id')).all<{ id: number; entryId: string; action: string; beforeJson: string | null; afterJson: string | null; createdAt: number }>();
  return c.json({ items: result.results.map(({ beforeJson, afterJson, ...row }) => ({ ...row, before: beforeJson ? JSON.parse(beforeJson) : null, after: afterJson ? JSON.parse(afterJson) : null })) });
});
const sessionAction = new Hono<AppEnv>();
sessionAction.post('/', validate('json', workoutActionSchema), async c => {
  const row = await getOwned(c, careEntries, c.req.param('id') ?? '', 'session');
  if (!['fitness', 'reading'].includes(row.module) || row.kind !== 'log') throw badRequest('Choose a workout or reading log');
  const { action, version } = c.req.valid('json');
  const stateKey = row.module === 'reading' ? 'sessionState' : 'workoutState';
  const state = String(row.details[stateKey] ?? (row.status === 'completed' ? 'completed' : row.status === 'cancelled' ? 'cancelled' : 'planned'));
  const transitions: Record<string, Record<string, string>> = { planned: { start: 'in_progress', cancel: 'cancelled' }, in_progress: { pause: 'paused', complete: 'completed', cancel: 'cancelled' }, paused: { resume: 'in_progress', complete: 'completed', cancel: 'cancelled' } };
  const next = transitions[state]?.[action];
  if (!next) throw conflict(`Cannot ${action} a ${state} session`);
  const now = Date.now(); const elapsedMs = Number(row.details.elapsedMs ?? 0) + (state === 'in_progress' ? Math.max(0, now - Number(row.details.startedAt ?? now)) : 0);
  const details = { ...row.details, [stateKey]: next, elapsedMs, startedAt: next === 'in_progress' ? now : 0 };
  const result = await c.env.DB.prepare(`UPDATE care_entries SET details = ?, amount = ?, status = ?, updated_at = ? WHERE id = ? AND user_id = ? AND updated_at = ?`).bind(JSON.stringify(details), next === 'completed' ? elapsedMs / 60000 : row.amount, next === 'completed' ? 'completed' : next === 'cancelled' ? 'cancelled' : 'planned', Math.max(now, version + 1), row.id, c.get('userId'),version).run();
  if (!result.meta.changes) throw conflict('Session changed on another device. Refresh before retrying.');
  return c.json(await getOwned(c, careEntries, row.id));
});

careWorkflowRoutes.route('/entries/:id/workout-action', sessionAction);
careWorkflowRoutes.route('/entries/:id/session-action', sessionAction);

careWorkflowRoutes.post('/entries/:id/set-action', validate('json', workoutSetActionSchema), async c => {
  const row = await getOwned(c, careEntries, c.req.param('id'), 'workout');
  if (row.module !== 'fitness' || row.kind !== 'log') throw badRequest('Choose a workout log');
  if (row.status === 'cancelled') throw conflict('A cancelled workout cannot be changed');
  const { index, completed, version } = c.req.valid('json');
  const sets = workoutSetsSchema.parse(JSON.parse(String(row.details.workoutSets ?? '[]')));
  if (!sets[index]) throw badRequest('Workout set not found');
  sets[index] = { ...sets[index], completed };
  const now = Date.now();
  const details = { ...row.details, workoutSets: JSON.stringify(sets), restUntil: completed && row.details.workoutState === 'in_progress' ? now + sets[index].restSeconds * 1000 : 0 };
  const result = await c.env.DB.prepare('UPDATE care_entries SET details = ?, updated_at = ? WHERE id = ? AND user_id = ? AND updated_at = ?').bind(JSON.stringify(details), Math.max(now, version + 1), row.id, c.get('userId'), version).run();
  if (!result.meta.changes) throw conflict('Workout changed on another device. Refresh before retrying.');
  return c.json(await getOwned(c, careEntries, row.id));
});
