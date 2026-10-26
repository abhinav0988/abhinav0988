# Reports reference parity

Verification: 22–23 October 2026 (Asia/Riyadh). Existing ProgressStack architecture; local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations.

Primary board: `progressDesign/ProgressStack Health Analytics Dashboard.png` and the supplied Reports attachment. The named `(3)` variant was not present. The reference supplies one desktop dashboard and eight Android layouts.

Visual status: PARTIAL / reference-inspired; exact pixel parity is not claimed. All nine compositions exist as actual web/native screens. Desktop includes the original standalone report/desk hero, eleven category controls, eight KPI cards, multi-series activity minutes, stacked habit-category completions, recorded sleep with optional goal, health measurements, deterministic insights and an interactive time donut. Missing clinical scores are explicitly unavailable.

The seven dedicated native detail routes and Reports Home have independent compositions, native segmented controls/pickers, semantic graph colors and unit-labelled graphs. Health has Vitals/Weight/Body Composition; Fitness has Workouts/Steps/Calories (Steps honestly unavailable); Habits has Overview/Categories/Streaks; Study has Study/Reading/Topics; Nutrition has Food/Water/Calories. Sleep and Appointments have their own metrics and charts. Native navigation respects Android gesture insets.

Intentional differences: existing sidebar/header dimensions are preserved; native cards and touch targets are larger; the ring represents supported habit completion, never a fabricated clinical score. Sparse recorded measurements show gaps or individual points rather than invented interpolation. Financial and Productivity open existing modules; Productivity receives the selected range. The custom view curates a supported category, not a new financial tracker. CSV is the supported export; no decorative PDF action exists.

Fresh desktop/category/390px screenshots, eight native captures and subtab captures are inventoried in `evidence/reports/current-run-manifest.json`. Web screenshot scripts wait for the selected tab and disable entrance animations so captures cannot masquerade as empty charts or the previous category. Native captures wait for settled data and select the initial reference tab. Development warning overlays and initial failed automation attempts are retained as separate failure evidence, not passed screenshots.

Remaining visual differences include illustration fidelity, typography/density, native icon family and chart-level styling. Measured pixel-difference acceptance and physical-device rendering are NOT TESTED. Chart rendering is not used as proof of aggregation correctness; see the backend and data-accuracy QA reports.
