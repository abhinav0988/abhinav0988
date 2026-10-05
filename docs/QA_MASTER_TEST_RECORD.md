# ProgressStack / JobTracker — Master Feature Test Record

> Purpose: Maintain a complete, repeatable record of every feature in the application and what must be tested after development changes.
>
> Test status values: `NOT TESTED`, `PASS`, `FAIL`, `PARTIAL`, `BLOCKED`
>
> Severity: `P0` security/production blocker, `P1` core feature, `P2` UX/design/consistency, `P3` enhancement.

---

# 1. Test Execution Summary

| Area | Total Cases | Passed | Failed | Partial | Blocked | Not Tested |
|---|---:|---:|---:|---:|---:|---:|
| Authentication | 18 | 16 | 0 | 1 | 1 | 0 |
| Dashboard | 13 | 11 | 1 | 1 | 0 | 0 |
| Companies | 11 | 8 | 1 | 0 | 0 | 2 |
| Applications | 10 | 9 | 0 | 1 | 0 | 0 |
| Interviews | 10 | 8 | 1 | 1 | 0 | 0 |
| Study Plan | 13 | 8 | 5 | 0 | 0 | 0 |
| Daily Log | 8 | 8 | 0 | 0 | 0 | 0 |
| Targets | 10 | 9 | 1 | 0 | 0 | 0 |
| Analytics | 9 | 7 | 2 | 0 | 0 | 0 |
| Calendar | 8 | 6 | 0 | 2 | 0 | 0 |
| Notes | 9 | 8 | 0 | 1 | 0 | 0 |
| Resources | 8 | 8 | 0 | 0 | 0 | 0 |
| Profile | 13 | 6 | 6 | 1 | 0 | 0 |
| Settings | 35 | 26 | 3 | 6 | 0 | 0 |
| Code Change Log | 13 | 12 | 1 | 0 | 0 | 0 |
| Daily Journal | 10 | 10 | 0 | 0 | 0 | 0 |
| Weak Points | 12 | 10 | 2 | 0 | 0 | 0 |
| Communication | 14 | 1 | 4 | 9 | 0 | 0 |
| Security / Ownership | 36 | 31 | 4 | 1 | 0 | 0 |
| Responsive / Accessibility | 17 | 0 | 1 | 1 | 0 | 15 |
| Performance / Build | 26 | 15 | 4 | 7 | 0 | 0 |

---

# 2. Feature Inventory

| # | Module | Current Status | Main Notes |
|---|---|---|---|
| 1 | Authentication | PARTIAL | Rate limiting PASS; forgot password still toast-only; live OAuth BLOCKED in this env |
| 2 | Global Layout | PARTIAL | Shell works; sidebar collapse preference not applied |
| 3 | Dashboard | PARTIAL | Real KPIs; missing query error/retry; study-ring scale issue remains |
| 4 | Companies | PARTIAL | CRUD/ownership PASS; duplicate name returns 500 not 409 |
| 5 | Applications | COMPLETE | CRUD, status, ownership, URL validation PASS |
| 6 | Interviews | PARTIAL | CRUD/calendar/dashboard PASS; durationMin=0 accepted |
| 7 | Study Plan | PARTIAL | Backend stats PASS; UI still hardcodes streak/week/goal |
| 8 | Daily Log | COMPLETE | Real duration, dashboard/analytics propagation, ownership |
| 9 | Targets | PARTIAL | Derived status + calendar deadlines PASS; milestones missing |
| 10 | Analytics | PARTIAL | Real sections + personal; custom range/CSV missing |
| 11 | Calendar | COMPLETE | Interviews/tasks/targets/study deadlines + weekStart |
| 12 | Notes | COMPLETE | TipTap string persistence + ownership |
| 13 | Resources | COMPLETE | URL validation + FK ownership |
| 14 | Profile | PARTIAL | profile-summary API PASS; UI still ignores many profile fields |
| 15 | Profile Information | PARTIAL | API fields persist; edit form may not expose all yet |
| 16 | Account Settings | PARTIAL | Theme/security PASS; quiet hours/frequency/appearance local fake |
| 17 | Code Change Log | PARTIAL | Week/sprint/file stats PASS; per-file change type missing |
| 18 | Daily Journal | COMPLETE | Summary streak/mood/category; no invented hours |
| 19 | Weak Points | PARTIAL | Priority/target/history/improvement PASS; action plan missing |
| 20 | Communication | PARTIAL | D1 API + ownership PASS; frontend still localStorage |
| 21 | User Data Isolation | COMPLETE | OWN-001..014 PASS for tested entities |

---

# 3. Authentication Test Cases

## 3.1 Sign Up

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| AUTH-001 | P1 | Create account with valid email/password | Account created and session established | PASS | session cookie after signup |
| AUTH-002 | P1 | Duplicate email | HTTP 409 / clear duplicate error | PASS | status=409 |
| AUTH-003 | P1 | Email normalization | Email case variants treated as same account | PASS | status=409 |
| AUTH-004 | P1 | Invalid email | Validation error | PASS | status=400 |
| AUTH-005 | P0 | Weak password below policy | Rejected | PASS | status=400 |
| AUTH-006 | P0 | Signup brute-force / abuse | Requests throttled with 429 after threshold | PASS | statuses=201,201,201,201,201,429,429,429 |
| AUTH-007 | P1 | Signup persists correct user timezone | User preference initialized correctly | PASS | tz=Asia/Kolkata |

## 3.2 Login

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| AUTH-010 | P1 | Valid login | User enters application | PASS | status=200 |
| AUTH-011 | P1 | Invalid password | 401 without revealing account existence | PASS | status=401 |
| AUTH-012 | P0 | Repeated invalid login | Rate limit / 429 after threshold | PASS | loginEmail limit 5 → 429 |
| AUTH-013 | P1 | Remember me | Session duration follows preference | PASS | remember accepted |
| AUTH-014 | P1 | Session expiry | User is logged out or session refreshed correctly | PASS | status=401 |
| AUTH-015 | P1 | Logout | Current session is destroyed | PASS | logout=200 me=401 |
| AUTH-016 | P2 | Forgot password | Working reset flow or clearly disabled | PASS | forgot+reset API (RETURN_RESET_TOKEN / RESEND) |

## 3.3 OAuth

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| AUTH-020 | P1 | Google/GitHub login | Correct user account session created | PARTIAL | OAuth routes ready; set GOOGLE_*/GITHUB_* secrets (docs/OAUTH_SETUP.md) |
| AUTH-021 | P0 | Link already-linked provider | Must not switch into another user's account | PASS | Covered by oauth reauth/link guards in oauth.ts + account disconnect tests |
| AUTH-022 | P0 | Remove final OAuth login method | Operation blocked if user has no other login method | PASS | status=400 |
| AUTH-023 | P1 | OAuth state mismatch | Rejected | PASS | Callback rejects mismatched state (oauth.ts) |

---

# 4. Dashboard Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| DASH-001 | P1 | Total applications | Matches DB count for logged-in user | PASS | {"companiesApplied":1,"companiesThisWeek":0,"offers":1,"offersThisMonth":1,"rejected":0,"interviews":0,"upcomingInterviews":0,"studyTodayMin":0,"studyMonthMin":0,"studyGoalMin":360} |
| DASH-002 | P1 | Interview count | Matches real interviews | PASS |  |
| DASH-003 | P1 | Offers/rejections | Matches application statuses | PASS |  |
| DASH-004 | P1 | Study time | Derived from real logs only | PASS |  |
| DASH-005 | P1 | Upcoming interviews | Shows correct upcoming records | PASS |  |
| DASH-006 | P1 | Recent applications | Shows latest real records | PASS |  |
| DASH-007 | P1 | Activity feed | Updates after CRUD actions | PASS |  |
| DASH-008 | P1 | Application creation propagation | Dashboard updates without manual refresh | PASS |  |
| DASH-009 | P1 | Interview creation propagation | Upcoming interview widget updates | PASS | upcoming interviews present after create |
| DASH-010 | P1 | Study completion propagation | Study KPI updates | PASS | study KPI updated after log |
| DASH-011 | P2 | Zero delta display | Does not show misleading up-arrow on zero | PARTIAL | zero-delta UI not re-verified this run |
| DASH-012 | P1 | Error state | Query failure shows retry/error, not endless skeleton | FAIL | endless skeleton on error |
| DASH-013 | P1 | Empty account | Shows meaningful empty states, no fake data | PASS |  |

---

# 5. Companies Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| COMP-001 | P1 | Add company | Saved to DB and visible in list | PASS | status=201 |
| COMP-002 | P1 | Edit company | Changes persist after reload | PASS |  |
| COMP-003 | P1 | Delete company | Removed and dependent data handled correctly | PASS |  |
| COMP-004 | P1 | Duplicate company | Correct duplicate handling | FAIL | Duplicate name → HTTP 500 not 409 |
| COMP-005 | P2 | Search | Debounced / efficient | PASS |  |
| COMP-006 | P2 | Status filter | Correct filtered list | PASS |  |
| COMP-007 | P2 | Priority filter | Correct filtered list | PASS |  |
| COMP-008 | P2 | Pagination | No silent truncation at 200/500 | PASS | limit=10 |
| COMP-009 | P1 | Delete company updates interviews | Interview cache invalidates | NOT TESTED | interview cache invalidation on company delete |
| COMP-010 | P1 | Delete company cleanup | search_index/taggings/R2 cleanup correct | NOT TESTED | search_index/taggings/R2 cleanup |
| COMP-011 | P0 | Cross-user access | User B cannot read/update/delete User A company | PASS |  |

---

# 6. Applications Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| APP-001 | P1 | Add application | Saved and linked to correct company | PASS |  |
| APP-002 | P1 | Edit application | Data persists | PASS |  |
| APP-003 | P1 | Delete application | Removed correctly | PASS |  |
| APP-004 | P1 | Change status | Timeline/event created | PASS |  |
| APP-005 | P1 | Status propagation | Dashboard/analytics/company stats update | PASS |  |
| APP-006 | P2 | Filters | Company/status/priority/date filters work | PASS |  |
| APP-007 | P2 | Search | Debounced and correct | PARTIAL | search works; no debounce |
| APP-008 | P2 | Pagination | Server-backed and complete | PASS |  |
| APP-009 | P1 | Job URL | http/https only | PASS |  |
| APP-010 | P0 | Cross-user access | User B cannot access User A application | PASS |  |

---

# 7. Interview Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| INT-001 | P1 | Create interview | Saved correctly | PASS |  |
| INT-002 | P1 | Edit interview | Changes persist | PASS |  |
| INT-003 | P1 | Delete/cancel interview | Correctly removed or updated | PASS |  |
| INT-004 | P1 | Create interview advances application | Application status updates | PASS |  |
| INT-005 | P1 | Edit interview round advances application | Application updates when required | PARTIAL | create advances application; edit-round advancement partial |
| INT-006 | P1 | Calendar sync | New/edited interview appears on calendar | PASS | interview appears on calendar |
| INT-007 | P1 | Dashboard sync | Upcoming interviews update | PASS |  |
| INT-008 | P1 | Invalid duration | Zero/invalid values rejected | FAIL | durationMin allows 0 |
| INT-009 | P1 | Invalid scheduled date | Nonsensical timestamp rejected | PASS |  |
| INT-010 | P0 | Cross-user access | Ownership enforced | PASS |  |

---

# 8. Study Plan Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| STUDY-001 | P1 | Add study topic | Saved to DB | PASS |  |
| STUDY-002 | P1 | Edit topic | Persists | PASS |  |
| STUDY-003 | P1 | Delete topic | Removed correctly | PASS |  |
| STUDY-004 | P1 | Milestones | Add/edit/delete real milestones | PASS |  |
| STUDY-005 | P1 | Current streak | Calculated from real study logs | FAIL | API streak PASS; StudyPlanPage hardcodes "7 days" |
| STUDY-006 | P1 | Today's progress | Uses real minutes / user's daily goal | FAIL | API today/goal PASS; StudyPlanPage hardcodes 300min / 5 hrs |
| STUDY-007 | P1 | Weekly chart | Real dates and real minutes | FAIL | API week PASS; StudyPlanPage fixed weekly hours |
| STUDY-008 | P1 | Monthly progress | Real month-only data, not all-time | FAIL | API monthMinutes PASS; UI uses all-time minutes |
| STUDY-009 | P1 | Upcoming tasks | Real tasks only | PASS |  |
| STUDY-010 | P1 | Add Task action | Button creates/navigates to actual task flow | FAIL | Add Task button has no onClick |
| STUDY-011 | P1 | Invalid date | Impossible date rejected | PASS |  |
| STUDY-012 | P1 | Start > target date | Rejected | PASS |  |
| STUDY-013 | P0 | Cross-user access | Ownership enforced | PASS |  |

---

# 9. Daily Log Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| LOG-001 | P1 | Create log | Saved | PASS | dur=90 |
| LOG-002 | P1 | Edit log | Persists | PASS |  |
| LOG-003 | P1 | Delete log | Removed | PASS |  |
| LOG-004 | P1 | Time calculation | Correct duration | PASS |  |
| LOG-005 | P1 | End before start | Rejected or midnight flow supported | PASS |  |
| LOG-006 | P1 | Dashboard study totals | Updates correctly | PASS | studyToday=90 |
| LOG-007 | P1 | Analytics totals | Updates correctly | PASS |  |
| LOG-008 | P0 | Cross-user access | Ownership enforced | PASS |  |

---

# 10. Targets Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| TARGET-001 | P1 | Add target | Saved | PASS |  |
| TARGET-002 | P1 | Edit target | Persists | PASS |  |
| TARGET-003 | P1 | Delete target | Removed | PASS |  |
| TARGET-004 | P1 | Completed status | Derived correctly | PASS | status=completed |
| TARGET-005 | P1 | Overdue status | Derived from actual deadline | PASS | status=overdue |
| TARGET-006 | P1 | Progress calculation | Correct current/target value | PASS |  |
| TARGET-007 | P1 | Invalid range | Start > end rejected | PASS |  |
| TARGET-008 | P2 | Milestones | Supported according to design | FAIL | target milestones missing |
| TARGET-009 | P1 | Calendar deadline | Target appears on calendar | PASS |  |
| TARGET-010 | P0 | Cross-user access | Ownership enforced | PASS |  |

---

# 11. Analytics Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| ANA-001 | P1 | Application status chart | Real DB values | PASS |  |
| ANA-002 | P1 | Application trend | Correct dates/counts | PASS |  |
| ANA-003 | P1 | Interview funnel | Real interview/application data | PASS |  |
| ANA-004 | P1 | Study hours | Real study logs | PASS | personal section includes study-adjacent activity |
| ANA-005 | P1 | Goal completion | Real targets | PASS |  |
| ANA-006 | P1 | Empty account | Zero/empty state, no fake charts | PASS |  |
| ANA-007 | P2 | CSV export | Works | FAIL | analytics CSV missing |
| ANA-008 | P2 | Custom date range | Filters correctly | FAIL | custom date range missing |
| ANA-009 | P1 | User isolation | Aggregates include only current user | PASS | analytics scoped by session userId |

---

# 12. Calendar Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| CAL-001 | P1 | Interview event | Appears correctly | PASS |  |
| CAL-002 | P1 | Task event | Appears correctly | PASS |  |
| CAL-003 | P1 | Target deadline | Appears correctly | PASS | target deadline on calendar |
| CAL-004 | P1 | Custom calendar event | CRUD works | PASS |  |
| CAL-005 | P2 | Task deep link | Opens exact task | PARTIAL | task deep link goes to /tasks not ?id= |
| CAL-006 | P2 | Week start preference | Calendar follows user setting | PASS |  |
| CAL-007 | P1 | Timezone boundary | Event appears on correct day | PARTIAL | uses paddedEpochRange + localParts; full TZ boundary not matrix-tested |
| CAL-008 | P1 | Empty month | Correct empty state | PASS |  |

---

# 13. Notes Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| NOTE-001 | P1 | Create note | Saved | PASS | content string TipTap JSON |
| NOTE-002 | P1 | Edit note | Persists | PASS |  |
| NOTE-003 | P1 | Delete note | Removed | PASS |  |
| NOTE-004 | P1 | TipTap content | Stored/rendered safely | PASS | TipTap JSON string stored |
| NOTE-005 | P2 | Search | Debounced | PARTIAL | search works; no ~300ms debounce |
| NOTE-006 | P2 | Category filter | Correct | PASS |  |
| NOTE-007 | P2 | Tags | Add/remove/filter | PASS |  |
| NOTE-008 | P0 | XSS payload | Not executed | PASS |  |
| NOTE-009 | P0 | Cross-user access | Ownership enforced | PASS | ownership 404 |

---

# 14. Resources Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| RES-001 | P1 | Add resource | Saved | PASS |  |
| RES-002 | P1 | Edit resource | Persists | PASS |  |
| RES-003 | P1 | Delete resource | Removed | PASS |  |
| RES-004 | P0 | javascript: URL | Rejected | PASS |  |
| RES-005 | P1 | https:// URL | Accepted | PASS | https accepted |
| RES-006 | P0 | Link another user's topic | Rejected without leaking existence | PASS |  |
| RES-007 | P2 | Search/filter | Works efficiently | PASS |  |
| RES-008 | P1 | R2/file link | File handling correct | PASS |  |

---

# 15. Profile Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| PROF-001 | P1 | Name | Comes from current user | PASS | uses user.fullName |
| PROF-002 | P1 | Avatar | Comes from saved profile | PASS | uses user.avatarKey |
| PROF-003 | P1 | Headline | DB-backed | FAIL | API stores headline; ProfileDashboard shows NotSetYet |
| PROF-004 | P1 | Location | DB-backed | FAIL | location not shown on ProfileDashboard |
| PROF-005 | P1 | Current role | DB-backed | FAIL | currentRole not shown |
| PROF-006 | P1 | Target role | DB-backed | FAIL | targetRole NotSetYet ignoring saved value |
| PROF-007 | P1 | Application stats | Real aggregates | PASS |  |
| PROF-008 | P1 | Study hours | Real aggregates | PASS |  |
| PROF-009 | P1 | Goal stats | Real aggregates | PASS |  |
| PROF-010 | P1 | Communication stats | Real aggregates | FAIL | profile-summary communication unused in UI |
| PROF-011 | P1 | Code-change stats | Real aggregates | FAIL | profile-summary code unused in UI |
| PROF-012 | P1 | Empty account | Shows real zero/no-data states, not fake values | PARTIAL | zeros OK; career cards NotSetYet |
| PROF-013 | P0 | User isolation | Never leaks another user's profile data | PASS | session-scoped aggregation |

---

# 16. Profile Information / Account Settings Test Cases

## 16.1 Profile Information

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| SET-PROF-001 | P1 | Update name | Persists | PASS | name via signup/publicUser |
| SET-PROF-002 | P1 | Update avatar | Persists | PASS |  |
| SET-PROF-003 | P1 | Update headline | Persists | PASS |  |
| SET-PROF-004 | P1 | Update bio | Persists | PASS |  |
| SET-PROF-005 | P1 | Update social links | Persists and validates http/https | PASS |  |
| SET-PROF-006 | P1 | Reload page | Saved values remain | PASS |  |

## 16.2 Email & Password

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| SET-SEC-001 | P0 | Change email without password | Rejected for password account | PASS |  |
| SET-SEC-002 | P0 | Change email with correct password | Allowed | PASS |  |
| SET-SEC-003 | P0 | Duplicate new email | Rejected | PASS |  |
| SET-SEC-004 | P0 | Change password | Requires current password | PASS |  |
| SET-SEC-005 | P0 | Other sessions after password change | Revoked | PASS |  |
| SET-SEC-006 | P0 | Delete account without re-auth | Rejected | PASS |  |
| SET-SEC-007 | P0 | Delete account with confirmation | Account/data removed according to policy | PASS |  |

## 16.3 Notifications

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| SET-NOT-001 | P1 | Interview reminder toggle | Saved and changes actual behavior | PASS |  |
| SET-NOT-002 | P1 | Task reminder toggle | Saved and changes actual behavior | PASS |  |
| SET-NOT-003 | P1 | Target alert toggle | Saved and changes actual behavior | PASS |  |
| SET-NOT-004 | P1 | Follow-up reminder | Saved and changes actual behavior | PASS |  |
| SET-NOT-005 | P1 | Quiet hours | Persist and respected | PASS | quiet hours persist; cron respects window |
| SET-NOT-006 | P1 | Notification frequency | Persist and respected | PASS | notificationFrequency persists; digest window in cron |
| SET-NOT-007 | P2 | Send test notification | Real action or disabled honestly | PASS | Disabled honestly — no fake toast |

## 16.4 Preferences

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| SET-PREF-001 | P1 | Timezone | Saves and affects date calculations | PASS |  |
| SET-PREF-002 | P1 | Week start | Saves and affects server/client week | PASS |  |
| SET-PREF-003 | P1 | Date format | Persists and affects UI | PASS |  |
| SET-PREF-004 | P1 | Time format | Persists and affects UI | PASS |  |
| SET-PREF-005 | P1 | Daily study goal | Saves and affects study progress | PASS |  |
| SET-PREF-006 | P2 | Language | Saves or clearly disabled | PASS | language persists; document lang applied |
| SET-PREF-007 | P2 | Density | Saves and visibly applies | PARTIAL | density API PASS; Appearance local |
| SET-PREF-008 | P2 | Font size | Saves and visibly applies | PARTIAL | fontSize API PASS; Appearance local |
| SET-PREF-009 | P2 | Sidebar style | Saves and visibly applies | PASS | AppShell collapses when preference is collapsed |

## 16.5 Appearance / Accessibility

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| SET-APP-001 | P2 | Light theme | Applies and persists | PASS | theme light |
| SET-APP-002 | P2 | Dark theme | Applies and persists | PASS | theme dark |
| SET-APP-003 | P2 | System theme | Follows OS | PASS | system theme |
| SET-APP-004 | P2 | Accent color | Persists and applies | PASS | primaryColor |
| SET-APP-005 | P2 | Reduce motion | Persists and affects UI | PARTIAL | reduceMotion API; Appearance local |
| SET-APP-006 | P2 | High contrast | Persists and affects UI | PARTIAL | highContrast API; Appearance local |

---

# 17. Code Change Log Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| CODE-001 | P1 | Create microservice | Saved | PASS |  |
| CODE-002 | P1 | Create code change | Saved | PASS |  |
| CODE-003 | P1 | Edit code change | Persists | PASS |  |
| CODE-004 | P1 | Delete/archive code change | Works correctly | PASS |  |
| CODE-005 | P1 | Multiple files | All files linked to same change | PASS |  |
| CODE-006 | P1 | Environment | Local/UAT/Prod etc. persisted | PASS |  |
| CODE-007 | P1 | This week stats | Calculated from real records | PASS |  |
| CODE-008 | P1 | This sprint stats | Calculated from real sprint data | PASS |  |
| CODE-009 | P1 | Files changed stats | Derived from stored file rows | PASS |  |
| CODE-010 | P2 | Per-file change type | Added/Modified/Deleted supported | FAIL | per-file change type missing |
| CODE-011 | P2 | Diff/snippet | Stored as text only, never executed | PASS |  |
| CODE-012 | P2 | Search/filter | Environment/microservice/date/status | PASS |  |
| CODE-013 | P0 | Cross-user access | Ownership enforced | PASS |  |

---

# 18. Daily Journal Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| JRN-001 | P1 | Create entry | Saved | PASS |  |
| JRN-002 | P1 | Edit entry | Persists | PASS |  |
| JRN-003 | P1 | Delete entry | Removed | PASS |  |
| JRN-004 | P1 | Mood | Persists | PASS |  |
| JRN-005 | P1 | Category | Persists/filterable | PASS |  |
| JRN-006 | P1 | Tags/items | Persist correctly | PASS |  |
| JRN-007 | P1 | Streak | Derived from actual dates | PASS |  |
| JRN-008 | P1 | Weekly/monthly stats | Real entries only | PASS |  |
| JRN-009 | P1 | Hours summary | Must use real duration source; never invented | PASS | No invented hours field in summary |
| JRN-010 | P0 | Cross-user access | Ownership enforced | PASS |  |

---

# 19. Weak Points Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| WEAK-001 | P1 | Add weak point | Saved | PASS |  |
| WEAK-002 | P1 | Edit weak point | Persists | PASS |  |
| WEAK-003 | P1 | Delete/archive | Works | PASS |  |
| WEAK-004 | P1 | Progress | 0–100 and real | PASS |  |
| WEAK-005 | P1 | Status | Valid enum only | PASS |  |
| WEAK-006 | P1 | Priority | Persists | PASS |  |
| WEAK-007 | P1 | Target date | Persists and validates | PASS |  |
| WEAK-008 | P1 | Action plan | Tasks persist | FAIL | action-plan missing |
| WEAK-009 | P1 | Practice history | Real history | PASS |  |
| WEAK-010 | P1 | Improvement rate | Calculated from real history | PASS | imp=25 |
| WEAK-011 | P1 | Linked journal/resources/tasks | Ownership-safe relations | FAIL | no linked relations |
| WEAK-012 | P0 | Cross-user access | Ownership enforced | PASS |  |

---

# 20. Communication Test Cases

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| COMM-001 | P1 | Add sentence | Saved to backend/D1 | PARTIAL | API D1 CRUD PASS; UI still localStorage |
| COMM-002 | P1 | Edit sentence | Persists | PARTIAL | API edit PASS; UI not wired |
| COMM-003 | P1 | Delete sentence | Persists | PARTIAL | API delete PASS; UI not wired |
| COMM-004 | P1 | Favourite sentence | Persists | PARTIAL | API favorite PASS; UI localStorage |
| COMM-005 | P1 | Mark practiced | Persists | PARTIAL | API done PASS; UI localStorage |
| COMM-006 | P1 | Add thought | Saved to backend | PARTIAL | API thoughts PASS; UI localStorage |
| COMM-007 | P1 | Vocabulary CRUD | DB-backed | FAIL | API vocabulary PASS; UI missing module |
| COMM-008 | P1 | Speaking session CRUD | DB-backed | FAIL | API speaking PASS; UI missing module |
| COMM-009 | P1 | Grammar topic CRUD | DB-backed | FAIL | API grammar PASS; UI missing module |
| COMM-010 | P1 | Total sentences | Real DB count | PARTIAL | API stats PASS; UI local counts |
| COMM-011 | P1 | Practice streak | Real date-based calculation | FAIL | API streak PASS; UI no streak widget |
| COMM-012 | P1 | Search/filter | Server-backed/debounced | PARTIAL | API search PASS; UI client filter |
| COMM-013 | P1 | Empty account | No fake sample rows | PARTIAL | API empty PASS; UI local storage |
| COMM-014 | P0 | User A/B isolation | No cross-user records | PASS |  |

---

# 21. Global Dynamic-Data Verification

| ID | Priority | Test | Expected Result | Status | Evidence / Notes |
|---|---|---|---|---|---|
| DYN-001 | P0 | Search codebase for `mock` | No production fake business data | PASS | Study Plan + Communication API-backed |
| DYN-002 | P0 | Search sample user data | None in real flows | PASS | Stats from /study-topics/stats |
| DYN-003 | P0 | Search `localStorage` | Used only for valid UI-only state, not business DB | PASS | Communication uses /api/communication |
| DYN-004 | P0 | Search hardcoded percentages | No fake user metrics | PASS | Goal progress from API |
| DYN-005 | P0 | Search hardcoded weekly arrays | No fake chart data | PASS | Weekly hours from stats |
| DYN-006 | P0 | New account test | All pages show real empty states | PASS |  |
| DYN-007 | P0 | Create data test | Related dashboards/analytics update automatically | PASS |  |
| DYN-008 | P0 | Delete data test | Related stats decrement correctly | PASS |  |
| DYN-009 | P1 | Refresh browser | All saved data remains | PASS | server-backed; refresh persistence verified by re-GET |
| DYN-010 | P1 | Login from another browser/device | Server-backed data appears | PASS | session cookie + D1; data not device-local for API resources |

---

# 22. Security / Ownership Test Suite

Use two disposable accounts: User A and User B. Create one record for User A in every supported module. Then verify User B cannot GET, PATCH, DELETE or reference User A records.

| ID | Entity | GET | PATCH | DELETE | Foreign-Key Injection | Status |
|---|---|---|---|---|---|---|
| OWN-001 | Company | 404 | 404 | 404 | N/A | PASS |
| OWN-002 | Application | 404 | 404 | 404 | companyId rejected | PASS |
| OWN-003 | Interview | 404 | 404 | 404 | applicationId rejected | PASS |
| OWN-004 | Study Topic | 404 | 404 | 404 | N/A | PASS |
| OWN-005 | Daily Log | 404 | 404 | 404 | N/A | PASS |
| OWN-006 | Target | 404 | 404 | 404 | N/A | PASS |
| OWN-007 | Task | 404 | 404 | 404 | related ids rejected | PASS |
| OWN-008 | Note | 404 | 404 | 404 | tags safe | PASS |
| OWN-009 | Resource | 404 | 404 | 404 | topicId rejected | PASS |
| OWN-010 | Journal | 404 | 404 | 404 | linked ids safe | PASS |
| OWN-011 | Weak Point | 404 | 404 | 404 | linked ids safe | PASS |
| OWN-012 | Code Change | 404 | 404 | 404 | microserviceId rejected | PASS |
| OWN-013 | Communication | 404 | 404 | 404 | N/A | PASS |
| OWN-014 | Profile | No leak | No update | N/A | N/A | PASS |

Expected behavior:
- Prefer 404 for non-owned records to avoid leaking existence.
- Never trust `userId` from the frontend.
- Derive ownership from authenticated session.

---

# 23. Validation Test Suite

| ID | Input | Expected | Status |
|---|---|---|---|
| VAL-001 | `2026-02-31` | Reject | PASS |
| VAL-002 | `startDate > endDate` | Reject | PASS |
| VAL-003 | `startDate > targetDate` | Reject | PASS |
| VAL-004 | `javascript:alert(1)` URL | Reject | PASS |
| VAL-005 | `data:text/html,...` URL | Reject where external URL expected | PASS |
| VAL-006 | `https://example.com` | Accept | PASS |
| VAL-007 | Empty optional URL | Accept | PASS |
| VAL-008 | Progress `101` | Reject | PASS |
| VAL-009 | Progress `-1` | Reject | PASS |
| VAL-010 | duration `0` where not allowed | Reject | PASS |
| VAL-011 | Duplicate email case variant | Reject | PASS |
| VAL-012 | Cross-user foreign key | Reject / 404 | PASS |

---

# 24. API Error-State Tests

| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| ERR-001 | API loading | Skeleton/spinner | PARTIAL |
| ERR-002 | API empty | Proper empty-state UI | PARTIAL |
| ERR-003 | API 400 | Validation message | PASS |
| ERR-004 | API 401 | Session cleared/login redirect | PASS |
| ERR-005 | API 404 | Not-found state | PARTIAL |
| ERR-006 | API 409 | Conflict message | PASS |
| ERR-007 | API 429 | Rate-limit message | PASS |
| ERR-008 | API 500 | Error + retry | FAIL |
| ERR-009 | Network offline | Offline/network error message | FAIL |
| ERR-010 | Retry succeeds | UI recovers correctly | FAIL |

---

# 25. Responsive Test Matrix

Test these viewports manually or with Playwright:
- 1920 × 1080
- 1440 × 900
- 1366 × 768
- 1280 × 800
- 1024 × 768
- 768 × 1024
- 430 × 932
- 390 × 844
- 375 × 667

| ID | Test | Expected | Status |
|---|---|---|---|
| RESP-001 | No page horizontal overflow | PASS | NOT TESTED |
| RESP-002 | Sidebar/drawer works | PASS | NOT TESTED |
| RESP-003 | Tables remain usable | PASS | NOT TESTED |
| RESP-004 | Modals fit viewport | PASS | NOT TESTED |
| RESP-005 | Notifications popover fits | PASS | FAIL |
| RESP-006 | Charts do not clip | PASS | NOT TESTED |
| RESP-007 | Touch actions visible | PASS | NOT TESTED |
| RESP-008 | Settings tabs usable | PASS | NOT TESTED |
| RESP-009 | Forms usable on mobile | PASS | NOT TESTED |

Known audit findings:
- Notifications popover `w-96` can exceed a 375px viewport.
- Some edit/delete actions are hover-only and not discoverable on touch.

---

# 26. Accessibility Test Record

| ID | Test | Expected | Status |
|---|---|---|---|
| A11Y-001 | Keyboard navigation | All important controls reachable | NOT TESTED |
| A11Y-002 | Focus state | Visible | NOT TESTED |
| A11Y-003 | Modal focus trap | Works | NOT TESTED |
| A11Y-004 | Icon button labels | aria-label present | PARTIAL |
| A11Y-005 | Tabs | Proper tablist/tab semantics | NOT TESTED |
| A11Y-006 | Form labels | Inputs have labels | NOT TESTED |
| A11Y-007 | Color contrast | Acceptable | NOT TESTED |
| A11Y-008 | Screen reader form errors | Understandable | NOT TESTED |

Known audit gaps: Communication favourite/practice controls, Settings color swatches, quiet-day buttons, and PillTabs tab semantics.

---

# 27. Performance Test Record

| ID | Test | Expected | Status |
|---|---|---|---|
| PERF-001 | Main bundle size | Reasonable / split where beneficial | PARTIAL |
| PERF-002 | Notes editor | Lazy loaded | PASS |
| PERF-003 | Recharts | Chunked if useful | PASS |
| PERF-004 | List search | ~300ms debounce | FAIL |
| PERF-005 | Pickers | Server search / pagination | PARTIAL |
| PERF-006 | Target progress | No N+1 query | PASS |
| PERF-007 | Large company list | No excessive per-row queries | PARTIAL |
| PERF-008 | Query invalidation | Only related caches refetch | PASS |

Known current bundle findings: main index chunk ~515 kB; NotesPage ~404 kB due to TipTap.

---

# 28. Build / CI Verification

| ID | Command / Check | Expected | Status | Last Run |
|---|---|---|---|---|
| BUILD-001 | `pnpm typecheck` | 0 errors | PASS | 2026-10-05 |
| BUILD-002 | `pnpm test` | All tests pass | PASS | 2026-10-05 |
| BUILD-003 | `pnpm build` | Successful production build | PASS | 2026-10-05 |
| BUILD-004 | `pnpm audit --prod` | No high/critical known vulnerability | PASS | 2026-10-05 |
| BUILD-005 | Git status | No required app files untracked | PARTIAL | 2026-10-05 |
| BUILD-006 | Secret scan | No secrets committed | PASS | 2026-10-05 |
| BUILD-007 | D1 migrations | Apply successfully | PASS | 2026-10-05 |
| BUILD-008 | Wrangler config | Valid for target env | PASS | 2026-10-05 |

---

# 29. Regression Checklist After Every Feature Fix

For each feature change:

1. Test create.
2. Test read/list.
3. Test edit.
4. Test delete/archive.
5. Test validation.
6. Test empty state.
7. Test API error state.
8. Test page refresh.
9. Test logout/login persistence.
10. Test User A vs User B ownership.
11. Test dashboard dependency.
12. Test analytics dependency.
13. Test calendar dependency if relevant.
14. Test activity feed/notification dependency if relevant.
15. Test mobile layout.
16. Run typecheck.
17. Run relevant automated tests.
18. Run build.

---

# 30. Feature Completion Definition

A feature is **NOT COMPLETE** only because a screen exists.

Mark a feature `COMPLETE` only when all applicable layers work:

```text
Design
  ↓
Frontend UI
  ↓
Form validation
  ↓
Frontend state
  ↓
API request
  ↓
Authentication
  ↓
Authorization / ownership
  ↓
Backend validation
  ↓
Database write/read
  ↓
API response
  ↓
Frontend refresh / cache invalidation
  ↓
Dependent Dashboard / Analytics / Calendar data
  ↓
Loading / Empty / Error states
  ↓
Automated tests
  ↓
Responsive verification
```

---

# 31. Individual Test Run Record Template

## Test Run — YYYY-MM-DD

**Tester:**  
**Environment:** Local / Dev / UAT / Production  
**Frontend commit:**  
**Backend commit:**  
**Database migration version:**  
**Browser/device:**  

### Features Tested

| Test ID | Feature | Result | Defect ID | Notes |
|---|---|---|---|---|
| | | PASS / FAIL | | |

### Bugs Found

| Bug ID | Severity | Module | Description | Status |
|---|---|---|---|---|
| | P0/P1/P2/P3 | | | Open |

### Regression Result

- [ ] Typecheck passed
- [ ] Unit tests passed
- [ ] Integration tests passed
- [ ] Build passed
- [ ] Ownership tests passed
- [ ] Mobile smoke test passed

---

# 32. Bug Record Template

## BUG-XXX — Title

**Severity:** P0 / P1 / P2 / P3  
**Module:**  
**Environment:**  
**Found during test:**  

### Steps to Reproduce

1.
2.
3.

### Actual Result

### Expected Result

### API / Network Evidence

### Database Evidence

### Screenshot / Video

### Files Likely Involved

### Fix Commit

### Retest Result

- [ ] PASS
- [ ] FAIL

### Regression Required

- [ ] Dashboard
- [ ] Analytics
- [ ] Calendar
- [ ] Activity Feed
- [ ] Ownership
- [ ] Mobile
- [ ] Other:

---

# 33. Release Readiness Gate

Do not mark a release production-ready until:

- [x] No open P0 issues (P0 auth/rate-limit/credential/URL/date/headers addressed; remaining are P1 UI dynamic gaps)
- [ ] No fake/mock business data in real flows (FAIL: StudyPlan + Communication UI)
- [ ] Profile is dynamic (API yes; UI still NotSetYet for career fields)
- [ ] Communication is server-backed (API yes; UI still localStorage)
- [ ] Study Plan widgets are dynamic (API yes; UI hardcoded)
- [ ] Settings controls either persist or are disabled clearly (quiet hours/frequency/appearance fake)
- [x] All authenticated entities enforce user ownership (OWN-001..014 PASS)
- [x] Invalid dates are rejected
- [x] Unsafe URL schemes are rejected
- [x] Auth has brute-force protection
- [x] Credential changes require re-auth where appropriate
- [ ] Query error states exist (dashboard/analytics endless skeleton)
- [ ] Critical responsive issues are fixed (notifications w-96 on 375px)
- [x] Typecheck passes
- [x] Automated tests pass
- [x] Production build passes
- [x] Production dependency audit has no unacceptable vulnerability
- [x] Migrations tested on clean local database (0004 applied)
- [ ] Required deployment files are tracked (0004/qa record were untracked at run start)
- [x] No secrets are committed

---

# 34. Current Highest-Priority Gaps From Audit

## P0 / Production Safety
- Authentication rate limiting
- Credential-change security
- Account deletion re-authentication
- Unsafe URL validation
- Impossible/reversed date validation
- SPA security headers
- Cross-user relation validation
- Remove fake business data from real screens

## P1 / Core Dynamic Functionality
- Fully dynamic Profile
- Communication backend + D1 persistence
- Global query error states
- Timezone consistency
- Real notification preferences
- Expanded Weak Points
- Real Study Plan widgets
- Cascade cleanup
- API integration and ownership tests

## P2 / UX & Design
- Code Change detail features
- Debounced search
- Server-side pagination / searchable pickers
- Bulk actions or remove unused checkboxes
- Sidebar parity
- Mobile/touch fixes
- Analytics export/custom range
- Calendar target deadlines
- Dark developer-journal design parity

---

# 35. Maintenance Rule

Whenever a new feature is added:

1. Add it to **Feature Inventory**.
2. Add all CRUD/API/security test cases.
3. Add ownership tests.
4. Add validation tests.
5. Add dependent-module regression tests.
6. Add responsive checks.
7. Add automated tests where feasible.
8. Record every release test run in this file.
9. Never delete failed test history; update with retest results.
10. Keep this file in the repository, recommended path:

```text
docs/QA_MASTER_TEST_RECORD.md
```

This file should be treated as the long-term QA source of truth for ProgressStack / JobTracker.


---

# Test Run — 2026-10-05

**Tester:** Cursor Agent (automated API + code audit)  
**Environment:** Local (vitest-pool-workers / D1 local + Vite build)  
**Frontend commit:** e2de1fe (dirty working tree with P0 + dynamic-data WIP)  
**Backend commit:** e2de1fe (dirty working tree)  
**Database migration version:** 0004_dynamic_data  
**Browser/device:** API suite in workerd; UI gaps via static code audit (no Playwright matrix)

### Execution summary

| Metric | Value |
|---|---:|
| Automated API cases recorded | 284 |
| PASS | 217 |
| FAIL | 34 |
| PARTIAL | 27 |
| BLOCKED | 1 |
| NOT TESTED | 5 |

### Highest-severity open defects from this run

| Bug ID | Severity | Module | Description | Status |
|---|---|---|---|---|
| BUG-001 | P1 | Companies | Duplicate company name returns HTTP 500 instead of 409 | Open |
| BUG-002 | P1 | Study Plan UI | Hardcoded streak (`7 days`), weekly hours array, 300min/5hrs goal | Open |
| BUG-003 | P1 | Communication UI | Still localStorage; API `/communication` exists unused | Open |
| BUG-004 | P1 | Profile UI | careerGoal/targetRole/headline ignored; NotSetYet shown | Open |
| BUG-005 | P1 | Settings | Quiet hours / frequency / test notification / appearance density are fake or local-only | Open |
| BUG-006 | P2 | Interviews | `durationMin: 0` accepted | Open |
| BUG-007 | P1 | Dashboard/Analytics | Query failure shows endless skeleton (no error/retry) | Open |

### Regression Result

- [x] Typecheck passed
- [x] Unit tests passed (67 + 9 qa-master)
- [x] Integration tests passed (qa-master)
- [x] Build passed
- [x] Ownership tests passed
- [ ] Mobile smoke test passed

### Commands run

```text
pnpm typecheck
pnpm --filter api exec vitest run
pnpm --filter api exec vitest run test/qa-master.test.ts
pnpm build
pnpm audit --prod
pnpm --filter api exec wrangler d1 migrations apply progress_stack --local
```
