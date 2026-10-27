# ProgressStack — Production Migration 0020 Review

**Mode:** PREPARATION ONLY — **migration NOT executed**  
**Date (UTC prep):** 2026-10-27  
**SQL file:** `apps/api/migrations/0020_study_practice.sql`  
**SHA-256:** `7445ecd8a65bcb76ae896356e6f567530f172015a7d048bc23a4e88d07e9e2f1`  
**Matches `git` HEAD blob:** yes (identical checksum)

---

## 1. Production identity (verified)

| Item | Value |
| --- | --- |
| Wrangler config | `apps/api/wrangler.jsonc` (single config; **no** `env.staging` / `env.preview` overlays) |
| Worker name | `progressstack` |
| Account ID (config) | `3ee25fc8fe5e195ebf2e54da536e2d62` |
| D1 binding | `DB` |
| D1 database name | `progress_stack` |
| D1 database ID | `01a8cbc5-7f8c-47d1-802a-fa35ce686e3e` |
| Migrations directory | `apps/api/migrations` |
| Worker entry | `apps/api/src/index.ts` |
| Production URL | `https://progressstack.blobforges.workers.dev` |
| Current deployed Worker version (100%) | `96739314-6f10-43af-a4d0-3d8df8bd4498` (2026-10-27T08:59:33Z) |
| Git HEAD (prep) | `c439a0a` — *working tree has unrelated mobile/docs dirty files; **0020 SQL unchanged*** |

**Mapping:** Production Worker `progressstack` → binding `DB` → remote D1 `progress_stack` (`01a8cbc5-7f8c-47d1-802a-fa35ce686e3e`).

**Environment risk:** No separate staging/preview Wrangler envs in-repo. Local `wrangler dev` uses the same *name* with `--local` / `.wrangler/state` — distinct from remote. Remote `--remote` targets this production database ID.

**Read-only remote metadata (executed during prep):**

- `wrangler d1 info progress_stack` → ID/name match config; **58** tables; size **~1.92 MB**; region APAC.
- `wrangler d1 migrations list progress_stack --remote` → **only pending:** `0020_study_practice.sql`.
- `wrangler d1 time-travel info progress_stack` → bookmark capability OK (see recovery plan).
- `GET /api/health` → `200 {"ok":true}`.
- `GET /api/study-practice` (no cookie) → `401 {"error":"Not authenticated"}` (route present on deployed Worker).

No credentials or API tokens are recorded in this document.

---

## 2. SQL review (entire file)

Statements (in order):

1. `CREATE TABLE study_tests (...)`
2. `CREATE INDEX idx_study_tests_user ON study_tests(user_id,created_at)`
3. `CREATE TABLE study_test_attempts (...)`
4. `CREATE INDEX idx_study_attempts_user ON study_test_attempts(user_id,created_at)`
5. `CREATE TABLE study_timer_controls (...)`

### Table: `study_tests`

| Check | Finding |
| --- | --- |
| PK | `id TEXT PRIMARY KEY NOT NULL` |
| Ownership | `user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE` |
| Optional FK | `topic_id` → `study_topics(id) ON DELETE SET NULL` |
| Payload | `title NOT NULL`; `questions TEXT NOT NULL CHECK(json_valid(questions))` |
| Timestamp | `created_at INTEGER NOT NULL` |
| Index | `idx_study_tests_user (user_id, created_at)` |

### Table: `study_test_attempts`

| Check | Finding |
| --- | --- |
| PK | `id TEXT PRIMARY KEY NOT NULL` |
| Ownership | `user_id` → `users` **CASCADE** |
| FKs | `test_id` → `study_tests` **SET NULL**; `topic_id` → `study_topics` **SET NULL** |
| Defaults | `version DEFAULT 0`; `status DEFAULT 'draft'` with `CHECK IN ('draft','submitted')` |
| Score | `score INTEGER CHECK (0..100)` nullable |
| Timestamps | `created_at NOT NULL`; `submitted_at` nullable |
| Index | `idx_study_attempts_user (user_id, created_at)` |

### Table: `study_timer_controls`

| Check | Finding |
| --- | --- |
| PK | `task_id` → `tasks(id) ON DELETE CASCADE` |
| Mode | `CHECK IN ('Focus','Short Break','Long Break')` default `Focus` |
| Version | `version DEFAULT 0` |
| Break fields | `break_started_at` nullable; `break_seconds DEFAULT 0` |

### Evaluation answers

| # | Question | Answer |
| --- | ---: | --- |
| 1 | Only add new tables? | **Yes** — three `CREATE TABLE` + two `CREATE INDEX` |
| 2 | Alter existing tables? | **No** |
| 3 | Requires prior migrations? | **Yes** — `users`, `study_topics`, `tasks` (already on remote; 0000–0019 applied) |
| 4 | Existing rows violate new constraints? | **N/A** — empty new tables; no backfill |
| 5 | Expensive backfills? | **No** |
| 6 | Any statement removes data? | **No** `DROP`/`DELETE`/`UPDATE` |
| 7 | Expected indexes present? | **Yes** (user+created_at on tests & attempts; PK indexes implicit) |
| 8 | Names match APIs? | **Yes** — `studyPractice.ts` queries these exact tables |
| 9 | Migration naming/history | Sequential `0020_`; remote pending list is solely this file |
| 10 | Existing Workers after schema? | **Safe/additive** — current Worker already mounts `/api/study-practice`; without tables those routes fail at query time; adding tables enables them without breaking other modules |

---

## 3. Production schema preflight

| Check | Result |
| --- | --- |
| Pending remote migrations | **Only** `0020_study_practice.sql` |
| Already applied? | **No** (listed under “Migrations to be applied”) |
| Other pending migrations? | **None** |
| DB size | ~1.92 MB (well within D1 limits for this change) |
| Table count | 58 (pre-0020) |

---

## 4. Worker / API compatibility

Repo routes (`apps/api/src/routes/studyPractice.ts` → `api.route('/study-practice', …)`):

- List / create / delete tests  
- List attempts / start / get / patch answers / submit  
- Auth middleware (401 unauthenticated confirmed on production)  
- Ownership isolation + version conflicts covered by isolated Vitest  

Deployed Worker version includes Study Practice route surface (401 probe). **Schema is the missing production dependency**, not a separate Worker feature flag.

**Safe order:** Apply **additive** migration **0020** first (enables existing deployed code paths). No Worker redeploy required for schema-only enablement if current binary already contains these routes (confirmed).

---

## 5. Non-production evidence (revalidated)

| Evidence | Status |
| --- | --- |
| Disposable D1 0000–0020 apply | Prior remaining-issues closure |
| `vitest run test/study-parity.test.ts` | **6/6 PASS** (re-run this prep; exit 0) |
| SQL checksum vs HEAD | Identical |
| Android isolated Practice start/submit/persist | `docs/qa/evidence/remaining-closure/study-practice/` |
| Authorization / validation / idempotency | Covered in study-parity suite |

---

## 6. Risks & mitigations

| Risk | Mitigation |
| --- | --- |
| Operator applies wrong DB | Confirm ID `01a8cbc5-7f8c-47d1-802a-fa35ce686e3e` + `--remote` + config path |
| `migrations apply` runs unexpected files | Re-run `migrations list --remote` immediately before apply; only 0020 must appear |
| Time Travel restore wipes post-bookmark writes | Prefer forward fix; restore only with emergency approval |
| Export places PII in insecure path | Export only to approved encrypted store; never into git |
| Dirty working tree confuses release | Pin SQL by SHA-256 above; do not mix unrelated mobile commits into migration approval |

---

## 7. Execution command (**DOCUMENTATION ONLY — NOT EXECUTED**)

```bash
# DO NOT RUN without separate written approval
cd apps/api
pnpm exec wrangler d1 migrations list progress_stack --remote -c wrangler.jsonc
# Confirm pending == only 0020_study_practice.sql and checksum still matches
pnpm exec wrangler d1 migrations apply progress_stack --remote -c wrangler.jsonc
```

---

## 8. Approval requirements

Separate explicit authorization required for:

1. Capturing/exporting production backup artifacts to an approved store.  
2. Applying remote migration 0020.  
3. Creating disposable production QA write records (optional).  
4. Any Time Travel restore.

---

## Final prep verdict

**PRODUCTION MIGRATION 0020: PREPARED — AWAITING EXPLICIT EXECUTION APPROVAL**

See also: Backup/Recovery Plan, Runbook, Go/No-Go Checklist, Verification Matrix.
