# Android Final Design Defect Register

**Date:** 2026-10-27  
**Scope:** Android (`apps/mobile`) only  
**Evidence:** `docs/qa/evidence/final-design/`  
**Preserves prior IDs:** IA-001…005, UI-006…013, PA-001…007, FP-001…008

## Prior ledger (unchanged)

| IDs | Status |
| --- | --- |
| IA-001…005, UI-006…012, PA-001…007, FP-001…008 | **Fixed** (prior passes) |
| UI-013 Study practice migration (`0020_study_practice.sql`) | **BLOCKED** — persistence requires approved migration |

## New defects — final design verification (AND-###)

| ID | Module | Screen | P | Description | Expected | Actual | Root cause | Fix | Before | After | Retest | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AND-001 | Self-Care Medicine | `/self-care/medicine` | P1 | Duplicate create: floating primary button + empty-state “Add medicine”; FAB not aligned with shared `Fab` | Single gradient FAB; empty state without competing CTA | Wide “Add medicine” button at wrong inset + empty action | Custom overlay `Button` + `CareEmptyState` action | Shared `Fab`; omit empty `actionLabel` when FAB present | Code review / prior medicine empty chrome | `final-design/after/self-care-medicine.png` | Emulator medicine list | **Fixed** |
| AND-002 | Self-Care Habits | `/self-care/habits` | P2 | Triple add (bottom-nav “Add” + FAB) and primary `Button` forced flat `#635BFF` over gradient | One add affordance; premium gradient primaries | Nav Add + FAB; flat purple buttons | Local `Button` wrapper override + 5-item nav with Add | Removed nav Add; removed flat override | Habits nav with 5 items | `final-design/after/self-care-habits.png` | Habits home + Mark Done | **Fixed** |
| AND-003 | Design system | Global `EmptyState` | P2 | Full empty showed illustration **and** icon tile | One hero visual | Redundant icon under illustration | `states.tsx` always rendered icon | Illustration only when non-compact; icon only when `compact` | Prior empty resource lists | Companies / Study board empties in matrix | Resource lists + board | **Fixed** |
| AND-004 | Design system | `TextField` / `Chip` / `Fab` | P1 | Android underline / no focus border; selected Chip ignored `color`; Fab flat primary vs gradient Button | Single focus border; type-colored selected chips; gradient FAB | Native underline risk; calendar colors lost when selected; flat FAB | `fields.tsx` / `primitives.tsx` | Focus border + `underlineColorAndroid`; Chip uses `color` when selected; Fab uses `PREMIUM.gradient` | Form focus pre-fix | `final-design/forms/companies-edit-focused.png`, companies list FAB | Companies edit focus + Companies list | **Fixed** |
| AND-005 | Auth | `PremiumTextInput` | P2 | Auth inputs lacked Android underline suppression and focused wrapper border | Wrapper owns focus chrome | Possible native underline under bordered wrap | Auth field system separate from `TextField` | `underlineColorAndroid` + focused border (`premium.blue`) | Auth field code | Auth screens (session redirects when logged in) | Typecheck + auth component | **Fixed** |
| AND-006 | Study | `/study/board` | P3 | Full-height empty illustration competed with FAB | Compact empty on FAB screens | Full EmptyState | Board used non-compact empty | `EmptyState compact` | — | `final-design/after/study-board.png` | Study board | **Fixed** |

## Counts

| Metric | Value |
| --- | ---: |
| Prior unique defects (baseline through FP-008) | **28** |
| Prior open / blocked before this pass | **1 (UI-013)** |
| New unique this final design pass (AND-001…006) | **6** |
| New fixed & retested | **6** |
| **Total unique** | **34** |
| **Total fixed** | **33** |
| **Still open / blocked** | **1 (UI-013)** |

## Changed files (this pass)

- `apps/mobile/src/ui/fields.tsx`
- `apps/mobile/src/ui/primitives.tsx`
- `apps/mobile/src/ui/states.tsx`
- `apps/mobile/src/features/auth/premium.tsx`
- `apps/mobile/src/features/selfCare/medicine/MedicineScreens.tsx`
- `apps/mobile/src/features/selfCare/habits/HabitScreens.tsx`
- `apps/mobile/src/app/(app)/study/board.tsx`
- `apps/mobile/scripts/final-design-verification.py` (capture harness)

## Notes

- Deeplink failures for `progressstack:///(tabs)/…` were **test harness path errors**, not product defects. Tabs re-verified via UI taps (`nav/tab-*.png`) and short paths `jobs` / `study` / `schedule` / `more`.
- Invalid deep link `self-care/gym` → “Tracker not found” is expected (no such module key); real hub is `self-care/fitness` (+ `gym-*` leaves). Not filed as a product defect.
- No commit / push / deploy / migrations in this pass.
