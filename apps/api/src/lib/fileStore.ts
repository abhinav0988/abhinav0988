/** D1-backed file storage exposing the subset of the R2 bucket API used by the routes. */

// Must stay below D1's ~2 MB row/BLOB limit.
const CHUNK_BYTES = 1024 * 1024;
const DELETE_BATCH = 50;

export type PutOptions = {
  httpMetadata?: { contentType?: string };
  customMetadata?: { fileName?: string };
};

export type StoredFileHead = {
  key: string;
  size: number;
  httpEtag: string;
  httpMetadata: { contentType?: string };
  customMetadata: { fileName?: string };
  writeHttpMetadata(headers: Headers): void;
};

export type StoredFile = StoredFileHead & { body: ReadableStream<Uint8Array> };

type ObjectRow = { key: string; content_type: string | null; file_name: string | null; size: number; chunk_count: number; etag: string };

export type FileStore = ReturnType<typeof d1Files>;

function toHead(row: ObjectRow): StoredFileHead {
  const contentType = row.content_type ?? undefined;
  return {
    key: row.key,
    size: row.size,
    httpEtag: `"${row.etag}"`,
    httpMetadata: { contentType },
    customMetadata: row.file_name ? { fileName: row.file_name } : {},
    writeHttpMetadata(headers) {
      if (contentType) headers.set('content-type', contentType);
    },
  };
}

function toBytes(value: unknown): Uint8Array {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (Array.isArray(value)) return new Uint8Array(value as number[]);
  throw new Error('Unexpected BLOB value from D1');
}

async function* chunksOf(value: ReadableStream<Uint8Array> | ArrayBuffer | Uint8Array | string): AsyncGenerator<Uint8Array> {
  if (!(value instanceof ReadableStream)) {
    const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : toBytes(value);
    for (let i = 0; i < bytes.length; i += CHUNK_BYTES) yield bytes.slice(i, i + CHUNK_BYTES);
    return;
  }
  const reader = value.getReader();
  let buf = new Uint8Array(CHUNK_BYTES);
  let used = 0;
  for (;;) {
    const { done, value: part } = await reader.read();
    if (done) break;
    let offset = 0;
    while (offset < part.length) {
      const n = Math.min(CHUNK_BYTES - used, part.length - offset);
      buf.set(part.subarray(offset, offset + n), used);
      used += n;
      offset += n;
      if (used === CHUNK_BYTES) {
        yield buf;
        buf = new Uint8Array(CHUNK_BYTES);
        used = 0;
      }
    }
  }
  if (used) yield buf.slice(0, used);
}

export function d1Files(db: D1Database) {
  const removeKeys = async (keys: string[]) => {
    for (let i = 0; i < keys.length; i += DELETE_BATCH) {
      const batch = keys.slice(i, i + DELETE_BATCH);
      const marks = batch.map(() => '?').join(',');
      await db.batch([
        db.prepare(`DELETE FROM file_objects WHERE key IN (${marks})`).bind(...batch),
        db.prepare(`DELETE FROM file_chunks WHERE key IN (${marks})`).bind(...batch),
      ]);
    }
  };

  return {
    async put(key: string, value: ReadableStream<Uint8Array> | ArrayBuffer | Uint8Array | string, options: PutOptions = {}) {
      await removeKeys([key]);
      let size = 0;
      let idx = 0;
      for await (const chunk of chunksOf(value)) {
        await db.prepare('INSERT INTO file_chunks (key, idx, data) VALUES (?, ?, ?)').bind(key, idx, chunk).run();
        size += chunk.length;
        idx += 1;
      }
      // Metadata is written last so a partially uploaded file is never visible.
      await db
        .prepare('INSERT INTO file_objects (key, content_type, file_name, size, chunk_count, etag, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(key, options.httpMetadata?.contentType ?? null, options.customMetadata?.fileName ?? null, size, idx, crypto.randomUUID().replace(/-/g, ''), Date.now())
        .run();
    },

    async head(key: string): Promise<StoredFileHead | null> {
      const row = await db.prepare('SELECT key, content_type, file_name, size, chunk_count, etag FROM file_objects WHERE key = ?').bind(key).first<ObjectRow>();
      return row ? toHead(row) : null;
    },

    async get(key: string): Promise<StoredFile | null> {
      const row = await db.prepare('SELECT key, content_type, file_name, size, chunk_count, etag FROM file_objects WHERE key = ?').bind(key).first<ObjectRow>();
      if (!row) return null;
      let idx = 0;
      const body = new ReadableStream<Uint8Array>({
        async pull(controller) {
          if (idx >= row.chunk_count) return controller.close();
          const chunk = await db.prepare('SELECT data FROM file_chunks WHERE key = ? AND idx = ?').bind(key, idx).first<{ data: unknown }>();
          idx += 1;
          if (!chunk) return controller.error(new Error('Stored file is incomplete'));
          controller.enqueue(toBytes(chunk.data));
        },
      });
      return { ...toHead(row), body };
    },

    async delete(keys: string | string[]) {
      await removeKeys(Array.isArray(keys) ? keys : [keys]);
    },

    async list({ prefix = '', cursor, limit = 1000 }: { prefix?: string; cursor?: string; limit?: number } = {}) {
      const { results } = await db
        .prepare('SELECT key, size FROM file_objects WHERE key >= ? AND key < ? AND key > ? ORDER BY key LIMIT ?')
        .bind(prefix, `${prefix}\uffff`, cursor ?? '', limit + 1)
        .all<{ key: string; size: number }>();
      const truncated = results.length > limit;
      const objects = truncated ? results.slice(0, limit) : results;
      return { objects, truncated, cursor: truncated ? objects[objects.length - 1].key : undefined };
    },
  };
}
