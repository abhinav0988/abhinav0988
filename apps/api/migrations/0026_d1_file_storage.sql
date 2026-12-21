-- Additive; uploaded binaries live in D1 instead of R2. Keys keep the `<userId>/...` ownership prefix.
CREATE TABLE IF NOT EXISTS file_objects (
  key TEXT PRIMARY KEY NOT NULL,
  content_type TEXT,
  file_name TEXT,
  size INTEGER NOT NULL,
  chunk_count INTEGER NOT NULL,
  etag TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
-- D1 caps a single row/BLOB at ~2 MB, so files are split into ordered chunks.
CREATE TABLE IF NOT EXISTS file_chunks (
  key TEXT NOT NULL,
  idx INTEGER NOT NULL,
  data BLOB NOT NULL,
  PRIMARY KEY (key, idx)
);
