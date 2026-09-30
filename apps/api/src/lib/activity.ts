import { activities } from '../db/schema';
import type { DB } from '../env';
import { newId, now } from './http';

export async function logActivity(
  db: DB,
  userId: string,
  action: string,
  summary: string,
  entityType?: string,
  entityId?: string,
) {
  await db.insert(activities).values({
    id: newId(),
    userId,
    action,
    summary,
    entityType: entityType ?? null,
    entityId: entityId ?? null,
    createdAt: now(),
  });
}
