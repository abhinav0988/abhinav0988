# Reports Android QA

Verification: 22–23 October 2026 (Asia/Riyadh). Existing ProgressStack architecture; local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations.

The actual NovaPlay_API35 emulator and existing Android development build render eight dedicated Reports layouts. These are separate route compositions, not one generic dashboard with renamed headings.

PASS — real emulator capture of Reports Home, Health, Fitness, Sleep, Habits, Appointments, Study & Reading, Nutrition & Water. Subtab evidence includes Weight, Body Composition, Reading and Calories. Native values are checked against the account's canonical report response for the same custom dates.

PASS — custom dates were chosen through the installed Android calendar picker; the range and 90-minute Study value survived force-stop/restart. Native CSV sharing opened Android's real system chooser; the actual cache CSV was inspected for canonical source ID, range, timezone, headers and 90-minute duration.

PASS — Android-created completed workout and sleep sources persisted; the report and browser reflected them. Android reflects completion from the real web habit checklist, a real web water-form edit, and canonical food deletion. PASS — switching to an empty account shows zero Study time, then restoring the original account restores its isolated report data (`android-empty-results.json`).

Native component cases cover routing, real/missing values, unsupported Steps, filtered CSV, custom range restoration, rejected API calls, and rolling presets recalculated against the account's current day. Full final counts and hashes are in the manifest and native regression log; mocked API failures are distinct from real emulator network failure.

Initial picker automation incorrectly assumed a Material text-entry mode and tapped labels rather than accessible controls. It now uses the installed platform calendar and real form fields. The workout source test was corrected to the existing dedicated Log Workout screen and completed status. Failure screenshots remain evidence of failed attempts, not accepted screens.

Visual status PARTIAL: existing native typography/touch sizes and icon family differ from the board; safe-area navigation and honest empty/missing states are retained. Physical-device rendering, every accessibility setting and live emulator network-loss/fault injection are NOT TESTED unless separately recorded.
