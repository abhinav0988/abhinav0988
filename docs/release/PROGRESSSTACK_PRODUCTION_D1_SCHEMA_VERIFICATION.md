# ProgressStack — Production D1 Schema Verification

Generated: `2026-10-27T11:15:05Z`  
Mode: **READ ONLY** (no migrate/export/restore/mutate)

## Identity
| Field | Verified value |
|---|---|
| Database name | `progress_stack` |
| Database ID | `01a8cbc5-7f8c-47d1-802a-fa35ce686e3e` |
| Worker binding | `DB` |
| Account (config) | `3ee25fc8fe5e195ebf2e54da536e2d62` |
| Region | APAC |
| `num_tables` | 61 |
| Size | ~1.95 MB |

## Migrations
| Check | Result |
|---|---|
| `wrangler d1 migrations list … --remote` | **No migrations to apply** |
| Re-apply 0020 | **NOT EXECUTED** (already applied) |

## Study Practice objects (sqlite_master, no row data)
| Name | Type | Matches `0020_study_practice.sql` |
|---|---|---|
| `study_tests` | table | YES (PK, user FK CASCADE, topic FK SET NULL, json_valid questions) |
| `study_test_attempts` | table | YES (version, draft/submitted, score 0–100, FKs) |
| `study_timer_controls` | table | YES (task PK FK CASCADE, Focus/Break modes) |
| `idx_study_tests_user` | index | YES `(user_id, created_at)` |
| `idx_study_attempts_user` | index | YES `(user_id, created_at)` |

## Compatibility
Production Study Practice DDL matches the local migration file used by Vitest. Local suites (study-parity + complete-backend-audit) exercise the same schema shape.

**Verdict: PASS** — schema compatible; no pending migrations; 0020 present.
