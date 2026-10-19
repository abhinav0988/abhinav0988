# Web implementation

PARTIAL: existing app shell, collapsible Self-Care navigation, generic dashboard, date filters, library, entry/detail sheets, reminders, goals and CSV. Source: apps/web/src/features/selfCare.

Pending: dedicated reference layouts and forms for all modules, illustrated hero banners, structured meal/workout flows, real custom report ranges, integrated schedule/calendar. Generic focus timer resets on navigation and is not a completed workout lifecycle. Browser acceptance and screenshots must be recaptured after changes.

## Continuation evidence

Structured meal forms/details, serving-derived nutrition, workout/reading lifecycle details and medicine change history exist in `WorkflowFields.tsx`/`WorkflowDetail.tsx`. Removed page-local focus timers in favor of planned persisted sessions. Creates use stable operation IDs. Selected reminder weekdays are editable. Schedule timeline and unified Calendar open source details; mutations invalidate all affected caches.

Rendered browser tests exercised meal create/read/delete, workout start/pause/complete across reload, source navigation, water create/edit, goals, reminder toggle, recurring books and CSV export. Route/layout assertions ran at 360/390/768/1024/1280/1440/1920; screenshots of the overview were inspected at each width. Study correctly redirects to the canonical Study Plan. These checks do not prove full reference visual parity or exhaustive controls for every module.

## Reference-driven continuation checkpoint

`DedicatedDashboard.tsx` replaces generic dashboard sections with category-specific widgets, live nutrition and inventory, reminder previews, appointment/habit calendars, reading notes, recorded measurements and selectable report categories. Existing validated editor/history/library routes remain. `ReferenceArt.tsx` displays only illustration regions of supplied references. Five focused browser scenarios passed, including 91 route/width assertions; full visual acceptance of every dedicated flow remains pending.


## Current continuation — 2026-10-17

See [reference continuation report](13_REFERENCE_CONTINUATION_2026-10-17.md) and `evidence/2026-10-17/summary.json` for current implementation and executed results. Earlier counts above are historical. The 128-flow mapping/checklist remains authoritative; no blanket reference or Android acceptance is claimed.

RecordCollection provides date-grouped history and module-specific library cards. WorkflowFields supports ordered skincare products/quantities/completion; shared health fields include vaccination dates. InventoryAdjustment provides reasoned stock changes. Appointment details expose audit history and follow-up creation. The enclosing detail sheet subscribes to the entry query so workflow changes refresh its status/amount. Full reference-screen completion remains pending.
