-- Link tasks to study topics, weak points to goals, and store scored assessments.
--> statement-breakpoint
ALTER TABLE `tasks` ADD `study_topic_id` text REFERENCES `study_topics`(`id`) ON DELETE SET NULL;--> statement-breakpoint
CREATE INDEX `idx_tasks_topic` ON `tasks` (`user_id`, `study_topic_id`);--> statement-breakpoint
ALTER TABLE `weak_points` ADD `target_id` text REFERENCES `targets`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `concept_key` text;--> statement-breakpoint
CREATE INDEX `idx_weak_target` ON `weak_points` (`user_id`, `target_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_weak_concept` ON `weak_points` (`user_id`, `concept_key`) WHERE `concept_key` IS NOT NULL;--> statement-breakpoint
CREATE TABLE `assessment_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`question` text NOT NULL,
	`category` text,
	`difficulty` text,
	`my_answer` text,
	`expected_answer` text,
	`score` integer NOT NULL,
	`concept` text NOT NULL,
	`weak_point_id` text,
	`target_id` text,
	`study_topic_id` text,
	`revision_task_id` text,
	`dedupe_key` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`weak_point_id`) REFERENCES `weak_points`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`target_id`) REFERENCES `targets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`study_topic_id`) REFERENCES `study_topics`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`revision_task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "chk_assessment_kind" CHECK("kind" IN ('interview', 'communication')),
	CONSTRAINT "chk_assessment_score" CHECK("score" BETWEEN 0 AND 100)
);--> statement-breakpoint
CREATE INDEX `idx_assessment_user` ON `assessment_attempts` (`user_id`, `created_at`);--> statement-breakpoint
CREATE INDEX `idx_assessment_weak` ON `assessment_attempts` (`weak_point_id`, `created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_assessment_dedupe` ON `assessment_attempts` (`user_id`, `dedupe_key`) WHERE `dedupe_key` IS NOT NULL;
