-- Indexes for common FK/filter columns identified in full-stack audit
--> statement-breakpoint
CREATE INDEX `idx_notes_user_company` ON `notes` (`user_id`,`company_id`);--> statement-breakpoint
CREATE INDEX `idx_notes_user_application` ON `notes` (`user_id`,`application_id`);--> statement-breakpoint
CREATE INDEX `idx_notes_user_topic` ON `notes` (`user_id`,`topic_id`);--> statement-breakpoint
CREATE INDEX `idx_tasks_user_target` ON `tasks` (`user_id`,`target_id`);--> statement-breakpoint
CREATE INDEX `idx_weak_journal` ON `weak_points` (`journal_entry_id`);--> statement-breakpoint
CREATE INDEX `idx_weak_resource` ON `weak_points` (`resource_id`);--> statement-breakpoint
CREATE INDEX `idx_weak_task` ON `weak_points` (`task_id`);
