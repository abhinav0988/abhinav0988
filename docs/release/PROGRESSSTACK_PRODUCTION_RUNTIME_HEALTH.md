# ProgressStack — Production Runtime Health

Generated: `2026-10-27T11:15:05Z`

## Worker
| Check | Result |
|---|---|
| Deployed version | `6566a396-7ade-4313-bcd4-3f3cae639e93` |
| GET `/api/health` | **200** `{"ok":true}` |
| Secure headers present | YES (HSTS, COOP, CORP, nosniff, DENY framing, referrer-policy no-referrer, XSS protection 0) |
| Unauthenticated protected APIs | **401** with `{"error":"Not authenticated"}` |
| Study Practice route registered | YES (401 without session) |
| Authenticated production reads | **NOT TESTED** (no approved QA session) |
| Synthetic production writes | **NOT EXECUTED** |

## Auth / OAuth
| Check | Result |
|---|---|
| Local signup/login/logout/ownership | PASS (314-suite) |
| Production capabilities | `google:false`, `github:false` |
| Production oauth providers | both false |
| Secrets | `APP_URL` only — no `GOOGLE_*` / `GITHUB_*` |
| Live OAuth | **PARTIAL / BLOCKED** on credentials |

## R2
| Check | Result |
|---|---|
| Binding `FILES` → `progressstack-files` | CONFIG VERIFIED |
| Isolated upload/download/delete tests | PASS (local) |
| Production object ops | **NOT EXECUTED** |

## Cron
| Check | Result |
|---|---|
| Trigger `*/5 * * * *` | CONFIG VERIFIED |
| Local `runScheduled` idempotency | PASS |
| Manual production cron invoke | **NOT EXECUTED** |
| Real notifications | **NOT SENT** |

## Monitoring / performance
| Check | Result |
|---|---|
| `observability.enabled` in wrangler | true |
| Cloudflare analytics / 5xx / latency baselines | **NOT VERIFIED** (no dashboard/metrics export pulled this session) |
| Invented performance numbers | none |

## Security spot checks
| Check | Result |
|---|---|
| Auth middleware on API | PASS (401) |
| Cross-user isolation | PASS locally |
| Safe JSON errors | PASS |
| OPTIONS cross-origin probe | 401 (auth before CORS preflight success) — document for SPA same-origin/assets hosting |

## Defects this pass
None confirmed. No local code fixes required.
