# 06 — Implementation plan

The stages follow the brief. "Done" means code exists and the automated checks in `09_TEST_REPORT.md` pass. It does
not mean device-verified (see `07_PROGRESS_TRACKER.md`).

| Stage | Scope | State |
| --- | --- | --- |
| 1 Foundation | Repo and API audit, Expo app, TypeScript, API client, SecureStore session, theme tokens, navigation, states | Done |
| 2 Core career flow | Dashboard, companies, applications (status, timeline, documents), interviews (documents, scoring) | Done |
| 3 Learning and productivity | Study plans, tasks, goals and milestones, daily log, notes, resources, calendar | Done |
| 4 Personal improvement | My Schedule (all website screens), communication, weak points, journal, gym as the `exercise` category | Done |
| 5 Career intelligence | Salary Intelligence: profile, resume, market, calculator, negotiation coach, offers, roadmap | Done (resume needs pasted text) |
| 6 Extended modules | Developer dashboard, code changes, microservices, analytics, settings, in-app notifications, search, list summaries, tag suggestions | Done |
| 7 Polish and QA | Accessibility, performance, native testing, regression, release prep | **In progress** |

## Next steps, in order

1. **Android run (P1-01):** with your approval, start `NovaPlay_API35` and `pnpm android` against local
   `wrangler dev` (seeded demo data only). Walk `03_MOBILE_SCREEN_INVENTORY.md`, capture screenshots and record the
   results.
2. **Flows A–F and parity scenarios (P1-03):** run each flow on the emulator and confirm records on the website.
3. **P0-01 decision:** approve a backend design for verified password reset, or disable the route.
4. **Notifications (P2-01):** decide between building local task reminders with `expo-notifications` and removing it.
5. **Interaction tests (P3-02, P3-03)** for generic create/edit/delete and schedule actions.
6. **iOS (P1-02)** on a macOS machine or with an EAS development build.
