# ProgressStack icon, image and premium design audit

Date: 2026-10-23. **Status: partial audit; no screen is certified visually complete.**

This pass fixes five evidenced root causes. It does not establish complete parity for every screen, dialog, populated chart, uploaded asset or interaction state. Counts below describe the defects actually observed in this pass, not a claim that untested states contain zero defects. Existing unrelated work was preserved.

## Execution and evidence

- Current local Vite source and local Wrangler API; disposable `@example.test` account. No production records or invented personal content. Fault injection used only in the browser to return a controlled image 404.
- 32 authenticated web routes × 10 widths = **320 route/viewport samples** at 320, 360, 375, 390, 414, 768, 1024, 1280, 1440 and 1920, height 900. Final sweep waited for network settlement: zero recorded page exceptions, document overflow, broken rendered images or tracked loading markers. These checks do not prove that child elements never clip.
- Actual Android API 35 emulator, 1080 × 2400, installed debug build connected to current Metro source. Signed in through the native UI. **32 route captures**, zero recorded missing-route or loading markers. Initial stale-build/missing-route attempts are retained separately and are not counted as source defects.
- All **62 local raster/SVG files** in the three inventoried asset roots decoded or parsed successfully. This is source integrity, not visual acceptance. **111 distinct static native glyph names** were resolved against the installed Ionicons map; dynamically chosen glyphs and every disabled/pressed state were not exhaustively validated.
- Twelve Self-Care pages scrolled through at 1440, 390 and 320; captures include their lower panels. Exercise Library loaded **10/10 exercise photos at each of those three widths**. Catalog images represent exercises, not a user's workout history.
- Screenshot review included overview, resource cards, medicine, food, fitness, native Self-Care contact sheet, all supplied reference montages and lower-page desktop contact sheet. Contact sheets are navigation aids; they do not substitute for full-resolution inspection of every element.
- Web typecheck and targeted ESLint passed. Native typecheck and Expo lint passed after the Medicine change. No backend metric audit was performed.

[Unique defect ledger](evidence/asset-audit/defect-ledger.json).

Raw evidence: [web samples](evidence/asset-audit/web-results.json), [Android visible text](evidence/asset-audit/android-results.json), [source assets](evidence/asset-audit/source-assets.json), [native icon inventory](evidence/asset-audit/native-icon-inventory.json), [lower panels and exercise images](evidence/asset-audit/detail-results.json), [category labels](evidence/asset-audit/resource-label-results.json), [dose icon](evidence/asset-audit/dose-icon-results.json).

## Defect register and asset report

One ID identifies one root cause, including when it affects more than one platform or category.

| Asset | Module | Platform | Issue | Fix | Status |
| --- | --- | --- | --- | --- | --- |
| IA-001 — `Resource.thumbnailUrl` in `ResourcesPage.tsx` | Resources | Web/MWeb | Controlled 404 displayed a broken image in the card; detail preview used the same unguarded pattern. | Added `AssetImage`, replacing failed optional images with the existing resource-type icon; error state is source-specific. Both card and detail use it. | Fixed; card retest: 1 broken image before, 0 after at 1440 and 390. Detail uses the corrected component but its open-sheet state was not separately captured. |
| IA-002 — category card labels in `ResourcesPage.tsx` | Resources | Web/MWeb | System Design, DevOps & Cloud, Interview Prep and Career & Jobs labels truncated on narrow cards. | Wrapped labels, one column at 320, two from 360, four at 1280/1440 and seven at 1920. | Fixed; all 7 labels fit at all 10 widths without label or document overflow; 390 capture visually reviewed. |
| IA-003 — `ReferenceArt.tsx`, `medicine-hero.png` → `food.svg` | Self-Care heroes | Web/MWeb shared component | After a hero 404, client navigation retained overview fallback art on Food. | Track failure by original source and key the image by that source. | Fixed; Food heading awaited; original code reproduced wrong source and fixed code matched the healthy Food source. Desktop screenshot reviewed; mobile fault sequence not separately run. |
| IA-004 — `care-medicine-hero.png` | Medicine | Android | Medicine list omitted the hero and title hierarchy present in its reference and web screen. | Reused existing `CareHeroBanner` with the existing bundled medicine illustration. | Fixed; emulator screenshot and hierarchy show Medicine Tracker, subtitle and image; native checks pass. |
| IA-005 — `Utensils` in `MedicineDashboard.tsx` | Medicine | Web/MWeb | Doses Today used a fork-and-spoon symbol. | Replaced with the existing Lucide `Pill` symbol at the same size and background. | Fixed; `lucide-pill` visible and `lucide-utensils` absent at 1440, 390 and 320. |

## Exact observed counts

| Category | Found | Fixed | IDs |
| --- | ---: | ---: | --- |
| Icon issues | 1 | 1 | IA-005 |
| Image/illustration issues | 3 | 3 | IA-001, IA-003, IA-004 |
| Broken images | 1 | 1 | IA-001; missing hero already had a fallback, so is not counted again here |
| Graph layout issues | 0 | 0 | No confirmed root cause in inspected empty states; populated charts remain unverified |
| Card alignment/readability issues | 1 | 1 | IA-002 |
| Background/theme issues | 1 | 1 | IA-004 missing hero/background composition |
| Responsive visual issues | 1 | 1 | IA-002 |
| Remaining confirmed, unfixed defects in this register | 0 | — | All five registered root causes retested within the limits above |

**Unique defects: 5 found, 5 fixed.** Category counts overlap by ID and must not be added. Total remaining design inconsistencies across the entire application is **not established** because coverage below is incomplete.

## Before and after screenshots

### IA-001 — missing resource thumbnail

Before (390):

![Broken thumbnail before](evidence/asset-audit/thumbnail-before-390.png)

After (390):

![Resource icon fallback after](evidence/asset-audit/thumbnail-after-390.png)

### IA-002 — category labels

Before (390):

![Truncated category labels before](evidence/asset-audit/resource-labels-before-390.png)

After (390):

![Wrapped category labels after](evidence/asset-audit/resource-labels-after-390.png)

### IA-003 — wrong hero after navigation

Before, on Food after a failed Medicine hero:

![Wrong overview fallback on Food](evidence/asset-audit/hero-before.png)

After, same route sequence:

![Correct Food illustration](evidence/asset-audit/hero-after.png)

### IA-004 — Android Medicine hero

Before:

![Android Medicine without hero](evidence/asset-audit/android-medicine-hero-before.png)

After:

![Android Medicine with existing hero](evidence/asset-audit/android-medicine-hero-after.png)

### IA-005 — medication icon

Before:

![Utensils used for medicine doses](evidence/asset-audit/dose-icon-before-1440.png)

After:

![Pill used for medicine doses](evidence/asset-audit/dose-icon-after-1440.png)

## Reference coverage

All 14 original PNGs remain in `progressDesign`. Main-screen samples are available for each corresponding module. The two Food collages map to the same module. Reference demo values and people were not copied into user records. Desktop columns were not imposed on Android or MWeb.

| Original reference | Module | Desktop | MWeb | Android | Acceptance |
| --- | --- | --- | --- | --- | --- |
| [Food Tracker Dashboard and Mobile App UI.png](../../progressDesign/Food%20Tracker%20Dashboard%20and%20Mobile%20App%20UI.png) | food | [sample](evidence/asset-audit/self-care-food-1440.png) | [sample](evidence/asset-audit/self-care-food-390.png) | [sample](evidence/asset-audit/android-self-care-food.png) | Sampled; full screen/state parity not certified |
| [Gym & Fitness Dashboard UI Wireframe.png](../../progressDesign/Gym%20&%20Fitness%20Dashboard%20UI%20Wireframe.png) | fitness | [sample](evidence/asset-audit/self-care-fitness-1440.png) | [sample](evidence/asset-audit/self-care-fitness-390.png) | [sample](evidence/asset-audit/android-self-care-fitness.png) | Sampled; full screen/state parity not certified |
| [Modern Appointments Dashboard UI.png](../../progressDesign/Modern%20Appointments%20Dashboard%20UI.png) | appointments | [sample](evidence/asset-audit/self-care-appointments-1440.png) | [sample](evidence/asset-audit/self-care-appointments-390.png) | [sample](evidence/asset-audit/android-self-care-appointments.png) | Sampled; full screen/state parity not certified |
| [Pastel Habits and Reminders Dashboard.png](../../progressDesign/Pastel%20Habits%20and%20Reminders%20Dashboard.png) | habits | [sample](evidence/asset-audit/self-care-habits-1440.png) | [sample](evidence/asset-audit/self-care-habits-390.png) | [sample](evidence/asset-audit/android-self-care-habits.png) | Sampled; full screen/state parity not certified |
| [Pastel Self-Care Wellness Dashboard.png](../../progressDesign/Pastel%20Self-Care%20Wellness%20Dashboard.png) | overview | [sample](evidence/asset-audit/self-care-1440.png) | [sample](evidence/asset-audit/self-care-390.png) | [sample](evidence/asset-audit/android-self-care.png) | Sampled; full screen/state parity not certified |
| [ProgressStack Food Tracker UI Mockup.png](../../progressDesign/ProgressStack%20Food%20Tracker%20UI%20Mockup.png) | food | [sample](evidence/asset-audit/self-care-food-1440.png) | [sample](evidence/asset-audit/self-care-food-390.png) | [sample](evidence/asset-audit/android-self-care-food.png) | Sampled; full screen/state parity not certified |
| [ProgressStack Health Analytics Dashboard.png](../../progressDesign/ProgressStack%20Health%20Analytics%20Dashboard.png) | reports | [sample](evidence/asset-audit/self-care-reports-1440.png) | [sample](evidence/asset-audit/self-care-reports-390.png) | [sample](evidence/asset-audit/android-self-care-reports.png) | Sampled; full screen/state parity not certified |
| [ProgressStack Health Records Dashboard.png](../../progressDesign/ProgressStack%20Health%20Records%20Dashboard.png) | health | [sample](evidence/asset-audit/self-care-health-1440.png) | [sample](evidence/asset-audit/self-care-health-390.png) | [sample](evidence/asset-audit/android-self-care-health.png) | Sampled; full screen/state parity not certified |
| [ProgressStack Medicine Tracker UI Wireframes.png](../../progressDesign/ProgressStack%20Medicine%20Tracker%20UI%20Wireframes.png) | medicine | [sample](evidence/asset-audit/self-care-medicine-1440.png) | [sample](evidence/asset-audit/self-care-medicine-390.png) | [sample](evidence/asset-audit/android-self-care-medicine.png) | Sampled; full screen/state parity not certified |
| [ProgressStack Water Tracking UI Suite.png](../../progressDesign/ProgressStack%20Water%20Tracking%20UI%20Suite.png) | water | [sample](evidence/asset-audit/self-care-water-1440.png) | [sample](evidence/asset-audit/self-care-water-390.png) | [sample](evidence/asset-audit/android-self-care-water.png) | Sampled; full screen/state parity not certified |
| [Reading Tracker Dashboard Montage.png](../../progressDesign/Reading%20Tracker%20Dashboard%20Montage.png) | reading | [sample](evidence/asset-audit/self-care-reading-1440.png) | [sample](evidence/asset-audit/self-care-reading-390.png) | [sample](evidence/asset-audit/android-self-care-reading.png) | Sampled; full screen/state parity not certified |
| [Skincare Tracker UI Dashboard Mockup.png](../../progressDesign/Skincare%20Tracker%20UI%20Dashboard%20Mockup.png) | skincare | [sample](evidence/asset-audit/self-care-skincare-1440.png) | [sample](evidence/asset-audit/self-care-skincare-390.png) | [sample](evidence/asset-audit/android-self-care-skincare.png) | Sampled; full screen/state parity not certified |
| [Sleep Tracker Dashboard Wireframe Collage.png](../../progressDesign/Sleep%20Tracker%20Dashboard%20Wireframe%20Collage.png) | sleep | [sample](evidence/asset-audit/self-care-sleep-1440.png) | [sample](evidence/asset-audit/self-care-sleep-390.png) | [sample](evidence/asset-audit/android-self-care-sleep.png) | Sampled; full screen/state parity not certified |
| [Study Tracker Dashboard and Mobile App Mockup.png](../../progressDesign/Study%20Tracker%20Dashboard%20and%20Mobile%20App%20Mockup.png) | study | [sample](evidence/asset-audit/study-plan-1440.png) | [sample](evidence/asset-audit/study-plan-390.png) | [sample](evidence/asset-audit/android-study.png) | Sampled; full screen/state parity not certified |

## Pass-2 visual / layout addendum

Executed after the five IA-* fixes above. New unique visual/layout root causes (also registered in the complete UI/UX report):

| Asset | Module | Platform | Issue | Fix | Status |
| --- | --- | --- | --- | --- | --- |
| UI-007 — CSS grid auto track | Calendar, Daily Log, Analytics | Web/MWeb | Long titles and chart cards widened `main` past the viewport (`grid` default `auto` track). | `grid-cols-[minmax(0,1fr)]` on the offending page grids. | Fixed; regression: main scrollWidth === clientWidth at 320–414 and 1024. |
| UI-008 — fixed-width toolbars | Companies, Interviews, Targets, Resources | Web/MWeb | Search + Filter + Sort row overflowed at ≤414. | Wrap + full-basis search on narrow widths. | Fixed; after focus probe: zero overflow offenders. |
| UI-009 — Targets Measure row | Targets sheet | Web/MWeb | `# Count` / `Hours` beside Target Value cramped at 320. | Stack Measure block below `sm`. | Fixed; after dialog capture reviewed. |
| UI-010 — Study reminder checkbox | Study Plan sheet | Web/MWeb | Checkbox inherited full bordered input padding via `display:grid` labels. | Flex row + compact checkbox CSS. | Fixed; after dialog capture reviewed. |
| UI-012 — Native entry titles/errors | Reading, Sleep, Gym, Health Vitals, Habits | Android | Id-less deep links showed raw path titles and “Something went wrong” (stale React Query / missing `enabled`). | Guard on `id`, titled empty states, `enabled: Boolean(id)`. | Fixed; emulator retests PASS. |

### Updated exact counts (asset + pass-2 visual)

| Category | Found | Fixed | IDs |
| --- | ---: | ---: | --- |
| Icon issues | 1 | 1 | IA-005 |
| Image/illustration issues | 3 | 3 | IA-001, IA-003, IA-004 |
| Broken images | 1 | 1 | IA-001 |
| Graph layout issues | 1 | 1 | UI-007 (Analytics cards; no axis/tooltip defect confirmed) |
| Card / page overflow issues | 2 | 2 | UI-007, UI-008 |
| Form / control visual issues | 2 | 2 | UI-009, UI-010 |
| Native titled empty / error presentation | 1 | 1 | UI-012 |
| Background/theme issues | 0 | 0 | — |
| Remaining design inconsistencies | unknown | — | Unexecuted reference sub-screens; Study Plan API 500 (UI-013) is functional console noise, not an icon/image defect |

Pass-2 before/after paths: `docs/qa/evidence/pass2/focus/`, `dialog-clip/`, `crops/`, `android-before/`, `android/native-*-retest.json`.

## Remaining verification work

- Full-resolution comparison of every reference sub-screen, add/edit/detail dialog, error state and navigation state. No screen is marked complete by this report.
- Populated line/bar/donut/stacked charts, timelines, heatmaps, tooltip interaction, long legends and large data sets; the fresh account primarily exercises empty states. A 900px-high width sweep does not cover all short-screen behavior.
- Native scrolling below the captured viewport, expanded menus, every icon pressed/disabled state, tablet Android sizes and physical-device behavior.
- Food photos, product/medicine images, book covers, provider portraits, record previews, progress and profile uploads: absent user content was left absent. Upload persistence and replacement/failure behavior were not retested across all categories in this pass. Earlier reports are historical evidence, not fresh acceptance.
- Source artwork comparison found 10/13 legacy native SVG strings byte-equivalent to web SVGs; skincare, sleep and reading strings differ. Their dedicated screens also use separate shared hero constants. Byte differences alone do not prove a displayed mismatch; usage and visual equivalence need a dedicated check before counting defects.
- Source parsing and screenshot generation do not prove every icon, image, chart or screen is correct. Complete audit acceptance remains open.

## Reproduction scripts

Run web scripts from `apps/web` with the local web/API servers running. `asset-audit.mjs` creates a disposable account, saves its credentials only under `/tmp` with mode 0600 and captures the width sweep. The other scripts use that temporary account. `asset-fallback-qa.mjs before|after` creates and deletes a synthetic resource. `hero-fallback-qa.mjs before|after` only injects a browser-local 404. `resource-label-qa.mjs`, `dose-icon-qa.mjs` and `asset-detail-qa.mjs` exercise the respective checks. Native `apps/mobile/scripts/asset-audit.py` requires an already signed-in local emulator and captures visible route content without creating user records.
