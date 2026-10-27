# ProgressStack — 0020 Production Execution Runbook

**STATUS: DOCUMENTATION ONLY — MUTATION STEPS NOT AUTHORIZED**

Release ID (suggested): `0020-study-practice-prod`  
SQL SHA-256: `7445ecd8a65bcb76ae896356e6f567530f172015a7d048bc23a4e88d07e9e2f1`  
Database: `progress_stack` / `01a8cbc5-7f8c-47d1-802a-fa35ce686e3e`  
Config: `apps/api/wrangler.jsonc`  
Worker: `progressstack` · current version at prep: `96739314-6f10-43af-a4d0-3d8df8bd4498`

---

## Before migration (checklist)

1. **Written approval** received for remote apply of **only** `0020_study_practice.sql`.  
2. Confirm production database ID = `01a8cbc5-7f8c-47d1-802a-fa35ce686e3e`.  
3. Recompute checksum; must equal SHA-256 above.  
4. Confirm Wrangler config path and `whoami` account.  
5. `migrations list --remote` shows **only** `0020_study_practice.sql` pending.  
6. Complete approved backup (export to secure store **and/or** document Time Travel bookmark).  
7. Record **fresh** Time Travel bookmark + UTC + operator.  
8. Confirm monitoring owner / chat channel / on-call.  
9. Confirm Worker already exposes `/api/study-practice` (401 without auth is OK).  
10. Confirm rollback decision: prefer forward fix; restore only with emergency approval.  
11. Decide maintenance window (optional for additive schema; recommended quiet period).  
12. Freeze unrelated deploys during the window.

### Pre-flight commands (read-only / backup)

```bash
cd apps/api
pnpm exec wrangler whoami
pnpm exec wrangler d1 info progress_stack -c wrangler.jsonc
pnpm exec wrangler d1 migrations list progress_stack --remote -c wrangler.jsonc
sha256sum migrations/0020_study_practice.sql
pnpm exec wrangler d1 time-travel info progress_stack -c wrangler.jsonc --json
# OPTIONAL with data-handling approval:
# pnpm exec wrangler d1 export progress_stack --remote -c wrangler.jsonc --output /SECURE/.../pre_0020.sql
```

---

## Migration execution — **NOT AUTHORIZED IN PREPARATION**

```bash
# === DO NOT EXECUTE WITHOUT SEPARATE EXPLICIT APPROVAL ===
cd apps/api
pnpm exec wrangler d1 migrations list progress_stack --remote -c wrangler.jsonc
# Human verifies pending set == [0020_study_practice.sql] only
pnpm exec wrangler d1 migrations apply progress_stack --remote -c wrangler.jsonc
# Interactive confirmation required — do not --skip / auto-approve blindly
```

**Note:** `migrations apply` applies **all** unapplied migrations. Recheck the pending set immediately beforehand.

---

## After migration (verification)

### Schema / history (read-oriented)

```bash
pnpm exec wrangler d1 migrations list progress_stack --remote -c wrangler.jsonc
# Expect 0020 no longer pending

# Example read-only SQL (no writes) — use only if execute is approved as read-only SELECT:
# pnpm exec wrangler d1 execute progress_stack --remote -c wrangler.jsonc \
#   --command "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'study_%' ORDER BY 1;"
```

Expect tables: `study_tests`, `study_test_attempts`, `study_timer_controls` (+ indexes).

### Application

- `GET /api/health` → 200  
- `GET /api/study-practice` without cookie → 401  
- Authenticated list → `200` with `items: []` or existing (no 500)  
- Spot-check Career / Self-Care read APIs  
- Watch Worker/D1 errors 15–30 minutes  

### Controlled synthetic writes

Only after **separate** approval to create disposable QA rows in production. Otherwise mark write-path **PENDING** and rely on isolated QA.

---

## Rollback pointers

See `PROGRESSSTACK_0020_BACKUP_RECOVERY_PLAN.md`.

- **Preferred:** keep schema; code forward-fix.  
- **Emergency restore:** Time Travel restore to pre-apply bookmark — **separate approval**; expect loss of all post-bookmark writes.

**Never auto-execute rollback.**
