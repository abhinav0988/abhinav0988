# Backend API Test Results

Generated: `2026-10-27T11:09:16Z`

## Execution environment
- Runner: Vitest 3 + `@cloudflare/vitest-pool-workers`
- Isolated local D1 (all migrations 0000–0020 applied in-process)
- Isolated local R2 (`FILES`)
- **Production D1/R2/Worker: not contacted**

## Counts
| Suite | Result |
|---|---|
| Test files | **29 passed** |
| Tests | **314 passed / 0 failed** |
| New complete audit checks | **44** (44 PASS, 0 FAIL, 0 PARTIAL) |
| API typecheck (`tsc`) | pass |
| Prior baseline before audit file | 304 passed |

## Distinguishing mocked vs runtime
All API tests run inside **workerd** against real D1/R2 bindings (not HTTP mocks). Pure unit tests exist for shared math (`lib.test.ts`, salary calc cases) but business routes use `app.request` + D1.

## Complete audit checklist results
| ID | Module | Feature | Status | Notes |
|---|---|---|---|---|
| BE-AUTH-01 | auth | signup session | PASS |  |
| BE-AUTH-02 | auth | login | PASS | status=200 |
| BE-AUTH-03 | auth | session me | PASS |  |
| BE-CAREER-01 | career | company create+DB | PASS |  |
| BE-SEC-01 | security | company ownership | PASS | status=404 |
| BE-AUTH-04 | auth | logout invalidates | PASS |  |
| BE-SEC-02 | security | auth gate protected GETs | PASS | all 401 |
| BE-CAREER-02 | career | application status | PASS | status=200 body={"id":"3babd6f1-518c-4f0b-8277-698296b7994b","userId":"8bb9b228- |
| BE-CAREER-02b | career | application timeline | PASS |  |
| BE-CAREER-03 | career | interview create | PASS |  |
| BE-SEC-03 | security | interview isolation | PASS |  |
| BE-ANA-01 | analytics | dashboard interview KPI | PASS | {"companiesApplied":1,"companiesThisWeek":0,"offers":0,"offersThisMonth":0,"reje |
| BE-CAREER-04 | career | salary offer link | PASS | status=201 {"id":"18d73097-247d-41bb-a12a-7d552e0a2857","userId":"8bb9b228-d3a8- |
| BE-SEC-04 | security | offer isolation | PASS |  |
| BE-STUDY-01 | study | practice score D1 | PASS | {"score":50,"status":"submitted"} |
| BE-STUDY-02 | study | stale version after submit | PASS | status=409 |
| BE-STUDY-03 | study | idempotent resubmit | PASS |  |
| BE-PROD-01 | productivity | task complete | PASS |  |
| BE-PROD-02 | productivity | daily log | PASS | status=201 {"id":"b800e330-a2b0-465b-90b7-0913ab426d89","userId":"34551345-66c6- |
| BE-PROD-02b | productivity | daily log DB | PASS | n=1 |
| BE-PROD-03 | productivity | target create | PASS | status=201 {"id":"73262ddb-0b1e-4eea-8507-7bf06355a22e","userId":"34551345-66c6- |
| BE-PROD-04 | productivity | tags | PASS | status=201 |
| BE-PROD-05 | productivity | calendar event | PASS | status=201 |
| BE-PROD-06 | productivity | FTS search notes | PASS | {"items":[{"entityType":"note","entityId":"04e74845-b642-4258-be01-369069c54d3d" |
| BE-DEV-01 | developer | microservices create | PASS | status=201 |
| BE-SEC-05 | security | microservice isolation | PASS |  |
| BE-DEV-02 | developer | journal create | PASS | status=201 |
| BE-DEV-03 | developer | weak point create | PASS | status=201 |
| BE-DEV-04 | developer | code change create | PASS | status=201 |
| BE-CARE-01 | self-care | water goal | PASS | status=200 |
| BE-CARE-02 | self-care | water in summary | PASS | status=200 water={"module":"water","date":"2026-10-27","total":250,"completed":1 |
| BE-SEC-06 | security | care entry isolation | PASS |  |
| BE-CARE-03 | self-care | medicine item | PASS | status=201 {"id":"operation:7ec77de8-41c5-4559-94c9-c998775b6465:med-audit-17930 |
| BE-CARE-04 | self-care | food meal with label calories | PASS | status=201 |
| BE-CARE-05 | self-care | sleep log | PASS | status=201 {"id":"587c26f4-2987-4ba4-bd4d-37d204c7a399","userId":"7ec77de8-41c5- |
| BE-CARE-06 | self-care | habit item | PASS | status=201 |
| BE-CARE-07 | self-care | reports | PASS | status=200 |
| BE-CRON-01 | cron | interview reminder idempotent | PASS | n=1 |
| BE-DEV-05 | developer | assessment | PASS | status=201 {"id":"626674c0-47e7-4b5c-84b7-4b09c5b99e64","kind":"interview","ques |
| BE-DEV-06 | developer | communication empty stats | PASS |  |
| BE-STOR-01 | storage | upload | PASS | status=201 |
| BE-STOR-02 | storage | file ownership | PASS | ok=200 leak=404 |
| BE-STOR-03 | storage | document create | PASS | status=201 |
| BE-STOR-04 | storage | document delete cleans R2 | PASS | del=200 after=404 |

## Notable verified behaviors
- Study Practice grades on server (`gradeStudy`); draft attempts hide `correct`; stale version → 409; resubmit idempotent.
- Cross-user ownership returns 404 (not 403) for companies/interviews/offers/files/care entries.
- Document DELETE removes R2 object (verified via subsequent 404 on `/api/files/...`).
- Cron interview reminders dedupe to a single notification row.
