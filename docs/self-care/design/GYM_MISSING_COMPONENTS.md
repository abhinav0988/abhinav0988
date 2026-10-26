> Latest verification (2026-10-19 UTC): [Final Gym acceptance report](../qa/GYM_FINAL_ACCEPTANCE.md) and [fresh 11-layout comparison](evidence/gym/acceptance-2026-10-19/reference-comparison.html). Final regressions: API 247, Android 288, browser 12 PASS. Functional PASS in tested local scope; visual PARTIAL. Earlier results below are historical evidence.

# Gym missing-component audit

Audit date: 19 October 2026. **Overall status: PARTIAL.** Functional results and visual parity are separate findings.

The current request explicitly selects `Gym & Fitness Dashboard UI Wireframe(3).png`. Its supplied 11-layout PNG was opened and inspected: [reference board](evidence/gym/reference-board.png). This available board is the active comparison source. The earlier revision-(4) blocker is superseded and no longer applies. No pixel-identical claim is made.

The initial audit is preserved in [GYM_REFERENCE_GAP_MATRIX.md](GYM_REFERENCE_GAP_MATRIX.md). The implementation uses existing care entries, JSON workout sets, file keys and Hono/D1 contracts; no new tables or migrations. All evidence uses local synthetic QA accounts. Existing unrelated work was preserved.

## Component inventory

Each entry records the expected element, current implementations, assets/data dependencies, actual evidence and remaining gap. Paths below are repository-relative.

### 1.1 Illustrated hero — PASS

- Expected: Lavender gym scene, title, subtitle and coral identity.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (ReferenceArt.tsx + SelfCarePage.tsx).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Compact native reference uses a title rather than a desktop hero).
- Assets: packages/shared/assets/gym/hero.webp.
- API / database: No API/database addition.
- Runtime evidence: [web-1440-dashboard.png](evidence/gym/web-1440-dashboard.png).
- Exact gap / qualification: Original artwork has a different pose and scene; not the exact reference character.

### 1.2 Workout KPI — PASS

- Expected: Completed workouts in selected week, with personal target where present.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymDashboard stats from gymStats).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymDashboard ring from persisted frequency goal).
- Assets: Shared fitness.ts.
- API / database: Completed fitness logs + Goal items.
- Runtime evidence: [android-light-01.png](evidence/gym/android-light-01.png).
- Exact gap / qualification: Reference sample 3/5 is not seeded.

### 1.3 Total-time KPI — PASS

- Expected: Actual workout minutes.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymDashboard).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymDashboard).
- Assets: Shared fitness.ts.
- API / database: Server lifecycle persists actual elapsed duration.
- Runtime evidence: [web-1440-dashboard.png](evidence/gym/web-1440-dashboard.png).
- Exact gap / qualification: No substitution of planned duration for a completed timed session.

### 1.4 Calories KPI — PASS

- Expected: Recorded calorie sum or absent state.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymDashboard).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymDashboard).
- Assets: Shared fitness.ts.
- API / database: Existing details.calories only.
- Runtime evidence: [android-light-01.png](evidence/gym/android-light-01.png).
- Exact gap / qualification: No calorie estimation.

### 1.5 Streak KPI — PASS

- Expected: Consecutive completion days.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymDashboard).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymDashboard).
- Assets: Shared fitness.ts.
- API / database: Real completed log dates.
- Runtime evidence: [web-1440-dashboard.png](evidence/gym/web-1440-dashboard.png).
- Exact gap / qualification: No fictional streak/history.

### 1.6 Weight KPI — PASS

- Expected: Latest recorded body weight.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymDashboard).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymProgress + dashboard data).
- Assets: Shared fitness.ts.
- API / database: Completed logs / Measurement items.
- Runtime evidence: [android-light-07.png](evidence/gym/android-light-07.png).
- Exact gap / qualification: No invented starting weight or change.

### 1.7 Body-fat KPI — PASS

- Expected: Latest recorded percentage.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymDashboard).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymProgress measurement history).
- Assets: Shared fitness.ts.
- API / database: Recorded details.bodyFat.
- Runtime evidence: [web-1440-dashboard.png](evidence/gym/web-1440-dashboard.png).
- Exact gap / qualification: No calculated body-fat values.

### 1.8 Today exercise timeline — PASS

- Expected: Real exercises, photograph, set values and completion.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymDashboard gym-timeline).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymWorkout set cards; dashboard workout summary).
- Assets: Ten shared exercise photos.
- API / database: Existing workoutSets JSON and set-action projection.
- Runtime evidence: [android-light-02.png](evidence/gym/android-light-02.png).
- Exact gap / qualification: Warm-up/cool-down rows appear only when actually saved; no seeded sample rows.

### 1.9 Weekly chart — PASS

- Expected: Weight, calories, workouts, body-fat views.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymDashboard + GymChart).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymProgress + GymTrend/BarChart).
- Assets: Shared metric labels and activity aggregation.
- API / database: Recorded measurement items and completed logs.
- Runtime evidence: [android-light-07.png](evidence/gym/android-light-07.png).
- Exact gap / qualification: A single measurement renders one dot. Calorie series is absent when none were recorded.

### 1.10 Body Stats / BMI — PARTIAL

- Expected: Weight, body fat and BMI.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (Weight/fat and latest weight date).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Persisted measurement history).
- Assets: None beyond shared tokens.
- API / database: No height/BMI field exists in current fitness contract.
- Runtime evidence: [web-1440-dashboard.png](evidence/gym/web-1440-dashboard.png).
- Exact gap / qualification: BMI is not shown: height is unavailable. Last measurement date replaces the unsupported sample BMI tile.

### 1.11 Six Quick Actions — PASS

- Expected: Start, log weight/stats, library, goal and progress.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (Six icon actions plus history).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Dedicated navigation actions).
- Assets: Lucide / existing native icon family.
- API / database: Existing records and workflow routes.
- Runtime evidence: [android-light-01.png](evidence/gym/android-light-01.png).
- Exact gap / qualification: Uses the application navigation shell.

### 1.12 Monthly / weekly Goals — PARTIAL

- Expected: Personal progress cards and editing.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymDashboard goal cards).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymGoals active/completed and GymForm).
- Assets: Shared goal math.
- API / database: Goal items: workouts/time/weight/fat/circumferences; frequency period Week or Month.
- Runtime evidence: [android-light-08.png](evidence/gym/android-light-08.png).
- Exact gap / qualification: Workouts, weight and fat supported. Sample muscle-gain kg target is unsupported: no lean-mass measurement contract; it is not relabeled body weight.

### 2.1 Library search — PASS

- Expected: Search actual catalog and custom exercises.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (ExerciseLibrary).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymLibrary).
- Assets: Shared catalog stable IDs.
- API / database: Read-only GET fitness/exercises; custom item entries.
- Runtime evidence: [web-final-library-search.png](evidence/gym/web-final-library-search.png).
- Exact gap / qualification: Opening/searching the library inserts no user history.

### 2.2 Category tabs — PASS

- Expected: All, Strength, Cardio, Core, Flexibility.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (ExerciseLibrary).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymLibrary horizontal categories).
- Assets: Shared catalog metadata.
- API / database: Existing workoutType/muscle details.
- Runtime evidence: [android-final-library-chest.png](evidence/gym/android-final-library-chest.png).
- Exact gap / qualification: Empty categories have an honest empty state.

### 2.3 Muscle strip — PASS

- Expected: Distinct Chest/Back/Shoulders/Arms/Legs/Core.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymMedia SVG).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymUI react-native-svg, selectable illustrated strip).
- Assets: Shared GYM_ANATOMY_LINES / GYM_MUSCLE_PATHS.
- API / database: No API/database requirement.
- Runtime evidence: [android-final-library-chest.png](evidence/gym/android-final-library-chest.png).
- Exact gap / qualification: Original vector anatomy is schematic; not a clinical diagram.

### 2.4 Add / details actions — PASS

- Expected: Photograph, equipment, details and add button per row.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (ExerciseLibrary + Exercise Details sheet).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymLibrary -> GymExerciseDetail / workout library selection).
- Assets: Shared photos and private file keys.
- API / database: Existing entries / workoutSets / version checks.
- Runtime evidence: [web-1440-exercise-details.png](evidence/gym/web-1440-exercise-details.png).
- Exact gap / qualification: Web library is an application sheet rather than a permanently docked panel.

### 3.1 Workout date/name/type — PASS

- Expected: Date, title, Strength/Cardio/Custom options.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymForm).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymForm).
- Assets: Shared fields.
- API / database: Existing care entry date/title/details.
- Runtime evidence: [web-1440-workout-form.png](evidence/gym/web-1440-workout-form.png).
- Exact gap / qualification: Additional Core/Flexibility types retained.

### 3.2 Duration and exercise rows — PASS

- Expected: Duration, set count, reps, load/unit, add/remove.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymForm).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymForm + GymLibrary).
- Assets: Exercise-specific photos.
- API / database: Existing workoutSets JSON; validation; no migration.
- Runtime evidence: [android-workout-edit.png](evidence/gym/android-workout-edit.png).
- Exact gap / qualification: Timed sessions keep server-owned duration; manual planned duration is not authoritative once started.

### 3.3 Notes, completion, save/cancel — PASS

- Expected: Validated persisted entry and cancel.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymForm).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymForm).
- Assets: Existing controls.
- API / database: records operation identities and version conflict handling.
- Runtime evidence: [web-workout-filled.png](evidence/gym/web-workout-filled.png).
- Exact gap / qualification: Unsaved stale edits remain visible with conflict error.

### 4 Dashboard — PASS

- Expected: Today/Week/Month, ring, time/calories/streak, workout, actions.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (Desktop equivalent above).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Dedicated GymDashboard).
- Assets: Shared artwork/tokens.
- API / database: Real logs, measurements and goals.
- Runtime evidence: [android-light-01.png](evidence/gym/android-light-01.png).
- Exact gap / qualification: Uses existing Android touch sizes and app shell, not exact collage dimensions.

### 5 Active Workout — PASS

- Expected: Timer ring, active/next exercise, pause/resume, completion and set progress.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymSession).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Dedicated GymWorkout).
- Assets: Shared exercise media.
- API / database: Existing workout-action start/pause/resume/complete/cancel; server timestamps.
- Runtime evidence: [android-paused-after-restart.png](evidence/gym/android-paused-after-restart.png).
- Exact gap / qualification: No device-only timer authority.

### 6 Native Library — PASS

- Expected: Search, filters, exercise photographs, navigation.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (ExerciseLibrary).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Dedicated GymLibrary).
- Assets: Shared photos and anatomy.
- API / database: Read-only catalog plus saved custom items.
- Runtime evidence: [android-light-03.png](evidence/gym/android-light-03.png).
- Exact gap / qualification: Horizontally scrollable filters preserve touch targets.

### 7.1 Detail hero and facts — PASS

- Expected: Correct large photo, primary muscle and equipment.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (Exercise Details sheet).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Dedicated GymExerciseDetail).
- Assets: Same specific photo at detail size.
- API / database: Existing saved exercise fields.
- Runtime evidence: [android-light-04.png](evidence/gym/android-light-04.png).
- Exact gap / qualification: Custom uploaded photo takes priority.

### 7.2 How To / secondary muscles — PARTIAL

- Expected: Verified instructions and muscle information.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (Custom instructions / explicit unavailable text).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Overview target muscle, Instructions and History tabs).
- Assets: Primary anatomical illustration.
- API / database: No verified coaching/secondary-muscle dataset exists.
- Runtime evidence: [android-light-04-bottom.png](evidence/gym/android-light-04-bottom.png).
- Exact gap / qualification: Primary muscle is supplied for every catalog entry. No invented secondary groups or technique instructions; built-in How To text remains unavailable. User-authored custom instructions persist.

### 8 Log Set — PASS

- Expected: Weight/reps controls, unit, completion and set list.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymSession set controls).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Dedicated GymLogSet + NumberControl).
- Assets: Exercise photograph.
- API / database: Atomic version-checked set-action updates values + completion + rest.
- Runtime evidence: [android-light-05.png](evidence/gym/android-light-05.png).
- Exact gap / qualification: Fixed stale initial snapshot and cached-editor loading gate; Undo retained.

### 9 History — PASS

- Expected: Date/type filters, real workout rows, duration and recorded calories.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymHistory).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Dedicated GymHistory).
- Assets: Exercise-category illustrations.
- API / database: Existing real fitness logs; auxiliary items excluded.
- Runtime evidence: [android-light-06.png](evidence/gym/android-light-06.png).
- Exact gap / qualification: Date fields replace the reference month-chevron header; no fictional history.

### 10 Progress — PARTIAL

- Expected: Metric/range selection, graph, values and body measurements.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymProgress).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Dedicated GymProgress).
- Assets: GymChart/GymTrend/BarChart.
- API / database: Measurement items + completed logs; daily/monthly aggregation.
- Runtime evidence: [android-light-07.png](evidence/gym/android-light-07.png).
- Exact gap / qualification: Real graph/history and ranges work; native uses a metric selector instead of compact metric tabs. Current/start/change summaries use actual period records; change is unavailable with fewer than two records.

### 11 Goals — PASS

- Expected: Active/completed, target cards, real progress, add/edit.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (Dashboard goals + GymForm).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Dedicated GymGoals).
- Assets: Shared goal math and tokens.
- API / database: Goal items outside workout history.
- Runtime evidence: [android-light-08.png](evidence/gym/android-light-08.png).
- Exact gap / qualification: Only supported recorded metrics are offered; sample four-goal data not fabricated.

### Media.1 Upload/preview — PASS

- Expected: Select valid image and display preview before record save.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (File input -> uploads -> actual fileKey preview).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Existing DocumentPicker -> uploads -> authenticated cachedImage).
- Assets: Private owned object keys.
- API / database: Existing R2 upload/file ownership; explicit MIME + 10 MB checks.
- Runtime evidence: [web-final-custom-preview.png](evidence/gym/web-final-custom-preview.png).
- Exact gap / qualification: Preview is of the uploaded object; a canceled entry can leave an unreferenced upload, following existing file lifecycle.

### Media.2 Persistence/list/detail — PASS

- Expected: Saved image in lists/details after refresh/restart.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (Actual file URL derived from stored key).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Authenticated local cache from stored key).
- Assets: Actual uploaded WebP.
- API / database: care_entries.fileKey/fileName; no fabricated URL.
- Runtime evidence: [android-final-custom-restart.png](evidence/gym/android-final-custom-restart.png).
- Exact gap / qualification: Android force-stop/restart and web refresh verified.

### Media.3 Replace/remove — PASS

- Expected: Edit photo association and persist removal.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (GymForm file replacement/removal).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (GymForm picker replacement/removal).
- Assets: New real object key per upload.
- API / database: Existing owned upload and entry version contracts.
- Runtime evidence: [android-final-custom-replaced.png](evidence/gym/android-final-custom-replaced.png).
- Exact gap / qualification: Both replacement and removal verified. Fixed failed-image state reset and same-file retry.

### Media.4 Errors/fallback — PARTIAL

- Expected: Upload error, invalid format/size, missing media.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (Inline errors + category SVG fallback).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Inline errors + shared muscle fallback).
- Assets: Shared SVG paths.
- API / database: API MIME/ownership validation and existing size limits.
- Runtime evidence: [web-final-missing-file-fallback.png](evidence/gym/web-final-missing-file-fallback.png).
- Exact gap / qualification: Browser missing-file response and failed-upload recovery actually exercised. Native successful lifecycle/fallback-after-removal exercised; native forced 404/offline upload runtime case not independently exercised.

### Integration Schedule/Reports — PASS

- Expected: Same workout source and totals, deletion reconciliation.
- Web: `apps/web/src/features/selfCare/GymDashboard.tsx` (Schedule link and reports).
- Android: `apps/mobile/src/features/selfCare/fitness/GymScreens.tsx` / `GymForm.tsx` (Existing source routes and shared API cache invalidation).
- Assets: None.
- API / database: Existing schedule/insights/summary structures; auxiliary records excluded.
- Runtime evidence: [web-my-schedule-workout-details.png](evidence/gym/web-my-schedule-workout-details.png).
- Exact gap / qualification: Running/paused sessions are preserved when a scheduled exercise is edited/deleted.

Implementation labels name functions/components within `GymDashboard.tsx`, `GymMedia.tsx`, `GymScreens.tsx`, `GymForm.tsx`, and `GymUI.tsx`; `ReferenceArt.tsx`/`SelfCarePage.tsx` are separate actual files. See the linked QA reports for exact file paths.

## Individual muscle assets

### Chest — PASS

- Expected/implemented: front-view paired pectorals; coral highlight on lavender anatomical outline.
- Asset: `packages/shared/assets/gym/anatomy/chest.svg`; runtime paths in `packages/shared/src/fitness.ts`.
- Web: `GymMedia.tsx` MuscleIcon. Android: `fitness/GymUI.tsx` MuscleIcon. No API or database addition.
- Evidence: [illustrated filters](evidence/gym/web-final-library-chest.png), [native filters](evidence/gym/android-final-library-chest.png). Native Legs/Core require horizontal scrolling.

### Back — PASS

- Expected/implemented: rear-view trapezius, lats and spinal region; coral highlight on lavender anatomical outline.
- Asset: `packages/shared/assets/gym/anatomy/back.svg`; runtime paths in `packages/shared/src/fitness.ts`.
- Web: `GymMedia.tsx` MuscleIcon. Android: `fitness/GymUI.tsx` MuscleIcon. No API or database addition.
- Evidence: [illustrated filters](evidence/gym/web-final-library-chest.png), [native filters](evidence/gym/android-final-library-chest.png). Native Legs/Core require horizontal scrolling.

### Shoulders — PASS

- Expected/implemented: paired deltoids; coral highlight on lavender anatomical outline.
- Asset: `packages/shared/assets/gym/anatomy/shoulders.svg`; runtime paths in `packages/shared/src/fitness.ts`.
- Web: `GymMedia.tsx` MuscleIcon. Android: `fitness/GymUI.tsx` MuscleIcon. No API or database addition.
- Evidence: [illustrated filters](evidence/gym/web-final-library-chest.png), [native filters](evidence/gym/android-final-library-chest.png). Native Legs/Core require horizontal scrolling.

### Arms — PASS

- Expected/implemented: upper arms and forearms; coral highlight on lavender anatomical outline.
- Asset: `packages/shared/assets/gym/anatomy/arms.svg`; runtime paths in `packages/shared/src/fitness.ts`.
- Web: `GymMedia.tsx` MuscleIcon. Android: `fitness/GymUI.tsx` MuscleIcon. No API or database addition.
- Evidence: [illustrated filters](evidence/gym/web-final-library-chest.png), [native filters](evidence/gym/android-final-library-chest.png). Native Legs/Core require horizontal scrolling.

### Legs — PASS

- Expected/implemented: quadriceps and calves; coral highlight on lavender anatomical outline.
- Asset: `packages/shared/assets/gym/anatomy/legs.svg`; runtime paths in `packages/shared/src/fitness.ts`.
- Web: `GymMedia.tsx` MuscleIcon. Android: `fitness/GymUI.tsx` MuscleIcon. No API or database addition.
- Evidence: [illustrated filters](evidence/gym/web-final-library-chest.png), [native filters](evidence/gym/android-final-library-chest.png). Native Legs/Core require horizontal scrolling.

### Core — PASS

- Expected/implemented: abdominal segments and obliques; coral highlight on lavender anatomical outline.
- Asset: `packages/shared/assets/gym/anatomy/core.svg`; runtime paths in `packages/shared/src/fitness.ts`.
- Web: `GymMedia.tsx` MuscleIcon. Android: `fitness/GymUI.tsx` MuscleIcon. No API or database addition.
- Evidence: [illustrated filters](evidence/gym/web-final-library-chest.png), [native filters](evidence/gym/android-final-library-chest.png). Native Legs/Core require horizontal scrolling.

## Individual exercise photographs

### Bench Press (`bench-press`) — PASS

- Expected: exercise-specific barbell photograph; primary group Chest.
- Asset: `packages/shared/assets/gym/bench-press.webp` used for thumbnail and detail. Distinct file/identity, not a UI-collage crop.
- Web: `GymMedia.tsx` import map; Android: `fitness/GymUI.tsx` bundled image map.
- API/database: catalog read only; no history insertion. Custom metadata remains an item.
- Evidence: all ten images decoded at 1440/390 in `web-capture-results.json`; native `android-light-03.png` / `android-light-03-bottom.png`.
- Provenance/secondary groups/fallback: [image inventory](GYM_IMAGE_ASSET_INVENTORY.md).

### Incline Dumbbell Press (`incline-dumbbell-press`) — PASS

- Expected: exercise-specific dumbbell photograph; primary group Chest.
- Asset: `packages/shared/assets/gym/incline-dumbbell-press.webp` used for thumbnail and detail. Distinct file/identity, not a UI-collage crop.
- Web: `GymMedia.tsx` import map; Android: `fitness/GymUI.tsx` bundled image map.
- API/database: catalog read only; no history insertion. Custom metadata remains an item.
- Evidence: all ten images decoded at 1440/390 in `web-capture-results.json`; native `android-light-03.png` / `android-light-03-bottom.png`.
- Provenance/secondary groups/fallback: [image inventory](GYM_IMAGE_ASSET_INVENTORY.md).

### Shoulder Press (`shoulder-press`) — PASS

- Expected: exercise-specific dumbbell photograph; primary group Shoulders.
- Asset: `packages/shared/assets/gym/shoulder-press.webp` used for thumbnail and detail. Distinct file/identity, not a UI-collage crop.
- Web: `GymMedia.tsx` import map; Android: `fitness/GymUI.tsx` bundled image map.
- API/database: catalog read only; no history insertion. Custom metadata remains an item.
- Evidence: all ten images decoded at 1440/390 in `web-capture-results.json`; native `android-light-03.png` / `android-light-03-bottom.png`.
- Provenance/secondary groups/fallback: [image inventory](GYM_IMAGE_ASSET_INVENTORY.md).

### Lat Pulldown (`lat-pulldown`) — PASS

- Expected: exercise-specific cable photograph; primary group Back.
- Asset: `packages/shared/assets/gym/lat-pulldown.webp` used for thumbnail and detail. Distinct file/identity, not a UI-collage crop.
- Web: `GymMedia.tsx` import map; Android: `fitness/GymUI.tsx` bundled image map.
- API/database: catalog read only; no history insertion. Custom metadata remains an item.
- Evidence: all ten images decoded at 1440/390 in `web-capture-results.json`; native `android-light-03.png` / `android-light-03-bottom.png`.
- Provenance/secondary groups/fallback: [image inventory](GYM_IMAGE_ASSET_INVENTORY.md).

### Seated Row (`seated-row`) — PASS

- Expected: exercise-specific cable photograph; primary group Back.
- Asset: `packages/shared/assets/gym/seated-row.webp` used for thumbnail and detail. Distinct file/identity, not a UI-collage crop.
- Web: `GymMedia.tsx` import map; Android: `fitness/GymUI.tsx` bundled image map.
- API/database: catalog read only; no history insertion. Custom metadata remains an item.
- Evidence: all ten images decoded at 1440/390 in `web-capture-results.json`; native `android-light-03.png` / `android-light-03-bottom.png`.
- Provenance/secondary groups/fallback: [image inventory](GYM_IMAGE_ASSET_INVENTORY.md).

### Bicep Curl (`bicep-curl`) — PASS

- Expected: exercise-specific dumbbell photograph; primary group Arms.
- Asset: `packages/shared/assets/gym/bicep-curl.webp` used for thumbnail and detail. Distinct file/identity, not a UI-collage crop.
- Web: `GymMedia.tsx` import map; Android: `fitness/GymUI.tsx` bundled image map.
- API/database: catalog read only; no history insertion. Custom metadata remains an item.
- Evidence: all ten images decoded at 1440/390 in `web-capture-results.json`; native `android-light-03.png` / `android-light-03-bottom.png`.
- Provenance/secondary groups/fallback: [image inventory](GYM_IMAGE_ASSET_INVENTORY.md).

### Tricep Pushdown (`triceps-pushdown`) — PASS

- Expected: exercise-specific cable photograph; primary group Arms.
- Asset: `packages/shared/assets/gym/triceps-pushdown.webp` used for thumbnail and detail. Distinct file/identity, not a UI-collage crop.
- Web: `GymMedia.tsx` import map; Android: `fitness/GymUI.tsx` bundled image map.
- API/database: catalog read only; no history insertion. Custom metadata remains an item.
- Evidence: all ten images decoded at 1440/390 in `web-capture-results.json`; native `android-light-03.png` / `android-light-03-bottom.png`.
- Provenance/secondary groups/fallback: [image inventory](GYM_IMAGE_ASSET_INVENTORY.md).

### Squat (`squat`) — PASS

- Expected: exercise-specific barbell photograph; primary group Legs.
- Asset: `packages/shared/assets/gym/squat.webp` used for thumbnail and detail. Distinct file/identity, not a UI-collage crop.
- Web: `GymMedia.tsx` import map; Android: `fitness/GymUI.tsx` bundled image map.
- API/database: catalog read only; no history insertion. Custom metadata remains an item.
- Evidence: all ten images decoded at 1440/390 in `web-capture-results.json`; native `android-light-03.png` / `android-light-03-bottom.png`.
- Provenance/secondary groups/fallback: [image inventory](GYM_IMAGE_ASSET_INVENTORY.md).

### Leg Press (`leg-press`) — PASS

- Expected: exercise-specific machine photograph; primary group Legs.
- Asset: `packages/shared/assets/gym/leg-press.webp` used for thumbnail and detail. Distinct file/identity, not a UI-collage crop.
- Web: `GymMedia.tsx` import map; Android: `fitness/GymUI.tsx` bundled image map.
- API/database: catalog read only; no history insertion. Custom metadata remains an item.
- Evidence: all ten images decoded at 1440/390 in `web-capture-results.json`; native `android-light-03.png` / `android-light-03-bottom.png`.
- Provenance/secondary groups/fallback: [image inventory](GYM_IMAGE_ASSET_INVENTORY.md).

### Plank (`plank`) — PASS

- Expected: exercise-specific bodyweight photograph; primary group Core.
- Asset: `packages/shared/assets/gym/plank.webp` used for thumbnail and detail. Distinct file/identity, not a UI-collage crop.
- Web: `GymMedia.tsx` import map; Android: `fitness/GymUI.tsx` bundled image map.
- API/database: catalog read only; no history insertion. Custom metadata remains an item.
- Evidence: all ten images decoded at 1440/390 in `web-capture-results.json`; native `android-light-03.png` / `android-light-03-bottom.png`.
- Provenance/secondary groups/fallback: [image inventory](GYM_IMAGE_ASSET_INVENTORY.md).

Current interaction audit: native set Undo/re-save now consumes the returned successful version. [Regression evidence](evidence/gym/android-undo-resave-results.json) records actual emulator saving after Undo; stale changes from elsewhere still use the captured-version guard.
