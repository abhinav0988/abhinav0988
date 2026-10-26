# Android Complete Screen Inventory

**Date:** 2026-10-26  
**Source:** Expo Router file tree + `RESOURCES` registry + More/tab hubs + live navigation  
**Route files (excl. layouts/tests/not-found):** 118  
**Generic CRUD:** 20 resources × (list + detail + edit) = 60 logical screens  

## Design system application (this pass)

Shared premium tokens/components updated so **all** screens using `Screen`, `Card`, `Button`, `Chip`, `Fab`, `StatCard`, `TabHeader`, `IllustratedHeader`, `EmptyState`, `TextField`, and `HubList` inherit the App Flow palette (`#F7F9FF`, navy text, blue→purple CTAs, rounded cards).

| Layer | Path | Role |
| --- | --- | --- |
| Brand tokens | `theme/premium.ts`, `theme/tokens.ts` | Colors, accents, type |
| Primitives | `ui/primitives.tsx` | Card/Button/Chip/Fab/StatCard |
| Shell | `features/shell/TabHeader.tsx`, `HubList.tsx` | Tab heroes + hub rows |
| Headers / empty | `ui/IllustratedHeader.tsx`, `ui/states.tsx` | Module heroes + empty |
| Fields | `ui/fields.tsx` | Inputs 52dp / 14 radius |
| Auth | `features/auth/premium.tsx` + auth routes | Already premium |
| Home | `features/dashboard/*` | Already premium |

---

## A. Authentication

| ID | Module | Route | Component | Reference | Visual (pre→post) | Functional |
| --- | --- | --- | --- | --- | --- | --- |
| A-01 | Auth | `/` | `(auth)/index.tsx` | App Flow mockup 01 | Premium Get Started | PASS |
| A-02 | Auth | `/login` | `(auth)/login.tsx` | Mockup 02 | Premium | PASS |
| A-03 | Auth | `/signup` | `(auth)/signup.tsx` | Mockup 03 | Premium | PASS |
| A-04 | Auth | `/forgot-password` | `(auth)/forgot-password.tsx` | Mockup 04 | Premium | PASS |
| A-05 | Auth | `/reset-password` | `(auth)/reset-password.tsx` | Mockup 05 | Premium | PASS |
| A-06 | System | Native splash | expo-splash-screen | Brand | Lightweight | PASS |

## B. Tabs / Home

| ID | Route | Component | Reference | Notes |
| --- | --- | --- | --- | --- |
| T-01 | `/(tabs)/` | DashboardScreen + PremiumHome | Mockup 06 | Premium hero/KPIs |
| T-02 | `/(tabs)/jobs` | jobs.tsx + HubList | Career hubs | TabHeader premium |
| T-03 | `/(tabs)/study` | study.tsx | Study Tracker mockup | Shared system |
| T-04 | `/(tabs)/schedule` | schedule.tsx | Schedule UI | Shared system |
| T-05 | `/(tabs)/more` | more.tsx | App hubs | Profile card + hubs |
| T-06 | `/dashboard/customise` | customise.tsx | — | Widget prefs |

## C. Career CRUD (`/r/{key}`)

Each resource has **list** (`index`), **detail** (`[id]`), **edit/create** (`edit`).

| Key | List / Detail / Edit IDs | Reference |
| --- | --- | --- |
| companies | C-01…03 | Career / applications pipeline |
| applications | C-04…06 | same |
| interviews | C-07…09 | same |
| offers, negotiations, job-posts, benchmarks | C-10… | Salary / career |

## D. Productivity CRUD + dedicated

| Key / Route | Screens | Reference |
| --- | --- | --- |
| study-topics, daily-logs, targets, tasks, notes, resources, calendar-events | List/detail/edit | Study Tracker mockup |
| `/study/*` board, topics, topic, task, timer, practice, notes, progress, productivity | Dedicated study | Study Tracker |
| `/schedule/*` agenda, plans, routines, missed, review, report, insights, task/[id] | Schedule | Schedule UI |
| `/analytics` | Analytics | Charts |
| `/calendar` | Calendar | Calendar |

## E. Developer tools

| Route | Screens |
| --- | --- |
| `/dev` | Dev Dashboard |
| `/r/code-changes`, `/r/microservices`, `/r/journal`, `/r/weak-points`, `/r/communication` | List/detail/edit each |

## F. Salary Intelligence

| Route | Component |
| --- | --- |
| `/salary`, `/salary/market`, `offers`, `practice`, `profile`, `roadmap` | salary/* |

## G. Self-Care (progressDesign suite)

| Area | Routes (representative) | Reference PNG |
| --- | --- | --- |
| Hub | `/self-care`, `/self-care/[module]` | Pastel Self-Care Wellness |
| Medicine | medicine-today/log/history/inventory/settings | Medicine Tracker Wireframes |
| Water / Food | via `[module]` + edit/detail | Water / Food mockups |
| Gym | gym-* | Gym & Fitness Wireframe |
| Skincare | skin-* | Skincare Tracker |
| Sleep | sleep-* | Sleep Tracker Collage |
| Reading | reading-* | Reading Tracker Montage |
| Habits | habit-* | Pastel Habits |
| Appointments | appointment-* | Modern Appointments |
| Health | health-* | Health Records / Analytics |
| Reports | report-* | Health Analytics |

## H. Account / system

| Route | Component |
| --- | --- |
| `/settings`, profile, appearance, preferences, notifications, account, connections, data | settings/* |
| `/notifications`, `/search` | Global |
| Dialogs / sheets | `ui/confirm`, `ui/Sheet`, resource edit sheets | Shared |

## I. States on every data screen

Loading (`LoadingState`), Empty (`EmptyState`), Error (`ErrorState`) — redesigned via shared `states.tsx`.

## Inventory totals

| Category | Count |
| --- | ---: |
| Auth screens | 5 (+ native splash) |
| Tab roots | 5 |
| Dedicated non-CRUD app screens | ~55 |
| CRUD logical screens (20 × 3) | 60 |
| Self-Care secondary routes | ~55 file routes |
| **Reachable inventory (unique routes/files)** | **~118 file screens + CRUD variants** |

### Required improvements applied globally

1. Unify light palette to mockup navy / lavender / brand accents.  
2. Gradient primary buttons, chips, FABs.  
3. Softer elevated cards (22 radius).  
4. Premium tab + illustrated heroes.  
5. Larger empty-state illustrations in rounded frames.  
6. Form inputs 52dp / 14px radius.

### Still limited / blocked

- Study Practice save path **UI-013** (migration).  
- Populated visual certification depends on account data (empty QA account OK for chrome).  
- Desktop web design unchanged (out of scope).
