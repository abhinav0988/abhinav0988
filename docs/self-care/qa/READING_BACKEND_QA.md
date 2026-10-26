# Reading backend QA

Functional **PASS in tested local scope**. Hono/Workers with existing local D1/R2. No new tables, persistent migrations, production writes, deployment, commit or push.

Full API regression: **268 tests /23 files PASS**. Final focused Reading rerun: **7 PASS** after completion-date precedence correction. Includes shared schema validation and isolated Workers/D1/R2 integration. [Full log](../design/evidence/reading/api-regression.log), [focused log](../design/evidence/reading/api-reading-final.log).

## Verified contracts

- Book CRUD, correct image content type/ownership, invalid pages/target dates, optimistic version rejection, user isolation and stable `/records` retry identity.
- Manual session pages/start/end/minutes: positive duration must fit the actual local interval, midnight crossing supported, range endpoints derived server-side, book bounds and whole page values enforced. Legacy sessions retain existing behavior.
- Existing `/entries/:id/session-action`: server-owned start/pause/resume/complete/cancel, elapsed milliseconds, version compare-and-swap, forbidden direct elapsed edits and duplicate completion rejection. No timer rewrite.
- Explicit Annotation records retain plaintext line breaks and Note/Highlight/Bookmark type/page. They normalize to zero minutes and are excluded from summaries/insights session counts. Goals are excluded from book inventory counts.
- Current progress uses saved current page plus legacy-page behavior and completed explicit range endpoints. Retries do not duplicate sessions; overlapping page ranges do not advance book progress twice. Reports completion derives from the same ranges and reverses inferred completion after session deletion. Explicit finished date takes precedence over an older last-session date.
- Daily minutes use existing care_goals. Monthly/yearly book goals use validated Goals items; clients use stable operation ID `reading-book-goals` for first creation and versioned updates thereafter. Concurrent conflicting first saves fail rather than creating duplicate settings rows.
- Pending/in-progress/paused reading sessions must be completed or cancelled before deleting a linked book. Completed session and annotation snapshots remain available after deletion.
- Authenticated cover retrieval, immutable replacement keys and null removal association. Removing the current association does not destroy historical snapshots or forcibly delete a shared stored object.
- Saved reminder enabled/time/timezone and shared Schedule/Reports synchronization. Reading reminder OS delivery was not separately timed in this task; no exact-delivery guarantee is claimed.

[Cross-platform records](../design/evidence/reading/cross-platform-records.json), [shared summary and Schedule snapshot](../design/evidence/reading/schedule-report-records.json), [reconciliation results](../design/evidence/reading/web-reconcile-results.json), [native errors/repeats/reminders](../design/evidence/reading/android-errors-repeat-results.json).

## Boundaries

No external metadata provider is configured; manual entry remains functional. No reading score, invented percentage improvement, speculative completion or fabricated covers. Re-reading in distinct sessions still counts as actual activity; range-based book position and activity page totals are different quantities. Completion inferred from ranges is a derived display/report state; raw book status is also manually editable. Full concurrent create/delete interleaving or physical-device release certification is not claimed. The exercised API ownership/version/idempotency cases define PASS scope.

Book deletion follows the existing D1 `ON DELETE SET NULL` constraint: the book association clears while stable session/annotation IDs, snapshots and stored files remain readable. The initial browser follow-up incorrectly filtered by the former parent ID; final verification fetches all four known IDs directly. This was a corrected QA assertion, not lost history. [Retained records](../design/evidence/reading/deleted-book-retained-records.json).
