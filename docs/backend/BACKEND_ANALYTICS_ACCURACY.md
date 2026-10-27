# Backend Analytics Accuracy

Generated: `2026-10-27T11:09:16Z`

| Metric | Method | Result |
|---|---|---|
| Dashboard companies/offers/interviews | Create known rows; compare KPIs | PASS (qa-master + BE-ANA-01) |
| Study today/month minutes | Daily log durations | PASS |
| Study practice score | Independent `gradeStudy` vs D1 | PASS (50% for 1/2) |
| Communication stats | Empty + populated | PASS |
| Salary % increase / offer first-year | Shared pure functions + API | PASS (salary.test) |
| Medicine adherence by dose | Shared `medicineAdherence` | PASS |
| Water totals vs goal | Summary daily total | PASS (250 ml) |
| Sleep duration cross-midnight/DST | sleep-parity + care-workflows | PASS |
| Gym calories | Only when recorded (no invent) | PASS (care-design) |
| Food calories | User-provided meal labels only | PASS |
| Habit streaks | habits-parity | PASS |
| Analytics CSV export | Non-empty header | PASS (qa-master) |

No calculation discrepancies requiring code changes were found in this audit.
