# Study migration review

Prepared migration: `apps/api/migrations/0020_study_practice.sql`.

Adds three tables only:

- `study_tests`: user-authored question banks, linked to canonical Study Plan topics.
- `study_test_attempts`: immutable question snapshots, saved answers, server-calculated score, optimistic version and submission state. Topic/test deletion preserves attempt snapshots; user deletion removes private content.
- `study_timer_controls`: focus/break UI state and optimistic version, keyed to the canonical Schedule task. Focus minutes remain on Tasks; completion inserts one canonical Daily Log record, with deterministic task-derived ID. Break minutes are excluded. Task deletion cascades controls while recorded Daily Log history is retained.

No existing tables are rebuilt or deleted. No seed content, questions, scores or hours are inserted. Existing topic/task/notes/resources/target records remain authoritative. Existing assessment attempts remain interview/communication records.

The isolated Workers test database has applied this migration as part of its disposable setup: all 274 API tests passed, including ownership, server grading, stale answer rejection, immutable review, Weak Points linking, persisted breaks, excluded break time and single Daily Log insertion. Test timer backdating is isolated test setup, not emulator restart evidence.

Persistent local application and any remote application require user approval. No persistent migration has been applied. Actual browser and Android timer/practice interactions were verified on a disposable `/tmp/progressstack-study-qa-20261021` database. This does not authorize applying the migration to the existing local development database. Remote deployment is outside this request.
