ALTER TABLE `weak_points` ADD `action_plan` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `journal_entry_id` text REFERENCES `journal_entries`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `resource_id` text REFERENCES `resources`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `task_id` text REFERENCES `tasks`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `code_change_files` ADD `change_kind` text;--> statement-breakpoint
CREATE TABLE `target_milestones` (
	`id` text PRIMARY KEY NOT NULL,
	`target_id` text NOT NULL,
	`title` text NOT NULL,
	`done` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`target_id`) REFERENCES `targets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_tm_target` ON `target_milestones` (`target_id`);
