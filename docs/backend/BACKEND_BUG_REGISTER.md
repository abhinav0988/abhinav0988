# Backend Bug Register

Generated: `2026-10-27T11:09:16Z`

## Summary
- Unique backend defects discovered this audit: **0**
- Bugs fixed and retested: **0** (no reproducible product defects)
- Unresolved backend issues: **0 blocking**

## Observations (non-defects)
| ID | Severity | Notes |
|---|---|---|
| BE-OBS-001 | Info | Live OAuth login remains PARTIAL until provider secrets are configured (`AUTH-020`). Routes and safety guards are implemented. |
| BE-OBS-002 | Info | Generic `/api/uploads` objects are not DB-tracked; ownership is enforced by key prefix. Consider R2 lifecycle rules for abandoned keys. |
| BE-OBS-003 | Info | Vitest pool may emit isolated-storage warnings involving R2 sqlite-shm during teardown; tests still pass (known pool quirk). |

## Harness notes
Initial complete-audit failures were incorrect client payloads (invalid application status `interview`, daily-log field names, salary offer field names, target category, summary missing `from`/`to`). Product behavior matched schemas; harness corrected and retested **PASS**.
