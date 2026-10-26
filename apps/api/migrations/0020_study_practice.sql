-- New practice content and attempts only. Topics, tasks, goals, logs, notes and resources remain canonical.
CREATE TABLE study_tests (
 id TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 topic_id TEXT REFERENCES study_topics(id) ON DELETE SET NULL,
 title TEXT NOT NULL,
 questions TEXT NOT NULL CHECK(json_valid(questions)),
 created_at INTEGER NOT NULL
);
CREATE INDEX idx_study_tests_user ON study_tests(user_id,created_at);
CREATE TABLE study_test_attempts (
 id TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 test_id TEXT REFERENCES study_tests(id) ON DELETE SET NULL,
 topic_id TEXT REFERENCES study_topics(id) ON DELETE SET NULL,
 title TEXT NOT NULL,
 questions TEXT NOT NULL CHECK(json_valid(questions)),
 answers TEXT NOT NULL CHECK(json_valid(answers)),
 version INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','submitted')),
 score INTEGER CHECK(score BETWEEN 0 AND 100),
 created_at INTEGER NOT NULL,
 submitted_at INTEGER
);
CREATE INDEX idx_study_attempts_user ON study_test_attempts(user_id,created_at);
-- Controls only; the canonical task remains the session and owns elapsed focus minutes.
CREATE TABLE study_timer_controls (
 task_id TEXT PRIMARY KEY NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
 mode TEXT NOT NULL DEFAULT 'Focus' CHECK(mode IN ('Focus','Short Break','Long Break')),
 break_started_at INTEGER,
 break_seconds INTEGER NOT NULL DEFAULT 0,
 version INTEGER NOT NULL DEFAULT 0
);
