-- Career plans attach to existing application/resume/job-post records; no existing records are rewritten.
CREATE TABLE career_plans (
 id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
 resume_id TEXT REFERENCES salary_resumes(id) ON DELETE SET NULL,
 job_post_id TEXT REFERENCES salary_job_posts(id) ON DELETE SET NULL,
 company TEXT NOT NULL, role TEXT NOT NULL, description TEXT NOT NULL,
 report_json TEXT NOT NULL CHECK(json_valid(report_json)),
 completed_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(completed_json)),
 version INTEGER NOT NULL DEFAULT 0, archived_at INTEGER,
 request_id TEXT NOT NULL, request_hash TEXT NOT NULL,
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX idx_career_request ON career_plans(user_id,request_id);
CREATE INDEX idx_career_plans_user ON career_plans(user_id,updated_at DESC);
