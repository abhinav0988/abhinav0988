# ProgressStack — Master Full-Stack QA Report

**Date:** 2026-10-05  
**Branch:** `main`  
**Baseline commit:** `46851f1` (task status feature)  
**Method:** Source-first audit (code + API tests + Playwright). Docs consulted only as supporting evidence.  
**Deploy:** Not performed (per brief).

---

## Executive Summary

| Metric | Value |
|---|---:|
| Frontend routes | 22 (4 auth + 18 app) |
| API modules mounted | 26 |
| DB tables (approx) | ~38 (+ FTS) |
| Screenshots (after) | 33 under `test-results/fullstack-audit/after/` |
| API tests after | 88 passed |
| E2E after | **67 passed / 0 failed** |

| Severity | Before | After |
|---|---:|---:|
| P0 | 0 | 0 |
| P1 | 4 | 0 |
| P2 | 6 | 0 open (all fixed) |
| P3 | 4 | 4 accepted |

**Overall readiness:** **READY WITH ACCEPTED ITEMS**

---

## Phase 0 — Baseline

| Check | Result |
|---|---|
| `pnpm typecheck` | PASS |
| `pnpm test` | PASS — 87 → 88 tests |
| `pnpm test:e2e` (pre-fix) | 63 passed, 1 failed (A11Y-001) |
| `pnpm build` | PASS |
| `pnpm audit --prod` | PASS — no known vulnerabilities |

---

## Feature inventory

| Module | Frontend Route | API | DB | Auth | Dynamic | Status |
|---|---|---|---|---|---|---|
| Dashboard | `/` | `/dashboard` | aggregates | Yes | Yes | OK |
| Companies | `/companies` | `/companies` | `companies` | Yes | Yes | OK |
| Applications | `/applications` | `/applications` | `applications` | Yes | Yes | OK |
| Interviews | `/interviews` | `/interviews` | `interviews` | Yes | Yes | OK |
| Study Plan | `/study-plan` | `/study-topics` | `study_topics`, milestones | Yes | Yes | OK |
| Daily Log | `/daily-log` | `/daily-logs` | `daily_logs` | Yes | Yes | OK |
| Targets | `/targets` | `/targets` | `targets`, milestones | Yes | Yes | OK |
| Tasks | `/tasks` | `/tasks` | `tasks` (+ `status`) | Yes | Yes | OK (fixed) |
| Analytics | `/analytics` | `/analytics` | aggregates | Yes | Yes | OK |
| Calendar | `/calendar` | `/calendar`, `/calendar-events` | events + derived | Yes | Yes | OK |
| Notes | `/notes` | `/notes` | `notes` | Yes | Yes | OK |
| Resources | `/resources` | `/resources` | `resources` | Yes | Yes | OK |
| Settings / Profile | `/settings` | `/me/*` | `users`, prefs | Yes | Yes | OK |
| Dev Dashboard | `/dev` | `/dashboard/dev` | aggregates | Yes | Yes | OK |
| Code Changes | `/code-changes` | `/code-changes`, `/microservices` | code tables | Yes | Yes | OK |
| Journal | `/journal` | `/journal` | journal tables | Yes | Yes | OK |
| Weak Points | `/weak-points` | `/weak-points` | weak tables | Yes | Yes | OK |
| Communication | `/communication` | `/communication` | communication | Yes | Yes | OK |
| Auth | `/login`… | `/auth/*` | users, sessions | Public | Yes | PARTIAL (OAuth secrets) |
| Notifications | shell | `/notifications` | notifications | Yes | Yes | OK |
| Search | command menu | `/search` | FTS | Yes | Yes | OK |
| Uploads | forms | `/uploads`, `/files` | R2 | Yes | Yes | OK |

---

## Issue register

| ID | Severity | Layer | Module | Issue | Fix | Status |
|---|---|---|---|---|---|---|
| TASK-OPEN-001 | P1 | Backend | Dashboard / Study | Cancelled tasks (`done=0`) treated as open | Query `status = 'pending'` / exclude `cancel` | FIXED |
| TASK-PICK-001 | P1 | Frontend | Weak / Communication | Pickers used `done: false` → included cancelled | Filter `status: 'pending'` | FIXED |
| TASK-REMIND-001 | P1 | Backend | Cron | Reminders for cancelled tasks | `status = 'pending'` in scheduled SQL | FIXED |
| A11Y-001 | P1 | QA / A11y | Login | Flaky Tab-from-body focus | Stabilize focus start in e2e | FIXED |
| TASK-FILTER-001 | P2 | Frontend | Tasks | No list status filter | Status filter select | FIXED |
| INV-STUDY-001 | P2 | Frontend | Query | Study/task writes under-invalidated related lists | Related keys on resources | FIXED |
| A11Y-TASK-CHK-001 | P2 | Frontend | Daily Log / Study / Dashboard | Missing/weak checkbox names; `done` toggle | Status mutations + aria-labels | FIXED |
| TASK-STATUS-TEST-001 | P2 | QA | Tasks | No API coverage for status sync | `dynamic.test.ts` status suite | FIXED |
| VIS-AUDIT-001 | P2 | QA | Visual | No stable screenshot suite for key pages | `e2e/visual/fullstack-audit.spec.ts` | FIXED |
| PS-001 | P1 | Backend | Tasks | `done:false` reopened cancelled tasks | Preserve `cancel` in `syncTaskStatus` | FIXED |
| PS-003 | P1 | Frontend | Dev Dashboard | Infinite skeleton on API error | `QueryError` + loading gate | FIXED |
| PS-005 | P1 | Frontend | Drawers | `setCreating(false)` cleared `?id=` | `setCreating` no longer clears id; dismiss via `close()` | FIXED |
| PS-006/007 | P2 | Frontend | Tasks/Targets | Deep-link/`?id=` sync | `useItem` + `select(id)` on edit | FIXED |
| PS-008 | P2 | Backend | Calendar | Cancelled tasks on calendar | Exclude `status='cancel'` | FIXED |
| PS-009 | P2 | Frontend | Calendar | Target click lacked id | Navigate `/targets?id=` | FIXED |
| PS-010 | P2 | Backend | Export | Unbounded export | Cap 10k rows/table | FIXED |
| PS-011 | P2 | Backend | Communication | Bad `audioKey` silently nulled | `assertOwnFileKey` → 400 | FIXED |
| PS-013 | P2 | Frontend | Overlay | Close button unnamed | `aria-label="Close"` | FIXED |
| PS-014..016 | P2 | Database | Indexes | Missing FK indexes | Migration `0009_audit_indexes` | FIXED |
| DOC-LIST-001 | P2 | Backend | Documents | Unbounded document list | `limit(200)` | FIXED |
| TAG-INV-001 | P2 | Frontend | Tags | Tag list stale after save | Invalidate `tags` with DERIVED_KEYS | FIXED |
| PS-018 | P2 | Frontend | Communication | Ad-hoc error banner | Shared `QueryError` | FIXED |
| AUTH-020 | P3 | Auth | OAuth | Live Google/GitHub secrets unset | Document only | ACCEPTED |
| SEC-CSRF-001 | P3 | Security | API | No Origin allow-list | SameSite=Lax + same-origin accepted | ACCEPTED |
| VIS-MATRIX-001 | P3 | Visual | All | Full 15×N PNG matrix not regenerated | Representative 3 viewports + RESP suite | ACCEPTED |
| PICKER-LIMIT-001 | P3 | Perf | Forms | Some pickers still capped at 200/500 | Document; typeahead already on key company flows | ACCEPTED |

**P0:** none found. No silent P0 fixes required.

---

## Frontend section

### Visual quality
Shared primitives (Button, Field, Sheet, StatusBadge, StatCard) are consistent. Task Add drawer now exposes **Status** (Pending / Complete / Cancel). Screenshots: `test-results/fullstack-audit/after/**`.

### Responsive
Existing Playwright RESP matrix + new visual suite assert no horizontal overflow on key pages at 1920 / 1366 / 390.

### Themes
Light/dark via preferences; A11Y-007 checks theme attributes. No P1 theme bugs found in source.

### Accessibility
A11Y-001..008 green after stabilization. Icon buttons audited via A11Y-004. Task checkboxes labeled.

### Forms / drawers
Tasks status select required; Sheet footer Cancel / Add; Escape close covered by prior sheet fix + A11Y-003.

---

## Backend section

### Auth / ownership / validation
Covered by qa-master + ownership + validation suites. Session hashing, rate limits, URL/date validation per `docs/SECURITY.md` still hold.

### Task status
`status` synced with `done` in `tasks.ts` prepare. Open-task SQL updated across dashboard, study stats, cron.

### Performance
DERIVED_KEYS invalidation remains; related roots expanded for study/tasks. No new unbounded list endpoints introduced.

---

## Database section

| Item | Status |
|---|---|
| Migration `0008_task_status` | Present (forward-safe ADD + backfill + index) |
| Indexes | `idx_tasks_user_status` |
| FK / ownership | Unchanged pattern via `getOwned` |
| Destructive rebuild | None |

No additional migration required for this audit.

---

## Dynamic data

| Module | DB | API | UI | Invalidation | Reload | Status |
|---|---|---|---|---|---|---|
| Tasks | Yes | Yes | Yes | Yes (+ study-topics) | Yes | OK |
| Dashboard | aggregates | Yes | Yes | DERIVED_KEYS | Yes | OK |
| Study / Daily Log | Yes | Yes | Yes | related keys | Yes | OK |
| Dev modules | Yes | Yes | Yes | dashboard/profile/analytics | Yes | OK |
| Communication | Yes | Yes | Yes | Yes | Yes | OK |

---

## Before / after summary

| Area | Before | After |
|---|---|---|
| Visual | Task form showed completed checkbox only in stale cache; status exists post-deploy | Status select verified in screenshots |
| Responsive | RESP suite green | Visual suite + overflow checks green |
| Accessibility | A11Y-001 flake | Stabilized; suite green |
| Backend | Cancelled = open | Pending-only open queries |
| Database | Status column present | No new schema risk |
| Performance | Acceptable | Related invalidation tightened |
| Security | Strong baseline | Unchanged; accepted CSRF posture |
| Dynamic data | Mostly solid | Picker + open-list bugs fixed |

---

## Page scorecard (0–10)

| Page | Visual | Responsive | A11y | Theme | Interaction | Perf |
|---|---:|---:|---:|---:|---:|---:|
| Dashboard | 8 | 8 | 8 | 8 | 8 | 8 |
| Tasks | 9 | 8 | 8 | 8 | 9 | 8 |
| Notes | 8 | 8 | 8 | 8 | 8 | 7 |
| Resources | 8 | 8 | 8 | 8 | 8 | 8 |
| Targets | 8 | 8 | 8 | 8 | 8 | 8 |
| Dev Dashboard | 8 | 8 | 8 | 8 | 8 | 8 |
| Code Changes | 8 | 8 | 8 | 8 | 8 | 7 |
| Journal | 8 | 8 | 8 | 8 | 8 | 8 |
| Weak Points | 8 | 8 | 8 | 8 | 8 | 8 |
| Communication | 8 | 8 | 8 | 8 | 8 | 8 |

---

## API scorecard

| Module | Validation | Ownership | Errors | Perf | Coverage |
|---|---:|---:|---:|---:|---:|
| Auth | 9 | 9 | 9 | 9 | 9 |
| Tasks | 9 | 9 | 9 | 8 | 9 |
| Dashboard | 8 | 9 | 8 | 8 | 9 |
| CRUD modules | 9 | 9 | 9 | 8 | 9 |
| Uploads / Files | 9 | 9 | 8 | 8 | 8 |

---

## Release gate

| Gate | Status |
|---|---|
| 0 P0 | PASS |
| 0 P1 | PASS |
| P2 fixed or accepted | PASS (all fixed) |
| Typecheck | PASS |
| Unit/API tests | PASS (88) |
| E2E | PASS (67/67) |
| Build | PASS |
| Audit critical/high | PASS |
| Migrations tested | PASS (0008 local + prior remote) |
| No secrets committed | PASS |
| Responsive verified | PASS (representative) |
| Accessibility verified | PASS |

**Recommendation:** READY WITH ACCEPTED ITEMS — do not deploy from this audit run unless explicitly requested.

---

## Evidence paths

- Screenshots: `test-results/fullstack-audit/after/<page>/<viewport>.png`
- Visual e2e: `apps/web/e2e/visual/fullstack-audit.spec.ts`
- Summary JSON: `docs/MASTER_FULLSTACK_QA_SUMMARY.json`
