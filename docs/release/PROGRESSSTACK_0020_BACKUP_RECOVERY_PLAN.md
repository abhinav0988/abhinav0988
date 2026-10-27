# ProgressStack — 0020 Backup & Recovery Plan

**Mode:** PREPARATION ONLY — **no restore, no production export executed in this prep**  
**Database:** `progress_stack` · ID `01a8cbc5-7f8c-47d1-802a-fa35ce686e3e`  
**Wrangler:** 4.145.0 · config `apps/api/wrangler.jsonc`

---

## Capability assessment

| Mechanism | Available | Notes |
| --- | --- | --- |
| D1 Time Travel | **Yes** | `wrangler d1 time-travel info|restore` |
| D1 SQL export | **Yes** | `wrangler d1 export … --remote --output <path>` |
| Independent encrypted store | **Operator-owned** | Must be outside git / chat / public logs |

### Time Travel (prep observation)

Read-only `wrangler d1 time-travel info progress_stack` during prep returned a **current** bookmark (example at prep time):

`000014eb-00000000-00005111-f838bc60894372c9968a41aae53e0a92`

**Do not use this bookmark for execution-day restore planning.** Capture a **fresh** bookmark immediately before apply and record UTC time + operator + release ID.

Retention: confirm against current Cloudflare D1 Time Travel retention for this account (commonly on the order of weeks; verify in dashboard before relying on it).

### Export

Supported flags include `--remote`, `--output`, `--no-data` (schema-only), `--no-schema` (data-only), `--table`.

**Preparation rule:** Do **not** dump production user data into the repository or ordinary logs. Full export belongs only in an approved secure destination during the execution window.

Schema-only export rehearsal should use a **non-production** database (disposable local persist) to validate tooling, not production PII.

---

## Dual recovery mechanisms

### A. Time Travel (primary rapid recovery)

**Before migration (execution day — not done in prep):**

```bash
# READ-ONLY bookmark capture (safe); record output
pnpm exec wrangler d1 time-travel info progress_stack -c wrangler.jsonc --json
```

Record: database ID · bookmark · UTC ISO timestamp · operator · release ID (e.g. `0020-prod-YYYYMMDD`).

**Restore (EMERGENCY ONLY — NOT AUTHORIZED NOW):**

```bash
# DESTRUCTIVE — separate emergency approval required
pnpm exec wrangler d1 time-travel restore progress_stack --bookmark=<BOOKMARK> -c wrangler.jsonc
```

**Warning:** Restore reverts **all** DB writes after the bookmark (not just Study Practice).

### B. Independent export (secondary)

**Execution-day template (NOT run in prep):**

```bash
# Requires approval for production data handling destination
pnpm exec wrangler d1 export progress_stack --remote -c wrangler.jsonc \
  --output /SECURE_APPROVED_PATH/progress_stack_pre_0020_<UTC>.sql
```

Verify: file exists · non-zero size · `head`/`sqlite` sanity on a **copy** in a locked environment · checksum stored with backup · access restricted.

Restore approach: import into a **fork/non-prod** validation DB first; production import only under emergency change control.

---

## Preferred vs emergency recovery

### Preferred: Forward recovery

Because 0020 is **additive** (new empty tables only):

- If schema apply succeeds but app behavior is wrong → keep schema; fix/forward Worker code or leave Study Practice unused.
- Old non–Study-Practice APIs do not depend on these tables.
- Avoid Time Travel restore for code bugs.

### Emergency: Point-in-time restore

Only after separate approval when:

- Migration apply corrupts broader DB state (unexpected), or  
- Forward recovery is impossible.

Document expected data-loss window = (restore bookmark → restore completion). Communicate to stakeholders; pause writers if required by incident lead.

---

## Pre-release backup gates

| Gate | Prep status |
| --- | --- |
| Time Travel API works on prod DB | **PASS** (info succeeded) |
| Export command available | **PASS** (help confirmed) |
| Secure destination designated | **OPERATOR** must confirm before GO |
| Restore rehearsed on non-prod | **REQUIRED** before GO (disposable D1) |
| Fresh bookmark at T-0 | **PENDING** execution day |

If secure destination or Time Travel retention cannot be confirmed by the release owner, **NO-GO**.
