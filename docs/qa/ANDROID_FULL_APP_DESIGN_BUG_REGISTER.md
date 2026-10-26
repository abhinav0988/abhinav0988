# Android Full-App Design Bug Register

**Date:** 2026-10-26  
**Preserves prior IDs:** IA-001…005, UI-006…013, PA-001…007  

## Prior ledger (unchanged)

| IDs | Status |
| --- | --- |
| IA-001…005, UI-006…012, PA-001…007 | Fixed & retested (prior passes) |
| UI-013 Study practice migration | **BLOCKED** |

## New defects this full-premium pass

| ID | Module | Screen | P | Description | Expected | Actual | Root cause | Fix | Before | After | Retest | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FP-001 | Design system | Global `Button` primary | P1 | CTA label clipped on empty-state primary buttons | Full “+ Add company” visible | Trailing characters cut | `Gradient` button used `flexShrink: 1` on title; width collapse | Removed flexShrink; EmptyState stretches CTA; Gradient `width: 100%` | `full-premium/after/companies.png` | `companies-fixed.png` | Emulator re-open Companies | **Fixed** |
| FP-002 | Design system | Global `Chip` selected | P2 | Selected filter chip label clipped (“All statuses”) | Full chip label | Truncation on gradient chip | Insufficient padding / shrink in horizontal scroll | Padding 16/12, `alignSelf: flex-start`, no forced single-line shrink | same | `companies-fixed.png` | Same retest | **Fixed** |
| FP-003 | Design system | App-wide chrome | P1 | Non-auth screens still looked plain vs premium auth/home | One coherent premium system | Mixed plain cards/buttons vs premium auth | Tokens + primitives not updated | Unified `PREMIUM` tokens; Card/Button/Chip/Fab/StatCard/TabHeader/IllustratedHeader/EmptyState/fields | Prior remaining-acceptance shots | `full-premium/after/*` | Tabs + Companies/Analytics/Self-Care/Settings/Salary | **Fixed** |
| FP-004 | Design system | Global `Button` in rows | P0 | Primary `Button` forced `width:100%` Gradient → clipped headers/chips (Study Topics Back/Add, form Create) | Content-sized or flex-stretch correctly | Gradient overflow cut “Add”; chips showed “A” fragment | SVG Gradient shell sized to parent width 100% inside Row | Button: gradient as `absoluteFill` behind content; form buttons `alignSelf: stretch`; FAB solid primary | `study-topics.png` | `study-topics-fixed.png`, `companies-add-form-fixed.png` | Deep-link Study Topics + Add company | **Fixed** |
| FP-005 | Study | Study Topics empty | P2 | Plain muted text empty; category filters used broken primary Buttons | Premium EmptyState + Chip filters | Card + clipped filter Buttons | Study used local Heading/Button chips | EmptyState + Chip; Heading row gap | same | `study-topics-fixed.png` | Retest Study Topics | **Fixed** |
| FP-006 | Design system | Resource list empty + FAB | P1 | Empty-state primary CTA overlapped by FAB | Single clear create action | FAB covered “+ Add …” CTA | Duplicate create affordances | Omit EmptyState `actionLabel` when FAB present (`ResourceListScreen`) | `applications.png` (prior) | `final-acceptance/populated-ok/salary-*-empty.png` | Empty salary lists + FAB | **Fixed** |
| FP-007 | Shell | Bottom tabs / FAB | P1 | RN LogBox “Open debugger…” toast covered tabs & FAB; blocked UI tab QA | Tabs/FAB tappable | Toast occluded bottom chrome | Dev LogBox overlay | Selective `LogBox.ignoreLogs([...])` (not `ignoreAllLogs`) + FAB bottom offset +28 | `companies-final.png` with toast | `closure/nav/tab-*.png` | 5/5 tabs PASS | **Fixed** |
| FP-008 | Career | Applications list row | P3 | Subtitle showed “Hybrid · Hybrid” | Deduped location/mode | Duplicate tokens | Location string equaled work-mode label | Dedupe in `career/configs.tsx` row subtitle | `applications-final.png` | `applications-subtitle-fixed.png` | Applications list | **Fixed** |

## Counts

| Metric | Value |
| --- | ---: |
| Previous unique defects (baseline ledger) | 25 |
| Previous fixed at baseline | 24 |
| New unique this acceptance pass (FP-006…008) | 3 |
| New fixed & retested | 3 |
| **Total unique** | **28** |
| **Total fixed** | **27** |
| **Still open / blocked** | **1 (UI-013)** |

## Changed files (this pass)

- `apps/mobile/src/theme/premium.ts` (new)
- `apps/mobile/src/theme/tokens.ts`
- `apps/mobile/src/ui/primitives.tsx`
- `apps/mobile/src/ui/Gradient.tsx`
- `apps/mobile/src/ui/IllustratedHeader.tsx`
- `apps/mobile/src/ui/states.tsx`
- `apps/mobile/src/ui/fields.tsx`
- `apps/mobile/src/features/shell/TabHeader.tsx`
- `apps/mobile/src/features/shell/HubList.tsx`
- `apps/mobile/src/features/auth/premium.tsx` (re-export `PREMIUM`)
- `apps/mobile/src/features/resources/ResourceFormScreen.tsx`
- `apps/mobile/src/features/resources/ResourceListScreen.tsx`
- `apps/mobile/src/features/study/StudyScreens.tsx`
- `apps/mobile/src/features/career/configs.tsx`
- `apps/mobile/src/app/_layout.tsx`
