# ProgressStack — 0020 Production Verification Matrix

**Purpose:** Checks for the **future** approved execution window.  
**Prep mode:** No production writes; no migration apply.

Legend: R = read-only · W = controlled write (needs separate approval) · M = monitoring

---

## A. Pre-apply (execution day)

| ID | Check | Type | Expected | Prep status |
| --- | --- | --- | --- | --- |
| A1 | `d1 info` ID/name | R | Matches `01a8cbc5…` / `progress_stack` | Verified in prep |
| A2 | `migrations list --remote` | R | Only `0020` pending | Verified in prep |
| A3 | SQL SHA-256 | R | `7445ecd8…e2f1` | Verified in prep |
| A4 | Fresh Time Travel bookmark | R | Recorded | Pending T-0 |
| A5 | Approved backup artifact | R | Exists + checksum | Pending operator |
| A6 | Worker health | R | `/api/health` 200 | Verified in prep |
| A7 | Study Practice unauth | R | 401 | Verified in prep |

---

## B. Immediate post-apply

| ID | Check | Type | Expected |
| --- | --- | --- | --- |
| B1 | Migrations list | R | 0020 not pending |
| B2 | Tables present | R | `study_tests`, `study_test_attempts`, `study_timer_controls` |
| B3 | Indexes present | R | `idx_study_tests_user`, `idx_study_attempts_user` |
| B4 | Health | R | 200 |
| B5 | Study Practice list (auth) | R | 200, no 500 |
| B6 | Study topics list | R | Unchanged behavior |
| B7 | Career sample read | R | Unchanged |
| B8 | Self-Care sample read | R | Unchanged |
| B9 | Error rate / D1 errors | M | No spike vs baseline |

---

## C. Controlled synthetic writes (optional)

**Requires separate approval** to create disposable production QA data.

| ID | Check | Type | Expected |
| --- | --- | --- | --- |
| C1 | Create practice test | W | 201 |
| C2 | Start attempt | W | 201; answers hidden |
| C3 | Invalid answer | W | 400 |
| C4 | Submit | W | score set |
| C5 | Cross-user access | W | 404 |
| C6 | Cleanup / retention | W | Per approved procedure |

If C\* not approved: mark **PENDING**; rely on isolated QA (`study-parity` + Android remaining-closure).

---

## D. Monitoring window

| Signal | Window | Escalate if |
| --- | --- | --- |
| Worker 5xx | 30–60 min | Sustained rise vs pre-change baseline |
| D1 query errors | 30–60 min | Any new errors referencing missing tables after apply |
| `/api/study-practice*` failures | 30–60 min | Authenticated 5xx |
| Latency p95 | 30–60 min | Large regression vs baseline |

Baselines: use Workers Observability / existing dashboards for this Worker (observability enabled in wrangler.jsonc).

---

## Isolated QA reference (already complete)

| Suite | Result |
| --- | --- |
| Vitest study-parity | 6/6 PASS (re-run during prep) |
| Disposable D1 + Android Practice | PASS — `docs/qa/evidence/remaining-closure/study-practice/` |
| Persistent local `.wrangler/state` | Still **without** 0020 (intentional) |
