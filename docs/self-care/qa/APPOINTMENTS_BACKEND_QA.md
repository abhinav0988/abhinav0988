# Appointments backend QA

Verification: 22 October 2026. Local synthetic @example.test account only. No production writes, deployment, commit, push or persistent migration performed. Existing uncommitted implementation preserved.

PASS — full API suite: 26 files / 281 tests before added chronology case. Focused final appointments suite: 5 tests passed. Cloudflare worker tests use actual isolated local D1 and R2 with test-managed migration setup; no persistent migration applied.

appointments-parity.test.ts verifies canonical CRUD and ownership (other account gets 404), operation-ID duplicate prevention, version conflict 409, metadata/custom category persistence, original schedule identity, source reschedule/reconciliation, obsolete snooze cleanup, cancellation/completion/deletion cleanup, invalid timezone/duration/offset rejection, DST nonexistent time rejection and earliest overlap instant, quiet-hours suppression beyond visit, and timezone-aware chronological ordering including legacy records using account timezone.

Existing care_entries and care_reminders remain canonical. No second appointment database and no new schema required. Shared source fields are retained. Actual cross-device OS behavior is not established by these tests.
