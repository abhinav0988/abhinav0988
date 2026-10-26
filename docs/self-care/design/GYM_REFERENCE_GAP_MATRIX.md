> Latest verification (2026-10-19 UTC): [Final Gym acceptance report](../qa/GYM_FINAL_ACCEPTANCE.md) and [fresh 11-layout comparison](evidence/gym/acceptance-2026-10-19/reference-comparison.html). Final regressions: API 247, Android 288, browser 12 PASS. Functional PASS in tested local scope; visual PARTIAL. Earlier results below are historical evidence.

# Gym reference gap matrix

Current primary: `Gym & Fitness Dashboard UI Wireframe(3).png`. The actual [supplied board](evidence/gym/reference-board.png) was inspected across all eleven numbered layouts. Revision (4) is superseded; no missing-reference blocker remains. [Initial pre-implementation audit](GYM_REFERENCE_GAP_MATRIX_INITIAL.md) is retained separately.

Statuses distinguish functional verification from visual composition. A route rendering alone is not a PASS. All supported records use the existing Hono/D1 contracts; no migration or production changes.

## 1 Web Gym Dashboard

- Implementation/interactions/backend: **PASS**. Visual match: **PARTIAL**, without a pixel-perfect claim.
- Implementation: `GymDashboard.tsx` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Hero, six real KPIs, workout/media timeline, weekly charts, body values, six actions, goals; BMI/lean-mass sample data not invented.
- Actual evidence: [web-1440-dashboard.png](evidence/gym/web-1440-dashboard.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## 2 Web Exercise Library

- Implementation/interactions/backend: **PASS**. Visual match: **PASS**, without a pixel-perfect claim.
- Implementation: `GymDashboard.tsx / GymMedia.tsx` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Search/category/muscle filters, ten correct photos, details/add/custom. Existing Sheet replaces permanent docked column.
- Actual evidence: [web-final-library-chest.png](evidence/gym/web-final-library-chest.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## 3 Web Add/Log Workout

- Implementation/interactions/backend: **PASS**. Visual match: **PASS**, without a pixel-perfect claim.
- Implementation: `GymDashboard.tsx GymForm` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Date/name/type/duration, per-set values, add/remove, notes, persisted saves/completion; timed duration remains server-owned.
- Actual evidence: [web-workout-filled.png](evidence/gym/web-workout-filled.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## 4 Android Gym Dashboard

- Implementation/interactions/backend: **PASS**. Visual match: **PASS**, without a pixel-perfect claim.
- Implementation: `GymScreens.tsx GymDashboard` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Dedicated ring, period tabs, summaries, real workout photos, actions and navigation.
- Actual evidence: [android-light-01.png](evidence/gym/android-light-01.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## 5 Android Start Workout

- Implementation/interactions/backend: **PASS**. Visual match: **PASS**, without a pixel-perfect claim.
- Implementation: `GymScreens.tsx GymWorkout` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Server timer, next exercise, pause/resume, rest, completion and app restart recovery.
- Actual evidence: [android-final-active-workout.png](evidence/gym/android-final-active-workout.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## 6 Android Exercise Library

- Implementation/interactions/backend: **PASS**. Visual match: **PASS**, without a pixel-perfect claim.
- Implementation: `GymScreens.tsx GymLibrary / GymUI.tsx` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Search, eight categories, six distinct anatomical muscle filters, ten bundled photos and custom image retrieval.
- Actual evidence: [android-final-library-chest.png](evidence/gym/android-final-library-chest.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## 7 Android Exercise Details

- Implementation/interactions/backend: **PASS**. Visual match: **PARTIAL**, without a pixel-perfect claim.
- Implementation: `GymScreens.tsx GymExerciseDetail` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Correct large photo/equipment/primary muscle, add/history and custom instructions. Verified built-in coaching/secondary metadata absent.
- Actual evidence: [android-light-04.png](evidence/gym/android-light-04.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## 8 Android Log Set

- Implementation/interactions/backend: **PASS**. Visual match: **PASS**, without a pixel-perfect claim.
- Implementation: `GymScreens.tsx GymLogSet` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Load/reps/unit controls, set list, atomic save, duplicate/version guards; own Undo then re-save version bug corrected.
- Actual evidence: [android-undo-resave-persisted.png](evidence/gym/android-undo-resave-persisted.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## 9 Android Workout History

- Implementation/interactions/backend: **PASS**. Visual match: **PASS**, without a pixel-perfect claim.
- Implementation: `GymScreens.tsx GymHistory` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Real logs, date/type filters, counts/duration/calories, detail navigation and empty state.
- Actual evidence: [android-light-06.png](evidence/gym/android-light-06.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## 10 Android Progress

- Implementation/interactions/backend: **PASS**. Visual match: **PARTIAL**, without a pixel-perfect claim.
- Implementation: `GymScreens.tsx GymProgress` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Recorded weight/fat/circumferences, frequency/time/calorie series, date ranges, Current/Start/Change; selector replaces compact reference tabs.
- Actual evidence: [android-light-07-bottom.png](evidence/gym/android-light-07-bottom.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## 11 Android Gym Goals

- Implementation/interactions/backend: **PASS**. Visual match: **PASS**, without a pixel-perfect claim.
- Implementation: `GymScreens.tsx GymGoals` in the corresponding web self-care or native fitness folder.
- Behavior / remaining difference: Frequency, weight/fat/circumference/time targets with real progress and lifecycle. Unavailable lean-mass target is excluded.
- Actual evidence: [android-light-08.png](evidence/gym/android-light-08.png).
- Coverage: API Gym integration tests, native Gym component tests, Playwright Gym/workout suites and actual browser/emulator flows; exact scenario links are in [functional regression](GYM_FUNCTIONAL_REGRESSION.md).

## Data and bugs

Read-only starter retrieval creates no history. Auxiliary goal/measurement items are excluded from workout totals. Existing file ownership, version conflicts, operation IDs, schedule sources and server timers are preserved. Fixed: atomic set values/completion, cached-editor loading, active scheduled-source preservation, generic muscle art, same-file upload retry, failed-image replacement state and Undo/re-save using its own outdated version.

BMI requires unavailable height, lean-mass targets require unavailable lean-mass records, and verified coaching content is not fabricated. Native forced missing-image/offline-upload runtime cases remain NOT TESTED.
