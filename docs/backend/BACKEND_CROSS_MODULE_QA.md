# Backend Cross-Module QA

Generated: `2026-10-27T11:09:16Z`

| Workflow | Result | Evidence |
|---|---|---|
| Company → Application → Interview → Dashboard KPI | PASS | complete-backend-audit + qa-master |
| Application status → timeline events | PASS | BE-CAREER-02b |
| Application → Salary offer ownership | PASS | BE-CAREER-04 / BE-SEC-04 |
| Study topic → Practice → Score → Weak point on miss | PASS | study-parity |
| Study timer → daily log once | PASS | study-parity |
| Task → schedule conflict / recovery | PASS | release-final + schedule.test |
| Medicine → dose → inventory → reminder | PASS | medicine-parity |
| Water goal → intake → summary totals | PASS | BE-CARE-01/02 |
| Food meal items (label calories only) | PASS | care-workflows + BE-CARE-04 |
| Habit → streak/reports | PASS | habits-parity + reports-parity |
| Interview cron → notification dedupe | PASS | BE-CRON-01 |
| Career learning loop (goal→task→assessment→weak point) | PASS | qa-modules |

No cross-module double-counting defects found in this pass (study minutes from daily_logs; practice scores independent).
