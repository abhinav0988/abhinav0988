# ProgressStack — API Contract Coverage (Inventory Mapping)

Generated: `2026-10-27T11:37:41Z`

## Counts
- Inventory contracts (release mapping): **229**
- Hono rediscovery (absolute method/path, deduped): **228**
- Contract-level named evidence (`CONTRACT_*` / evidence JSON): **130** unique method+path
- Former MODULE_COVERED upgraded to contract-level FULL: **111**
- Status histogram: `{'FULL': 130, 'PARTIAL': 97, 'BLOCKED': 2}`
- Suite-level remaining (PARTIAL, not pretended FULL): **97**
- External-provider BLOCKED: **2**

## Interpretation
- **FULL**: exact method+path executed in a named contract/integration case with applicable positive / negative / auth / persistence evidence.
- **PARTIAL**: suite-level or incomplete dimensions; not upgraded solely because a module suite passes.
- **BLOCKED**: cannot complete positive path without external OAuth provider secrets/config.
- **NOT_TESTED**: no executable evidence (none remaining in this inventory pass).

## Summary distinctions
| Dimension | Result |
|---|---|
| Suite-level coverage (module tests map to route modules) | **229/229** inventory contracts have at least suite mapping |
| Contract-level execution (named CONTRACT_* / evidenced handler hit) | **132/229** |
| Full positive/negative/auth(/persistence) where applicable | **130** FULL |
| Production read-only verification | Unchanged from release parity docs; this pass is **local isolated Worker/D1/R2 only** (no production writes) |
| External-provider limitations | Live OAuth authorize/callback success **not** claimed; callback exercised only as rejection without provider config |

## Product fix in this pass
- `DELETE /api/tags/:id` now returns **404** when the tag is missing or not owned (aligned with PATCH and registerCrud ownership), previously idempotent 200 for cross-user deletes.

## Contract → evidence map
| Method | Path | Named test case | Positive | Negative | Authorization | Persistence | Actual result | Remaining limitations | Coverage |
|---|---|---|---|---|---|---|---|---|---|
| GET | /api/health | CONTRACT GET /api/health positive | PASS | N/A | N/A | N/A | FULL | public health | FULL |
| GET | /api/auth/capabilities | auth.test.ts, account.test.ts, token-auth.test.ts, qa-master.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/auth/forgot-password | auth.test.ts, account.test.ts, token-auth.test.ts, qa-master.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/auth/login | auth.test.ts, account.test.ts, token-auth.test.ts, qa-master.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/auth/logout | auth.test.ts, account.test.ts, token-auth.test.ts, qa-master.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/auth/me | auth.test.ts, account.test.ts, token-auth.test.ts, qa-master.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/auth/oauth/:provider | external OAuth provider required | BLOCKED | PARTIAL | PARTIAL | N/A | BLOCKED | live provider authorize redirect not verified without secrets | BLOCKED |
| GET | /api/auth/oauth/:provider/callback | CONTRACT GET /api/auth/oauth/:provider/callback blocked without provider | BLOCKED | PASS | PARTIAL | N/A | BLOCKED | live provider not configured; status=400 | BLOCKED |
| GET | /api/auth/oauth/providers | auth.test.ts, account.test.ts, token-auth.test.ts, qa-master.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/auth/signup | auth.test.ts, account.test.ts, token-auth.test.ts, qa-master.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/me | CONTRACT me preferences/profile/export/password/email/connections/delete | PASS | PASS | PASS | PASS | FULL | D1 user row removed; also covered in account.test.ts | FULL |
| GET | /api/me/connections | CONTRACT me/connections, daily-log patch/delete, target/study milestone delete | PASS | N/A | PASS | N/A | FULL |  | FULL |
| DELETE | /api/me/connections/:provider | CONTRACT me preferences/profile/export/password/email/connections/delete | PASS | PASS | PASS | PASS | FULL |  | FULL |
| PATCH | /api/me/email | CONTRACT me preferences/profile/export/password/email/connections/delete | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/me/export | CONTRACT me preferences/profile/export/password/email/connections/delete | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/me/password | CONTRACT me preferences/profile/export/password/email/connections/delete | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/me/preferences | CONTRACT me preferences/profile/export/password/email/connections/delete | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/me/preferences | CONTRACT me preferences/profile/export/password/email/connections/delete | PASS | PASS | PASS | PASS | FULL |  | FULL |
| PATCH | /api/me/profile | CONTRACT me preferences/profile/export/password/email/connections/delete | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/me/profile-summary | CONTRACT me preferences/profile/export/password/email/connections/delete | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/applications | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/applications | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/applications/:id | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/applications/:id | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PATCH | /api/applications/:id | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PATCH | /api/applications/:id/status | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/applications/:id/timeline | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/applications/stats | CONTRACT GET /api/applications/stats + interviews list/stats/delete | PASS | N/A | PASS | N/A | FULL | auth 401 + stats payload | FULL |
| GET | /api/companies | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/companies | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/companies/:id | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/companies/:id | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PATCH | /api/companies/:id | qa-master.test.ts, ownership.test.ts, complete-backend-audit.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/documents | CONTRACT study-practice GET, uploads, documents, files, notifications read | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/documents | CONTRACT study-practice GET, uploads, documents, files, notifications read | PASS | N/A | PASS | PASS | FULL | R2+D1 | FULL |
| DELETE | /api/documents/:id | CONTRACT interviews POST/GET/PATCH and documents DELETE with R2 cleanup | PASS | N/A | PASS | PASS | FULL | R2 object removed | FULL |
| GET | /api/interviews | CONTRACT GET /api/applications/stats + interviews list/stats/delete | PASS | PASS | PASS | PASS | FULL | list+stats+cross-user delete 404+owner delete D1 | FULL |
| POST | /api/interviews | CONTRACT interviews POST/GET/PATCH and documents DELETE with R2 cleanup | PASS | N/A | PASS | PASS | FULL |  | FULL |
| DELETE | /api/interviews/:id | CONTRACT GET /api/applications/stats + interviews list/stats/delete | PASS | N/A | PASS | PASS | FULL | D1 row removed | FULL |
| GET | /api/interviews/:id | CONTRACT interviews POST/GET/PATCH and documents DELETE with R2 cleanup | PASS | N/A | PASS | PASS | FULL |  | FULL |
| PATCH | /api/interviews/:id | CONTRACT interviews POST/GET/PATCH and documents DELETE with R2 cleanup | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/interviews/stats | CONTRACT GET /api/applications/stats + interviews list/stats/delete | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/salary/negotiations/:id/follow-up-task | CONTRACT salary negotiations/job-posts CRUD + follow-up-task | PASS | N/A | PASS | PASS | FULL | correct path under /negotiations/:id | FULL |
| GET | /api/salary/benchmarks | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/salary/benchmarks | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/salary/benchmarks/:id | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/salary/benchmarks/:id | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PATCH | /api/salary/benchmarks/:id | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/salary/job-posts | CONTRACT salary negotiations/job-posts CRUD + follow-up-task | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/salary/job-posts | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/salary/job-posts/:id | CONTRACT salary negotiations/job-posts CRUD + follow-up-task | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/salary/job-posts/:id | CONTRACT salary negotiations/job-posts CRUD + follow-up-task | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/salary/job-posts/:id | CONTRACT salary negotiations/job-posts CRUD + follow-up-task | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/salary/negotiations | CONTRACT salary negotiations/job-posts CRUD + follow-up-task | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/salary/negotiations | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/salary/negotiations/:id | CONTRACT salary negotiations/job-posts CRUD + follow-up-task | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/salary/negotiations/:id | CONTRACT salary negotiations/job-posts CRUD + follow-up-task | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/salary/negotiations/:id | CONTRACT salary negotiations/job-posts CRUD + follow-up-task | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/salary/offers | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/salary/offers | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/salary/offers/:id | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/salary/offers/:id | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PATCH | /api/salary/offers/:id | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/salary/practice | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/salary/practice | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/salary/profile | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PUT | /api/salary/profile | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/salary/resume | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/salary/resume | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/salary/resume/:id | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/salary/roadmap | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/salary/roadmap/plan | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/salary/scenarios | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/salary/summary | salary.test.ts, qa-modules.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/assessments | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/assessments | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/study-practice | CONTRACT study-practice GET, uploads, documents, files, notifications read | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/study-practice | study-parity.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/study-practice/:id | study-parity.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/study-practice/:id/start | study-parity.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/study-practice/attempts | study-parity.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/study-practice/attempts/:id | study-parity.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PATCH | /api/study-practice/attempts/:id | study-parity.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/study-practice/attempts/:id/submit | study-parity.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/study-timer/:id | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | PASS | PASS | N/A | FULL |  | FULL |
| POST | /api/study-timer/:id | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/study-topics | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/study-topics | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | PASS | FULL |  | FULL |
| DELETE | /api/study-topics/:id | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/study-topics/:id | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/study-topics/:id | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | PASS | FULL |  | FULL |
| POST | /api/study-topics/:id/milestones | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | PASS | FULL |  | FULL |
| DELETE | /api/study-topics/milestones/:mid | CONTRACT me/connections, daily-log patch/delete, target/study milestone delete | PASS | N/A | PASS | PASS | FULL |  | FULL |
| PATCH | /api/study-topics/milestones/:mid | CONTRACT me/connections, daily-log patch/delete, target/study milestone delete | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/study-topics/stats | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/calendar | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | PASS | PASS | N/A | FULL |  | FULL |
| GET | /api/calendar-events | CONTRACT calendar-events list/get/patch/delete with ownership and validation | PASS | PASS | PASS | N/A | FULL | includes endsAt<startsAt 400 | FULL |
| POST | /api/calendar-events | CONTRACT calendar-events list/get/patch/delete with ownership and validation | PASS | PASS | PASS | PASS | FULL | includes endsAt<startsAt 400 | FULL |
| DELETE | /api/calendar-events/:id | CONTRACT calendar-events list/get/patch/delete with ownership and validation | PASS | PASS | PASS | PASS | FULL | includes endsAt<startsAt 400 | FULL |
| GET | /api/calendar-events/:id | CONTRACT calendar-events list/get/patch/delete with ownership and validation | PASS | PASS | PASS | N/A | FULL | includes endsAt<startsAt 400 | FULL |
| PATCH | /api/calendar-events/:id | CONTRACT calendar-events list/get/patch/delete with ownership and validation | PASS | PASS | PASS | PASS | FULL | includes endsAt<startsAt 400 | FULL |
| GET | /api/daily-logs | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/daily-logs | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | PASS | FULL |  | FULL |
| DELETE | /api/daily-logs/:id | CONTRACT me/connections, daily-log patch/delete, target/study milestone delete | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/daily-logs/:id | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/daily-logs/:id | CONTRACT me/connections, daily-log patch/delete, target/study milestone delete | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/notes | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| POST | /api/notes | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| DELETE | /api/notes/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/notes/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| PATCH | /api/notes/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/resources | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| POST | /api/resources | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| DELETE | /api/resources/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/resources/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| PATCH | /api/resources/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| POST | /api/resources/:id/add-to-study-plan | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/resources/stats | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| POST | /api/schedule/check | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/schedule/insights | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/schedule/items | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/schedule/missed | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/schedule/plans | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/schedule/plans/:type/:id/days | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/schedule/plans/topics/:id/link-range | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/schedule/recovery/apply | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/schedule/recurrences | CONTRACT study-practice GET, uploads, documents, files, notifications read | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/schedule/recurrences | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/schedule/recurrences/:id | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PATCH | /api/schedule/recurrences/:id | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/schedule/report | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/schedule/review | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/schedule/settings | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PUT | /api/schedule/settings | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/schedule/tasks/:id/action | schedule.test.ts, release-final.test.ts, qa-modules.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/tags | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| POST | /api/tags | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| DELETE | /api/tags/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| PATCH | /api/tags/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/targets | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/targets | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | PASS | FULL |  | FULL |
| DELETE | /api/targets/:id | CONTRACT me/connections, daily-log patch/delete, target/study milestone delete | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/targets/:id | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/targets/:id | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | PASS | FULL |  | FULL |
| POST | /api/targets/:id/milestones | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | PASS | FULL |  | FULL |
| DELETE | /api/targets/milestones/:mid | CONTRACT me/connections, daily-log patch/delete, target/study milestone delete | PASS | N/A | PASS | PASS | FULL |  | FULL |
| PATCH | /api/targets/milestones/:mid | CONTRACT study-topics/targets/daily-logs/assessments/study-timer handlers | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/tasks | dynamic.test.ts, schedule.test.ts, release-final.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/tasks | dynamic.test.ts, schedule.test.ts, release-final.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/tasks/:id | dynamic.test.ts, schedule.test.ts, release-final.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/tasks/:id | dynamic.test.ts, schedule.test.ts, release-final.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PATCH | /api/tasks/:id | dynamic.test.ts, schedule.test.ts, release-final.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/tasks/study-session | dynamic.test.ts, schedule.test.ts, release-final.test.ts, complete-backend-audit.test.ts | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/code-changes | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| POST | /api/code-changes | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| DELETE | /api/code-changes/:id | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/code-changes/:id | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/code-changes/:id | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/code-changes/stats | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/communication | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/communication | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | PASS | FULL |  | FULL |
| DELETE | /api/communication/:id | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/communication/:id | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/communication/:id | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/communication/stats | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/dashboard/dev | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/journal | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| POST | /api/journal | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| DELETE | /api/journal/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/journal/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| PATCH | /api/journal/:id | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | PASS | FULL |  | FULL |
| PATCH | /api/journal/items/:iid | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/journal/stats | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| GET | /api/journal/summary | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/microservices | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| POST | /api/microservices | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| DELETE | /api/microservices/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/microservices/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | N/A | FULL |  | FULL |
| PATCH | /api/microservices/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/weak-points | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/weak-points | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| DELETE | /api/weak-points/:id | CONTRACT notes/tags/resources/journal/microservices CRUD + stats + study-plan link | PASS | PASS | PASS | PASS | FULL |  | FULL |
| GET | /api/weak-points/:id | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/weak-points/:id | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/weak-points/:id/history | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/weak-points/stats | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/self-care | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/self-care/:id | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/self-care/entries | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/self-care/entries | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/self-care/entries/:id | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/self-care/entries/:id | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PATCH | /api/self-care/entries/:id | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/self-care/entries/:id/audit | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/self-care/entries/:id/inventory-action | care-workflows.test.ts inventory-action cases (reasserted present) | PASS | PASS | PASS | PASS | FULL | executed in care-workflows.test.ts with D1 stock checks | FULL |
| POST | /api/self-care/entries/:id/set-action | gym-parity + care-workflows set-action cases | PASS | PASS | PASS | PASS | FULL | care_workout_sets projection verified in gym-parity | FULL |
| GET | /api/self-care/fitness/exercises | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PUT | /api/self-care/goals/:module | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/self-care/habits/:id/occurrences | CONTRACT habit reminder metadata get/put and skip with ownership | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/self-care/habits/preferences | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PUT | /api/self-care/habits/preferences | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/self-care/habits/reminders | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/self-care/habits/reminders/:id/metadata | CONTRACT habit reminder metadata get/put and skip with ownership | PASS | N/A | PASS | PASS | FULL |  | FULL |
| PUT | /api/self-care/habits/reminders/:id/metadata | CONTRACT habit reminder metadata get/put and skip with ownership | PASS | N/A | PASS | PASS | FULL |  | FULL |
| POST | /api/self-care/habits/reminders/:id/skip | CONTRACT habit reminder metadata get/put and skip with ownership | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/self-care/insights | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/self-care/notification-plan | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/self-care/records | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/self-care/reminders | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/self-care/reminders | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| DELETE | /api/self-care/reminders/:id | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/self-care/reminders/:id | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PATCH | /api/self-care/reminders/:id | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| POST | /api/self-care/reminders/:id/snooze | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/self-care/reports | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| PUT | /api/self-care/sleep/reminders/:type | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/self-care/summary | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/self-care/water/insights | self-care.test.ts, care-workflows.test.ts, medicine-parity.test.ts, habits-parity.test.ts… | PASS | PASS | PASS | PARTIAL | PARTIAL | suite-level FULL previously; not upgraded with dedicated CONTRACT_* case in this pass | PARTIAL |
| GET | /api/activities | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/analytics/:section | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/analytics/export.csv | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/dashboard | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/dashboard/dev | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/notifications | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| PATCH | /api/notifications/:id/read | CONTRACT study-practice GET, uploads, documents, files, notifications read | PASS | N/A | PASS | PASS | FULL |  | FULL |
| POST | /api/notifications/read-all | CONTRACT study-practice GET, uploads, documents, files, notifications read | PASS | N/A | PASS | PASS | FULL |  | FULL |
| GET | /api/search | CONTRACT feeds/analytics/dashboard/calendar/communication/code-changes/journal/weak-points | PASS | N/A | PASS | N/A | FULL |  | FULL |
| GET | /api/files/* | CONTRACT study-practice GET, uploads, documents, files, notifications read | PASS | N/A | PASS | N/A | FULL |  | FULL |
| POST | /api/uploads | CONTRACT study-practice GET, uploads, documents, files, notifications read | PASS | N/A | PASS | PASS | FULL | R2 put + ownership on GET /files/* | FULL |

## Rediscovery notes
- Inventory listed `POST /api/salary/:id/follow-up-task`; implemented path is `POST /api/salary/negotiations/:id/follow-up-task` (mapped).
- Extra Hono routes not in inventory table (2): mostly self-care aliases (`session-action`/`workout-action`) and nested mounts; covered by care suites where applicable.
- Sample extras: `POST /api/self-care/entries/:id/session-action`, `POST /api/self-care/entries/:id/workout-action`

## Regression
- `pnpm exec vitest run` (apps/api): **327 passed** (30 files), including `test/contract-level-coverage.test.ts` (13 passed).
- Local isolated D1/R2 only for mutating scenarios; no deploy, no production migrations, no production test records.

## Acceptance stance
API contract coverage is **substantially advanced** with contract-level evidence for former MODULE_COVERED gaps, but **complete API acceptance is not declared**: remaining PARTIAL rows are suite-level only, and live OAuth provider flows remain BLOCKED.

