# Backend Storage (R2) QA

Generated: `2026-10-27T11:09:16Z`

| Check | Result | Evidence |
|---|---|---|
| Upload `/api/uploads` | PASS | BE-STOR-01 |
| Download ownership | PASS | BE-STOR-02 |
| Document attach to application | PASS | BE-STOR-03 |
| Document delete removes R2 object | PASS | BE-STOR-04 (GET 404 after delete) |
| MIME allow-list + size limits | PASS | files.ts + gym/health parity rejects |
| Health/skincare/reading image keys | PASS | respective parity suites |
| Orphan generic uploads | ACCEPTED RISK | `/uploads` has no DB row; keys are user-prefixed; unused objects may remain until lifecycle policy |
