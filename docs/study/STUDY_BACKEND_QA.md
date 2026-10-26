# Study backend QA — 21 October 2026

Status: **PASS** in isolated Workers tests and disposable local D1. Existing persistent application database remains unchanged.

`pnpm --filter api exec vitest run`: **24 files, 274 tests passed**. The Study-specific suite has six tests. Runtime tests use `/tmp/progressstack-study-qa-20261021`, initialized from existing migrations, including the prepared `0020_study_practice.sql`. This is a disposable synthetic database, not the project's existing local database or a remote database.

Verified contracts include canonical topic/milestone CRUD, account ownership, topic optimistic versions, task creation idempotency, stale Schedule snapshot rejection, focus/break persistence, break exclusion, deterministic single Daily Log insertion, no inferred hours for untracked task completion, question snapshots, hidden answer keys before submission, valid answer ranges, stale answer rejection, server grading, repeat submission idempotency, immutable submitted attempts, failed-question Weak Points and deletion ownership.

Actual browser runtime exercised timer start, pause, short break and reload recovery; saved practice answers, submission, incorrect-answer review and Weak Points association. See [browser results](evidence/web-runtime-results.json).

Limitations: isolated tests backdate a timer solely to test minute aggregation. This is not claimed as actual elapsed emulator time. Release/remote migration behavior and production deployment are **NOT TESTED**. No deploy, commit, push, or migration of an existing persistent database was performed.
