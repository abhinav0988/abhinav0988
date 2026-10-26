# Sleep backend QA

Status: **PASS in the tested local scope**, 20 October 2026. Hono API and local D1; no production changes, persistent migration, deployment, commit or push. Shared care-entry/reminder/goal contracts are extended additively; no separate sleep table.

## Actual verification

Final full API suite: **261 tests, 22 files PASS**. Isolated Workers/D1 runtime; includes schema, CRUD, user ownership, sleep workflows, recurrence, notification planning and existing self-care regressions. Sleep-specific tests: explicit overnight dates and server-derived duration; latency and stage bounds; stale-version conflict; ownership; operation-ID retries; absent unreported stages/score; analytics exclusions; zero-minute Plan exclusions; stable bedtime/wake reminder updates; invalid timezone/type; DST spring/fall and nonexistent local time; leap date; midnight bedtime variation and actual statistics.

Web created a 23:00–06:30 overnight record with explicit wake date 2026-10-20 in Asia/Kolkata. Initial latency 15 produced 435 minutes. Android changed latency to 30 and quality to Great; API and web independently read **420 minutes**, the updated title and quality. Android goal 450 and bedtime reminder 21:45 persisted to web. Repeated identical reminder saves keep one stable rule. Real native stale editing returned a conflict and retained unsaved input. An invalid 900-minute latency could not replace the saved 420-minute duration.

Independent 7/30-day sums group included completed Sleep logs by date, then average recorded dates. Plan rows and excluded logs do not contribute sleep minutes. Schedule resolves the actual Sleep source record; Reports uses the shared summary/insights endpoints. See [aggregate snapshot](../design/evidence/sleep/web-independent-aggregates.json), [cross-platform snapshot](../design/evidence/sleep/acceptance-records.json), [web results](../design/evidence/sleep/web-reconcile-results.json), [native error results](../design/evidence/sleep/android-errors-results.json).

## Reminder behavior

Stable per-user bedtime/wake rules use existing reminders. The actual Android test configured both rules in the account timezone, deferred them to the account quiet-hours end, restarted and backgrounded the app, and observed both OS notifications. Resynchronization preserved occurrence IDs; one active notification record per occurrence was verified. Disabling both removed future planned occurrences. Original rules and quiet hours were restored. This is OS evidence, not just a mocked scheduler assertion.

[OS preparation](../design/evidence/sleep/android-os-prepare-results.json), [OS delivery and disable results](../design/evidence/sleep/android-os-check-results.json), [sanitized matching OS records](../design/evidence/sleep/android-sleep-os-notification-records.txt).

## Limits

No clinical scoring formula or sensor integration exists. Stages/factors are optional user reports. No automatic correlation, diagnosis, inferred stages or zeros for missing nights. A reported deep value is not a device measurement. Legacy log date semantics are retained; new dedicated forms use explicit wake-date semantics. Reported stage totals are bounded by time asleep. No physical-device/doze/release-build certification or guaranteed exact-time notification delivery is claimed.

[Exact shared-summary aggregate reconciliation](../design/evidence/sleep/summary-aggregate-reconciliation.json) verifies every recorded daily total against independently summed included rows for both ranges.
