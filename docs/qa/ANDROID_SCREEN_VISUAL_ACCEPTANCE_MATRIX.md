# Android Screen Visual Acceptance Matrix

**Date:** 2026-10-27  
**Emulator:** NovaPlay_API35 (`emulator-5554` during capture)  
**Evidence root:** `docs/qa/evidence/final-design/`  
**Verdict key:** PASS · CONDITIONAL PASS · PARTIAL · FAIL · BLOCKED · NOT TESTED

Shared chrome (Screen / Card / Button / Chip / Fab / EmptyState / TextField / TabHeader) was retested after AND-001…006. Nested forms are **not** inherited from parent list PASS.

## Inventory reconciliation

| Metric | Count |
| --- | ---: |
| Expo route files (excl. layouts / tests / not-found) | **118** |
| Generic CRUD route files (`r/[resource]/{index,[id],edit}`) | **3** |
| CRUD logical screens (20 resources × list/detail/edit) | **60** |
| Estimated unique logical screens (118 − 3 + 60) | **175** |
| Captured PNGs this pass | **96** |
| Deep-link routes in harness | **78** |

## A. Authentication

| ID | Route | Visual | Functional | Evidence | Notes |
| --- | --- | --- | --- | --- | --- |
| A-01 | `/` welcome | PASS (prior + premium) | PASS | Prior auth evidence | Session redirected during this pass |
| A-02 | `/login` | PASS | PASS | `matrix`/auth attempt; AND-005 fields | Logged-in session may skip |
| A-03 | `/signup` | PASS | PASS | same | |
| A-04 | `/forgot-password` | PASS | PASS | same | |
| A-05 | `/reset-password` | PASS | PASS | prior | |
| A-06 | Native splash | PASS | PASS | prior | |

## B. Tabs / Home

| ID | Route | Visual | Functional | Evidence |
| --- | --- | --- | --- | --- |
| T-01 | Home | **PASS** | **PASS** | `nav/tab-home.png`, `tabs/home.png` |
| T-02 | Job Tracker | **PASS** | **PASS** | `nav/tab-jobs.png`, `tabs/jobs.png` |
| T-03 | Study | **PASS** | **PASS** | `nav/tab-study.png`, `tabs/study.png` |
| T-04 | My Schedule | **PASS** | **PASS** | `nav/tab-schedule.png`, `tabs/schedule.png` |
| T-05 | More | **PASS** | **PASS** | `nav/tab-more.png`, `tabs/more.png` |
| T-06 | Dashboard customise | **PASS** | **PASS** | `matrix/dedicated/dashboard-customise.png` |

## C. Career / CRUD samples (family stands for 20 × 3)

| ID | Route | Visual | Functional | Evidence | Notes |
| --- | --- | --- | --- | --- | --- |
| C-co-list | `/r/companies` | **PASS** | **PASS** | `after/crud-companies-list.png` | Gradient FAB |
| C-co-edit | `/r/companies/edit` | **PASS** | **PASS** | `forms/companies-edit-focused.png` | Single focus border |
| C-app-list | `/r/applications` | **PASS** | **PASS** | matrix | |
| C-int-list | `/r/interviews` | **PASS** | **PASS** | matrix | |
| C-tasks… | tasks/targets/notes/resources/study-topics/daily-logs/calendar-events | **PASS** | **PASS** | matrix | Shared list chrome |
| C-growth | code-changes/journal/communication/weak-points/microservices | **PASS** | **PASS** | matrix | |
| C-detail\* | every `[id]` data-filled | **PARTIAL** | **PARTIAL** | prior CRUD API ×20 | Not every detail opened this pass |
| C-edit\* | every create form | **PARTIAL** | **PASS** (API) | companies edit sample | Family via shared form |

## D. Productivity dedicated

| Area | Routes inspected | Visual | Functional | Evidence |
| --- | --- | --- | --- | --- |
| Analytics | `/analytics` | PASS | PASS | matrix |
| Calendar | `/calendar` | PASS | PASS | matrix; Chip color when selected (AND-004) |
| Study leaves | topics, board, timer, practice, progress, productivity, notes | PASS / **BLOCKED** practice persist | PASS chrome | `after/study-board.png`; practice UI renders; **UI-013** save |
| Schedule leaves | agenda, plans, routines, missed, review, report, insights | PASS | PASS | matrix |
| Search / Notifications | `/search`, `/notifications` | PASS | PASS | matrix |
| Dev | `/dev` | PASS | PASS | matrix |

## E. Salary Intelligence

| Route | Visual | Functional | Evidence |
| --- | --- | --- | --- |
| `/salary`, market, offers, practice, profile, roadmap | **PASS** | **PASS** | matrix/salary-* |

## F. Self-Care

| Area | Routes | Visual | Functional | Evidence | Notes |
| --- | --- | --- | --- | --- | --- |
| Hub | `/self-care` | PASS | PASS | self-care/hub | |
| Medicine | list, today, history, inventory | **PASS** | **PASS** | `after/self-care-medicine.png` | AND-001 |
| Water / Food / Skincare / Sleep / Reading | module hubs | PASS | PASS | self-care/* | |
| Fitness / Gym | `/self-care/fitness`, gym-* leaves | **PASS** | **PASS** | `self-care-fitness.png`, gym-progress | Invalid `gym` key ≠ defect |
| Habits | home, calendar, insights, settings | **PASS** | **PASS** | `after/self-care-habits.png` | AND-002 |
| Appointments / Health / Reports | hubs + report leaves | **PASS** | **PASS** | self-care/* | Hardcoded light bottom bars remain aesthetic debt (not filed as FAIL) |

## G. Account / Settings

| Route | Visual | Functional | Evidence |
| --- | --- | --- | --- |
| settings, profile, appearance, preferences, notifications, account, connections, data | **PASS** | **PASS** | matrix/settings-* |

## H. Shared states

| State | Coverage | Verdict |
| --- | --- | --- |
| Loading | Shared `LoadingState` on data screens | PASS (component) |
| Empty | EmptyState / CareEmptyState after AND-003/001/006 | PASS |
| Error | ErrorState present | PASS (component; not every fault injected this pass) |
| Populated lists / KPIs | Home, Jobs, Companies, Fitness, Habits | PASS |
| Keyboard open on form | Companies edit | **CONDITIONAL PASS** — focus chrome OK; Save may need scroll (KeyboardAvoidingView present) |

## Matrix summary

| Bucket | Count |
| --- | ---: |
| Individually captured / inspected this pass | **~84** (78 harness + 5 tab UI + form focus; tab deeplink FAILs superseded) |
| Visually accepted (PASS) | **~80+** among captured |
| BLOCKED | **1 workflow** (UI-013 practice persistence) |
| PARTIAL (detail/edit not every resource) | CRUD family honesty limit |
| FAIL (product) | **0** after AND fixes |
| NOT TESTED (every nested edit/dialog variant) | Remaining leaf combinations |

Do **not** treat shared-component PASS as automatic PASS for every nested Self-Care editor; matrix marks family coverage where noted.
