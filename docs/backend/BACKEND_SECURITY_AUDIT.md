# Backend Security Audit

Generated: `2026-10-27T11:09:16Z`

| Control | Result | Evidence |
|---|---|---|
| Unauthenticated protected GETs → 401 | PASS | BE-SEC-02 (14 surfaces) |
| Cross-user resource access → 404 | PASS | BE-SEC-01/03/04/05/06 + ownership.test |
| Session logout invalidation | PASS | BE-AUTH-04 |
| Rate limits signup/login | PASS | qa-master AUTH-006/012 |
| File key prefix ownership | PASS | BE-STOR-02; resources reject foreign r2Key |
| SVG Content-Security-Policy sandbox | PASS | files.ts headers |
| Sensitive salary figures not in activity/search | PASS | qa-modules |
| OAuth last-login protection | PASS | account.test |
| Account deletion password / fresh OAuth session | PASS | account.test |
| Error bodies safe (no stack in JSON) | PASS | onError returns generic 500 |
| Live OAuth provider secrets in CI | PARTIAL | AUTH-020 — routes ready; secrets optional |

No authentication bypass or IDOR defects reproduced.
