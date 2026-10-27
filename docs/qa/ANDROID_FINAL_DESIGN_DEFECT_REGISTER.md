# Android Final Design Defect Register

**Date:** 2026-10-27 (remaining-issues closure)  
**Scope:** Android (`apps/mobile`) + supporting local API  
**Evidence:** `docs/qa/evidence/remaining-closure/` · `docs/qa/evidence/final-design/`  
**Preserves prior IDs:** IA-001…005, UI-006…013, PA-001…007, FP-001…008, AND-001…006

## Prior ledger

| IDs | Status |
| --- | --- |
| IA-001…005, UI-006…012, PA-001…007, FP-001…008, AND-001…003, AND-006 | **Fixed** (prior passes) |
| AND-004 Shared Fab / Chip / TextField | **Fixed & visually retested** (this closure) |
| AND-005 Auth PremiumTextInput focus | **Fixed & visually retested** (this closure) |
| UI-013 Study practice migration | **FIXED AND VERIFIED IN ISOLATED QA** — persistent D1 still pending approval |

## UI-013 detail

| Field | Value |
| --- | --- |
| Previous status | **BLOCKED** |
| Actual retest | Disposable D1 `/tmp/progressstack-ui013-qa-20261027132605` with migrations **0000–0020**; API `:8790`; Android Metro → `10.0.2.2:8790` |
| Schema | `study_tests`, `study_test_attempts`, `study_timer_controls` present |
| API | POST/GET practice, start, answer, submit, stale 409, invalid 400, cross-user 404 — **PASS** |
| Vitest | `test/study-parity.test.ts` **6/6 PASS** |
| Android | List without migration banner; Start → Submit **100%**; cold-start list still shows tests + attempts — **PASS** |
| Persistent `.wrangler/state` | `study_tests` **absent** (migration **not** applied) |
| Final status | **FIXED AND VERIFIED IN ISOLATED QA** · persistent-environment readiness = **PENDING APPROVAL** |

## AND-004 / AND-005 closure

| ID | Previous | Actual retest | Final |
| --- | --- | --- | --- |
| AND-004 | Fixed, visual verification needed | FAB shots on companies/applications/tasks/notes/calendar/medicine/board (top + scrolled) | **Fixed & visually verified** |
| AND-005 | Fixed, visual verification needed | Logged-out login/signup/forgot/reset empty/focus/invalid/long; single blue focus border; no native underline; auth KAV scroll tweak | **Fixed & visually verified** |

## New defects this closure

| ID | Description | Status |
| --- | --- | --- |
| AND-007 | Auth keyboard could cover primary CTA on short viewports (Login focused email) | **Fixed** — `PremiumAuthLayout` uses `behavior="padding"`, larger bottom inset, scrollable CTA (`login-keyboard-cta-scroll.png` / `login-cta-visible.png`) |

## Counts

| Metric | Value |
| --- | ---: |
| Historical defects (baseline entering this closure) | **34** |
| Newly discovered (AND-007) | **1** |
| **Total unique** | **35** |
| Fixed & retested (product code) | **34** |
| Isolated-QA verified (UI-013) | **1** (same ID; not counted twice as open) |
| Unresolved product FAIL | **0** |
| Persistent migration / prod readiness gate | **1** (apply `0020` with approval) |

Honest accounting: if “34/34 resolved” means every ID has a passing product verification **including persistent local D1**, that is **not** claimed. UI-013 is closed for **isolated QA** only until migration approval.
