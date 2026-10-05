-- Full mockup fidelity: code changes, journal, communication, weak points
--> statement-breakpoint
ALTER TABLE `code_changes` ADD `title` text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `code_changes` ADD `sprint` text;--> statement-breakpoint
ALTER TABLE `code_changes` ADD `commit_message` text;--> statement-breakpoint
ALTER TABLE `code_changes` ADD `additional_notes` text;--> statement-breakpoint
ALTER TABLE `code_changes` ADD `updated_at` integer NOT NULL DEFAULT 0;--> statement-breakpoint
UPDATE `code_changes` SET `title` = substr(`purpose`, 1, 200) WHERE `title` = '';--> statement-breakpoint
UPDATE `code_changes` SET `updated_at` = `created_at` WHERE `updated_at` = 0;--> statement-breakpoint
ALTER TABLE `code_change_files` ADD `diff_text` text;--> statement-breakpoint
ALTER TABLE `code_change_files` ADD `sort_order` integer NOT NULL DEFAULT 0;--> statement-breakpoint
ALTER TABLE `journal_entries` ADD `reflection_summary` text;--> statement-breakpoint
ALTER TABLE `journal_entries` ADD `updated_at` integer NOT NULL DEFAULT 0;--> statement-breakpoint
UPDATE `journal_entries` SET `updated_at` = `created_at` WHERE `updated_at` = 0;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `category` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `current_level` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `target_level` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `success_criteria` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `confidence_level` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `why_this_matters` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `root_cause` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `identified_source_type` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `identified_source_text` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `practice_method` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `time_commitment` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `review_frequency` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `next_review_date` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `resolved_at` integer;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `resolution_notes` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `additional_notes` text;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `study_topic_id` text REFERENCES `study_topics`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `weak_points` ADD `updated_at` integer NOT NULL DEFAULT 0;--> statement-breakpoint
UPDATE `weak_points` SET `updated_at` = `created_at` WHERE `updated_at` = 0;--> statement-breakpoint
CREATE INDEX `idx_weak_next_review` ON `weak_points` (`user_id`,`next_review_date`);--> statement-breakpoint
CREATE TABLE `weak_point_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`weak_point_id` text NOT NULL,
	`title` text NOT NULL,
	`due_date` text,
	`completed` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`weak_point_id`) REFERENCES `weak_points`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE INDEX `idx_wpa_point` ON `weak_point_actions` (`weak_point_id`);--> statement-breakpoint
CREATE TABLE `weak_point_milestones` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`weak_point_id` text NOT NULL,
	`title` text NOT NULL,
	`target_percent` integer NOT NULL,
	`target_date` text,
	`completed` integer DEFAULT false NOT NULL,
	`completed_at` integer,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`weak_point_id`) REFERENCES `weak_points`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE INDEX `idx_wpm_point` ON `weak_point_milestones` (`weak_point_id`);--> statement-breakpoint
CREATE TABLE `weak_point_links` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`weak_point_id` text NOT NULL,
	`link_type` text NOT NULL,
	`entity_id` text,
	`label` text,
	`url` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`weak_point_id`) REFERENCES `weak_points`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_wplnk_type" CHECK("weak_point_links"."link_type" IN ('resource','journal_entry','task','study_topic','interview','company','external'))
);--> statement-breakpoint
CREATE INDEX `idx_wplnk_point` ON `weak_point_links` (`weak_point_id`);--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `topic` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `situation` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `tone` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `status` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `priority` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `difficulty` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `confidence_level` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `source` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `next_review_date` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `notes` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `weak_point_id` text REFERENCES `weak_points`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `journal_entry_id` text REFERENCES `journal_entries`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `study_topic_id` text REFERENCES `study_topics`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `task_id` text REFERENCES `tasks`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `interview_id` text REFERENCES `interviews`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `original_sentence` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `improved_sentence` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `native_meaning` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `usage_context` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `grammar_point` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `grammar_explanation` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `common_mistakes` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `alternative_sentences` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `original_thought` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `improved_english` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `reflection` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `word` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `meaning` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `pronunciation` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `part_of_speech` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `example_sentence` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `own_sentence` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `synonyms` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `antonyms` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `grammar_topic` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `rule_text` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `explanation` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `correct_example` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `incorrect_example` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `corrected_version` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `practice_notes` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `speaking_topic` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `speaking_prompt` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `words_spoken` integer;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `pause_count` integer;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `filler_words_count` integer;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `pronunciation_score` integer;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `fluency_score` integer;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `grammar_score` integer;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `confidence_before` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `confidence_after` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `what_went_well` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `what_to_improve` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `next_practice_goal` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `audio_key` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `audio_mime` text;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `audio_size` integer;--> statement-breakpoint
ALTER TABLE `communication_entries` ADD `audio_duration_sec` integer;--> statement-breakpoint
CREATE INDEX `idx_comm_next_review` ON `communication_entries` (`user_id`,`next_review_date`);
