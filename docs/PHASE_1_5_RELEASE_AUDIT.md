# ProgressStack — phase 1–5 audited release

Audit date: 21 December 2026. This is a **local source and automated-test audit**, not a production inspection, penetration-test certification, or deployment. The original Phase 5 ZIP remains unchanged.

## Verification

| Gate | Result |
| --- | --- |
| Original ZIP and prior Phase 1 entries | CRC valid, no missing original archive files, no duplicate/unsafe paths |
| API Vitest in local workerd/D1 | 37 suites, 364 tests passed |
| JavaScript sandbox runner | 2 tests passed: all curated public reference solutions plus timeout, memory and host-API checks |
| Shared/API/web/mobile TypeScript | All four passed |
| Web Vite production build | Passed |
| Root ESLint and separate mobile source lint | No errors or warnings |
| Wrangler local D1 migrations | All 26 (0000–0025) applied to a new local database |
| SQLite integrity and foreign-key checks | Passed |
| Upgrade with synthetic Phase 3 data | Existing account and MCQ review ID, step, version and due date preserved by migrations 0024–0025 |
| Mobile Jest | 26 suites / 456 tests passed using the existing transitive Babel runtime via NODE_PATH; conventional invocation still needs the missing direct runtime dependency resolved |
| Browser Playwright / device / production | Not executed: Chromium binary unavailable; no device or production deployment used |

Node 24.24.0 and pnpm 11.25.0 were available in the audit environment; this repo pins Node 22 and pnpm 10.15.1. Existing installed dependencies were used rather than a newly validated frozen-lockfile install. Historical browser/device QA records in this source tree are not evidence of browser QA on this release.

## Scope and changes

- Learning Hub: curated 30-day course, 21 subject areas, 210 tasks, 9,000 planned minutes; preview/confirm, activation, retry and preservation tests. The integrated workflow tested activation of the first day, not 30 days of human study completion.
- Coding Lab: 24 original JS problems, 120 public cases, curated reference solutions verified by runner. Browser-reported scores are practice scores, not a tamper-proof server-owned assessment.
- Interview Studio and Coach: local guided/session/deadline/version/usage checks; AI/ASR integration uses test doubles. Provider configuration and real voice/microphone performance are not verified.
- Revision Center: cards, weak practice suggestions, ratings, history, archive and scheduling. Migrations retain existing reviews.
- Career Intelligence: private resume and JD matching, snapshot preview/save, application links, role prep, schedule and aggregate practice history; ATS-style score is a heuristic, not an employer ATS. Browser PDF extraction is not verified. The new learning/career screens are web features; mobile does not have full feature parity.
- Fixed the shared UTF-8 byte length helper (Unicode and lone surrogate tests) so shared TypeScript works without DOM globals; corrected explicit-any lint findings and unused imports.
- Expanded the authenticated data export whitelist from 28 to 52 entity tables. Core JSON contains 41 types; Additional JSON contains 11. Every table and sort column was validated against the migrated database. Data remains scoped to the active account. JSON values are preserved; CSV spreadsheet-formula-like text is prefixed with an apostrophe. Export excludes authentication secrets; row caps (10,000 generally, 100 resumes), join-only entries and file binaries mean it is not an uncapped full database/file backup. Very large exports still require load and memory testing.
- Added 3 integration tests in `apps/api/test/release-workflow.test.ts`: Unicode byte sizing, single-account integrated learning/coding/coach/revision/career/schedule journey including export, isolation and deletion, additional export and CSV formula safety.
- **Critical authentication correction:** the original public forgot-password handler accepted an email and arbitrary new password without proof of ownership. The audited handler returns a generic 503 without reading or mutating account credentials; web and mobile recovery screens explain the restriction; normal sign-in, connected OAuth sign-in and authenticated password changes remain. Updated the API regression tests to reject unauthenticated reset and prove existing password/session remain valid, plus updated browser smoke test expectations (not browser-run). This deliberate fail-closed change removes convenience of self-service recovery until a secure verified email flow is configured. Do not roll back to an unsafe reset endpoint.

## Remaining release gates

1. **Immediate:** if the original reset route is still deployed, arrange a targeted production security fix quickly; this ZIP has not changed any live server. Keep existing sign-in access, rotate any credentials shared outside your password manager, and review account activity. Implement verified email recovery using short-lived, single-use tokens and tested email delivery before re-enabling recovery. Signup/new-email verification and OAuth linking need independent security review; CSRF has cookie-based protection but no dedicated token/origin middleware. No exhaustive penetration test or dependency CVE scan was performed.
2. Reproduce using pinned Node/pnpm versions and `pnpm install --frozen-lockfile`; in mobile, use `npx expo install @babel/runtime` with the project package manager, review the lockfile diff, and rerun normal mobile Jest. Current tests passed with a temporary cached package resolution, not a dependency manifest change.
3. On a staging machine install Playwright Chromium and run browser E2E, including import/activation, coding editor, coach and revision, career/PDF UI, Settings exports, password recovery message and responsive accessibility. Validate Android/iOS if releasing native. Browser tests were not executed here.
4. Use a separately configured staging Worker, D1 and R2 bucket; verify production-like auth and private export, binding quotas, backup/restore and migration behavior against a representative backup. The local simulation is not a test of a real production backup.
5. Keep optional AI off until real provider credentials/bindings, model compatibility, consent, recording/transcription and quotas are validated. Scheduled triggers are currently empty to conserve D1 read allowance; notifications generated by the scheduled job will not run automatically until intentionally re-enabled.
6. Review current production migration list; use existing SQL migrations via Wrangler. Do not regenerate from the older Drizzle metadata/journal (only older migration snapshots are present) without reconciling that metadata. Back up D1/R2 first. Review deployment configuration to ensure the correct environment. Do not deploy from CI without authorized environment review.
7. Post-deploy verify existing records and sign-in; compare study plan/task counts, native schedule links, API errors, usage and backup recovery. Roll back application code safely without reintroducing the previous reset vulnerability. Never run destructive migrations to make a test pass.

No real user account was used, no remote D1 migration was applied, no live deployment was made, no external model calls were required, and no user data was uploaded during tests.
