# 11 — Web and mobile parity

Both clients use the same Worker API and therefore the same records. The mobile app calls only routes that exist
(`02_API_ENDPOINT_MATRIX.md`: 173 of 185 routes used, 0 undefined calls). It validates input with the same Zod
schemas as the API and the website.

**Parity status values**
- **VERIFIED PARITY:** the cross-platform scenarios below have passed. No feature has reached this yet.
- **IMPLEMENTED, UNVERIFIED:** the same actions exist on both clients and use the same endpoints, but the
  cross-platform scenarios have not been run.
- **PARTIAL:** one or more website actions are missing on mobile.

## Feature parity

| Feature | Mobile screens | Actions missing on mobile | Behaviour differences | Status |
| --- | --- | --- | --- | --- |
| Authentication | `(auth)/*` | OAuth sign-in (P2-02) | Mobile uses a bearer token in SecureStore instead of a cookie | PARTIAL |
| Dashboard | Home tab, `dashboard/customise` | — | Layout adapted to one column | IMPLEMENTED, UNVERIFIED |
| Companies | `r/companies` | — | Company stats shown on the Job Tracker tab (from `/dashboard`) | IMPLEMENTED, UNVERIFIED |
| Applications | `r/applications` | — | — | IMPLEMENTED, UNVERIFIED |
| Interviews | `r/interviews` | — | — | IMPLEMENTED, UNVERIFIED |
| Salary Intelligence | `salary/*`, `r/salary-*` | Automatic PDF text extraction (P2-03) | Negotiation draft is shared via the system sheet instead of copied | PARTIAL |
| Study plan | Study tab, `r/study-topics`, `schedule/plans` | — | — | IMPLEMENTED, UNVERIFIED |
| Daily log | `r/daily-logs`, `study/productivity` | — | — | IMPLEMENTED, UNVERIFIED |
| Goals | `r/targets` | — | — | IMPLEMENTED, UNVERIFIED |
| Tasks | `r/tasks`, `study/board` | — | Board groups by due date (the website has no kanban) | IMPLEMENTED, UNVERIFIED |
| My Schedule | Schedule tab, `schedule/*` | Device reminders (P2-01; the website has none either) | Today/week/month summaries plus a range agenda instead of a full-width calendar grid | IMPLEMENTED, UNVERIFIED |
| Gym / fitness | `exercise` category in My Schedule | — | — | IMPLEMENTED, UNVERIFIED |
| Analytics | `analytics` | — | CSV export opens the share sheet | IMPLEMENTED, UNVERIFIED |
| Calendar | `calendar`, `r/calendar-events` | — | Both clients enter event times in the device/browser timezone, while `GET /calendar` lists them in the account timezone; same on both | IMPLEMENTED, UNVERIFIED |
| Notes | `r/notes` | — | — | IMPLEMENTED, UNVERIFIED |
| Resources | `r/resources` | — | — | IMPLEMENTED, UNVERIFIED |
| Settings | `settings/*` | Connecting a new OAuth account (P2-02); viewing and disconnecting work | Data export opens the share sheet | PARTIAL |
| Developer dashboard | `dev` | — | — | IMPLEMENTED, UNVERIFIED |
| Code changes | `r/code-changes`, `r/microservices` | — | — | IMPLEMENTED, UNVERIFIED |
| Journal | `r/journal`, `schedule/review` | — | — | IMPLEMENTED, UNVERIFIED |
| Weak points | `r/weak-points` | — | — | IMPLEMENTED, UNVERIFIED |
| Communication | `r/communication` | — | — | IMPLEMENTED, UNVERIFIED |
| Notifications | `notifications` | — | Links open the matching mobile screen (`webLinkToHref`) | IMPLEMENTED, UNVERIFIED |
| Search | `search` | — | — | IMPLEMENTED, UNVERIFIED |

Gaps closed in this milestone: list summaries (application, interview, resource, code-change, journal and
communication stats), resource "add to study plan", resource category filter and tag suggestions.

Small differences found during Android testing and left as they are: the mobile Plans screen says "1 day fully
completed" where the website says "1 days"; the mobile conflict notice says "overlaps your Working day routine"
where the website says "overlaps on a Working day day"; mobile replaces the API's bare "Duplicate value" on a recurring-task
reschedule with an explanation; neither client lists offers on the application view (the offer links to the
application on both).

## Cross-platform scenarios

Run on 2026-10-13 against local `wrangler dev` with a new synthetic account (`qa.parity.*@example.test`). The web
side used the website's own data path: a cookie session from `POST /auth/signup` and `/auth/login`, JSON requests
without a bearer token, exactly as `apps/web/src/lib/api.ts` sends them (temporary helper
`apps/mobile/.devlogs/webapi.py`; credentials in a mode-600 file, never printed). The mobile side was the Android app
signed in to the same account. **The website UI itself was not rendered**: signing in through the browser would need
the password in a tool call, so the web column is verified at the API level only.

| Scenario | Result |
| --- | --- |
| Create on web → read on mobile | Pass: company, linked application and note created by the web session appear on mobile, including on the company detail (`67-web-company-on-mobile.png`). A note in the website editor's TipTap format renders with heading, bold and numbered list (`69-web-tiptap-note.png`) |
| Create on mobile → read on web | Pass: company created on mobile is returned to the web session |
| Edit on mobile → refresh web | Pass: status changed to Offer on mobile (90 %, timeline note) and a note title edited on mobile are returned to the web session; the note content stays in TipTap format |
| Edit on web → refresh mobile | Pass: status moved to HR Round on the web shows on mobile with its timeline entry (`68-web-edit-on-mobile.png`). Within 30 s of the previous fetch the cached header can lag the timeline; the website uses the same 30 s `staleTime` |
| Delete on mobile → verify web | Pass: a note deleted on mobile returns 404 to the web session |
| Website UI rendering of these records | NOT RUN (needs a browser sign-in by you) |
| Log out → protected data inaccessible | Pass on Android: welcome screen after sign-out, protected deep link refused, exported CSV removed from the cache; also unit-tested (`session.test.ts`). iOS NOT RUN |
