> Latest verification (2026-10-19 UTC): [Final Gym acceptance report](../qa/GYM_FINAL_ACCEPTANCE.md) and [fresh 11-layout comparison](evidence/gym/acceptance-2026-10-19/reference-comparison.html). Final regressions: API 247, Android 288, browser 12 PASS. Functional PASS in tested local scope; visual PARTIAL. Earlier results below are historical evidence.

# Gym web visual QA

19 October 2026. **Supported compositions: PASS. Visual parity: PARTIAL.** Primary reference: the supplied `Gym & Fitness Dashboard UI Wireframe(3).png` [11-layout board](evidence/gym/reference-board.png), opened and compared against actual browser captures. No missing-reference blocker.

## Fresh layout evidence

1. Dashboard: [1440 px](evidence/gym/web-1440-dashboard.png), [390 px](evidence/gym/web-390-dashboard.png), [dark](evidence/gym/web-dark-dashboard.png). Premium original hero, six recorded KPIs, exercise timeline and states, weekly chart, Body Stats, six Quick Actions and real goal cards. `apps/web/src/features/selfCare/GymDashboard.tsx`, `ReferenceArt.tsx`, `SelfCarePage.tsx`, `selfCare.css`. Asset: `packages/shared/assets/gym/hero.webp`. Result: PASS for supported sections; PARTIAL for BMI and lean-mass sample targets.
2. Exercise Library: [desktop](evidence/gym/web-1440-library.png), [narrow](evidence/gym/web-390-library.png), [Chest selected](evidence/gym/web-final-library-chest.png), [search](evidence/gym/web-final-library-search.png), [dark](evidence/gym/web-dark-library.png). Search, type tabs, eight distinct category illustrations including the six required muscle groups, all ten exercise photos, equipment, details and add action. `GymDashboard.tsx` ExerciseLibrary; `GymMedia.tsx`. Result: PASS. The library uses the existing right-hand Sheet, rather than permanently occupying the reference board's adjacent column.
3. Add / Log Workout: [desktop](evidence/gym/web-1440-workout-form.png), [narrow](evidence/gym/web-390-workout-form.png), [populated](evidence/gym/web-workout-filled.png). Date, type, name, duration, exercise rows, reps/load/unit, rest seconds, add/remove, notes, completion and save/cancel. `GymDashboard.tsx` GymForm. Result: PASS; the application retains its form controls and accessible scrolling.

Supplementary detail: [desktop photograph](evidence/gym/web-1440-exercise-details.png), [narrow photograph](evidence/gym/web-390-exercise-details.png). Result: PASS for media/equipment/primary muscle and associated workouts. PARTIAL for built-in verified coaching instructions/secondary groups: those are not supplied and are not fabricated.

## Custom photo evidence

- [Preview before saving](evidence/gym/web-final-custom-preview.png).
- [Persisted custom detail](evidence/gym/web-final-custom-original.png).
- [Replacement result](evidence/gym/web-final-custom-replaced.png).
- [Removed photo / anatomy fallback](evidence/gym/web-final-custom-photo-removed.png).
- [Actual simulated 404 response / fallback](evidence/gym/web-final-missing-file-fallback.png).

[Five lifecycle results](evidence/gym/web-final-image-results.json) passed. Upload/network failure recovery includes choosing the same file again. Replacement stores a new actual object key. Refresh retains original/replaced associations. Removal persists a null association. No storage URL is invented. JPG/PNG/WebP and size validation are enforced. Browser regression also rejects a PDF in the image input.

## Runtime and regressions

`gym-parity-qa.mjs capture` checks 1440/390, all ten decoded photographs and main-content overflow. The combined 12-scenario Playwright run passed, including viewport checks from 360 through 1920 px across self-care routes. No browser exception was recorded by the Gym capture script. Vite production build passed. These are functional/visual checks, not a numerical pixel-diff score.

The actual My Schedule source opens the persisted workout: [source details](evidence/gym/web-my-schedule-workout-details.png). Reports use real logs and measurements: [reports](evidence/gym/web-reports-active.png). Auxiliary goals and measurement items are excluded from workout totals.

## Exact remaining differences

- Primary reference (3) is available and was inspected; no numerical pixel-diff score is claimed.
- Hero, generated exercise subjects, icon implementation, shell widths and font metrics differ from the collage; all imagery is original.
- BMI has no recorded height input in the current contract; last weight-record date is shown instead. No fake BMI.
- Lean-mass/muscle-gain kg goals have no recorded lean-mass source; supported workout/weight/fat/circumference goals remain available.
- Built-in technique instructions and secondary muscle assignments have no verified catalog content; the UI reports absence and accepts user-authored instructions.
- Goal periods are Week/Month; Body Stats and progress use actual dated records. Native and web controls preserve the application's interaction patterns.
- Historic diagnostic failure PNGs are retained to explain fixes. The final JSON files and current named layout captures are the acceptance evidence.
