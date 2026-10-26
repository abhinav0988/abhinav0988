# Reading reference gap matrix — initial audit

Primary reference: supplied Reading Tracker montage (one web and eight native layouts). Historical generic screenshots do not establish current parity.

1. Web dashboard: existing DedicatedDashboard generic Reading branch, real entries/summary/insights and generic timer. Missing dedicated six KPIs, illustrated person/lamp/plant hero, cover thumbnails, current-book progress, actual queue/categories and reading-specific sheets.
2. Android Dashboard: existing generic PremiumModule; missing dedicated ring/periods, cover-aware plan and reading quick actions/navigation.
3. Add Book: generic CareForm has author/category/ISBN/pages/attachment; missing dedicated cover preview/replacement/removal and target finish date. External lookup has no configured provider and must remain unavailable.
4. Book Details: generic CareDetail shows usage and workflow; missing large cover, actual progress, note/highlight/bookmark tabs and dedicated progress/session actions.
5. Log Reading: generic WorkflowFields/WorkflowDetail has persistent server-owned session actions; missing cover/book-aware manual session form, dates/times and page ranges.
6. History: generic collection; missing dedicated period/date controls, cover and duration/page rows, session detail navigation.
7. Insights: generic RecordedInsights; missing actual reading-time bars, pages/books/category/streak definitions and dedicated ranges.
8. Goals: existing daily care_goals/reminders; monthly/yearly book goals need additive validated reading metadata using existing care entries; no new tables needed.
9. Notes: existing log noteType/page/highlight fields, no separate note collection; dedicated annotation mode required without adding phantom reading sessions/minutes.

Backend audit: care_entries JSON details, care_goals, care_reminders and authenticated file storage already available. `/records` provides operation-ID retry protection; `/entries/:id/session-action` owns elapsed milliseconds and optimistic versions. Preserve timer contracts. Add explicit reading roles and validation, image MIME enforcement, annotation/goal exclusion from shared totals, page range bounds and safe linked-book deletion handling. Existing covers have no known licensed title mappings; display user uploads and a clearly labelled original book fallback, never unrelated trade covers.

Initial statuses all layouts: functional PARTIAL, visual PARTIAL, backend PARTIAL, cross-platform NOT TESTED for this dedicated implementation. Required evidence: actual browser/emulator workflows, timers/restarts, image uploads and hashes, exact values and deletion reconciliation, all nine screenshots plus 390px web.

Final implementation and actual current-source screenshots supersede baseline statuses: [reference parity](READING_REFERENCE_PARITY.md), [final acceptance](../qa/READING_FINAL_ACCEPTANCE.md). Supported functional workflows PASS; visual parity remains PARTIAL pending review of the disclosed adaptations.
