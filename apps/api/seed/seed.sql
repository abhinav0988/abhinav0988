-- Demo data for local development. Login: demo@progressstack.dev / demo1234
-- Dates are relative to "now" so the dashboard always has something to show.
-- Re-running is safe: the demo user (and everything cascading from it) is recreated.

DELETE FROM search_index WHERE user_id = 'demo-user';
DELETE FROM users WHERE id = 'demo-user';

INSERT INTO users (id, full_name, email, password_hash, created_at, updated_at) VALUES
  ('demo-user', 'Demo User', 'demo@progressstack.dev',
   'pbkdf2$100000$6WZsR3PC88E0G7lhxFyVtA==$Bytr7pDDWN9Py7yRK0KEL9HYyhUQpFcBF28pDQOM3gE=',
   unixepoch() * 1000, unixepoch() * 1000);

INSERT INTO user_preferences (user_id, updated_at) VALUES ('demo-user', unixepoch() * 1000);

INSERT INTO companies (id, user_id, name, website, industry, size, created_at, updated_at) VALUES
  ('demo-co-google', 'demo-user', 'Google', 'https://google.com', 'Technology', '10000+', unixepoch() * 1000, unixepoch() * 1000),
  ('demo-co-stripe', 'demo-user', 'Stripe', 'https://stripe.com', 'Fintech', '5000-10000', unixepoch() * 1000, unixepoch() * 1000),
  ('demo-co-cloudflare', 'demo-user', 'Cloudflare', 'https://cloudflare.com', 'Technology', '1000-5000', unixepoch() * 1000, unixepoch() * 1000),
  ('demo-co-atlassian', 'demo-user', 'Atlassian', 'https://atlassian.com', 'Software', '10000+', unixepoch() * 1000, unixepoch() * 1000);

INSERT INTO applications (id, user_id, company_id, role, location, work_mode, job_type, status, applied_date, next_step, next_step_date, source, priority, progress, created_at, updated_at) VALUES
  ('demo-app-1', 'demo-user', 'demo-co-google', 'Software Engineer', 'Bangalore', 'hybrid', 'full_time', 'technical', date('now', '-12 days'), 'Technical round 2', date('now', '+2 days'), 'linkedin', 'high', 60, unixepoch() * 1000, unixepoch() * 1000),
  ('demo-app-2', 'demo-user', 'demo-co-stripe', 'Backend Engineer', 'Remote', 'remote', 'full_time', 'oa', date('now', '-6 days'), 'Online assessment', date('now', '+1 days'), 'referral', 'high', 30, unixepoch() * 1000, unixepoch() * 1000),
  ('demo-app-3', 'demo-user', 'demo-co-cloudflare', 'Systems Engineer', 'Remote', 'remote', 'full_time', 'applied', date('now', '-2 days'), NULL, NULL, 'company_site', 'medium', 10, unixepoch() * 1000, unixepoch() * 1000),
  ('demo-app-4', 'demo-user', 'demo-co-atlassian', 'Frontend Engineer', 'Bangalore', 'onsite', 'full_time', 'rejected', date('now', '-25 days'), NULL, NULL, 'naukri', 'low', 100, unixepoch() * 1000, unixepoch() * 1000);

INSERT INTO interviews (id, user_id, application_id, round, mode, scheduled_at, duration_min, interviewer, status, created_at, updated_at) VALUES
  ('demo-int-1', 'demo-user', 'demo-app-1', 'Technical Round 1', 'online', (unixepoch() - 5 * 86400) * 1000, 60, 'Priya S.', 'completed', unixepoch() * 1000, unixepoch() * 1000),
  ('demo-int-2', 'demo-user', 'demo-app-1', 'Technical Round 2', 'online', (unixepoch() + 2 * 86400) * 1000, 60, 'Arjun K.', 'upcoming', unixepoch() * 1000, unixepoch() * 1000);

INSERT INTO study_topics (id, user_id, name, category, priority, status, start_date, target_date, estimated_hours, daily_goal_hours, days_per_week, created_at, updated_at) VALUES
  ('demo-topic-dsa', 'demo-user', 'Data Structures & Algorithms', 'dsa', 'high', 'in_progress', date('now', '-20 days'), date('now', '+40 days'), 120, 2, 6, unixepoch() * 1000, unixepoch() * 1000),
  ('demo-topic-sd', 'demo-user', 'System Design', 'system_design', 'high', 'in_progress', date('now', '-10 days'), date('now', '+50 days'), 60, 1, 5, unixepoch() * 1000, unixepoch() * 1000),
  ('demo-topic-react', 'demo-user', 'React Internals', 'frontend', 'medium', 'not_started', NULL, NULL, 20, NULL, NULL, unixepoch() * 1000, unixepoch() * 1000);

INSERT INTO daily_logs (id, user_id, log_date, start_time, end_time, duration_min, category, topic_id, company_id, description, created_at) VALUES
  ('demo-log-1', 'demo-user', date('now'), '07:00', '08:30', 90, 'study', 'demo-topic-dsa', NULL, 'Sliding window problems', unixepoch() * 1000),
  ('demo-log-2', 'demo-user', date('now'), '18:00', '19:00', 60, 'study', 'demo-topic-sd', NULL, 'Designed a URL shortener', unixepoch() * 1000),
  ('demo-log-3', 'demo-user', date('now', '-1 days'), '20:00', '21:00', 60, 'job_search', NULL, 'demo-co-cloudflare', 'Tailored resume and applied', unixepoch() * 1000),
  ('demo-log-4', 'demo-user', date('now', '-2 days'), '07:00', '09:00', 120, 'interview_prep', 'demo-topic-dsa', 'demo-co-google', 'Mock interview: graphs', unixepoch() * 1000);

INSERT INTO targets (id, user_id, title, category, type, target_value, current_value, start_date, target_date, priority, auto_track, created_at, updated_at) VALUES
  ('demo-target-1', 'demo-user', 'Apply to 20 companies', 'job_search', 'count', 20, 0, date('now', 'start of month'), date('now', 'start of month', '+1 month', '-1 day'), 'high', 1, unixepoch() * 1000, unixepoch() * 1000),
  ('demo-target-2', 'demo-user', 'Study 60 hours', 'study', 'hours', 60, 0, date('now', 'start of month'), date('now', 'start of month', '+1 month', '-1 day'), 'medium', 1, unixepoch() * 1000, unixepoch() * 1000),
  ('demo-target-3', 'demo-user', 'Solve 100 LeetCode problems', 'study', 'count', 100, 34, date('now', '-20 days'), date('now', '+40 days'), 'medium', 0, unixepoch() * 1000, unixepoch() * 1000);

INSERT INTO tasks (id, user_id, title, category, priority, due_date, due_time, duration_min, done, target_id, created_at) VALUES
  ('demo-task-1', 'demo-user', 'Revise graph algorithms', 'study', 'high', date('now'), '19:30', 60, 0, NULL, unixepoch() * 1000),
  ('demo-task-2', 'demo-user', 'Complete Stripe OA', 'application', 'high', date('now', '+1 days'), '10:00', 90, 0, 'demo-target-1', unixepoch() * 1000),
  ('demo-task-3', 'demo-user', 'Update resume', 'career', 'medium', date('now', '-1 days'), NULL, 30, 1, NULL, unixepoch() * 1000);

INSERT INTO weak_points (id, user_id, title, description, progress, status, created_at) VALUES
  ('demo-weak-1', 'demo-user', 'Dynamic programming', 'Struggle to find the recurrence quickly', 30, 'in_progress', unixepoch() * 1000),
  ('demo-weak-2', 'demo-user', 'Explaining trade-offs', 'Be more structured in system design answers', 10, 'in_progress', unixepoch() * 1000);

INSERT INTO search_index (user_id, entity_type, entity_id, title, body) VALUES
  ('demo-user', 'company', 'demo-co-google', 'Google', 'Technology'),
  ('demo-user', 'company', 'demo-co-stripe', 'Stripe', 'Fintech'),
  ('demo-user', 'company', 'demo-co-cloudflare', 'Cloudflare', 'Technology'),
  ('demo-user', 'company', 'demo-co-atlassian', 'Atlassian', 'Software'),
  ('demo-user', 'study_topic', 'demo-topic-dsa', 'Data Structures & Algorithms', ''),
  ('demo-user', 'study_topic', 'demo-topic-sd', 'System Design', ''),
  ('demo-user', 'study_topic', 'demo-topic-react', 'React Internals', '');
