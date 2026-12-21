# ProgressStack — Learning Hub upgrade

## Upgrade overview

The existing React web app and Cloudflare Workers/D1 backend remain in place. This is an additive upgrade, not a replacement site.

| Module | What's new |
|---|---|
| Learning Hub | Five-phase, 30-day backend/SDE-2 course; daily roadmap, task links, searchable Markdown reader, 21 subject syllabi, 36 resources, 104 note parts and six mock question sheets. |
| Safe import | Bundled corrected plan and compatible JSON import; preview counts and existing-record matches; explicit confirmation; repeat import is idempotent. |
| Practice Arena | 12 original DSA, API/payment, SQL, MongoDB, Node.js and system-design exercises; saved private answer drafts, self-rating, acceptance checks and reference explanations. |
| Revision | Incorrect scored MCQs create review cards. Recall schedules 3/7/14/30-day intervals; failed recall schedules next day. First miss is due the next day. |
| Study Plan & Analytics | Explicit course/phase rollup, reference-only, daily plan and independent study classifications; planned-time aggregates exclude rollups and reference estimates. |
| Navigation | Overview, Learning & preparation, Career and Reports groups; existing routes and modules retained. |
| Notes | Formatted reading of plain Markdown, raw Markdown editing, serialized autosaves and stale-version rejection, visible save failures. Rich-text JSON notes continue to use the existing editor. |
| Data export | Learning curriculum, drill drafts and revision cards included in existing personal JSON export. |

The course is 9,000 minutes (150 hours): 30 days × 300 minutes, with 210 daily activities. Days and tasks describe the same minutes; do not add both. Phases summarize daily totals; syllabus estimates are only reference estimates. Account-wide Planned Hours may also include independent learning goals. Course completion is based on actual linked native task completion, not assumed readiness.

## Run locally first

Use Node.js version in `.nvmrc` and pnpm version in `package.json`.

```bash
pnpm install --frozen-lockfile
pnpm db:migrate:local
pnpm --filter api test
pnpm --filter api typecheck
pnpm --filter web typecheck
pnpm build
pnpm dev
```

Open the local web URL printed by Vite, normally http://localhost:5173. Create a disposable local test account. Open Learning Hub, choose **Preview 30-day course**, inspect the summary, then **Confirm course import**. This does not populate native schedule tasks automatically.

If your account has the previous preparation plan, matched day/topic/task titles are recognized. Existing IDs, dates, durations, task completion and logs remain untouched. Select a day with missing records and explicitly choose its date to create only missing day/topic/task records. A duplicate or cross-topic title match blocks activation until reviewed. A complete existing day needs no activation.

The original course dates are preserved as reference dates. The app intentionally does not assign fixed start times or reschedule existing records: your availability needs to determine those choices. Calendar/task controls can be used afterward. Existing course assessment question sheets are read-only; existing Study Plan practice tests remain the server-graded MCQ workflow. Coding and scenario exercises are manually evaluated. There is no AI interview agent, speech/video scoring, arbitrary code execution, or automated external challenge submission.

### Production upgrade (owner runs only after validation)

1. Keep the original ZIP/current production source and **back up/export the live D1 database** using the Cloudflare dashboard or your usual backup process. Save a private export of your ProgressStack account as another recovery aid. Never commit or share DB dumps, passwords, OAuth secrets, tokens or session files.
2. Apply this release in a branch of your existing codebase. Review the original-to-upgraded diff and migration `apps/api/migrations/0021_learning_hub.sql`. Verify the project is pointing to the intended Cloudflare account and D1 database.
3. Install dependencies, run local tests and production build (above). Use Playwright/browser testing on a machine with a working Chromium executable. Run `pnpm --filter web exec playwright install chromium` if needed, followed by the relevant E2E suite.
4. Apply the additive remote migration **before** deploying the updated API:
   ```bash
   pnpm db:migrate:remote
   pnpm deploy
   ```
   These commands act on production when run with your configured Cloudflare credentials. Do not run them against the wrong account/database. Do not regenerate/drop existing tables.
5. In the live account, check Study Plan and Analytics totals, open Learning Hub, preview the bundled course, confirm, verify the number of native matched days/tasks, and inspect whether existing dates/completion match your expectations. If your earlier course is still present, normally 30 days and 210 tasks should match. Inspect independent goals separately.
6. Test the practice editor, note edit/read mode and missed-MCQ review queue. If the updated Worker fails, retain the additive migration and redeploy the previous application version while investigating; the previous application does not require the new tables. Restore production data only via your reviewed recovery process.

### Storage and compatibility

- Migration 0021 adds a planning role and three user-scoped tables. Existing master/phase/reference/day names are classified only for accounts containing the known course master; other topics remain independent. No existing topic/task/log deletion or automatic date changes.
- Imported course content is a per-user snapshot. Exact title/previous-title matching connects to existing native records. SHA-256 preview/confirm and deterministic activation IDs protect against typical repeated imports. Imported custom manifests must follow `managed-draft-1` with a compact serialized size up to 1,750,000 bytes. ZIP import is not supported; extract the manifest JSON first.
- Existing resource and notes records are not duplicated; the Hub offers a separate structured reading library to preserve the original user records. Uploaded contents are rendered as safe React elements; no arbitrary HTML execution.
- The workspace includes the existing Expo mobile project; API changes are backward compatible, but the new Learning Hub and Practice Arena screens were implemented in the web client, not the native mobile app.
- This release does not edit the live site, use your credentials, upload database records to production, or reset progress.

### Verification

- Local D1 migration application succeeded.
- Full API suite: 334 passing tests in 32 files (before final note-version changes and two additional focused tests).
- Final focused API suite: 33 passing tests in four files, including preview/hash/duplicate prevention, native record preservation, private drafts, MCQ review scheduling, 100-question batch, stale note protection and personal export.
- Existing-data migration simulation: 30 daily topics, 21 references, 6 rollups, and 1 unrelated independent topic; planned hours 153 including the 3-hour independent goal; the old IDs/status/timestamps remained unchanged.
- API and web TypeScript checks and production web build succeeded; dependencies remain locked.
- Browser smoke attempt was blocked because the environment's Chromium executable is missing. Cross-browser visual, mobile native, external resource-link and live deployment validation remain to be done. Course material is from the corrected managed draft; not every code sample or external link has been individually reverified.
- Missing features and manual checks are intentional rather than simulated success indicators. A future release may add optional schedule planning, answer rubrics, real sandboxed execution (separate trusted service), AI mock interviews, richer native mobile parity and more extensive analytics.

## Later release

The Coding Lab and Interview Studio are available in the subsequent Phase 2/3 upgrade. See [Assessment & Interview Upgrade](ASSESSMENT_INTERVIEW_UPGRADE.md) for the current scope, migration 0022, optional AI feedback and latest test results.
