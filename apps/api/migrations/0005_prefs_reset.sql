CREATE TABLE `password_reset_tokens` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_prt_token_hash` ON `password_reset_tokens` (`token_hash`);--> statement-breakpoint
CREATE INDEX `idx_prt_user` ON `password_reset_tokens` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_prt_expires` ON `password_reset_tokens` (`expires_at`);--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `quiet_hours_enabled` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `quiet_hours_start` text DEFAULT '22:00' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `quiet_hours_end` text DEFAULT '07:00' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `notification_frequency` text DEFAULT 'hourly' NOT NULL;
