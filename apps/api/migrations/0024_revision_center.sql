-- Extend the canonical learning review queue; existing MCQ cards and schedules are preserved.
ALTER TABLE learning_reviews ADD COLUMN source_kind TEXT NOT NULL DEFAULT 'mcq' CHECK(source_kind IN ('mcq','coding','interview','manual'));
ALTER TABLE learning_reviews ADD COLUMN source_key TEXT;
ALTER TABLE learning_reviews ADD COLUMN archived_at INTEGER;
CREATE UNIQUE INDEX idx_review_source ON learning_reviews(user_id,source_key) WHERE source_key IS NOT NULL;
CREATE INDEX idx_review_active_due ON learning_reviews(user_id,archived_at,due_date);
CREATE TABLE revision_events (
 id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 card_id TEXT NOT NULL REFERENCES learning_reviews(id) ON DELETE CASCADE,
 card_version INTEGER NOT NULL, rating TEXT NOT NULL CHECK(rating IN ('again','hard','good','easy')),
 source_kind TEXT NOT NULL CHECK(source_kind IN ('mcq','coding','interview','manual')),
 rated_date TEXT NOT NULL, previous_step INTEGER NOT NULL, next_step INTEGER NOT NULL,
 next_due_date TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX revision_events_card_version ON revision_events(card_id,card_version);
CREATE INDEX idx_revision_events_day ON revision_events(user_id,rated_date);
CREATE TABLE revision_preferences (
 user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 daily_minutes INTEGER NOT NULL CHECK(daily_minutes IN (15,30,45,60,90)),
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
