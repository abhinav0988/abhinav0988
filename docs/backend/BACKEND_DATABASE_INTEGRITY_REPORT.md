# Backend Database Integrity Report

Generated: `2026-10-27T11:09:16Z`

## Scope
Isolated Vitest D1 with migrations `0000`–`0020` applied via `applyD1Migrations`.

## Tables (54)
activities, application_events, applications, assessment_attempts, calendar_events, care_audit_events, care_entries, care_goals, care_meal_items, care_reminders, care_workout_sets, code_change_files, code_changes, communication_entries, companies, daily_logs, documents, interviews, journal_entries, journal_items, microservices, notes, notifications, oauth_accounts, password_reset_tokens, rate_limits, resources, salary_*, schedule_*, sessions, study_*, taggings, tags, target_milestones, targets, tasks, user_preferences, users, weak_point_*

## Findings
| Check | Result | Evidence |
|---|---|---|
| Migrations apply cleanly in test pool | PASS | setup.ts + 314 green tests |
| Study practice tables present locally | PASS | study-parity + complete audit D1 score row |
| FK ownership on CRUD | PASS | ownership.test.ts + cascade company delete in qa-master |
| UNIQUE / duplicate handling | PASS | companies duplicate 409; CARE_DUPLICATE_DOSE → 409 in onError |
| Version CAS conflicts | PASS | study practice + care entry version 409 |
| Pagination limits | PASS | companies list limit capped (qa-master COMP-008) |
| Orphan prevention | PASS | FK failures map to 400 Related record not found |
| Production schema | NOT MODIFIED | remote apply of 0020 already done earlier; this audit did not touch production |

## Integrity notes
- Additive migration 0020 already applied in production prior to this audit; local tests re-apply full chain in disposable D1 only.
- No orphan study_test_attempts after test delete verified in study-parity (attempt persists after test delete by design for history).
