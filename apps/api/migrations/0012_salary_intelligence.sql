-- Salary Intelligence. Additive only: new owner-scoped tables, no changes to existing rows.
-- Amounts are annual rupees (INTEGER) unless the column name says otherwise.

CREATE TABLE `salary_profiles` (
  `user_id` text PRIMARY KEY NOT NULL REFERENCES `users`(`id`) ON DELETE cascade,
  `current_company` text,
  `current_title` text,
  `experience_years` real,
  `current_ctc` integer,
  `fixed_annual` integer,
  `variable_annual` integer,
  `annual_bonus` integer,
  `other_benefits` text,
  `notice_period_days` integer,
  `current_location` text,
  `preferred_locations` text,
  `preferred_roles` text,
  `min_acceptable` integer,
  `target_ctc` integer,
  `aspirational_ctc` integer,
  `last_increment_pct` real,
  `last_increment_date` text,
  `expected_joining_date` text,
  `monthly_deductions` integer,
  `confirmed` integer DEFAULT 0 NOT NULL,
  `confirmed_at` integer,
  `updated_at` integer NOT NULL
);

CREATE TABLE `salary_benchmarks` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL REFERENCES `users`(`id`) ON DELETE cascade,
  `source` text NOT NULL,
  `source_url` text,
  `retrieved_date` text NOT NULL,
  `period_label` text,
  `salary_type` text NOT NULL,
  `role` text NOT NULL,
  `company` text,
  `company_type` text,
  `location` text NOT NULL,
  `experience_min` real,
  `experience_max` real,
  `level` text,
  `specialization` text,
  `min_annual` integer,
  `median_annual` integer,
  `max_annual` integer,
  `sample_size` integer,
  `confidence` text DEFAULT 'low' NOT NULL,
  `limitations` text,
  `notes` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  CONSTRAINT `chk_bench_type` CHECK (`salary_type` IN ('fixed','total_cash','total_comp'))
);
CREATE INDEX `idx_bench_user` ON `salary_benchmarks` (`user_id`, `retrieved_date`);

CREATE TABLE `salary_offers` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL REFERENCES `users`(`id`) ON DELETE cascade,
  `application_id` text REFERENCES `applications`(`id`) ON DELETE set null,
  `company` text NOT NULL,
  `role` text NOT NULL,
  `location` text,
  `work_mode` text,
  `fixed_annual` integer NOT NULL,
  `variable_annual` integer,
  `joining_bonus` integer,
  `joining_bonus_clawback` text,
  `retention_bonus` integer,
  `retention_after_months` integer,
  `equity_annual_value` integer,
  `equity_notes` text,
  `vesting_schedule` text,
  `benefits` text,
  `joining_constraints` text,
  `wlb_notes` text,
  `expiry_date` text,
  `status` text DEFAULT 'received' NOT NULL,
  `pros` text,
  `cons` text,
  `notes` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE INDEX `idx_offers_user` ON `salary_offers` (`user_id`, `status`);

CREATE TABLE `salary_negotiations` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL REFERENCES `users`(`id`) ON DELETE cascade,
  `company` text NOT NULL,
  `application_id` text REFERENCES `applications`(`id`) ON DELETE set null,
  `offer_id` text REFERENCES `salary_offers`(`id`) ON DELETE set null,
  `recruiter_name` text,
  `discussion_date` text NOT NULL,
  `initial_expectation` integer,
  `company_budget` integer,
  `first_offer` integer,
  `counter_offer` integer,
  `final_offer` integer,
  `next_follow_up` text,
  `follow_up_task_id` text REFERENCES `tasks`(`id`) ON DELETE set null,
  `outcome` text DEFAULT 'open' NOT NULL,
  `notes` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE INDEX `idx_negotiations_user` ON `salary_negotiations` (`user_id`, `discussion_date`);

CREATE TABLE `salary_job_posts` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL REFERENCES `users`(`id`) ON DELETE cascade,
  `company` text,
  `role` text NOT NULL,
  `url` text,
  `location` text,
  `retrieved_date` text NOT NULL,
  `salary_min` integer,
  `salary_max` integer,
  `salary_type` text,
  `description` text NOT NULL,
  `application_id` text REFERENCES `applications`(`id`) ON DELETE set null,
  `created_at` integer NOT NULL
);
CREATE INDEX `idx_job_posts_user` ON `salary_job_posts` (`user_id`, `retrieved_date`);

CREATE TABLE `salary_resumes` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL REFERENCES `users`(`id`) ON DELETE cascade,
  `file_key` text,
  `file_name` text,
  `file_size` integer,
  `text` text NOT NULL,
  `analysis` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE INDEX `idx_resumes_user` ON `salary_resumes` (`user_id`, `created_at`);

CREATE TABLE `salary_practice_attempts` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL REFERENCES `users`(`id`) ON DELETE cascade,
  `scenario` text NOT NULL,
  `turn` integer DEFAULT 0 NOT NULL,
  `question` text NOT NULL,
  `answer` text NOT NULL,
  `clarity` integer NOT NULL,
  `professionalism` integer NOT NULL,
  `strategy` integer NOT NULL,
  `overall` integer NOT NULL,
  `feedback` text NOT NULL,
  `assessment_id` text REFERENCES `assessment_attempts`(`id`) ON DELETE set null,
  `created_at` integer NOT NULL
);
CREATE INDEX `idx_practice_user` ON `salary_practice_attempts` (`user_id`, `created_at`);
