# Self-Care reference design specification

Audit date: 2026-10-19 (Asia/Riyadh). Primary reference: `progressDesign/Pastel Self-Care Wellness Dashboard.png`, 1672 × 941 pixels. The attachment called `Pastel Self-Care Wellness Dashboard(3).png` is byte-identical to this tracked file (SHA-256 `83c73f191385509596b4a05881384bb6d81cd1ceeeabfefefe5f1989e9ae67db`).

## Measurement method

Pixel positions below are measured from the attached raster at its original resolution. Flat-region RGB modes were sampled with Pillow, excluding text and illustrations. Gradients, antialiasing and near-white compression variation mean that a sampled pixel is not an original design token. Layout dimensions are approximate to ±2 px; typography sizes are visual estimates, not recovered font metadata. No invented color-match score is used.

## Composition and tokens

| Element | Reference measurement / observation | Implementation contract |
|---|---|---|
| Frame | 1672 × 941; sidebar ends at x225; header ends at y54 | Desktop persistent sidebar; responsive mobile navigation |
| Main canvas | x247–1650; ≈22 px horizontal inset | 12–24 px responsive inset |
| Background | dominant flat sample RGB(240,245,254), `#F0F5FE`; neighbouring `#EFF4FE` | Existing theme background retained; lavender hero tint |
| Sidebar | top sample `#0B0D42`, middle mode `#15144A`, lower `#17124E` | Existing navy/purple sidebar gradient; mobile native navigation |
| Surface | dominant `#FEFEFE`, with `#FFFFFF` | Theme card surface, including dark counterpart |
| Hero | x247 y54, ≈1403 ×116; heart x248 y82 ≈70 ×68 | Wide illustrated desktop hero; compact native hero with separate text/art bounds |
| Hero heart | hot pink outline, pale blush square, ≈18 px radius | Shared heart accent `#FF3878`; blush `#FFE1ED` |
| Hero title | baseline near y123; approx28 px, heavy navy | 28 px web heading; native scalable 18 px title |
| Subtitle | approx13 px; muted lavender-grey | Theme muted text, native caption/small |
| Header | rounded search x247 y10 ≈528×34; subtle border/shadow | Existing functional search and account controls preserved |
| Logo | 36 px gradient square; white outline bag; bold product wordmark | Existing brand logo preserved |
| KPI grid | eight columns, y180–270 ≈90 px tall; gaps≈6–8 px | Eight categories in reference order; two columns on mobile |
| KPI icons | ≈38 px pastel square; 20–24 px outline glyph | Lucide on web, Ionicons on Android; same semantic category/color |
| Progress bars | ≈8 px tall, rounded caps, pale track | Shared 8 px height; clamped calculated percentage; explicit no-goal state |
| Main panels | y282–701 ≈419 px high; columns≈578/456/348 px | Plan / Quick Log+Summary / Streaks; stack on mobile |
| Card radius | ≈12 px on panels and KPI cards | Shared `CARE_DESIGN.radius = 12` for new care compositions |
| Panel padding | ≈16–18 px; panel gutters≈12 px | 12–16 px compact panels; native touch targets at least44 dp |
| Timeline | 9 rows;≈31 px row pitch; thin left rail; colored outlined nodes | Record times, titles, category badges, state action and edit control |
| Filter tabs | small rounded rectangles; lavender selected tab | All/Pending/Completed/Skipped; existing actions retained |
| Quick Log | four columns × two rows, tiles≈96×89 px;≈12 px gaps | Desktop4×2; mobile2×4; real corresponding forms |
| Streaks | weekday initials, seven small dots,≈40 px row pitch | Trailing7 date labels; real completed records only; scheduled habits separate |
| Donut | ≈110 px diameter, ≈10 px stroke; mint/grey ring | 112 px web /116 dp native; explicit reconciled totals |
| Water graph | small blue bars with time labels | Existing API-backed daily trend; native last7 days labelled in litres |
| Bottom widgets | y711 onward; four panels,≈376/328/317/348 px | Water / Food / Fitness / Study+Reading; stack on mobile |
| Shadows | very subtle blue-grey, thin cool border | Existing low-elevation card shadows; no heavy decoration |

## Semantic palette

Shared category source is `packages/shared/src/selfCare.ts` (`CARE`), not screen-local copies. Existing values are intentionally retained where the raster is a gradient: Water `#3085FF`, Food `#FF8B29`, Fitness `#ED497D`, Skincare `#8B5CF6`, Medicine `#0D9488`, Sleep `#6366F1`, Reading `#D97706`. Study now uses mint-green `#0BB884` to match the reference category family. Shared presentation accents and ordering are in `careDesign.ts`.

Sampling confirms the reference uses gradients rather than flat progress colors: water samples include `#4491FD` and `#3C8DFD`; food `#FD7041`; medicine spans teal/green. These are evidence samples, not purported exact authored tokens. The user's suggested primary purple `#653BFF`, blue `#2563EB`, and deep navy `#101744` remain the semantic direction. Existing account accent preferences remain functional.

## Artwork

The screenshot is never cropped into a permanent hero. A new standalone panorama, `overview-hero.png` (web) / `care-overview-hero.png` (native), depicts the purple-hoodie laptop scene, mountains, sunrise and plants. Both files are byte-identical. The original editable vector illustration remains as an error fallback. Web may crop scenery; native uses contain to keep the scene within its artwork bounds. This is a newly generated illustration, not the original illustration extracted from the raster.

## Data and platform rules

- Water is displayed in litres, sleep/study in hours; underlying ml/min quantities stay unchanged.
- Food remains kcal because the existing goal contract is calories. Workout and skincare goals retain their existing minutes/steps. No mock meals/workouts/routines denominator is invented.
- Missing goals show `No goal`; a 0% bar does not imply a zero target.
- Overdue is a subset of planned. Pending subtracts overdue; Missed labels overdue planned activities. Cancelled counts are disclosed and excluded from the ring denominator. Canonical study completions are added once from the shared summary.
- Activity streak dots represent actual completed days. They do not imply that a numeric goal was met. Habit scheduled streaks use the existing habit insights endpoint.
- Android uses native scrolling, safe areas, scaled fonts and larger targets; it does not shrink the desktop dashboard.
- Native mobile ordering is hero → filters → KPI → Quick Log → Plan → Summary → Streaks → widgets. Desktop uses the reference's parallel columns.
- Desktop/mockup values are illustrative only and are never copied into live state.
