> Latest verification (2026-10-19 UTC): [Final Gym acceptance report](../qa/GYM_FINAL_ACCEPTANCE.md) and [fresh 11-layout comparison](evidence/gym/acceptance-2026-10-19/reference-comparison.html). Final regressions: API 247, Android 288, browser 12 PASS. Functional PASS in tested local scope; visual PARTIAL. Earlier results below are historical evidence.

# Gym reference parity

**Supported functionality: PASS. Visual parity: PARTIAL with documented deliberate differences.** Primary reference: `Gym & Fitness Dashboard UI Wireframe(3).png`, using the actual [supplied board](evidence/gym/reference-board.png). The latest request supersedes revision (4); there is no missing-reference blocker.

- [Individual components and exact remaining gaps](GYM_MISSING_COMPONENTS.md).
- [Image IDs, equipment, anatomy, provenance, private uploads and caching](GYM_IMAGE_ASSET_INVENTORY.md).
- [Web layouts and visual qualifications](GYM_WEB_VISUAL_QA.md).
- [All eight dedicated Android layouts and native photo lifecycle](GYM_ANDROID_VISUAL_QA.md).
- [Regression counts, ten cross-platform scenarios and server contracts](GYM_FUNCTIONAL_REGRESSION.md).
- [Current eleven-screen gap matrix](GYM_REFERENCE_GAP_MATRIX.md).
- [Original image prompts and source asset audit](../qa/GYM_EXERCISE_ASSET_AUDIT.md).

Distinct anatomical Chest/Back/Shoulders/Arms/Legs/Core vectors, ten correct original exercise photographs, supported dashboard panels, dedicated native routes, persisted custom photos with replacement/removal, atomic set logging and cached-editor recovery are implemented. Real browser and emulator evidence is in `evidence/gym/`. No production data, migration, deployment, commit or push.

Current verification: 245 API tests, 287 native component tests and 12 browser scenarios passed; typecheck, both lint surfaces, web production build and diff whitespace checks passed. Runtime JSON files distinguish actual outcomes from untested edge cases. BMI/lean-mass/coaching metadata and exact reference composition differences remain explicitly qualified rather than filled with invented data.

## Eleven-layout status

Functional PASS means the supported persisted workflows were exercised, not merely that the route rendered. Visual qualifications remain explicit.

1. Web Dashboard — functional PASS; visual PARTIAL (recorded Body Stats replace unavailable BMI/lean-mass sample data).
2. Web Exercise Library — PASS; original shared photos/anatomy, search/filter/add/details/custom media. Existing sheet navigation is retained.
3. Web Add/Log Workout — PASS; validated exercise/set editing, save/cancel/completion, existing server timer.
4. Android Gym Dashboard — PASS; dedicated period/ring/summary/workout/actions composition.
5. Android Start Workout — PASS; real timer, pause/resume, next exercise, set progress and restart recovery.
6. Android Exercise Library — PASS; correct images, search and all six anatomical muscle filters.
7. Android Exercise Details — functional PASS; visual PARTIAL (verified built-in coaching/secondary-muscle content is unavailable; saved custom instructions work).
8. Android Log Set — PASS; atomic values/completion, steppers, unit, Undo and immediate re-save using the returned version.
9. Android Workout History — PASS; real dates/types/durations/exercise counts/calories and source details.
10. Android Progress — functional PASS; visual PARTIAL (metric selector replaces compact tabs); real charts/date ranges/measurements/Current/Start/Change.
11. Android Goals — PASS for supported personal frequency/weight/fat/circumference/time targets and actual progress.

[Reference-versus-actual comparison viewer](GYM_REFERENCE_COMPARISON.html) presents all eleven layouts side by side using the original reference and actual unmodified screenshot files. [Rendered comparison](evidence/gym/reference-versus-actual.png).

Latest interaction correction: an Android editor could Undo a set and then conflict with its own successful mutation when saving it again. The editor now advances its version only after its own successful Undo; it does not silently accept external changes. The new test failed before the fix, then passed. [Actual emulator Undo/edit/re-complete verification](evidence/gym/android-undo-resave-results.json) also passed, saving 62 kg × 13 reps.
