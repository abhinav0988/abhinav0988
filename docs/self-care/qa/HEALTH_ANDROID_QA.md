# Health Android QA

PASS — actual installed Android app in API35 NovaPlay emulator, running Expo SDK57 development bundle against local API. Isolated synthetic account shared with browser.

PASS — all eight dedicated routes captured, with exact native title/heading assertions. `apps/mobile/scripts/health-parity-qa.py` is the reproducible driver. Evidence: android-dashboard, add-record, record-details, vitals, medicines, appointments, timeline, insights PNGs.

PASS — native Save taps create one BP record; browser-edited 67.9 kg is read in the actual Weight field; native BP edit 118/78 persists after force-stop/restart. Native share-sheet and deleted-document checks are recorded separately in per-stage results.

PASS — 23 native component suites, 391 tests; native lint/typecheck. Existing health test now supplies canonical entry measurements instead of mocking an unused insights endpoint.

PARTIAL — native PDF display delegates to installed Android apps. Inline cached image preview implemented but native upload outage/retry, permission revocation, all status-control combinations and accessibility/font scaling have not received exhaustive runtime coverage. Medicine/appointment editing continues through established source detail screens.

Automation corrections: input helper must select actual EditText by accessibility label; tapping a visible label opens keyboard without editing. Deleted-record assertion uses capitalized display error. These are retained as failed attempts, not counted as product failures.

PASS — actual authenticated image preview captured as android-image-report.png. Native system document picker replacement has its own android-upload-results.json.

Current refresh: the installed app was reconnected to Metro on port 8082 using an emulator-only debug preference and ADB forwarding. Native input automation now reads the class attribute from the live UI hierarchy helper, selecting actual EditText fields. A no-history deep-link save could issue an unhandled Back action; its development warning intercepted later touches. Health vitals saves/deletes and the shared source editor now use a dashboard fallback when no back stack exists. A regression test verifies the fallback. No native package/dependency changes were required.
