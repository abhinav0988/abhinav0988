-- Add personal assessment sessions; no changes to existing study records.
CREATE TABLE coding_attempts (
 id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 mode TEXT NOT NULL CHECK(mode IN ('practice','timed')), pack_key TEXT NOT NULL, title TEXT NOT NULL,
 problem_ids TEXT NOT NULL CHECK(json_valid(problem_ids)), answers_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(answers_json)),
 status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress','submitted','expired')),
 score INTEGER CHECK(score BETWEEN 0 AND 100), version INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL, deadline_at INTEGER, submitted_at INTEGER, updated_at INTEGER NOT NULL
);
CREATE INDEX idx_coding_attempts_user ON coding_attempts(user_id,updated_at DESC);
CREATE UNIQUE INDEX idx_coding_active_pack ON coding_attempts(user_id,mode,pack_key) WHERE status='in_progress';
CREATE TABLE interview_practice_sessions (
 id TEXT PRIMARY KEY NOT NULL,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,pack_key TEXT NOT NULL,title TEXT NOT NULL,
 question_ids TEXT NOT NULL CHECK(json_valid(question_ids)),answers_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(answers_json)),
 status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress','submitted','expired')),
 score INTEGER CHECK(score BETWEEN 0 AND 100),version INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL,deadline_at INTEGER NOT NULL,submitted_at INTEGER,updated_at INTEGER NOT NULL
);
CREATE INDEX idx_interview_practice_user ON interview_practice_sessions(user_id,updated_at DESC);
CREATE UNIQUE INDEX idx_interview_practice_active_pack ON interview_practice_sessions(user_id,pack_key) WHERE status='in_progress';
CREATE TABLE interview_ai_feedback (
 session_id TEXT NOT NULL REFERENCES interview_practice_sessions(id) ON DELETE CASCADE,
 question_id TEXT NOT NULL,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 status TEXT NOT NULL CHECK(status IN ('pending','complete','failed')),result_json TEXT CHECK(result_json IS NULL OR json_valid(result_json)), model TEXT NOT NULL,
 created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,
 PRIMARY KEY(session_id,question_id)
);
CREATE INDEX idx_interview_feedback_user ON interview_ai_feedback(user_id,created_at);
