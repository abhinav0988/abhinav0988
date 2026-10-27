# ProgressStack — Final Remaining Issues Closure

**Date:** 2026-10-27  
**Constraints honored:** no commit · no push · no deploy · no persistent/local-default/production migration of `0020`  
**Evidence:** `docs/qa/evidence/remaining-closure/`  
**Machine summary:** `remaining-closure/remaining-closure-results.json`

## Verdict: **CONDITIONAL PASS (isolated QA complete)**

| Issue | Previous status | Actual retest | Final status |
| --- | --- | --- | --- |
| UI-013 | BLOCKED | Disposable D1 + API `:8790` + Android Practice start/submit/cold-start | **FIXED AND VERIFIED IN ISOLATED QA** · persistent D1 **PENDING APPROVAL** |
| AND-004 | Fixed, visual verification needed | Emulator FAB matrix (empty + scrolled) | **Fixed & visually verified** |
| AND-005 | Fixed, visual verification needed | Logged-out auth empty/focus/invalid/long + KAV fix (AND-007) | **Fixed & visually verified** |

---

## Counts

| Metric | Value |
| --- | ---: |
| Historical defects at start of this task | **34** |
| Newly discovered | **1 (AND-007 auth keyboard CTA)** |
| Total unique now | **35** |
| Fixed & retested (incl. AND-007) | **34** code fixes visually/API verified |
| UI-013 isolated QA | **PASS** |
| Unresolved FAIL | **0** |
| Persistent-environment blocker | Apply `0020_study_practice.sql` with approval |

**Do not claim 34/34 fully closed in persistent environments** — UI-013 still requires an approved migration onto the durable local/remote D1.

---

## Task 1 — UI-013 Study Practice

### Database

| Step | Result |
| --- | --- |
| Inspect `0020_study_practice.sql` | Creates `study_tests`, `study_test_attempts`, `study_timer_controls` |
| Persistent local D1 before/after | Still **no** `study_tests` in `.wrangler/state` |
| Disposable persist | `/tmp/progressstack-ui013-qa-20261027132605` |
| `wrangler d1 migrations apply … --local --persist-to <dir>` | **0000–0020 ✅** |

### API routes exercised (`:8790`)

- `POST /auth/signup`, `POST /auth/login`
- `GET/POST /study-practice`
- `POST /study-practice/:id/start`
- `PATCH /study-practice/attempts/:id`
- `POST /study-practice/attempts/:id/submit`
- Cross-user start → **404**; invalid answers → **400**; stale version → **409**; resubmit idempotent

Vitest: `pnpm exec vitest run test/study-parity.test.ts` → **6/6 PASS** (exit 0).

### Android (Metro `EXPO_PUBLIC_API_URL=http://10.0.2.2:8790`)

| Check | Evidence | Result |
| --- | --- | --- |
| No migration-unavailable banner | `study-practice/list-final.png` | PASS |
| Start + submit | `attempt-submitted.png` (100%) | PASS |
| Cold start persistence | `after-restart-final.png`, `list-final.png` (UI013 Test + attempts) | PASS |
| Authored tests listed | AndroidSavedTest + UI013 Test | PASS |

### Persistent readiness

Requires explicit approval to run:

`pnpm --filter api db:migrate:local` (or targeted apply of `0020` to default persist)  
then point the app back at `:8787` and retest Practice.

---

## Task 2 — AND-005 Auth inputs

Logged-out captures under `remaining-closure/auth/`:

- empty, focused, populated/invalid, long text, password visibility, forgot/signup/reset
- **Single** blue focus border; **no** native underline (login-email-focused / login-after-keyboard)
- Icons aligned; long email/password layout OK
- AND-007: KeyboardAvoidingView `padding` + scroll so CTA remains reachable (`login-cta-visible.png`)

---

## Task 3 — AND-004 Shared FAB

Captures under `remaining-closure/fab/` (`*-top.png`, `*-scrolled.png`) for companies, applications, tasks, notes, calendar, medicine, study-board.

Verified: gradient fill, centered `+`, safe-area offset, no empty-state CTA duplicate on medicine, does not cover empty copy on companies empty list.

---

## Task 4 — Regression

| Command | Exit |
| --- | ---: |
| `pnpm typecheck` (mobile) | **0** |
| `pnpm lint` / `expo lint` | **0** |
| `pnpm test` (Jest) | **0** — 26 suites / **456** tests |
| `vitest run test/study-parity.test.ts` | **0** — 6 tests |

---

## Screens reverified (this closure)

Auth (4 routes × multiple states), Practice Test, Companies/Applications/Tasks/Notes/Calendar/Medicine/Study board FAB contexts, Home after disposable login.

---

## Final acceptance distinction

| Environment | Study Practice | Design AND-004/005 |
| --- | --- | --- |
| Isolated disposable D1 + API `:8790` | **PASS** | **PASS** |
| Default persistent local D1 (`.wrangler/state`) | **NOT READY** (no `0020`) | N/A |
| Production / remote D1 | **NOT MIGRATED** (no approval) | N/A |

**Overall Android remaining-issues closure:** **CONDITIONAL PASS** — isolated QA complete; persistent migration approval is the remaining operational gate for UI-013.
