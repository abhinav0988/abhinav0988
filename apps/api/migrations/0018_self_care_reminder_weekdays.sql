-- Draft: apply only to disposable QA until release migration approval.
ALTER TABLE care_reminders ADD COLUMN weekdays TEXT NOT NULL DEFAULT '';
