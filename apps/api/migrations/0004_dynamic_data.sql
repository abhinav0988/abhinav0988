CREATE TABLE `communication_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`body` text,
	`example` text,
	`category` text,
	`favorite` integer DEFAULT false NOT NULL,
	`done` integer DEFAULT false NOT NULL,
	`duration_min` integer,
	`entry_date` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_comm_kind" CHECK("communication_entries"."kind" IN ('sentence','thought','vocabulary','speaking','grammar'))
);
--> statement-breakpoint
CREATE INDEX `idx_comm_user_kind` ON `communication_entries` (`user_id`,`kind`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_comm_user_date` ON `communication_entries` (`user_id`,`entry_date`);--> statement-breakpoint
CREATE TABLE `weak_point_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`weak_point_id` text NOT NULL,
	`progress` integer NOT NULL,
	`note` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`weak_point_id`) REFERENCES `weak_points`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_wpl_point_time` ON `weak_point_logs` (`weak_point_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_wpl_user_time` ON `weak_point_logs` (`user_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `time_format` text DEFAULT '12h' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `density` text DEFAULT 'comfortable' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `font_size` text DEFAULT 'medium' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `sidebar_style` text DEFAULT 'expanded' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `reduce_motion` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `high_contrast` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `headline` text;--> statement-breakpoint
ALTER TABLE `users` ADD `location` text;--> statement-breakpoint
ALTER TABLE `users` ADD `current_role` text;--> statement-breakpoint
ALTER TABLE `users` ADD `target_role` text;--> statement-breakpoint
ALTER TABLE `users` ADD `experience` text;--> statement-breakpoint
ALTER TABLE `users` ADD `career_goal` text;--> statement-breakpoint
ALTER TABLE `users` ADD `bio` text;--> statement-breakpoint
ALTER TABLE `users` ADD `social_links` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `priority` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `target_date` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `last_practiced_at` integer;--> statement-breakpoint
INSERT INTO `weak_point_logs` (`id`, `user_id`, `weak_point_id`, `progress`, `note`, `created_at`) SELECT lower(hex(randomblob(16))), `user_id`, `id`, `progress`, 'Baseline', `created_at` FROM `weak_points`;
