# Phase 4 — Smart Revision Center

## Open it

Web sidebar: Learning & preparation → Revision Center. Accessible from Learning Hub, Coding Lab, Practice Arena and Interview Coach. It is a separate page over the existing canonical review queue, not a replacement for the 30-day course.

### Daily workflow

1. Set your account's saved daily estimated revision budget (15, 30, 45, 60 or 90 minutes; default 30).
2. Open Suggestions. Weak results are derived from the latest rated result per supported problem/question in up to 30 finished or expired sessions per module. Failed Coding Lab public tests and interview base-question ratings below 7/10 are suggested; unrated questions are not classified as weak. Fixed interview uses self-ratings; adaptive coach uses AI coaching if present, otherwise self-rating. The origin is always labeled. Older sessions outside the bounded window are not analyzed. Starter cards are separately labeled; they do not imply weakness.
3. Add desired suggestions (one card per source question), or create a personal flashcard with topic, question and reference answer. Missed MCQs already appear through the existing Study Plan workflow; no duplicate import is needed.
4. In Today, recall the selected card, reveal the reference and rate the recall. Ratings update the same canonical card and append a history event. Use Cards to review early, search by topic/question, filter by source and due status, edit personal cards, archive or restore.
5. Optionally create one native revision task per originating local date in My Schedule. Choose a start time or leave it unscheduled; the task duration uses the selected budget. The revision task never changes the course dates, auto-completes, or overwrites another task. Edit/delete/reschedule it using My Schedule; a repeat create request returns the original task if it still exists.
6. Use History to review the last 14 local calendar days, count ratings and inspect recall trends. The next upcoming job interview is displayed from your existing career module, if recorded.

### Spaced review rules

Stages use intervals of 1, 3, 7, 14 and 30 calendar days. Again resets to 1 day; Hard holds the current stage; Good advances one stage; Easy advances two; stages are capped at 30 days. Legacy Practice Arena's remembered/not remembered maps to Good/Again, with the original behavior preserved. Dates derive from your account timezone. Archived cards are excluded from active plans and legacy queue; they can be restored. A later missed MCQ updates its original card's content and due date but does not silently restore an archived card.

The plan considers the first 100 due active cards, oldest due date then lower stage; cards that fit the budget are selected. Each MCQ/personal card estimates 3 minutes, interview card 5 and coding recall card 8. Estimated minutes from today's ratings are deducted from the budget before selecting new cards, including ratings from the existing Practice Arena. Estimates are NOT measured time or a guarantee that a complete coding problem fits 8 minutes. Open Coding Lab to actually solve/run tests. The review score is a self-assessment of recall, not a hiring prediction or certified mastery.

### Privacy and data

Migration 0024 extends learning_reviews with source-kind, optional source key and archive time; existing cards become MCQ cards and retain IDs, content, dates, stages and versions. New revision_events records rating histories. No retrospective events are fabricated for earlier ratings. revision_preferences stores your selected budget. Existing MCQ, coding, interview, course, calendar and tasks remain canonical. New data participates in account exports and cascades on account deletion. The API scopes all reads/writes by authenticated user, uses optimistic versions for card writes, transactional rating + event updates, and deduplication for suggestions and native schedule blocks. No new AI calls are made by Phase 4; earlier optional AI settings stay disabled unless configured.

### Deployment

- Keep previous source and back up D1 before upgrading. Test using a local/staging database first.
- Install with the pinned pnpm from the repository and apply migrations via the existing command: pnpm db:migrate:local.
- Run pnpm --filter api test, API/web typechecks and pnpm build. To run the new smoke test after installing a Playwright browser, use pnpm --filter web exec playwright test --project=chromium e2e/smoke/revision-center.spec.ts against the local development app.
- After staging verification, apply pending remote migrations (pnpm db:migrate:remote) to the reviewed target D1 before deploying the upgraded Worker. Never reset/reseed the live database. Older apps can continue to use the expanded table if a rollback is necessary.
- This release does not deploy production, enable AI, provide notifications or sync the new screen to the native mobile app. New screen and flows are implemented for the web app. 
