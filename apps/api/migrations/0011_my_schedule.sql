-- My Schedule: task timer and skip tracking, recurring schedules, per-user routine templates.
--> statement-breakpoint
CREATE TABLE `schedule_recurrences` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`priority` text,
	`days_of_week` text NOT NULL,
	`start_time` text NOT NULL,
	`duration_min` integer NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text,
	`target_id` text,
	`study_topic_id` text,
	`notes` text,
	`active` integer DEFAULT true NOT NULL,
	`generated_until` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`target_id`) REFERENCES `targets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`study_topic_id`) REFERENCES `study_topics`(`id`) ON UPDATE no action ON DELETE set null
);--> statement-breakpoint
CREATE INDEX `idx_recur_user` ON `schedule_recurrences` (`user_id`, `active`);--> statement-breakpoint
CREATE TABLE `schedule_settings` (
	`user_id` text PRIMARY KEY NOT NULL,
	`auto_recover` integer DEFAULT false NOT NULL,
	`templates` text NOT NULL,
	`day_map` text NOT NULL,
	`overrides` text NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
ALTER TABLE `tasks` ADD `started_at` integer;--> statement-breakpoint
ALTER TABLE `tasks` ADD `actual_min` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `completed_at` integer;--> statement-breakpoint
ALTER TABLE `tasks` ADD `skip_reason` text;--> statement-breakpoint
ALTER TABLE `tasks` ADD `miss_count` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `notes` text;--> statement-breakpoint
ALTER TABLE `tasks` ADD `original_due_date` text;--> statement-breakpoint
ALTER TABLE `tasks` ADD `recurrence_id` text REFERENCES `schedule_recurrences`(`id`) ON DELETE SET NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `uq_tasks_recurrence_day` ON `tasks` (`recurrence_id`, `due_date`) WHERE `recurrence_id` IS NOT NULL;
