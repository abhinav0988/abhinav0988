# Reports backend QA

Verification: 22–23 October 2026 (Asia/Riyadh). Existing ProgressStack architecture; local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations.

PASS — full local Workers/D1 regression: 28 files, 304 tests. Focused Reports cases: 10 tests including the 10,000-record arithmetic/load case. Test migrations run only in disposable test D1; the persistent application's schema was not migrated.

`GET /self-care/reports?from=YYYY-MM-DD&to=YYYY-MM-DD` is authenticated and validates real ordered dates, inclusive spans up to 366 days, account ownership and explicit source-volume bounds. A request exceeding 50,000 queried source rows receives an error rather than partial totals. The response includes version, timezone, selected dates, comparison dates, typed sections/metrics/series, habit schedule results, canonical duration breakdown, current topic status and source-qualified export rows.

Covered with actual D1: authentication, invalid/leap/impossible dates, empty results, ownership isolation, canonical Study totals, source edit/delete recalculation, missing measurements, selected-range min/max/mean, unlogged custom-weekday habit misses, appointment timezone projection and selected-range CSV data. Shared tests cover source-ID deduplication, annotation exclusion, 10,000 records, CSV formula protection, account-local due medicine/appointments and water-goal achievement.

Existing `/self-care/summary`, `/insights`, specialist services and tables remain available. The dedicated Reports route does not create records or schedule projections. It uses D1 bindings and existing canonical rows, not a new analytics database. Comparison percentages are emitted only for nonzero supported baselines and are labelled as changes in recorded values, not medical improvement.

Evidence: `apps/api/test/reports-parity.test.ts`, `current-backend-regression.log`, `backend-current-report.json` and current-run manifest. The load check demonstrates correctness and bounded execution for a synthetic dataset; it is not a production-scale benchmark or SLA.
