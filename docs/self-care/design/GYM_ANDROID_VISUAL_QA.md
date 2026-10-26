> Latest verification (2026-10-19 UTC): [Final Gym acceptance report](../qa/GYM_FINAL_ACCEPTANCE.md) and [fresh 11-layout comparison](evidence/gym/acceptance-2026-10-19/reference-comparison.html). Final regressions: API 247, Android 288, browser 12 PASS. Functional PASS in tested local scope; visual PARTIAL. Earlier results below are historical evidence.

# Gym Android visual QA

19 October 2026. Actual `NovaPlay_API35` emulator, Android API 35, installed `com.progressstack.app`, local API and Metro. **Dedicated screens and verified supported workflows: PASS. Exact design parity: PARTIAL.** No iOS work.

## Eight dedicated layouts

The screen numbers below map to reference layouts 4–11. Every screen has fresh light and dark captures; bottom captures cover scrollable content. Implementation routes live in `apps/mobile/src/app/(app)/self-care/gym-*.tsx`; UI lives in `apps/mobile/src/features/selfCare/fitness/`.

1. Gym Dashboard — [light](evidence/gym/android-light-01.png), [dark](evidence/gym/android-dark-01.png). `GymScreens.tsx` GymDashboard: Today/Week/Month, real target ring, time/calories/streak, workout cards and six navigation actions. PASS. Uses dedicated Gym UI, not CareDashboard.
2. Workout — [light](evidence/gym/android-light-02.png), [dark](evidence/gym/android-dark-02.png), [paused after process restart](evidence/gym/android-paused-after-restart.png). GymWorkout: server elapsed ring, next exercise, photographic set cards, lifecycle actions, rest and completion. PASS. The final layout capture uses a current actual running QA session. The earlier [web-completed fixture](evidence/gym/android-web-completion-workout.png) records cross-device completion; the paused capture demonstrates active-session recovery.
3. Exercise Library — [light](evidence/gym/android-light-03.png), [lower list](evidence/gym/android-light-03-bottom.png), [dark](evidence/gym/android-dark-03.png), [Chest filter](evidence/gym/android-final-library-chest.png), [search](evidence/gym/android-final-library-search.png). GymLibrary + GymUI media: shared photos, illustrated muscle filter, category strip, search, create-custom and add/view. PASS.
4. Exercise Details — [light](evidence/gym/android-light-04.png), [lower content](evidence/gym/android-light-04-bottom.png), [dark](evidence/gym/android-dark-04.png), [Bench Press](evidence/gym/android-final-bench-details.png). GymExerciseDetail: large correct photo, equipment, primary muscle illustration, Overview/Instructions/History, add-to-workout and custom editing. PASS for supplied metadata/media; PARTIAL for unavailable verified coaching/secondary groups.
5. Log Set — [light](evidence/gym/android-light-05.png), [lower list](evidence/gym/android-light-05-bottom.png), [dark](evidence/gym/android-dark-05.png), [edited actual values](evidence/gym/android-set-before-save.png). GymLogSet: weight/repetition steppers, unit, completion, set outcomes and Undo. PASS. Actual saved 62 kg × 13 reps was verified on the server and web.
6. Workout History — [light](evidence/gym/android-light-06.png), [dark](evidence/gym/android-dark-06.png). GymHistory: date and type filters, real status, exercise count, duration, recorded calories and source navigation. PASS. Auxiliary measurement/goal items never become workout rows.
7. Progress — [light](evidence/gym/android-light-07.png), [measurement history](evidence/gym/android-light-07-bottom.png), [dark](evidence/gym/android-dark-07.png). GymProgress/GymTrend: recorded measurements, visible single-point graph, ranges, date selection, actual body measurements; frequency/duration/calorie options. PASS for persisted values; PARTIAL for exact reference metric-tab composition. Current/start/change summaries use recorded period data.
8. Gym Goals — [light](evidence/gym/android-light-08.png), [dark](evidence/gym/android-dark-08.png). GymGoals: Active/Completed, add/edit, persisted 1/6 real workout progress and progress bar. PASS for supported metrics; lean-mass kg sample has no backend source and is excluded.

## Muscle assets

`packages/shared/src/fitness.ts` owns the shared 64 × 96 anatomical geometry; `packages/shared/assets/gym/anatomy/` contains six standalone SVG exports. `GymUI.tsx` renders the same paths with react-native-svg. Chest highlights paired front pectorals; Back uses posterior trapezius/lats; Shoulders deltoids; Arms upper arms/forearms; Legs thighs/calves; Core segmented abs/obliques. The illustrated muscle row scrolls horizontally to retain native touch targets. Distinct render: PASS; clinical anatomical precision is not claimed.

## Custom media: actual native interactions

[Results](evidence/gym/android-final-image-results.json): six PASS outcomes.

- [Original photo](evidence/gym/android-final-custom-original.png), [after force-stop/restart](evidence/gym/android-final-custom-restart.png).
- [Replacement preview](evidence/gym/android-final-replacement-preview.png), [saved replacement](evidence/gym/android-final-custom-replaced.png), [replacement after restart](evidence/gym/android-final-replacement-restart.png).
- [Removed photo / fallback](evidence/gym/android-final-custom-photo-removed.png).

The existing document/image picker selected actual device-storage WebP files, the upload response supplied an owned storage key, and saved records were re-read. Android authenticated cache retrieved the image. Replacement/removal did not fabricate a URI. Original creation/upload also has [runtime evidence](evidence/gym/android-photo-results.json). Native CRUD cleanup [passed](evidence/gym/android-crud-results.json).

## Fixes found during actual QA

- Cached edit routes could stay on skeletons because `isFetchedAfterMount` alone was used as a permanent gate. Editors now refetch on mount and gate only while the initial request is actually running. A fresh-cache regression test verifies the newest server snapshot.
- Weight/reps and completion previously could use separate versions. One atomic set-action now saves them together; concurrent versions are rejected.
- Original QA selectors hit text labels rather than input accessibility nodes. Replays now address actual input nodes and verify entered text. Restored form/list scroll positions are reset before selecting controls.
- Failed-image state resets when the selected file changes. Picker MIME and size checks protect the previous saved association on failure.

## Limits

Reference (3) is available and was inspected. The app retains native safe areas, back navigation, standard 44+ dp controls and the existing app shell; it is not a scaled screenshot replica. BMI, lean-mass kg targets, built-in verified technique content, secondary muscle metadata and reference tab composition remain explicitly PARTIAL. Native forced 404/offline-upload behavior has not been independently exercised at runtime; error/fallback code and API guards exist. No full Android release build, physical-device camera capture, or production R2 test was performed.

Additional final runtime evidence: [all six anatomical filters and panel states](evidence/gym/android-final-panels-results.json), [deleted source / actual API 404 with retry](evidence/gym/android-final-delete-results.json), and [final all-screen captures](evidence/gym/android-final-capture-results.json). The final capture uses current surviving QA records after the completed cross-device fixture was deleted, so set titles/counts legitimately differ from earlier acceptance screenshots.

The final progress summary [was exercised in both themes](evidence/gym/android-progress-summary-results.json): Current and Start use recorded values, while Change remains unavailable with only one record. One historical replacement capture includes an Expo development warning toast; the after-restart replacement capture is clean.

Undo followed by immediate re-completion was verified after fixing its captured-version transition: [runtime result](evidence/gym/android-undo-resave-results.json), [persisted set](evidence/gym/android-undo-resave-persisted.png). Full native suite: 287 tests passed.
