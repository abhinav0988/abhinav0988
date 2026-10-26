# Sleep reference parity

Current implementation has one dedicated web dashboard and eight dedicated Android layouts. Functional verification, OS delivery and visual reference status are separately recorded in [final acceptance](../qa/SLEEP_FINAL_ACCEPTANCE.md). [Actual comparison](evidence/sleep/reference-comparison.html), [asset inventory](SLEEP_IMAGE_ASSET_INVENTORY.md), [baseline gap audit](SLEEP_REFERENCE_GAP_MATRIX.md).

## Nine layouts

1. Web Sleep Dashboard — functional PASS in exercised scope; visual PARTIAL. Six real-data KPIs, original sleeping-person hero, duration ring, reported stages, trend/target, quick actions, recorded factors, real plans/reminders and insights. The reference's clinical score and unmeasured stage timeline are unavailable rather than invented.
2. Android Dashboard — functional PASS; visual PARTIAL. Today/Week/Month, actual ring/streak/quality/bed/wake and reported deep sleep, plan and navigation. Quality replaces unsupported score; the shared original hero appears as a compact illustration.
3. Android Log Sleep — functional PASS; visual PARTIAL. Native pickers, explicit wake-date semantics, quality, optional latency/notes/factors/stages, analytics toggle and stable bedtime reminder association. Additional dates/timezone live in the advanced section.
4. Android Sleep History — functional PASS; visual PARTIAL. Day/Week/calendar-month, month navigation, actual duration/quality, excluded-log labels and details navigation.
5. Android Sleep Details — functional PASS; visual PARTIAL. Actual duration/quality, bed/wake/latency/notes and recorded stage values. Clock interval is shown; a physiological stage timeline is not invented.
6. Android Sleep Trends — functional PASS; visual PARTIAL. Week/30-day/year ranges, actual daily bars, saved target and computed average/best/shortest/consistency. Unsupported clinical score is omitted from metric tabs; reported Deep/REM remain supported.
7. Android Sleep Settings — functional PASS for supported settings; visual PARTIAL. Stable bedtime/wake rules, permission action, actual account quiet hours/goal/time display. No active device-integration toggle. Quiet hours are app/account behavior, not Android system DND.
8. Android Sleep Insights — functional PASS; visual PARTIAL. Descriptive duration/goal/bedtime variation/quality and actual factors with informational tips. No clinical score, causal inference or diagnosis.
9. Android Sleep Tips — functional PASS; visual PARTIAL. Illustrated, filtered, source-linked factual details. A native category selector replaces the compact reference chips for readable touch targets.

## Calculation definitions

New dedicated forms store the record on the wake date, with explicit `bedDate`, `wakeDate`, `bedtime`, `wakeTime` and IANA timezone. Existing legacy date semantics are retained. Server time conversion handles DST, rejects nonexistent local times and subtracts recorded latency. Reported deep/REM/light totals cannot exceed time asleep. Unrecorded latency/quality/stages remain absent.

Trends sum distinct saved included records per date. Average is per recorded day, not missing nights treated as zero. Best/shortest are recorded daily totals. Bedtime variation is the smallest clock-face arc spanning recorded bedtimes, so midnight is handled correctly. Consistency counts bedtimes within 30 minutes of the sample's typical (median unwrapped) bedtime, with the denominator shown. Streak counts consecutive recorded included days through today, or yesterday before a new night is recorded. These descriptive definitions are not health scores. Analytics-excluded records remain in history but are excluded from shared summaries/insights and dedicated aggregates. Plan activities never contribute sleep minutes.

## Intentional adaptations

Existing ProgressStack shell, side sheets, native typography/safe areas, touch spacing, date/select dialogs and in-content stack navigation are retained. Native cards/long forms are taller than the compact collage; navigation is not a newly introduced fixed reference bottom bar. The original illustration differs in subject details. Data-dependent missing metrics and synthetic QA names differ from the board's sample activity. These differences are disclosed, not newly approved by the user and not called pixel-perfect.

No redundant Sleep table, persistent migration, deployment, production change, commit or push.
