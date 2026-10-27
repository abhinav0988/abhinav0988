# Backend Feature Acceptance Matrix

Generated: `2026-10-27T11:09:16Z`

| Module | Feature | API | Database | Validation | Security | Integration | Status |
|---|---|---|---|---|---|---|---|
| auth | signup session | PASS | PASS | PASS | PASS | PASS | **PASS** |
| auth | login | PASS | PASS | PASS | PASS | PASS | **PASS** |
| auth | session me | PASS | PASS | PASS | PASS | PASS | **PASS** |
| career | company create+DB | PASS | PASS | PASS | PASS | PASS | **PASS** |
| security | company ownership | PASS | PASS | PASS | PASS | PASS | **PASS** |
| auth | logout invalidates | PASS | PASS | PASS | PASS | PASS | **PASS** |
| security | auth gate protected GETs | PASS | PASS | PASS | PASS | PASS | **PASS** |
| career | application status | PASS | PASS | PASS | PASS | PASS | **PASS** |
| career | application timeline | PASS | PASS | PASS | PASS | PASS | **PASS** |
| career | interview create | PASS | PASS | PASS | PASS | PASS | **PASS** |
| security | interview isolation | PASS | PASS | PASS | PASS | PASS | **PASS** |
| analytics | dashboard interview KPI | PASS | PASS | PASS | PASS | PASS | **PASS** |
| career | salary offer link | PASS | PASS | PASS | PASS | PASS | **PASS** |
| security | offer isolation | PASS | PASS | PASS | PASS | PASS | **PASS** |
| study | practice score D1 | PASS | PASS | PASS | PASS | PASS | **PASS** |
| study | stale version after submit | PASS | PASS | PASS | PASS | PASS | **PASS** |
| study | idempotent resubmit | PASS | PASS | PASS | PASS | PASS | **PASS** |
| productivity | task complete | PASS | PASS | PASS | PASS | PASS | **PASS** |
| productivity | daily log | PASS | PASS | PASS | PASS | PASS | **PASS** |
| productivity | daily log DB | PASS | PASS | PASS | PASS | PASS | **PASS** |
| productivity | target create | PASS | PASS | PASS | PASS | PASS | **PASS** |
| productivity | tags | PASS | PASS | PASS | PASS | PASS | **PASS** |
| productivity | calendar event | PASS | PASS | PASS | PASS | PASS | **PASS** |
| productivity | FTS search notes | PASS | PASS | PASS | PASS | PASS | **PASS** |
| developer | microservices create | PASS | PASS | PASS | PASS | PASS | **PASS** |
| security | microservice isolation | PASS | PASS | PASS | PASS | PASS | **PASS** |
| developer | journal create | PASS | PASS | PASS | PASS | PASS | **PASS** |
| developer | weak point create | PASS | PASS | PASS | PASS | PASS | **PASS** |
| developer | code change create | PASS | PASS | PASS | PASS | PASS | **PASS** |
| self-care | water goal | PASS | PASS | PASS | PASS | PASS | **PASS** |
| self-care | water in summary | PASS | PASS | PASS | PASS | PASS | **PASS** |
| security | care entry isolation | PASS | PASS | PASS | PASS | PASS | **PASS** |
| self-care | medicine item | PASS | PASS | PASS | PASS | PASS | **PASS** |
| self-care | food meal with label calories | PASS | PASS | PASS | PASS | PASS | **PASS** |
| self-care | sleep log | PASS | PASS | PASS | PASS | PASS | **PASS** |
| self-care | habit item | PASS | PASS | PASS | PASS | PASS | **PASS** |
| self-care | reports | PASS | PASS | PASS | PASS | PASS | **PASS** |
| cron | interview reminder idempotent | PASS | PASS | PASS | PASS | PASS | **PASS** |
| developer | assessment | PASS | PASS | PASS | PASS | PASS | **PASS** |
| developer | communication empty stats | PASS | PASS | PASS | PASS | PASS | **PASS** |
| storage | upload | PASS | PASS | PASS | PASS | PASS | **PASS** |
| storage | file ownership | PASS | PASS | PASS | PASS | PASS | **PASS** |
| storage | document create | PASS | PASS | PASS | PASS | PASS | **PASS** |
| storage | document delete cleans R2 | PASS | PASS | PASS | PASS | PASS | **PASS** |
| auth | signup/login/logout/session/reset | PASS | PASS | PASS | PASS | PASS | PASS |
| auth | OAuth live providers | PARTIAL | n/a | PASS | PASS | PARTIAL | PARTIAL |
| career | companies CRUD + cascade | PASS | PASS | PASS | PASS | PASS | PASS |
| career | applications + timeline + stats | PASS | PASS | PASS | PASS | PASS | PASS |
| career | interviews + calendar linkage | PASS | PASS | PASS | PASS | PASS | PASS |
| salary | profile/offers/benchmarks/negotiations/math | PASS | PASS | PASS | PASS | PASS | PASS |
| study | topics/milestones/timer/practice scoring | PASS | PASS | PASS | PASS | PASS | PASS |
| productivity | tasks/targets/logs/schedule/notes/resources | PASS | PASS | PASS | PASS | PASS | PASS |
| developer | microservices/journal/weak-points/code-changes/communication | PASS | PASS | PASS | PASS | PASS | PASS |
| self-care | medicine/water/food/gym/skincare/sleep/reading/health/appointments/habits/reports | PASS | PASS | PASS | PASS | PASS | PASS |
| cron | interview/task/self-care reminders idempotent | PASS | PASS | n/a | PASS | PASS | PASS |
| storage | upload/download/document R2 cleanup | PASS | PASS | PASS | PASS | PASS | PASS |
| analytics | dashboard + analytics sections + CSV export | PASS | PASS | PASS | PASS | PASS | PASS |
