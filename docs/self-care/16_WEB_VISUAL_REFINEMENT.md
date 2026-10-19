# Web visual refinement

Status date: 2026-10-19.

## Preserved

Existing `SelfCarePage` + `DedicatedDashboard` premium layout, schedule integration, timers, medicine audit, and API contracts.

## Changes in this pass

| Gap | Change | Files |
|---|---|---|
| Habit weekly streak dots | Last-7-day completion dots under each scheduled habit streak | `DedicatedDashboard.tsx`, `selfCare.css` |
| Water hourly distribution | Recharts bar chart + progress rows from `/self-care/water/insights` | `WaterInsights.tsx` |
| Food meal cards | Structured meal cards with kcal + macros when supplied | `DedicatedDashboard.tsx`, `selfCare.css` |
| Medicine detail tabs | Overview / Schedule / History / Inventory | `MedicineDetailTabs.tsx`, `SelfCarePage.tsx` |
| Hero illustrations | Standalone SVGs replace cropped mockup PNGs | `ReferenceArt.tsx`, `assets/illustrations/care/*` |

## Not invented

Nutrition, vitals, and fitness numbers remain user-entered or zero. Food search/scanning continues to show as unavailable.

## Remaining web PARTIAL items

- Workout active-session chrome is Detail-sheet based (functional timers preserved).
- Study remains the canonical Study Plan redirect (correct).
- Some reference collage density (multiple simultaneous mobile frames) is intentionally not cloned into a single desktop viewport.
