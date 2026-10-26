# Reading Android QA

Functional **PASS in exercised API35 emulator scope**; visual **PARTIAL**. Eight dedicated reference screens plus native Library and persisted Session routes. Expo57/RN architecture and existing safe areas, file cache, router and primitives retained. iOS excluded.

## Actual workflows

- Read exact web-created book, formatted note and daily45/monthly4/yearly20 goals.
- Pause the web-started timer through native Session controls. Restart preserves paused elapsedMs; resume/pause increases only active elapsed time; completion stores exact server-owned minutes.
- Upload original QA cover through Android document picker, change title/author, persist key. Website independently matched uploaded bytes.
- Log15 pages/30 minutes, page45→60. Create a Highlight with preserved text and zero annotation minutes; website independently read both.
- Restart after web cover replacement; native private-cache SHA256 matches the actual replacement PNG. Restart after web removal shows the honest fallback. A later upload restores the cover.
- Actual stale-version conflict retains unsaved author. Three rapid native Save taps create exactly one disposable book, then exact cleanup. Reminder save persists enabled state,21:00 and account timezone.
- After final web book deletion, native Library removes it while completed Session and annotation snapshots remain readable.

[Web values/timer pause](../design/evidence/reading/android-pause-results.json), [native upload/edit](../design/evidence/reading/android-cover-edit-results.json), [restart/resume/complete](../design/evidence/reading/android-resume-results.json), [manual pages/highlight](../design/evidence/reading/android-log-note-results.json), [replacement/cache](../design/evidence/reading/android-replacement-results.json), [cache hashes](../design/evidence/reading/android-cover-cache-hashes.json), [removal](../design/evidence/reading/android-removed-results.json), [errors/repeats/reminder](../design/evidence/reading/android-errors-repeat-results.json), [deletion](../design/evidence/reading/android-deleted-results.json).

## Tests and visuals

Full native suite: **354 tests /21 suites PASS**. Final focused Reading suite: **8 PASS** after fallback typography polish. Tests include no invented score, manual create, network-error draft retention, annotation/history separation, type filtering, real averages/categories, persisted daily target and stable goal-save identity. Native typecheck and Expo lint PASS.

All eight layouts captured in light/dark and lower scroll positions. Titles, actual covers, purple progress/ring, original shared hero, real bar chart, forms/goals and notes are compared against the numbered montage in the [comparison](../design/evidence/reading/reference-comparison.html). Long forms scroll to retain native touch targets and explicit fields. Existing in-content navigation replaces the montage fixed bottom bar. Reference search/scan controls are replaced by an unavailable-provider explanation. Monthly/yearly goals use native numeric fields rather than compact +/- buttons.

Initial document-picker QA matched a hidden file entry; corrected to visible bounds. A subsequent development reload interrupted typing; restarting before the test corrected the harness state. Final passing results are separate from retained failure screenshots. Final captures were refreshed after fallback text line-height correction.

Reminder settings persistence was exercised; reading-specific timed OS delivery, force-stop delivery, physical-device/OEM battery policies and release builds are NOT TESTED here. Bookmark persistence is verified by API tests; actual native creation in this run focused on Highlight, while native annotation filtering is covered by component tests. No exhaustive native-control/accessibility audit is claimed.
