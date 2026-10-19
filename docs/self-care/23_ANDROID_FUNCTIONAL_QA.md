# Android functional QA — 2026-10-19

## Attempted

- AVD `NovaPlay_API35` via Android SDK emulator.
- Result: **FATAL** — snapshot operation pending / timeout expired; no `emulator` device listed by `adb`.
- Physical device: **none connected**.

## Component tests (not device evidence)

- Full mobile Jest: **249/249 PASS**.
- Self-Care Jest (`src/features/selfCare`): **9/9 PASS** including water quick-add API post and health honesty.

## Current native architecture (code audit)

| Route | Implementation |
|---|---|
| `/self-care` | `CareOverview` |
| `/self-care/water` | `WaterModule` (Intake/History/Insights/Remind) |
| `/self-care/medicine` | `MedicineModule` |
| `/self-care/food` | `FoodModule` |
| other modules | `PremiumModule` |
| study | Redirect to Study tab |
| edit / detail / reminder | Dedicated screens |

Fixes applied this audit (code-level, not yet emulator-verified): reminder `?view=` seeding, history range expansion, deep-link `view` forwarding, session toggle guard, study edit redirect by kind.

## Driver

`apps/mobile/scripts/self-care-e2e.py` still expects `Water Tracking` / `+ 250 ml` (present). **Not executed** this session.

## Verdict

Android functional acceptance: **BLOCKED / NOT TESTED** for emulator E2E this run. Historical 6/6 emulator evidence remains historical only.
