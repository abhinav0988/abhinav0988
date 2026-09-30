CREATE TABLE `activities` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`action` text NOT NULL,
	`entity_type` text,
	`entity_id` text,
	`summary` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_act_user_time` ON `activities` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `application_events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`application_id` text NOT NULL,
	`from_status` text,
	`to_status` text,
	`note` text,
	`occurred_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_app_events_app` ON `application_events` (`application_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `idx_app_events_user` ON `application_events` (`user_id`,`occurred_at`);--> statement-breakpoint
CREATE TABLE `applications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`company_id` text NOT NULL,
	`role` text NOT NULL,
	`location` text,
	`work_mode` text,
	`job_type` text,
	`status` text DEFAULT 'applied' NOT NULL,
	`applied_date` text,
	`next_step` text,
	`next_step_date` text,
	`job_url` text,
	`expected_ctc` text,
	`source` text,
	`priority` text,
	`progress` integer DEFAULT 0,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_app_status" CHECK("applications"."status" IN ('wishlist','applied','oa','technical','hr','offer','selected','rejected','withdrawn')),
	CONSTRAINT "chk_app_work_mode" CHECK("applications"."work_mode" IS NULL OR "applications"."work_mode" IN ('remote','hybrid','onsite'))
);
--> statement-breakpoint
CREATE INDEX `idx_app_user_status` ON `applications` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_app_user_applied` ON `applications` (`user_id`,`applied_date`);--> statement-breakpoint
CREATE INDEX `idx_app_user_next` ON `applications` (`user_id`,`next_step_date`);--> statement-breakpoint
CREATE INDEX `idx_app_company` ON `applications` (`company_id`);--> statement-breakpoint
CREATE TABLE `calendar_events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`type` text NOT NULL,
	`starts_at` integer NOT NULL,
	`ends_at` integer,
	`description` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_cal_user_start` ON `calendar_events` (`user_id`,`starts_at`);--> statement-breakpoint
CREATE TABLE `code_change_files` (
	`id` text PRIMARY KEY NOT NULL,
	`code_change_id` text NOT NULL,
	`path` text NOT NULL,
	`additions` integer,
	`deletions` integer,
	`note` text,
	FOREIGN KEY (`code_change_id`) REFERENCES `code_changes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_ccf_change` ON `code_change_files` (`code_change_id`);--> statement-breakpoint
CREATE TABLE `code_changes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`microservice_id` text NOT NULL,
	`environment` text NOT NULL,
	`purpose` text NOT NULL,
	`ticket` text,
	`change_type` text,
	`status` text DEFAULT 'in_progress' NOT NULL,
	`additions` integer DEFAULT 0 NOT NULL,
	`deletions` integer DEFAULT 0 NOT NULL,
	`commit_ref` text,
	`pr_number` text,
	`changed_at` integer NOT NULL,
	`deployed_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`microservice_id`) REFERENCES `microservices`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_cc_env" CHECK("code_changes"."environment" IN ('dev','uat','prod')),
	CONSTRAINT "chk_cc_status" CHECK("code_changes"."status" IN ('in_progress','in_review','completed','deployed'))
);
--> statement-breakpoint
CREATE INDEX `idx_cc_user_time` ON `code_changes` (`user_id`,`changed_at`);--> statement-breakpoint
CREATE INDEX `idx_cc_ms` ON `code_changes` (`microservice_id`);--> statement-breakpoint
CREATE TABLE `companies` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`logo_key` text,
	`website` text,
	`industry` text,
	`size` text,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_companies_user_name` ON `companies` (`user_id`,`name`);--> statement-breakpoint
CREATE TABLE `daily_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`log_date` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`duration_min` integer NOT NULL,
	`category` text NOT NULL,
	`topic_id` text,
	`company_id` text,
	`description` text NOT NULL,
	`progress` integer,
	`important` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`topic_id`) REFERENCES `study_topics`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "chk_log_category" CHECK("daily_logs"."category" IN ('study','job_search','interview_prep','other'))
);
--> statement-breakpoint
CREATE INDEX `idx_log_user_date` ON `daily_logs` (`user_id`,`log_date`);--> statement-breakpoint
CREATE INDEX `idx_log_topic` ON `daily_logs` (`topic_id`);--> statement-breakpoint
CREATE TABLE `documents` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`application_id` text,
	`interview_id` text,
	`kind` text,
	`file_name` text NOT NULL,
	`r2_key` text NOT NULL,
	`size` integer,
	`mime` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`interview_id`) REFERENCES `interviews`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_docs_app` ON `documents` (`application_id`);--> statement-breakpoint
CREATE INDEX `idx_docs_int` ON `documents` (`interview_id`);--> statement-breakpoint
CREATE TABLE `interviews` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`application_id` text NOT NULL,
	`round` text NOT NULL,
	`mode` text DEFAULT 'online' NOT NULL,
	`scheduled_at` integer NOT NULL,
	`duration_min` integer,
	`interviewer` text,
	`meeting_link` text,
	`prep_topics` text,
	`preparation` text,
	`feedback` text,
	`status` text DEFAULT 'upcoming' NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_int_mode" CHECK("interviews"."mode" IN ('online','onsite')),
	CONSTRAINT "chk_int_status" CHECK("interviews"."status" IN ('upcoming','completed','selected','rejected','cancelled'))
);
--> statement-breakpoint
CREATE INDEX `idx_int_user_time` ON `interviews` (`user_id`,`scheduled_at`);--> statement-breakpoint
CREATE INDEX `idx_int_app` ON `interviews` (`application_id`);--> statement-breakpoint
CREATE TABLE `journal_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`entry_date` text NOT NULL,
	`title` text NOT NULL,
	`body` text,
	`category` text DEFAULT 'work' NOT NULL,
	`mood` text,
	`code_change_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`code_change_id`) REFERENCES `code_changes`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_journal_user_date` ON `journal_entries` (`user_id`,`entry_date`);--> statement-breakpoint
CREATE TABLE `journal_items` (
	`id` text PRIMARY KEY NOT NULL,
	`entry_id` text NOT NULL,
	`kind` text NOT NULL,
	`text` text NOT NULL,
	`done` integer DEFAULT false NOT NULL,
	`due_date` text,
	FOREIGN KEY (`entry_id`) REFERENCES `journal_entries`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_ji_kind" CHECK("journal_items"."kind" IN ('learned','challenge','next_step'))
);
--> statement-breakpoint
CREATE INDEX `idx_journal_items_entry` ON `journal_items` (`entry_id`);--> statement-breakpoint
CREATE TABLE `microservices` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`icon` text,
	`color` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_ms_user_name` ON `microservices` (`user_id`,`name`);--> statement-breakpoint
CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`content` text DEFAULT '' NOT NULL,
	`pinned` integer DEFAULT false NOT NULL,
	`company_id` text,
	`application_id` text,
	`topic_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`topic_id`) REFERENCES `study_topics`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_notes_user` ON `notes` (`user_id`,`updated_at`);--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`link` text,
	`dedupe_key` text,
	`read_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_notif_user` ON `notifications` (`user_id`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_notif_dedupe` ON `notifications` (`user_id`,`dedupe_key`);--> statement-breakpoint
CREATE TABLE `oauth_accounts` (
	`provider` text NOT NULL,
	`provider_user_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`provider`, `provider_user_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `resources` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`type` text NOT NULL,
	`category` text,
	`url` text,
	`r2_key` text,
	`duration_min` integer,
	`pages` integer,
	`thumbnail_url` text,
	`bookmarked` integer DEFAULT false NOT NULL,
	`is_read` integer DEFAULT false NOT NULL,
	`topic_id` text,
	`notes` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`topic_id`) REFERENCES `study_topics`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "chk_resource_type" CHECK("resources"."type" IN ('video','article','pdf','link'))
);
--> statement-breakpoint
CREATE INDEX `idx_resources_user` ON `resources` (`user_id`,`category`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	`user_agent` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_sessions_user` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `study_milestones` (
	`id` text PRIMARY KEY NOT NULL,
	`topic_id` text NOT NULL,
	`title` text NOT NULL,
	`done` integer DEFAULT false NOT NULL,
	`due_date` text,
	`sort` integer,
	FOREIGN KEY (`topic_id`) REFERENCES `study_topics`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_milestones_topic` ON `study_milestones` (`topic_id`);--> statement-breakpoint
CREATE TABLE `study_topics` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`description` text,
	`icon` text,
	`priority` text,
	`status` text DEFAULT 'not_started' NOT NULL,
	`start_date` text,
	`target_date` text,
	`estimated_hours` real,
	`daily_goal_hours` real,
	`days_per_week` integer,
	`resource_links` text,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_topic_status" CHECK("study_topics"."status" IN ('not_started','in_progress','completed'))
);
--> statement-breakpoint
CREATE INDEX `idx_topics_user` ON `study_topics` (`user_id`,`status`);--> statement-breakpoint
CREATE TABLE `taggings` (
	`tag_id` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	PRIMARY KEY(`tag_id`, `entity_type`, `entity_id`),
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_taggings_entity` ON `taggings` (`entity_type`,`entity_id`);--> statement-breakpoint
CREATE TABLE `tags` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`color` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_tags_user_name` ON `tags` (`user_id`,`name`);--> statement-breakpoint
CREATE TABLE `targets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`category` text NOT NULL,
	`type` text DEFAULT 'count' NOT NULL,
	`period` text,
	`target_value` real NOT NULL,
	`current_value` real DEFAULT 0 NOT NULL,
	`start_date` text NOT NULL,
	`target_date` text NOT NULL,
	`priority` text,
	`status` text DEFAULT 'in_progress' NOT NULL,
	`auto_track` integer DEFAULT false NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_target_type" CHECK("targets"."type" IN ('count','hours'))
);
--> statement-breakpoint
CREATE INDEX `idx_targets_user` ON `targets` (`user_id`,`target_date`);--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`category` text,
	`priority` text,
	`due_date` text,
	`due_time` text,
	`duration_min` integer,
	`done` integer DEFAULT false NOT NULL,
	`target_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`target_id`) REFERENCES `targets`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_tasks_user_due` ON `tasks` (`user_id`,`due_date`);--> statement-breakpoint
CREATE TABLE `user_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`theme` text DEFAULT 'system' NOT NULL,
	`primary_color` text DEFAULT 'blue' NOT NULL,
	`language` text DEFAULT 'en' NOT NULL,
	`timezone` text DEFAULT 'Asia/Kolkata' NOT NULL,
	`date_format` text,
	`week_start` text DEFAULT 'monday' NOT NULL,
	`daily_study_goal_min` integer DEFAULT 360 NOT NULL,
	`dashboard_widgets` text,
	`application_defaults` text,
	`notification_settings` text,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`full_name` text NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`avatar_key` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `weak_points` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`progress` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'not_started' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_weak_user` ON `weak_points` (`user_id`);