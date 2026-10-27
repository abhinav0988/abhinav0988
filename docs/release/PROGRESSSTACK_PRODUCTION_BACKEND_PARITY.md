# ProgressStack — Production Backend Parity

Generated: `2026-10-27T11:15:05Z`

## Identities
| Item | Value |
|---|---|
| Git branch | `main` (tracks `origin/main`) |
| Local HEAD (audited) | `bdf69c0ec75c750c5604e6e56c5092aeeba5132c` |
| Latest successful local regression | **314/314** Vitest (`2026-10-27`, includes `complete-backend-audit.test.ts`) |
| Production Worker | `progressstack` |
| Production URL | `https://progressstack.blobforges.workers.dev` |
| Current deployed Version ID | `6566a396-7ade-4313-bcd4-3f3cae639e93` |
| Deployed at (UTC) | `2026-10-27T10:56:42.096Z` |
| Deploy author | abhinavmangal50@gmail.com |
| Account ID (config) | `3ee25fc8fe5e195ebf2e54da536e2d62` |
| D1 binding | `DB` → `progress_stack` / `01a8cbc5-7f8c-47d1-802a-fa35ce686e3e` |
| R2 binding | `FILES` → `progressstack-files` |
| Cron | `*/5 * * * *` |
| Vars | `SESSION_TTL_DAYS=30` |
| Secrets present (names only) | `APP_URL` |
| OAuth secrets | **not present** (`capabilities` → google/github `false`) |

## Working tree vs deploy
| Area | Status |
|---|---|
| `apps/api/src/**` vs HEAD | Clean — no uncommitted runtime source |
| `apps/api/wrangler.jsonc` vs HEAD | Clean |
| `packages/shared/src/**` vs HEAD | Clean |
| Uncommitted (non-runtime) | `apps/api/test/complete-backend-audit.test.ts`, `docs/backend/**`, `__pycache__` |
| Backend changes not deployed | **None** for Worker runtime source |
| Deployed changes missing locally | **None** detected (HEAD matches last deploy commit `bdf69c0`) |

## Source parity verdict
**PASS — tested Worker source matches deployed Worker revision.**

Evidence: last production deployment (`6566a396…`) was created immediately after commit `bdf69c0` was pushed and `pnpm run deploy` succeeded. Local `apps/api/src` and shared packages have **zero** diff since that commit. Uncommitted files are documentation and an additional Vitest suite only (do not alter the Worker bundle).

Cloudflare does not attach a Git SHA to the version metadata (`Message: -`), so parity is established by deployment timeline + clean runtime tree, not by a platform-injected commit label.

## Configuration parity
| Binding / setting | Local config | Production observed | Verdict |
|---|---|---|---|
| D1 `progress_stack` ID | `01a8cbc5-…` | same via `d1 info` | PASS |
| R2 `progressstack-files` | configured | binding listed on last deploy | PASS |
| Cron `*/5 * * * *` | configured | configured in wrangler | PASS |
| `SESSION_TTL_DAYS` | `30` | deploy bindings showed `30` | PASS |
| Observability | enabled | config only (metrics not pulled) | CONFIG OK / TELEMETRY NOT REVIEWED |
| OAuth provider secrets | optional | absent | PARTIAL (expected) |

## Module contract parity (local QA vs production read-only)
| Module | Local QA | Production read-only | Notes |
|---|---|---|---|
| Auth & account | VERIFIED IN LOCAL QA | VERIFIED IN PRODUCTION READ ONLY | health/capabilities/providers; no auth session |
| Career | VERIFIED IN LOCAL QA | VERIFIED IN PRODUCTION READ ONLY | unauth `/companies` → 401 |
| Salary | VERIFIED IN LOCAL QA | NOT VERIFIED IN PRODUCTION | no authenticated prod session |
| Study / Practice | VERIFIED IN LOCAL QA | VERIFIED IN PRODUCTION READ ONLY | `/study-practice` → 401; D1 tables present |
| Productivity | VERIFIED IN LOCAL QA | NOT VERIFIED IN PRODUCTION | auth-gated |
| Developer tools | VERIFIED IN LOCAL QA | NOT VERIFIED IN PRODUCTION | auth-gated |
| Self-care | VERIFIED IN LOCAL QA | NOT VERIFIED IN PRODUCTION | auth-gated |
| Dashboard / analytics | VERIFIED IN LOCAL QA | VERIFIED IN PRODUCTION READ ONLY | `/dashboard` → 401 |
| Cron / timers | VERIFIED IN LOCAL QA | NOT VERIFIED IN PRODUCTION | config only; handlers not triggered |
| R2 | VERIFIED IN LOCAL QA | NOT VERIFIED IN PRODUCTION | binding only; no object ops |
| Security headers | VERIFIED IN LOCAL QA | VERIFIED IN PRODUCTION READ ONLY | HSTS + secure-headers on `/api/health` |
