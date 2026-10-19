# Native screen completion

Status date: 2026-10-19.

## Architecture

`CareDashboard` is now a **router**, not a shared visual shell:

| Route | Component |
|---|---|
| `/self-care` | `CareOverview` (premium hero + module cards) |
| `/self-care/reports` | `CareOverview` (reports mode) |
| `/self-care/water` | `WaterModule` |
| `/self-care/medicine` | `MedicineModule` |
| `/self-care/food` | `FoodModule` |
| `/self-care/{fitness,skincare,sleep,reading,health,appointments,habits}` | `PremiumModule` |
| `/self-care/study` | Redirect → `/(tabs)/study` |

Shared data layer unchanged: `useCareSummary`, `useCareEntries`, `useCareReminders`, `useCareMutation`, `useWaterInsights`.

## Care* primitives

`apps/mobile/src/features/selfCare/ui/CarePrimitives.tsx`

- CareScreenHeader, CareHeroBanner, CareStatCard, CareProgressRing
- CareTimeline, CareQuickAction, CareChart, CareHistoryList
- CareEmptyState, CareFormSection, CareReminderRow, CareStatusBadge, CareSection

Hero artwork: `apps/mobile/src/features/selfCare/artwork.ts` (generated standalone SVGs).

## Module coverage

| Module | Dedicated UI | Working actions |
|---|---|---|
| Water | PASS | Quick-add 100/250/500/750, history, insights chart bars, goal, reminders |
| Medicine | PASS | Today/schedule/history/inventory tabs, dose toggle, log from stock, reminders |
| Food | PASS | Meal timeline/cards, nutrition stats, goal, honest unavailable search/scan notice |
| Fitness / Skincare / Sleep / Reading / Health / Appointments / Habits | PARTIAL→PASS shell | Premium hero, ring, timeline, library, timed session (fitness/reading), skincare morning/night filter |
| Study | PASS (redirect) | Canonical Study Plan only |
| Reports / Overview | PASS | Module list + export on reports |

## Source files

- `apps/mobile/src/features/selfCare/modules/WaterModule.tsx`
- `apps/mobile/src/features/selfCare/modules/MedicineModule.tsx`
- `apps/mobile/src/features/selfCare/modules/FoodModule.tsx`
- `apps/mobile/src/features/selfCare/modules/PremiumModule.tsx`
- `apps/mobile/src/features/selfCare/screens.tsx` (router + edit/detail/reminder)

## Remaining native gaps (honest)

- Active workout set-logging UX still lives primarily on Detail (`WorkflowDetail`), not a full-screen active-workout chrome matching the gym wireframe collage.
- Progress photos for skincare remain attachment-driven on entries (no dedicated gallery grid).
- Appointments calendar is list/upcoming oriented on native (month grid is web).
