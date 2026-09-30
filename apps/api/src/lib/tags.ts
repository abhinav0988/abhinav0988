import { and, eq, inArray } from 'drizzle-orm';
import { taggings, tags } from '../db/schema';
import type { DB } from '../env';
import { chunk, newId } from './http';

export async function loadTags(db: DB, entityType: string, ids: string[]): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  for (const part of chunk([...new Set(ids)])) {
    if (!part.length) continue;
    const rows = await db
      .select({ entityId: taggings.entityId, name: tags.name })
      .from(taggings)
      .innerJoin(tags, eq(tags.id, taggings.tagId))
      .where(and(eq(taggings.entityType, entityType), inArray(taggings.entityId, part)));
    for (const r of rows) {
      const list = map.get(r.entityId) ?? [];
      list.push(r.name);
      map.set(r.entityId, list);
    }
  }
  return map;
}

export async function attachTags<T extends { id: string }>(
  db: DB,
  entityType: string,
  rows: T[],
): Promise<(T & { tags: string[] })[]> {
  const map = await loadTags(
    db,
    entityType,
    rows.map((r) => r.id),
  );
  return rows.map((r) => ({ ...r, tags: map.get(r.id) ?? [] }));
}

/** Replaces the full tag set on an entity, creating any tags that don't exist yet. */
export async function setTags(db: DB, userId: string, entityType: string, entityId: string, names: string[]) {
  const unique = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
  await db.delete(taggings).where(and(eq(taggings.entityType, entityType), eq(taggings.entityId, entityId)));
  if (!unique.length) return;
  await db
    .insert(tags)
    .values(unique.map((name) => ({ id: newId(), userId, name })))
    .onConflictDoNothing();
  const tagRows = await db
    .select({ id: tags.id })
    .from(tags)
    .where(and(eq(tags.userId, userId), inArray(tags.name, unique)));
  if (tagRows.length) {
    await db
      .insert(taggings)
      .values(tagRows.map((t) => ({ tagId: t.id, entityType, entityId })))
      .onConflictDoNothing();
  }
}

export async function clearTags(db: DB, entityType: string, entityId: string) {
  await db.delete(taggings).where(and(eq(taggings.entityType, entityType), eq(taggings.entityId, entityId)));
}
