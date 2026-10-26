# Gym final acceptance verification

**Functional acceptance: PASS for the exercised local website/API and Android emulator scope. Visual reference acceptance: PARTIAL.** The three existing visual qualifications are retained. No supported workflow failed after the identified test-fixture issues and scoped native recovery issue were corrected. No deployment, commit, push or persistent migration was performed.

Primary reference: `Gym & Fitness Dashboard UI Wireframe(3).png`, preserved as the [supplied board](../design/evidence/gym/reference-board.png). This is an acceptance review of the existing implementation, not a replacement of completed components.

## Evidence and source identity

All seven requested reports, the existing comparison HTML and actual screenshot files were reviewed. Earlier screenshots are useful historical evidence, but their correspondence to an exact source revision was not cryptographically recorded. Fresh captures close that provenance gap.

- [Fresh eleven-layout comparison](../design/evidence/gym/acceptance-2026-10-19/reference-comparison.html) and [rendered comparison](../design/evidence/gym/acceptance-2026-10-19/reference-versus-actual.png).
- [Initial source fingerprint](../design/evidence/gym/acceptance-2026-10-19/source-before.json), [scoped recovery-fix fingerprint](../design/evidence/gym/acceptance-2026-10-19/source-recovery-fix.json) and [final fingerprint/evidence index](../design/evidence/gym/acceptance-2026-10-19/source-after.json).
- Working-tree file bytes, including uncommitted files, were hashed; Git HEAD alone was not treated as the source version. The baseline covers 396 source, asset and configuration files.
- Application/assets remained unchanged through the initial acceptance workflows. The only subsequent product-source change is the native set editor's conflict presentation and explicit reload action in `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx`; its native regression test also changed. No backend, shared contract, asset, schema or normal layout was rebuilt.
- The final native captures were repeated after the recovery fix and explicit Metro reload. Web/backend source and media bytes remained unchanged across the run. Earlier pre-fix conflict screenshots are historical; the post-fix screenshots below are the final outcome.
- Evidence uses the synthetic local `@example.test` account, localhost website/API and API-35 Android emulator. The run folder uses the UTC audit date; the account's Asia/Kolkata day had already advanced to **20 October**, which is correctly reflected in new record dates. Credentials/tokens are not stored in this report or the evidence manifests.

## Ten repeated critical workflows

1. **Web creation → Android read: PASS.** A new planned workout with a Bench Press set was saved through the website. Android displayed that exact record. [Web creation](../design/evidence/gym/acceptance-2026-10-19/web-create-results.json), [Android read/edit/set/restart outcomes](../design/evidence/gym/acceptance-2026-10-19/android-flow-results.json).
2. **Android edit → website read: PASS.** The workout title changed on Android, an exercise was added, and the website read the same saved values. Assertions use the new acceptance record IDs, rather than matching an old QA record. [Website reconciliation/completion](../design/evidence/gym/acceptance-2026-10-19/web-acceptance-complete.json).
3. **Custom photograph upload → both platforms: PASS.** The website uploaded an actual WebP, saved its returned object key, reloaded its library image, and Android displayed it in list and details. [Web upload](../design/evidence/gym/acceptance-2026-10-19/web-acceptance-create-media.json), [Android media verification](../design/evidence/gym/acceptance-2026-10-19/android-acceptance-replace.json).
4. **Replace/remove photograph → persistence: PASS.** Android selected another actual device file, uploaded a new key and retained the replacement after force-stop/restart. The website retrieved that key, rendered it, and its downloaded bytes matched the chosen image. Android removal survived restart; a fresh website load showed null association and the correct muscle fallback. [Website replacement/byte check](../design/evidence/gym/acceptance-2026-10-19/web-acceptance-replaced.json), [native removal](../design/evidence/gym/acceptance-2026-10-19/android-acceptance-remove.json), [website removal](../design/evidence/gym/acceptance-2026-10-19/web-acceptance-removed.json).
5. **Start → pause → resume → app restart: PASS.** Both paused and running restart paths were exercised. Running restart preserved the server's `startedAt`; paused wall time did not reset or become elapsed training time. [Critical native results](../design/evidence/gym/acceptance-2026-10-19/android-acceptance-critical.json), [running-after-restart capture](../design/evidence/gym/acceptance-2026-10-19/android-running-after-restart.png).
6. **Record set → Undo → edit → re-complete: PASS.** The same set was undone and re-completed with persisted **62 kg × 13 reps**. The editor consumed its own successful action's returned version, avoiding self-conflict. [Critical native results](../design/evidence/gym/acceptance-2026-10-19/android-acceptance-critical.json).
7. **Concurrency/stale rejection: PASS.** A real remote edit advanced the version while Android held unsaved weight 63. The save was rejected and server weight stayed 62. Unsaved input remained until explicit reload. The scoped fix now shows one error and a clearly labelled reload action; reload fetched the saved values and the next save succeeded. API tests also exercise simultaneous actions yielding success/conflict and ownership rejection. [Final native conflict/reload result](../design/evidence/gym/acceptance-2026-10-19/android-acceptance-recover.json), [single-error capture](../design/evidence/gym/acceptance-2026-10-19/android-stale-conflict-post-fix.png), [explicit reload capture](../design/evidence/gym/acceptance-2026-10-19/android-explicit-reload-post-fix.png).
8. **Completion → history/progress/goals: PASS.** Website completion reached native details, history and progress. The exact new goal's displayed **1/6, 17%** matched persisted completed logs; measurement/goal items did not inflate the count. [Native completion](../design/evidence/gym/acceptance-2026-10-19/android-acceptance-completed.json), [goal count/percentage assertion](../design/evidence/gym/acceptance-2026-10-19/web-acceptance-insights.json), [record snapshots](../design/evidence/gym/acceptance-2026-10-19/acceptance-records.json).
9. **My Schedule/Reports synchronization: PASS.** My Schedule linked to the completed source record and opened actual details; summary counts matched real completed logs and insights used the recorded measurement. Auxiliary items were excluded from workout totals. [Schedule/report outcomes](../design/evidence/gym/acceptance-2026-10-19/web-reconciliation-active-results.json).
10. **Repeated saves/network failure: PASS.** A browser save was allowed to commit, then its response was deliberately lost. Retrying reused the operation ID and produced exactly **one** workout. The regression suite also repeated failed-network recovery, stale browser edits, invalid-photo upload/retry and timer/rest reload behavior. [Lost-response idempotency](../design/evidence/gym/acceptance-2026-10-19/web-acceptance-retry-save.json).

## Backend functionality — PASS

Existing Hono/Workers/D1 routes, set projection and authenticated file storage were reused. Ownership, input validation, operation identities, atomic set values/completion, version conflicts, lifecycle transitions, real recorded metric calculations and active scheduled-source preservation passed. Goal/measurement items stay outside workout totals. The timer remains server-owned; no replacement page-local lifecycle or schema was introduced.

The existing metric periods are trailing seven/thirty-day ranges as implemented by the shared range/goal helpers. No unavailable calorie, weight, body-fat, BMI, lean-mass or coaching data was manufactured.

## Website functionality — PASS

The three web compositions, search/category/muscle controls, correct media, add/log/edit/remove operations, custom upload/replacement/removal, record persistence, history, charts, goals, schedule/report sources and error recovery were verified with actual browser interactions. Desktop/narrow capture checks decoded all ten exercise photos and checked main-content overflow. The normal application shell and sheet navigation are retained.

## Android functionality — PASS

All eight dedicated screens were captured in light/dark, rather than treating route existence as sufficient. Actual UI interactions verified set editing, Undo/re-completion, safe stale rejection/recovery, native picker uploads, restart persistence, running/paused timers, completion and related history/progress/goals. [Final layout and six-filter outcomes](../design/evidence/gym/acceptance-2026-10-19/android-acceptance-layouts.json).

## Eleven-layout visual review

Functional outcomes are PASS for supported behavior in every layout. Visual status remains:

1. Web Dashboard: **PARTIAL** — supported real panels present; qualification 1 below retained.
2. Web Exercise Library: **PASS**, with the documented existing sheet presentation.
3. Web Add/Log Workout: **PASS**.
4. Android Gym Dashboard: **PASS**.
5. Android Active Workout: **PASS**; the comparison uses a genuinely running QA session, not a staged timer label.
6. Android Exercise Library: **PASS**.
7. Android Exercise Details: **PARTIAL** — qualification 2 retained.
8. Android Log Set: **PASS**, including the post-fix recovery state.
9. Android Workout History: **PASS**.
10. Android Progress: **PARTIAL** — qualification 3 retained.
11. Android Goals: **PASS** for supported personal target metrics; the long-title visual observation below remains open.

The active-session and completed-history screenshots use separate actually exercised QA records, identified in [capture metadata](../design/evidence/gym/acceptance-2026-10-19/capture-workouts.json). All new native normal layouts were recaptured after the small recovery fix. No numerical pixel-perfect score is claimed.

## Exercise image accuracy and anatomy — PASS

[Current asset contact sheet](../design/evidence/gym/acceptance-2026-10-19/exercise-asset-review.png) was visually inspected. Each of the ten distinct photographs corresponds to its exercise/equipment: flat barbell press, incline dumbbell press, upright dumbbell shoulder press, high-cable pulldown, low-cable row, dumbbell curl, cable pushdown, barbell squat, leg-press machine and forearm plank. This establishes descriptive correspondence, not certification of exercise technique.

Chest/Back/Shoulders/Arms/Legs/Core use six original consistent vector assets, respectively highlighting pectorals, posterior back, deltoids, arms, legs and abdominal regions. Each was selected again on the emulator with matching exercises. Source hashes preserve the reviewed asset identities; the existing original-media/provenance inventory remains applicable. No reference-collage photograph was reused as an application asset.

## Three retained visual qualifications

These remain deliberate implementation qualifications carried forward under this acceptance instruction; they are not silently promoted to pixel-perfect PASS:

1. **Dashboard/Body Stats and sample health metrics:** only supported persisted measurements and personal targets are shown. Last weight-record date replaces unavailable BMI; unsupported lean-mass kg targets and sample-only warm-up/history values are not fabricated.
2. **Exercise Details coaching/secondary-muscle content:** primary muscle, equipment, actual photographs, saved custom instructions and associated history work. A verified built-in instruction/secondary-muscle dataset is unavailable, so the reference's coaching content is not invented.
3. **Android Progress composition:** the native metric selector replaces compact reference metric tabs to accommodate the supported measures and touch targets. Real charts, period/date controls and Current/Start/Change are present; change remains absent with fewer than two records.

Original hero/athlete subjects, app shell, touch sizes and sheet/date-control choices remain the previously documented stylistic differences within those comparisons. The request to retain existing qualifications is recorded here; this report does not assert a new production visual sign-off on the user's behalf.

A nonblocking visual defect remains with unusually long goal names: the synthetic acceptance title overflows the native goal-card title line in the captured evidence. This is separate from the three retained design qualifications, is not claimed as accepted by the user, and should be corrected before claiming complete visual parity. Goal values and editing remain functional.

## Defects found, corrected and rechecked

- **UTC versus account-local test fixtures:** the initial API run was 243/245 and browser run 11/12. Two recurrence tests and the Gym browser test assumed UTC while the account-local day had advanced. The product correctly used the account timezone. UTC-specific API fixtures now explicitly select UTC; the browser fixture derives its day from the account preferences. Two additional Gym tests cover opposite sides of UTC. No production timezone behavior was changed and no test was skipped.
- **Native conflict recovery UX:** the stale set error appeared twice and lacked inline recovery. A scoped change now renders it once and provides `Reload saved set`, with explicit notice that reload replaces unsaved values. Unsaved edits remain until the user chooses reload. A new native regression test and actual post-fix emulator workflow passed. Backend concurrency protection is unchanged.

**Open observed functional defects: none in the exercised scope.** The discovered native UX issue is resolved, not relabeled as an accepted visual difference.

## Final regression results

- Backend/D1/API: **247 tests, 20 files PASS**, including ten Gym cases.
- Android components: **288 tests, 18 suites PASS**, including seven focused Gym regressions.
- Browser: **12/12 scenarios PASS** after repairing the date fixture; uses `--no-deps` to preserve the existing cross-device account.
- Workspace typecheck: PASS. Workspace lint: PASS. Expo lint: PASS. Web production build: PASS. Diff whitespace validation: PASS.
- [Run summary and initially observed failures](../design/evidence/gym/acceptance-2026-10-19/verification-results.json) distinguish initial failures, their causes and final outcomes. Actual runtime stage JSON files and screenshots are linked above.

## Release decision and limits

**No observed functional release blocker remains in the tested local web/API and Android-emulator scope.** Functional acceptance is PASS; visual reference acceptance stays PARTIAL with the same three retained qualifications. Do not interpret this as an unqualified production/release-binary certification.

Not independently tested: signed Android release APK, physical-device/camera behavior, native forced-404 image download/offline upload failure, production infrastructure/storage and production deployment. Browser network-failure/lost-response cases, private-file byte identity, native successful upload/removal/restart and actual native stale API failure/recovery were exercised. These untested configurations remain explicit coverage limits.

Only scoped synthetic acceptance records were used and cleaned up after evidence collection; other pre-existing QA/user work was preserved. Independent regression fixtures remain in the isolated QA account; cleanup deliberately did not delete them broadly. The local image-storage system retains unreferenced upload objects under its existing lifecycle. No production data, contract/schema change, persistent migration, deployment, commit or push was made.
