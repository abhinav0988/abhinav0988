export async function indexEntity(
  d1: D1Database,
  userId: string,
  entityType: string,
  entityId: string,
  title: string,
  body: string,
) {
  await d1.batch([
    d1.prepare('DELETE FROM search_index WHERE entity_type = ? AND entity_id = ?').bind(entityType, entityId),
    d1
      .prepare('INSERT INTO search_index (user_id, entity_type, entity_id, title, body) VALUES (?, ?, ?, ?, ?)')
      .bind(userId, entityType, entityId, title, body),
  ]);
}

export async function removeFromIndex(d1: D1Database, entityType: string, entityId: string) {
  await d1.prepare('DELETE FROM search_index WHERE entity_type = ? AND entity_id = ?').bind(entityType, entityId).run();
}

/** Turns free text into a safe FTS5 prefix query: `"goo"* "eng"*`. */
export function toFtsQuery(q: string): string | null {
  const terms = q
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 0)
    .slice(0, 8);
  if (!terms.length) return null;
  return terms.map((t) => `"${t}"*`).join(' ');
}

export async function searchIndex(d1: D1Database, userId: string, q: string, limit = 20) {
  const fts = toFtsQuery(q);
  if (!fts) return [];
  const { results } = await d1
    .prepare(
      `SELECT entity_type AS entityType, entity_id AS entityId, title,
              snippet(search_index, 4, '', '', '…', 12) AS snippet
       FROM search_index
       WHERE search_index MATCH ? AND user_id = ?
       ORDER BY rank LIMIT ?`,
    )
    .bind(fts, userId, limit)
    .all();
  return results;
}
