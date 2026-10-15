# API integration report

Date: 15 Oct 2026. Environment: Android emulator (API 35, 1080x2400, development build from Metro) against the local Cloudflare Worker (`wrangler dev`) and local D1. Website: local Vite dev server. Test account: a synthetic local account (`qa.full.…@example.test`); throwaway accounts were created and deleted for sign-up, password reset and account deletion. No production database, deployment, commit or push. iOS was not tested.

Endpoint matrix (`pnpm endpoint-matrix`): the API defines 185 routes; the app calls 173 of them; 0 paths are invented. The 12 unused routes are listed in `02_API_ENDPOINT_MATRIX.md`.

The mobile app calls the existing Cloudflare Worker routes only (bearer token); no endpoint was
added in this phase. Each row below is a read-back through the API after a device action, or an
automated suite.

| Module | Check | Result | Note |
|---|---|---|---|
| Authentication | Second sign-up with the same email is refused | PASS | status 409 |
| Authentication | Website cookie login for the same account (used to verify data) | PASS | status 200 |
| Companies | Stored values match the form (5 checked) | PASS |  |
| Companies | Edited values stored (5 of 5 changed) | PASS |  |
| Daily log | Stored values match the form (9 checked) | PASS |  |
| Daily log | Edited values stored (10 of 10 changed) | PASS |  |
| Automated checks | eslint (web, api, shared) | PASS |  |
| Automated checks | tsc typecheck | PASS |  |
| Events | Stored values match the form (5 checked) | PASS |  |
| Events | Edited values stored (5 of 5 changed) | PASS |  |
| Weak points | Stored values match the form (24 checked) | PASS |  |
| Weak points | Edited values stored (23 of 24 changed) | PASS |  |
| Study plan | Stored values match the form (13 checked) | PASS |  |
| Study plan | Edited values stored (13 of 13 changed) | PASS |  |
| Applications | Stored values match the form (16 checked) | PASS |  |
| Applications | Edited values stored (16 of 16 changed) | PASS |  |
| Goals | Stored values match the form (12 checked) | PASS |  |
| Tasks | Stored values match the form (8 checked) | PASS |  |
| Notes | Stored values match the form (7 checked) | PASS |  |
| Notes | Edited values stored (8 of 8 changed) | PASS |  |
| Resources | Stored values match the form (9 checked) | PASS |  |
| Resources | Edited values stored (11 of 11 changed) | PASS |  |
| Microservices | Stored values match the form (2 checked) | PASS |  |
| Microservices | Edited values stored (2 of 2 changed) | PASS |  |
| Code changes | Stored values match the form (16 checked) | PASS |  |
| Code changes | Edited values stored (14 of 15 changed) | PASS |  |
| Journal | Stored values match the form (11 checked) | PASS |  |
| Journal | Edited values stored (7 of 8 changed) | PASS |  |
| Interviews | Stored values match the form (13 checked) | PASS |  |
| Interviews | Edited values stored (13 of 13 changed) | PASS |  |
| Market benchmarks | Stored values match the form (20 checked) | PASS |  |
| Market benchmarks | Edited values stored (20 of 20 changed) | PASS |  |
| Offers | Stored values match the form (22 checked) | PASS |  |
| Offers | Edited values stored (22 of 22 changed) | PASS |  |
| Negotiation log | Stored values match the form (13 checked) | PASS |  |
| Negotiation log | Edited values stored (12 of 13 changed) | PASS |  |
| Communication | Stored values match the form (15 checked) | PASS |  |
| Communication | Edited values stored (15 of 16 changed) | PASS |  |
| Goals | Edited values stored (14 of 14 changed) | PASS | Retest by hand: API read-back category=projects target=12 autoTrack=false currentValue=3 storedStatus=behind |
| Tasks | Edited values stored (10 of 10 changed) | PASS | Retest by hand: category change verified separately through the sheet |
| Saved job posts | Stored values match the form (10 checked) | PASS |  |
| Saved job posts | Edited values stored (10 of 10 changed) | PASS |  |
| Recurring schedules | Stored values match the form (11 checked) | PASS |  |
| Recurring schedules | Edited values stored (11 of 13 changed) | PASS |  |
| Flow B | A weak point is created from the low score | PASS | {"title": "QA Kafka offsets 112437", "priority": "high", "nextReviewDate": "2026-10-16", "identifiedSourceType": "interview"} |
| Flow B | A revision task is scheduled for the weak point | PASS | [{"title": "Revise: QA Kafka offsets 112437", "dueDate": "2026-10-16", "category": "interview"}] |
| Flow D | Topic completed minutes = 75 | PASS | completedMinutes=75 |
| Flow D | Study analytics for today grows by the logged time | PASS | {"range": {"from": "2026-10-15", "to": "2026-10-15", "prevTo": "2026-10-14", "prevFrom": "2026-10-14"}, "daily": [{"date": "2026-10-15", "minutes": 150}], "byTopic": [{"name": "QA  |
| Flow E | Developer dashboard counts change | PASS | {"codeChangesThisWeek": 3, "microservicesThisWeek": 3, "environments": 2, "tasksDone": 1, "tasksTotal": 1, "studyTodayMin": 150, "journalToday": 1, "communicationToday": 0, "weakPointPracticeToday": 3 |
| Account lifecycle | Deleted account can no longer sign in | PASS | status 401 |
| Automated checks | TypeScript (tsc --noEmit) | PASS | Rerun after bug fixes 13-16 |
| Automated checks | expo lint | PASS | Rerun |
| Automated checks | Jest: 12 suites, 220 tests | PASS | Rerun; includes 4 regression tests for bugs 13-16 |
| Automated checks | Vitest: 14 files, 188 tests | PASS | Rerun |
| Automated checks | tsc typecheck | FAIL | Pre-existing: src/lib/crypto.ts(21) Uint8Array not assignable to BufferSource; file not touched by mobile work |
| Automated checks | tsc typecheck | PASS | Rerun |
| Automated checks | Endpoint matrix: 185 routes, 173 used, 0 invented | PASS | Rerun |
