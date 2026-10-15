# 08 — Pending features

Priorities: P0 blocks login, security or data integrity · P1 essential workflow missing or unverified ·
P2 important but incomplete · P3 polish. Status values: OPEN, BLOCKED (needs a decision or approval), DONE.

## P0

### P0-01 — Password reset without verification
- **Feature / screen:** Forgot password (wireframe 05/06), `src/app/(auth)/forgot-password.tsx`; website `/forgot-password`.
- **Missing behaviour:** `POST /api/auth/forgot-password` (`apps/api/src/routes/auth.ts`) sets a new password for any
  email address without proving ownership (no emailed code or link). It is rate-limited and signs out all sessions, but
  anyone who knows an address can take over that account. It also returns 404 for unknown addresses, so it reveals
  which emails are registered. Both clients call this route.
- **Blocker:** Backend change. The fix (an emailed one-time code or link, plus a generic response) needs your approval
  and an email provider. No backend code was changed.
- **Dependencies:** Email sending (none configured in the API today).
- **Required implementation:** Request-code route → emailed code with expiry → verify-and-set route; generic responses;
  update both clients. Until then, consider disabling the route in production.
- **Acceptance criteria:** A reset cannot complete without access to the mailbox; unknown and known emails get the same response.
- **Effort:** M (backend + both clients). **Status:** BLOCKED (needs approval). **Evidence:** Code reading only.

## P1

### P1-01 — Android device verification
- **Done (2026-10-11, three sessions):** Debug build on the `NovaPlay_API35` emulator (Android 15) against local
  `wrangler dev` with a new synthetic account. 71 scenarios passed, including all 115 routes opened with seeded data (2026-10-13); the main path of all 24 features ran, plus every
  My Schedule action, recurring schedules, missed/recovery, plans, insights, report, daily review, calendar event
  create and all Salary Intelligence sections (`09_TEST_REPORT.md`). The runs found 12 defects, all fixed and
  re-checked on the emulator. The most serious: every file upload failed, the keyboard covered inputs, and calendar
  events with an end time were rejected by the shared schema (website too).
- **Missing:** Edit and delete on most resources (edit run for journal, code changes and recurrences; delete for
  journal, tasks, documents and recurrences; edit also for notes); benchmark edit/delete; study-plan range linking;
  resume PDF attach; communication audio and assessment; session expiry on the device; a physical phone.
- **Acceptance:** Each screen opens with real local data; create/edit/delete works for each resource; results recorded in `09_TEST_REPORT.md`.
- **Effort:** M (remaining). **Status:** OPEN (partially verified).

### P1-02 — iOS verification
- **Missing:** No iOS build or simulator run. This Linux machine cannot run Xcode.
- **Required:** A macOS machine or an EAS development build on a device.
- **Effort:** M. **Status:** BLOCKED (hardware). iOS stays UNVERIFIED.

### P1-03 — Live API run and cross-module flows A–F
- **Missing:** All API calls are verified statically (matrix) and with mocked responses only. Flows A (goal → study →
  schedule → progress), B (interview → assessment → weak point → revision), C (company → application → interview),
  D (salary profile → offers → linked application), E (routine → schedule → daily log → analytics) and
  F (service → code change → analytics).
- **Progress (2026-10-11, Android against local API):** All six flows ran end to end in the app (`09_TEST_REPORT.md`
  scenarios 3–9, 24–31 and 48). On 2026-10-13, create, edit and delete were checked in both directions between the
  app and the website's cookie session on the same local API (scenarios 63–67, `11_WEB_MOBILE_PARITY.md`); all passed.
- **Still open:** The website UI itself was not rendered against that data, because signing in through the browser
  would put the password in a tool call. You can do it: run `pnpm --filter web dev` with the local API, sign in as
  any synthetic account, and compare with the app.
- **Acceptance:** Each flow passes on Android with screenshots; web shows mobile-created records and vice versa.
- **Effort:** M. **Status:** OPEN (partially done).

### P1-04 — Deploy the API token-mode change
- **Missing:** The bearer-token session mode the app uses exists only in the local API (`apps/api/src/lib/session.ts`
  and related routes, tested by `apps/api/test/token-auth.test.ts`: 7 tests passing). The production Worker does not
  return tokens yet, so the app cannot sign in against production.
- **Blocker:** Deployment needs your approval. **Effort:** S. **Status:** BLOCKED (approval).

### P1-05 — Deploy the shared calendar `endsAt` fix
- **Found:** Calendar events with an end time could not be created from either client: the shared schema
  (`packages/shared/src/schemas.ts`, `calendarEventFields.endsAt`) capped the value at 1e12, which every millisecond
  timestamp after 2001 exceeds. The website's event form always sends an end time.
- **Done locally:** Cap raised to 4e12, like the other timestamp fields; `apps/api/test/validation.test.ts` covers an
  ordered range (201). The API suite passes (188). Android event create passes (`52-calendar-event-created.png`).
- **Blocker:** It changes API validation in production and the website bundle, so it needs your approval to deploy.
  **Effort:** S. **Status:** BLOCKED (approval).

## P2

### P2-01 — Device notifications and reminders
- **Missing:** The app shows the server's in-app notifications (`/notifications`) and edits notification preferences,
  but it does not deliver device notifications. The API has no device-token registration route, so remote push is
  not possible without a backend change. Local reminders for scheduled tasks are not built.
- **Note:** `expo-notifications` is installed and listed in `app.json` but nothing imports it yet. Either build local
  reminders with it or remove it.
- **Acceptance:** A scheduled task triggers a device notification at its start time, tapping it opens the task,
  reminders are cancelled on reschedule, completion and logout, and permission denial is handled.
- **Effort:** M (local) / L (remote push, needs backend). **Status:** OPEN (needs your decision).

### P2-02 — OAuth sign-in (Google, GitHub) on mobile
- **Missing:** The website offers OAuth sign-in (`/auth/oauth/:provider`). Mobile supports email and password only;
  connected accounts can be viewed and disconnected in Settings.
- **Blocker:** The OAuth callback sets a browser cookie and redirects to the website. A native flow needs a reviewed
  redirect (app scheme) and a token hand-off on the backend. That is a backend change and needs approval.
- **Effort:** M. **Status:** BLOCKED (approval).

### P2-03 — Resume PDF text extraction
- **Missing:** The website extracts text from a PDF in the browser before upload. The API requires that text
  (200 characters or more) and never parses PDFs itself. Mobile asks the user to paste the text; attaching the PDF is optional.
  The attach path uses the same upload helper that now works on Android for documents and photos; analysis from
  pasted text passed on the device, but the resume PDF attach has not been run there.
- **Required:** An on-device PDF text extractor (new native dependency) or a server-side parser (backend change).
- **Effort:** M. **Status:** OPEN (decision).

### P2-04 — Offline reading after restart
- **Current behaviour:** Online-only with an in-memory cache. The app detects offline state (NetInfo), shows an offline
  banner, pauses requests and refetches on reconnect. Cached screens stay readable while the app is open. Nothing is
  persisted, so a cold start offline shows error states. There are no offline edits.
- **Required (if wanted):** Encrypted query persistence that excludes salary and resume data, plus clear-on-logout.
- **Effort:** M. **Status:** OPEN.

## P3

| ID | Item | Status |
| --- | --- | --- |
| P3-01 | Negotiation draft uses the system Share sheet instead of a copy button (no clipboard dependency added). | OPEN |
| P3-02 | Interaction tests for untested salary actions: benchmark CRUD and offer comparison (resume text analysis and the follow-up task are now tested). | OPEN |
| P3-03 | Interaction tests for the other 22 features (create/edit/delete through the generic forms, schedule actions). | OPEN |
| P3-04 | Wireframe 50 "Kanban board": the website has no task kanban; mobile groups tasks by Overdue/Today/Upcoming and changes status on the card. | Documented difference |
| P3-05 | Wireframe 06 "Reset password" with a token: no such backend flow exists (see P0-01). | Depends on P0-01 |
