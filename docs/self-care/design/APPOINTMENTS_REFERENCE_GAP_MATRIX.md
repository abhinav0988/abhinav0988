# Appointments reference gap matrix

Audit: 21 October 2026. Primary reference: user-attached Modern Appointments Dashboard UI(3).png. Example doctors, ratings and slots are design examples, never seed data.

Existing architecture: canonical care_entries module=appointments, kind=log; providers may be user-owned library items. Existing CRUD, version checks, stable operation IDs, audit events, account-scoped Calendar/My Schedule aggregation, generic care_reminders and native Expo notification planning. No provider-directory or external-booking integration. No database migration is required.

## 1. Web dashboard — /self-care/appointments

PARTIAL at audit: generic DedicatedDashboard, four general KPIs, generic activity chart and calendar limited to last 31 loaded days. Missing six appointment KPIs, semantic category icons, selected-date lists, inline details, lifecycle controls and per-visit advance reminders. Existing CRUD and details work. Runtime evidence pending.

## 2. Android home — /self-care/appointments

PARTIAL at audit: generic PremiumModule. Missing dedicated Upcoming/Past/search/cards/navigation. Canonical data exists. Runtime pending.

## 3. Android calendar — /self-care/appointment-calendar

NOT TESTED / absent at audit. Needs month navigation, Today, selected-date markers, category tiles and exact-date records from all loaded canonical appointment pages. Runtime pending.

## 4. Android add — /self-care/appointment-add

NOT TESTED / absent at audit. Needs six category destinations, manual-scheduling language, real validated form. Existing generic editor supports visit metadata. Runtime pending.

## 5. Android provider — /self-care/appointment-provider

NOT TESTED / absent at audit. Needs saved-provider selection/search and manual name, specialty and facility; no fabricated directory, photos or ratings. Persist draft through navigation. Runtime pending.

## 6. Android date/time — /self-care/appointment-time

NOT TESTED / absent at audit. Needs date/time, timezone, duration, metadata review and idempotent Save. Do not fabricate availability. Runtime pending.

## 7. Android details — /self-care/appointment-details

PARTIAL at audit: generic details/edit, no dedicated composition. Needs category, provider/date/duration/location/reason/notes/status and versioned reschedule/cancel/complete. Destructive confirmation required. Runtime pending.

## 8. Android history — /self-care/appointment-history

PARTIAL at audit: generic history. Needs Upcoming/Completed/Cancelled/Past with search and original source IDs. Runtime pending.

## 9. Android reminders — /self-care/appointment-reminders

PARTIAL at audit: generic independently scheduled reminders. Needs per-visit 24h/2h/10m/custom offsets, enable/disable, OS permission action, quiet-hours-compatible plan, source details navigation and snooze. Missing backend reconciliation on source edit/status/delete. Runtime pending.

## Required backend fixes

Persist supported settings in existing JSON metadata. Reconcile stable appointment reminder IDs on create/update/reschedule/complete/cancel/delete; remove obsolete snoozes; validate source eligibility when planning/delivering/snoozing. Preserve timezone and reject DST gaps. Confirm Calendar/My Schedule identity and deduplication with actual D1 tests. No persistent schema migration or production changes authorized.

## Verification update — 22 October 2026

The audit above is the historical baseline, not the current completion claim. Current route-by-route visual, functional, backend, persistence, cross-platform and screenshot results are in APPOINTMENTS_REFERENCE_PARITY.md. The reference is the attached board; the repository also contains progressDesign/Modern Appointments Dashboard UI.png, which must not replace the supplied board silently.

Web route for each native workflow: /self-care/appointments using the existing editor/details/reminder panels. Android routes are listed above. Backend for all layouts: authenticated canonical care_entries CRUD, account-owned provider items, stable care_reminders reconciliation and notification-plan APIs. All persist in existing D1 tables; no parallel store or persistent migration added.

Missing components/interactions: the nine dedicated layouts now exist; native search/history/calendar interactions and complete OS transition matrix remain partly untested. Missing images/icons: no provider photo source exists (initials are intentional); standalone hero is shared; dental now uses identical tooth geometry; remaining icons retain platform outline libraries. Required fixes completed this run: native strict-schema edit crash, missing-ID loading recovery, timezone-aware sort, overdue status text, expanded generic controls, switch presentation, dental semantics, and permission-grant synchronization.

Actual evidence: 281 API regression tests, final appointment-focused D1 suite 5 tests, native full suite 409 tests before the added permission regression, three appointment component tests, real browser form/search/filter/reschedule/completion/error/retry scenarios, real native edit/restart, 1440/390 browser screenshots and eight native screenshots. Final OS and cancellation outcomes are recorded separately in APPOINTMENTS_ANDROID_QA.md. Rendering alone is not counted as functional completion.
