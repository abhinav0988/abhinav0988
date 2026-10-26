# Habits visual reference parity

Verification: 22 October 2026 (Asia/Riyadh). Local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations. Existing unrelated work was preserved.

Overall visual status: PARTIAL. All nine layouts have dedicated implementations; no pixel-perfect claim is made.

The Habits board in `progressDesign` supplies the layout reference. The clipboard attachment supplies related Health Records visual context. Shared category geometry/colors, white cards, purple controls, green progress/completion, orange bells, blue switches, calendar dots and real-record insights are used on both platforms.

Intentional differences: existing desktop sidebar/header dimensions are retained; Android uses its existing native header, larger touch targets, native field/picker behavior, safe-area navigation and explicit saved-preference/device-state disclosures. The desktop hero uses a standalone original desk/person/plants/window vector; it is not a crop of the dashboard board. Native home follows the ring-led reference without a desktop hero.

This pass tightened web KPI/category spacing, added native floating Add Habit, padded navigation for Android gestures, removed the 0%-ring cap, and aligned custom-category counting. Screenshot capture alone does not establish that every button works. Chart axes/labels and artwork fidelity still differ from the reference; measured pixel comparison is NOT TESTED.

Per-layout expected/implemented/missing elements, component paths and evidence are in `HABITS_REFERENCE_GAP_MATRIX.md`. Screenshots and current-run timestamps/hashes are in `evidence/habits/current-run-manifest.json`.
