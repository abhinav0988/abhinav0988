# Self-care tracking

The web and Expo clients share the self-care module definitions, field metadata, validation, date ranges, progress calculations, starter catalogs, and CSV format in `packages/shared/src/selfCare.ts`. Both use the authenticated `/api/self-care` API and the same D1 records.

## Entry points

- Website: sidebar **Self-Care**, `/self-care`, and `/self-care/:module`.
- Mobile: **More → Self-Care**. Native Expo Router screens provide dashboards, record details, editing and reminders.
- Reports: `/self-care/reports` on both clients.

## Implemented workflows

| Tracker | Data and actions |
| --- | --- |
| Medicine | Medicine library, dosage/instructions, multiple daily dose times, dose outcomes, usage history, remaining stock derived from completed doses, low-stock indicator, prescription attachments |
| Water | Quick 250/500/750 ml logging on mobile, quick 250 ml on web, editable quantities, labels, daily goals, history |
| Food | Meals/recipes, meal types, starter food search, calories, protein/carbs/fat/fiber/sugar/sodium, ingredient notes, nutrition totals |
| Gym & Fitness | Exercise library, starter exercises, workouts, sets/reps/load, duration, calories, body weight/fat, session timer |
| Skincare | Product library, morning/night usage, brand/type/purpose, skin mood, self-reported score, photo attachments |
| Sleep | Sleep duration, bedtime/wake time, quality, latency, optional manually entered stages, history |
| Reading | Books, author/ISBN/pages, reading sessions, page totals, highlights, session timer |
| Study | Topics/subtopics, progress, session types, questions/correct answers, notes, session timer |
| Health Records | Vitals, conditions/allergies, medical records, notes and private report attachments |
| Appointments | Providers, future bookings (next 90 days), date/time/location/type, rescheduling through edit, completion/cancellation through status |
| Habits | Habit library, categories/frequency notes, daily completion logs and reminders |

Library items can generate daily or weekly planned logs with stable IDs and preserved completed history. All trackers support create/edit/delete, searchable paginated history and libraries, daily goals, activity trends, and reminders. Overview and report totals come from saved records; planned, skipped, cancelled and library records do not count as completed activity. Streaks represent consecutive days with completed activity within the displayed 30-day window. They are not a medical or wellbeing score.

Starter foods reproduce reference calorie estimates per 100 g. Users must adjust portions and values to their labels; missing macro values are not inferred. Starter exercises supply names, not personalized exercise instructions. A library item's quantity is copied into a new log and remains editable.

## Backend

Migrations `apps/api/migrations/0014_self_care.sql` and `0015_self_care_routines.sql` add `care_entries`, `care_goals`, and `care_reminders` with ownership indexes and user deletion cascades. Entry references are checked against the same user's library and tracker. Deleting a library item preserves its logs with a null parent reference.

- `GET/POST /api/self-care/entries`
- `GET/PATCH/DELETE /api/self-care/entries/:id`
- `GET /api/self-care/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` (maximum 366 days)
- `PUT /api/self-care/goals/:module`
- `GET/POST /api/self-care/reminders`
- `GET/PATCH/DELETE /api/self-care/reminders/:id`

Entries are filtered by `module`, `kind`, `status`, `parentId`, search `q`, date range and pagination. Library responses include usage aggregates. Medicine stock is computed from total stock supplied minus completed linked doses, so editing, undoing or deleting a log recalculates stock automatically.

Attachments use the existing private R2 upload/download routes. Self-care validates that the key belongs to the signed-in user and exists. Supported client file selections are PDF, PNG, JPG and WebP up to 10 MB. Removing an attachment from a record detaches it; it does not delete the underlying account-owned file.

Self-care data is included in account export. Reports export daily aggregate CSV on web and through the native share sheet on mobile.

## Reminders and timezone

Reminders support once/daily/weekly schedules with explicit IANA timezones. The existing five-minute scheduled worker creates deduplicated **in-app notifications** and applies account quiet hours/digest settings. Devices use account timezone preferences for new record dates/times. Reminders can be disabled, edited and deleted. Native notification links open the corresponding self-care screen.

Local Wrangler development does not automatically invoke cron. Trigger `/cdn-cgi/local/scheduled` explicitly to test in-app delivery locally. Hosted cron uses the existing deployment configuration.

## Deployment and validation

Use Node 22 (repository `.nvmrc`). Apply the migration before deploying clients that call these routes:

```sh
pnpm --filter api db:migrate:local
# Production release only:
pnpm --filter api db:migrate:remote
pnpm deploy
```

Production migration/deployment is not performed as part of these local changes.

Validation commands:

```sh
pnpm typecheck
pnpm lint
pnpm --filter mobile lint
pnpm --filter api exec vitest run test/self-care.test.ts test/ownership.test.ts test/account.test.ts
pnpm --filter mobile test --runInBand src/features/selfCare/__tests__/screens.test.tsx src/core/__tests__/navigation.test.ts
pnpm test:e2e self-care.spec.ts
pnpm build
pnpm --filter mobile exec expo export --platform android --output-dir /tmp/progressstack-self-care-android
```

## Boundaries relative to the design references

These are functioning manual tracking workflows, not every specialized screen/integration pictured in the references. Photo/barcode nutrition recognition, ISBN metadata lookup, wearable/Apple Health imports, provider discovery and external booking, generated practice tests, email/SMS/device-push delivery, and medical interpretations are not implemented. Attachments are uploaded documents/photos, not scanned or analyzed by AI. Library items optionally repeat daily or weekly, creating planned occurrences for the next 15 days. Hourly cron extends this window. Editing or pausing a routine rebuilds pending future occurrences while preserving completed history. Cancelling an occurrence leaves a tombstone so cron cannot recreate it. The responsive and native layouts follow the reference styling and module organization, but do not reproduce every illustration or screen pixel-for-pixel.
