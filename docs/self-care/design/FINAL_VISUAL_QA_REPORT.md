# Final visual QA report

Date: 2026-10-19. Scope: existing ProgressStack Self-Care web and Android; iOS excluded.

## Verdict

**PARTIAL for exact reference parity.** The Overview has been rebuilt and verified on both platforms, shared presentation rules are implemented, and category-specific Android compositions replace the prior generic opening layouts. All required modules have before/after screenshot evidence. This is not a claim that every mockup subflow is recreated or that the two layouts are pixel-identical.

[Reference / web / Android comparison](evidence/overview-side-by-side.png)

## Delivered

- Shared semantic ordering, display units, eight KPI meters and status reconciliation in `packages/shared/src/careDesign.ts`; shared category colors remain in `CARE`.
- The same standalone generated laptop/mountain/sunrise panorama on both Overview screens, pink heart, contained native artwork and vector fallback.
- Web reference-style Plan/Quick Log/Summary/Streaks composition; category-specific bottom widgets; expandable tracker/date controls.
- Dedicated native Overview with2-column KPIs and Quick Log, real navigation, timeline actions, summary, weekly dots and the four bottom widgets.
- Distinct native Reading queue/page progress, reported Sleep night details, Fitness training/library, Skincare products/photo-log access, Health records/vitals, Appointment/Habit calendars, scheduled habit dots and Reports category selection.
- Fixed Medicine wrapped-card overflow, small ring-label wrapping, dark timeline contrast, dark insight surfaces and native Food's misleading zero-goal label.

## Evidence and method

The primary raster was opened and measured at1672×941. Its attachment hash matches the repository reference. All15 `progressDesign` PNGs were inspected, including the alternative Food references. Actual rendered screens were captured at1440×900,390×900, and on NovaPlay_API35 at1080×2400. The app scrolls inside `main`; web `after-scroll-N` captures cover lower contents. Android overview captures cover the full vertical flow; per-module captures include top and a lower section.

Screenshot inspections include the reference/layout/palette, icons, KPI order/bars, timeline, quick tiles, ring/legend, streak dots, lower widgets, category compositions and dark-mode surfaces. Actual screenshot review found the Medicine stretch and dark text contrast defects, which were fixed and recaptured. Raw diagnostic failures are retained. No score is inferred from source code, and no raw pixel-equality percentage is used across different layouts.

Snapshots show existing local-account data, not copied reference statistics. The browser/native cross-platform regression uses separately created disposable local test fixtures; those are regression inputs rather than fabricated dashboard content. All ten round-trip fixtures and both workout-attempt fixtures were removed after the checks. Backend code and schema are unchanged. No remote D1 migration, production mutation, deployment, commit or push was performed.

## Verification

| Check | Result | Evidence / limits |
|---|---|---|
| Workspace typecheck | PASS | Shared, API, web, mobile |
| Root ESLint | PASS | Existing configured web/API/shared scope |
| Expo lint | PASS | Includes new native screens and asset binding |
| Web production build | PASS | Local build only |
| API/unit suite | PASS |18 files /231 tests, isolated test runtime |
| Mobile unit suite | PASS |16 suites /250 tests |
| Browser Self-Care E2E | PASS |12 passed in main run; initially skipped native-handoff case then passed separately (1/1) after actual emulator edits |
| Broad responsive E2E | PASS |360,390,768,1024,1280,1440,1920; all13 landing routes including Overview |
| Rendered visual/navigation audit | PASS |29 assertions:8 KPI/API percentages,8 Quick Logs, plan detail/edit/filter, all12 module routes at both required widths; [JSON](evidence/web-qa-results.json) |
| Android Quick Log | PASS |8 actual forms opened; [JSON](evidence/android-qa-results.json) |
| Android module route captures | PASS |12 expected route titles verified; [JSON](evidence/android-module-after.json) |
| Android calendar interaction | PASS |Date selection opens exact-day history; [JSON](evidence/android-final-results.json) |
| Light/dark screenshot inspection | PASS for inspected surfaces |[web dark](evidence/web-1440-after-dark-top.png), [native dark](evidence/android-after-dark-top.png); standard emulator font scale |
| Browser ↔ native write/delete handoff | PASS |10 modules created in rendered web forms, read/edited on Android, verified/deleted on web, deletion observed on Android; [manifest](evidence/native-regression/parity-roundtrip.json) |
| Native timed workout persistence | PASS on non-idle retry |Set completion/rest deadline survived restart and undo; first idle-reader failure retained; [retry result](evidence/native-regression/workout-retry/results.json) |
| Android large-font Overview | PASS |160% system scale reviewed; timestamps/action/dot layouts corrected; [evidence](evidence/android-overview-font-160-scroll-2.png); original1.0 scale restored |
| Native report category selection | PASS |Food trend selected through rendered category button; [capture](evidence/android-reports-food-selected.png) |
| Exhaustive hidden subflows / all-module font-scale stress | NOT TESTED |No claim of every-button native coverage or all reference collage subflows |

## Remaining differences

- The panorama is new artwork, not the original reference illustration; category heroes retain the existing simpler vector artwork.
- The reference font is not identifiable from a raster. Native system fonts/Ionicons differ from existing web typography/Lucide, with semantic color/category consistency and native touch sizing.
- Food kcal, workout minutes and skincare steps remain canonical units. Reference meal/workout/routine counts are not silently substituted for existing goal contracts.
- Reference food database/scanning, inferred clinical/sleep/skin scores, cover-rich book layouts and some thumbnail/wizard subflows are unsupported or visibly different. Missing data is explicit. These are not hidden behind non-working decorative buttons.
- Study keeps the existing canonical study/daily-log implementation, rather than introducing a duplicate tracker.
- Larger content/account histories change panel height. Android stacks panels and prioritizes Quick Log; desktop remains parallel columns. Browser/native views show the same source totals, not identical amounts of content per viewport.
- Newly added previews use bounded existing list APIs. Calendar dots describe loaded monthly records; sparse/missing records do not become invented activity.

## Reproducing verification

Use Node22.22.3 (the installed Node20 default cannot run this project's Wrangler/Expo versions). Run `pnpm dev` and `pnpm --filter mobile start --port 8081` against local storage, connect NovaPlay_API35, and reuse an existing local QA account for visual captures. The web capture/navigation runner is `apps/web/scripts/self-care-design-qa.mjs`; it captures light mode and restores the prior theme. Existing `apps/mobile/scripts/self-care-e2e.py` provides `--module-parity`, `--workout-only --live-hierarchy`, and `--verify-module-deletion --live-hierarchy`. The non-idle helper is required for continuously updating timer screens.

Read [check logs](evidence/checks/) and the machine-readable results linked above. The successful workload did not require backend edits or a schema migration.

## Required reports

[Reference specification](REFERENCE_DESIGN_SPEC.md) · [Web audit](WEB_VISUAL_AUDIT.md) · [Android audit](ANDROID_VISUAL_AUDIT.md) · [Parity matrix](WEB_ANDROID_DESIGN_PARITY.md) · [Bug register](VISUAL_BUG_REGISTER.md).

Each module row links its reference filename, actual route, before/after captures, differences, changes, responsive/functional result and final status. PASS is limited to the verified checks named above; overall visual acceptance remains PARTIAL.
