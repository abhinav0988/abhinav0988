# Appointments web QA

Verification: 22 October 2026. Local synthetic @example.test account only. No production writes, deployment, commit, push or persistent migration performed. Existing uncommitted implementation preserved.

PASS — Playwright browser driver apps/web/scripts/appointments-parity-qa.mjs: seed, reschedule, errors, complete, verify-native and final stages. Results JSON and full-page screenshots are under ../design/evidence/appointments.

Actual actions: create consultation through the form; provider/specialty/facility/timezone/duration/reason/reminders persisted; search provider; selected-date filtering; six real KPIs; reschedule through editor; same schedule source ID exactly once; reconciled reminder plan; complete source and read in Health Records; read native title edit; injected 503 and actual Retry records recovery. 1440 px and 390 px screenshots captured; document scroll width asserted no greater than viewport + 1 px.

PARTIAL — visual reference comparison. Dashboard density, global sidebar proportions and illustration detail differ. Exact pixel comparison NOT TESTED. Empty state implemented; fresh empty-account screenshot NOT TESTED. OS delivery is separate from web plan verification.

Initial error-stage failure was a QA selector mismatch: Retry records versus Retry. Selector corrected and stage passed. Earlier failed screenshot retained as failure-errors.png.

PASS — existing Self-Care Playwright regression suite: 3/3 including authentication setup, persisted log/edit/library/goal/reminder/report interactions, and desktop/phone dashboard fitting. Native reminder offset change independently read on web; actual 2-hour switch unchecked and 10-minute switch checked. Results: web-verify-reminders-results.json.
