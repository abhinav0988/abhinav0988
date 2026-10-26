> Latest verification (2026-10-19 UTC): [Final Gym acceptance report](../qa/GYM_FINAL_ACCEPTANCE.md) and [fresh 11-layout comparison](evidence/gym/acceptance-2026-10-19/reference-comparison.html). Final regressions: API 247, Android 288, browser 12 PASS. Functional PASS in tested local scope; visual PARTIAL. Earlier results below are historical evidence.

# Gym functional regression

19 October 2026. **Supported, exercised workflows: PASS. Visual parity: PARTIAL.** The active reference is the available supplied `Gym & Fitness Dashboard UI Wireframe(3).png`; the previous revision-(4) blocker no longer applies. This report distinguishes observed runtime results, automated tests and remaining untested cases.

## Architecture and persisted state

- Shared catalog, tokens, anatomical paths, metric/goal math: `packages/shared/src/fitness.ts`; auxiliary role validation: `selfCare.ts`; atomic set inputs: `careWorkflows.ts`.
- Hono workflow implementation: `apps/api/src/routes/careWorkflows.ts`; summary/measurement aggregation: `careInsights.ts` and `selfCare.ts`; pending-routine preservation: `apps/api/src/lib/selfCareRoutines.ts`.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx`, `GymMedia.tsx`, existing self-care page, media and mutation hooks.
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx`, `GymForm.tsx`, `GymUI.tsx`, eight `gym-*.tsx` routes.
- D1: existing `care_entries` holds saved exercise items, logs, role details, real R2 keys and JSON sets. Existing set projection is updated by the existing database trigger. No new schema or migration.
- The server owns workout timestamps, accumulated elapsed time, lifecycle transitions and rest deadlines. Client intervals only repaint the persisted session. Start/pause/resume/complete/cancel remain existing workout-action operations.
- Weight/reps/unit/completion now update atomically with one version check. Stale or duplicate concurrent actions receive 409. Retry operation IDs remain in the existing records flow.
- Goal/measurement items do not count as workouts, inventory exercises or elapsed training. Scheduled running/paused workouts survive source exercise edits/deletion.

## Cross-platform acceptance scenarios

1. Web creates a workout with a real Bench Press set; Android reads it: PASS. [Web creation](evidence/gym/web-create-results.json), [native flow](evidence/gym/android-flow-results.json).
2. Android changes the same workout title; web reads the changed title: PASS. Same result files plus [web verification](evidence/gym/web-verify-results.json).
3. Android adds a catalog exercise to that persisted workout: PASS. No history is inserted by merely browsing a catalog.
4. Android saves **62 kg × 13 reps** and completion with one atomic action; web/API read the same values: PASS. No second PATCH/version race.
5. Android pauses, force-stops and reopens the same authoritative session; web sees paused state: PASS. [Restart evidence](evidence/gym/android-paused-after-restart.png). Additional real running-session pause/resume checks: [final panels](evidence/gym/android-final-panels-results.json).
6. Web completes the workout; Android reads completed state: PASS. [Web completion](evidence/gym/web-completed-session.png), [native completed state](evidence/gym/android-web-completion-workout.png).
7. Android edits the saved frequency goal to 6; web/API read target 6 and actual workout progress: PASS. [Goal/measurement results](evidence/gym/android-finish-results.json).
8. Android edits body weight to 69 kg; web, Reports and measurement chart read it without adding workout history: PASS. [Reconciliation](evidence/gym/web-reconciliation-active-results.json).
9. Native custom exercise creation/upload, edit, replacement/removal, list/detail photo and original/replaced photo after restart: PASS. [Creation](evidence/gym/android-photo-results.json), [six final image outcomes](evidence/gym/android-final-image-results.json), [custom deletion and set removal](evidence/gym/android-crud-results.json). Web custom photo creation/replacement/removal, upload retry, refresh and 404 fallback also pass: [five browser outcomes](evidence/gym/web-final-image-results.json).
10. Web confirmed deletion removes the workout from native history after restart and My Schedule: PASS. [Web deletion](evidence/gym/web-delete-results.json), [schedule/history reconciliation](evidence/gym/web-reconciliation-deleted-results.json), [native absence and actual 404/retry](evidence/gym/android-final-delete-results.json).

Synthetic QA records were manipulated only in the local development account. The completed cross-device workout and custom exercise were removed after verification. Goal/measurement fixtures and independent regression-suite fixtures remain local QA data. No production data, migrations, deployment, commit or push.

## Category, image and panel verification

- Chest plus Back/Shoulders/Arms/Legs/Core each selected through actual native illustrated controls: PASS. [Ten outcomes](evidence/gym/android-final-panels-results.json). Each category has its own screenshot `android-final-muscle-{category}.png`.
- Search, empty library, completed-goal empty state, active goals, calorie metric and Year range: PASS, same native results.
- Web Chest/search and all ten decoded photos at 1440/390: PASS. [Capture results](evidence/gym/web-capture-results.json), [image results](evidence/gym/web-final-image-results.json).
- Web progress frequency/calorie metric/year, future-date history empty state and 503 Retry recovery: PASS. [Panel results](evidence/gym/web-final-panels-results.json).
- Missing-workout API 404 and Retry on Android: PASS; no stale timer is displayed for the removed source.
- Private image key ownership/MIME, malformed values, stale changes and cross-account set mutation: PASS in API tests. Browser invalid PDF photo and same-file retry after failed upload: PASS in regression tests.
- Native forced 404 image download and native offline upload failure: **NOT TESTED at runtime**. Shared category fallback and upload error handling are implemented; successful remove-to-fallback and image persistence were exercised. Native camera capture and physical devices: NOT TESTED (the existing document picker is the supported flow).

## Automated regressions

- Full API: **245 tests / 20 files passed**. Includes eight Gym cases for read-only catalog, atomic values/completion and conflicts/ownership, auxiliary roles/insights, custom CRUD, recorded metrics/downward goals, paused timing, image MIME and active scheduled-source preservation. Focused Gym suite rerun after recorded calorie/time series assertions: eight passed.
- Full Android component suite: **287 tests / 18 suites passed**. Six focused Gym tests cover read-only filtering, atomic payload/version, server timer recovery, persisted frequency-goal math reopening an already-fresh cached editor with the latest server snapshot, and Undo followed by immediate re-save. The new Undo regression failed before the fix and passed afterward. The latest full native suite has 287 passing tests.
- Browser: **12 scenarios passed in one combined run** with `--project=chromium --no-deps`, keeping the same native/web QA account. Includes Gym stale-edit/network recovery and media retry, Medicine stale edits/stock Undo, skincare/vaccination/refill flows, food portions, workout reload/My Schedule, rest deadline/Undo, general self-care CRUD and all self-care responsive pages (360–1920 widths).
- Workspace typecheck: PASS. Workspace lint: PASS. Expo lint: PASS. Production web build: PASS. `git diff --check`: PASS. No Android release build was run.

Commands run from the repository root with Node 22:

```sh
pnpm --filter api test
pnpm --filter api test gym-parity.test.ts
pnpm --filter mobile test --runInBand
pnpm --filter mobile test --runInBand gym.test.tsx
pnpm test:e2e --project=chromium --no-deps e2e/smoke/gym-parity.spec.ts e2e/smoke/medicine-parity.spec.ts e2e/smoke/self-care-reference-flows.spec.ts e2e/smoke/self-care.spec.ts e2e/smoke/self-care-workflows.spec.ts
pnpm typecheck
pnpm lint
pnpm --filter mobile lint
pnpm build
git diff --check
```

## Fixes directly demonstrated

The Android cached-editor loading gate, stale set-value/completion version split, discarded active scheduled workout during source changes, generic muscle icons, same-file browser upload retry and failed-image replacement state were corrected. Missing manual calorie data remains absent rather than being estimated. History filters classify legacy unset workout types as Custom consistently with their displayed label. Empty library/history/goals have explicit states.

## Exact remaining gaps

See [component-by-component audit](GYM_MISSING_COMPONENTS.md). Reference (3) is available. BMI, lean-mass kg goals, verified built-in coaching/secondary-muscle metadata are PARTIAL. App shells, original media subjects, touch sizes, sheet navigation and some selector compositions differ from the reference. Therefore the Gym module is **not declared fully design-complete**.

Additional current-request runtime result: [Undo/edit/re-complete](evidence/gym/android-undo-resave-results.json) PASS. Only successful actions from this editor advance its captured version, so unrelated server refreshes still trigger conflict protection. The latest request changed the active reference back to the available board (3); the obsolete missing-reference blocker was removed. API/browser counts above are from the prior full runs against unchanged backend/web code; the new native change was followed by a full native run, typecheck, Expo lint and actual emulator replay.
