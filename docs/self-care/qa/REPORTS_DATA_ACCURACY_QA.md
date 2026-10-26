# Reports data accuracy

Verification: 22–23 October 2026 (Asia/Riyadh). Existing ProgressStack architecture; local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations.

PASS for executed calculations and round trips. Shared aggregation and CSV code lives in `packages/shared/src/reports.ts`; Hono fetches account-scoped canonical inputs in `apps/api/src/routes/careReports.ts`. Clients render the same response instead of calculating conflicting totals.

## Policies

- Dates are inclusive local calendar dates. Care records retain their canonical calendar date; appointment instants are projected from the appointment timezone into the account timezone. Previous comparison periods have the same day count immediately preceding the selected range.
- Activity durations: Study comes only from canonical Daily Log study sessions. Fitness and Reading come from completed canonical Self-Care records. Schedule projections and mirrored Self-Care Study records never add minutes. Other supported Daily Log categories count once by source ID. Sleep is shown separately, not included in active time. Independently entered unlinked records cannot be semantically deduplicated beyond this documented source policy.
- Habit completion = completed / scheduled occurrences through today. Past scheduled dates with no completion are misses; off days and paused dates are not misses. The longest streak is labelled within the selected range, not a fabricated lifetime streak. Schedule history is reused.
- Health latest/min/max/average use actual observations in the selected range. Body-weight/body-fat measurements may come from canonical Fitness measurement records. Missing days remain null/gaps. Different units have separate graphs/axes; the Activity Trend compares minutes only.
- Sleep excludes plans and explicitly excluded logs. Average/best/shortest values describe recorded entries. Variability is the standard deviation of recorded durations. Quality is recorded categorical data. REM/deep/light series appear only when actual stage values exist; no stages are inferred.
- Water is converted from ml to L; daily average divides selected-range intake by inclusive day count. Goal achievement uses recorded intake / (saved or explicitly labelled default daily goal × selected days). Days-at-goal count daily totals meeting that goal.
- Food calories and macros come only from persisted valid food values. Missing macro fields are unavailable, not estimated. Reading pages and minutes come from canonical completed sessions, excluding annotations/goals records.
- Appointments count canonical records by status; upcoming and past-due planned counts use the account-local current time. Recorded medicine adherence uses taken / taken, skipped and due planned doses, with absent denominators unavailable. No clinical health score is manufactured.

## Exports and evidence

CSV is long-form: source ID, date, timezone, selected range, category, metric, value, unit, status and optional title. One source can legitimately have different metric rows (for example systolic and diastolic); that is not duplicate duration. Quoting, UTF-8 BOM, CRLF and formula-prefix escaping are shared between platforms. Source records, stages and nutrients retain their units and statuses. PDF is not implemented and no PDF button claims otherwise.

Actual fixture checks include 90 canonical study minutes on both platforms; 45 initial workout minutes plus a 35-minute Android-created completed workout = 80 minutes on web/native; actual Android-created sleep entries; 12 recorded Reading pages/30 minutes; 120/80 mmHg, 72 bpm, 68.5 kg and 18% body fat; water 1750 ml edited on web to 3500 ml = 0.5 L/day across seven days on Android; deleted food source removes 650 kcal on both platforms. Exact fixture values are evidence, not application defaults.

Larger synthetic input: 10,000 source records preserve totals, unique identities and no spurious active-time contribution. Full production-volume memory/CPU profiling, every DST transition and every arbitrary manual duplicate-entry scenario remain NOT TESTED.
