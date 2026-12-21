CREATE TABLE interview_coach_sessions (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 profile TEXT NOT NULL, role TEXT NOT NULL, context TEXT NOT NULL,
 mode TEXT NOT NULL CHECK(mode IN ('guided','ai')), plan_json TEXT NOT NULL, turns_json TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('active','complete','expired')), version INTEGER NOT NULL DEFAULT 1,
 pending_at INTEGER, created_at INTEGER NOT NULL, deadline_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX coach_session_history ON interview_coach_sessions(user_id,created_at DESC);
CREATE UNIQUE INDEX coach_one_active ON interview_coach_sessions(user_id) WHERE status='active';
CREATE TABLE interview_coach_usage (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 session_id TEXT NOT NULL REFERENCES interview_coach_sessions(id) ON DELETE CASCADE,
 operation_key TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('feedback','transcription')),
 status TEXT NOT NULL CHECK(status IN ('pending','complete','failed')),
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX coach_usage_operation ON interview_coach_usage(session_id,operation_key);
CREATE INDEX coach_usage_day ON interview_coach_usage(user_id,created_at);
