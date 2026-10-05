-- Task tracking status: pending | complete | cancel (keeps `done` in sync)
--> statement-breakpoint
ALTER TABLE `tasks` ADD `status` text NOT NULL DEFAULT 'pending';--> statement-breakpoint
UPDATE `tasks` SET `status` = 'complete' WHERE `done` = 1;--> statement-breakpoint
CREATE INDEX `idx_tasks_user_status` ON `tasks` (`user_id`, `status`);
