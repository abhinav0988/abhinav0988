# Reports web QA

Verification: 22–23 October 2026 (Asia/Riyadh). Existing ProgressStack architecture; local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations.

PASS — dedicated Reports Playwright suite: 2/2. Combined Reports and existing Self-Care regression: 7/7 (Reports scenarios overlap, so these are not nine distinct tests). Responsive sweep includes 360/390/768/1024/1280/1440/1920 widths. Typechecks, repository lint and web production build pass.

Executed actual synthetic-account stages: source seeding, each report category, custom category selector, all supported range presets/custom validation/reset, selected-range CSV download, API outage/retry, empty account, Productivity range propagation, existing Financial navigation, Android-created workout/sleep visibility, actual web habit checklist completion, source water edit and food deletion. Each stage JSON and screenshot is in `design/evidence/reports`.

The old generic Reports smoke assertions failed because the action changed from Export Report to explicit Export CSV and KPI markup became report-specific. Tests now assert the actual dedicated export action, descriptive filename and KPI container. Rerun passes; the first failure log is preserved. Other initial issues included a pie-click type mismatch, screenshot capture before selected-tab commit, chart entrance animation timing, and using a Health body-fat fixture where that field belongs to Fitness measurements. These were corrected without weakening production validation.

The custom category selector clears stale subchart selection. Exports are disabled while invalid, fetching or in error. Rolling presets resolve against the current account day; explicit custom ranges retain their dates. Productivity receives a valid incoming custom range rather than silently resetting it.

Visual status PARTIAL: original SVG hero and premium layout exist; exact board typography/artwork/chrome fidelity is not claimed. CSV file validation is real. PDF is outside the currently implemented export support, not a decorative action.
