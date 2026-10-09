-- Optional "remind me N minutes before start" for tasks and recurring schedules (NULL = no reminder).
ALTER TABLE `tasks` ADD `reminder_min` integer;--> statement-breakpoint
ALTER TABLE `schedule_recurrences` ADD `reminder_min` integer;--> statement-breakpoint
CREATE INDEX `idx_tasks_reminder_due` ON `tasks` (`due_date`) WHERE `reminder_min` IS NOT NULL AND `status` = 'pending';
