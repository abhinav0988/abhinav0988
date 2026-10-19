# Exact 128-flow implementation and acceptance checklist

All 128 gates remain open until every row criterion passes. The machine-readable mapping is `128-flows.json`. Shared tests and route rendering are supporting evidence, not full acceptance.

## Overview

- [ ] **overview-01 — Dashboard KPI cards**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Self-Care Wellness Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Overview Dashboard KPI cards: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **overview-02 — Unified timeline**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Self-Care Wellness Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Overview Unified timeline: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **overview-03 — Quick logs**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Self-Care Wellness Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Overview Quick logs: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **overview-04 — Completion summary**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Self-Care Wellness Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Overview Completion summary: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **overview-05 — Weekly streaks**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Self-Care Wellness Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Overview Weekly streaks: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **overview-06 — Upcoming reminders**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: reminders CRUD; careNotifications.ts: notification-plan / snooze; lib/selfCareReminders.ts; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: ReminderEditor / ReminderToggle; Android — apps/mobile/src/features/selfCare/screens.tsx: CareReminderScreen / ReminderForm; notifications.ts: reconciliation.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Self-Care Wellness Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Overview Upcoming reminders: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **overview-07 — Module summaries**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Self-Care Wellness Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Overview Module summaries: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Medicine

- [ ] **medicine-01 — Dashboard**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Medicine Tracker UI Wireframes.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Medicine Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **medicine-02 — Add medicine**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Medicine Tracker UI Wireframes.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Medicine Add medicine: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **medicine-03 — Edit medicine**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Medicine Tracker UI Wireframes.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Medicine Edit medicine: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **medicine-04 — Details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Medicine Tracker UI Wireframes.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/InventoryAdjustment.tsx`, `apps/mobile/src/features/selfCare/InventoryAdjustment.tsx`, `apps/api/src/routes/careWorkflows.ts`.
  - Evidence: apps/api/test/care-workflows.test.ts (reason, audit, ownership, stale stock adjustment); apps/web/e2e/smoke/self-care-reference-flows.spec.ts (refill persistence).
  - Pending: Stock adjustment workflow implemented with required reason and stale-version guard; complete native, correction-policy and reference acceptance pending.
  - Acceptance: Medicine Details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **medicine-05 — Dose schedule**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Medicine Tracker UI Wireframes.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Medicine Dose schedule: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **medicine-06 — Log dose**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Medicine Tracker UI Wireframes.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Medicine Log dose: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **medicine-07 — Dose history**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Medicine Tracker UI Wireframes.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Medicine Dose history: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **medicine-08 — Inventory**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: inventory-action; selfCare.ts: usage enrichment; Web — apps/web/src/features/selfCare/InventoryAdjustment.tsx; RecordCollection.tsx; Android — apps/mobile/src/features/selfCare/InventoryAdjustment.tsx; screens.tsx: CareDetail.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Medicine Tracker UI Wireframes.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`, `apps/web/src/features/selfCare/InventoryAdjustment.tsx`, `apps/mobile/src/features/selfCare/InventoryAdjustment.tsx`, `apps/api/src/routes/careWorkflows.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance); apps/api/test/care-workflows.test.ts (reason, audit, ownership, stale stock adjustment); apps/web/e2e/smoke/self-care-reference-flows.spec.ts (refill persistence).
  - Pending: Stock adjustment workflow implemented with required reason and stale-version guard; complete native, correction-policy and reference acceptance pending.
  - Acceptance: Medicine Inventory: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **medicine-09 — Reminder settings**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: reminders CRUD; careNotifications.ts: notification-plan / snooze; lib/selfCareReminders.ts; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: ReminderEditor / ReminderToggle; Android — apps/mobile/src/features/selfCare/screens.tsx: CareReminderScreen / ReminderForm; notifications.ts: reconciliation.
  - Backend: GAP_OR_PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Medicine Tracker UI Wireframes.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Medicine Reminder settings: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **medicine-10 — Dose correction audit**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Medicine Tracker UI Wireframes.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/InventoryAdjustment.tsx`, `apps/mobile/src/features/selfCare/InventoryAdjustment.tsx`, `apps/api/src/routes/careWorkflows.ts`.
  - Evidence: apps/api/test/care-workflows.test.ts (reason, audit, ownership, stale stock adjustment); apps/web/e2e/smoke/self-care-reference-flows.spec.ts (refill persistence).
  - Pending: Stock adjustment workflow implemented with required reason and stale-version guard; complete native, correction-policy and reference acceptance pending.
  - Acceptance: Medicine Dose correction audit: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Water

- [ ] **water-01 — Dashboard**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Water Tracking UI Suite.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Water Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **water-02 — Add intake**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Water Tracking UI Suite.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Water Add intake: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **water-03 — Edit/delete intake**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Water Tracking UI Suite.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Water Edit/delete intake: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **water-04 — History**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Water Tracking UI Suite.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Water History: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **water-05 — Weekly/monthly charts**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Water Tracking UI Suite.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Water Weekly/monthly charts: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **water-06 — Goals**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Water Tracking UI Suite.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Water Goals: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **water-07 — Time distribution insights**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Water Tracking UI Suite.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Water Time distribution insights: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **water-08 — Reminders**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: reminders CRUD; careNotifications.ts: notification-plan / snooze; lib/selfCareReminders.ts; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: ReminderEditor / ReminderToggle; Android — apps/mobile/src/features/selfCare/screens.tsx: CareReminderScreen / ReminderForm; notifications.ts: reconciliation.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Water Tracking UI Suite.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Water Reminders: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Food

- [ ] **food-01 — Dashboard**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Food Tracker UI Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Food Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **food-02 — Search foods**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Food Tracker UI Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Food Search foods: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **food-03 — Custom meal**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Food Tracker UI Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Food Custom meal: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **food-04 — Meal details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Food Tracker UI Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Food Meal details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **food-05 — History**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Food Tracker UI Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Food History: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **food-06 — Meal planning**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: GAP_OR_PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Food Tracker UI Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Food Meal planning: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **food-07 — Nutrition insights**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Food Tracker UI Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Food Nutrition insights: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **food-08 — Macro goals**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Food Tracker UI Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Food Macro goals: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **food-09 — Food scan**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: GAP_OR_PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Food Tracker UI Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Food Food scan: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **food-10 — Serving conversions**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Food Tracker UI Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Food Serving conversions: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Fitness

- [ ] **fitness-01 — Dashboard**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-02 — Exercise library**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Exercise library: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-03 — Add workout**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Add workout: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-04 — Workout details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Workout details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-05 — Start/pause/resume workout**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Start/pause/resume workout: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-06 — Exercise details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Exercise details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-07 — Log set**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Log set: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-08 — History**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness History: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-09 — Progress**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Progress: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-10 — Goals**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Goals: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-11 — Body measurements**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: GAP_OR_PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Body measurements: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **fitness-12 — Personal records**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: GAP_OR_PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Gym & Fitness Dashboard UI Wireframe.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Fitness Personal records: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Skincare

- [ ] **skincare-01 — Dashboard**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Skincare Tracker UI Dashboard Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`, `packages/shared/src/careWorkflows.ts`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowFields.tsx`, `apps/mobile/src/features/selfCare/WorkflowFields.tsx`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance); apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Ordered product routine, quantities, completion and expiry fields implemented; full dedicated visual and Android round-trip acceptance pending.
  - Acceptance: Skincare Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **skincare-02 — Morning routine**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Skincare Tracker UI Dashboard Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `packages/shared/src/careWorkflows.ts`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowFields.tsx`, `apps/mobile/src/features/selfCare/WorkflowFields.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Ordered product routine, quantities, completion and expiry fields implemented; full dedicated visual and Android round-trip acceptance pending.
  - Acceptance: Skincare Morning routine: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **skincare-03 — Evening routine**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Skincare Tracker UI Dashboard Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `packages/shared/src/careWorkflows.ts`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowFields.tsx`, `apps/mobile/src/features/selfCare/WorkflowFields.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Ordered product routine, quantities, completion and expiry fields implemented; full dedicated visual and Android round-trip acceptance pending.
  - Acceptance: Skincare Evening routine: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **skincare-04 — Add product**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Skincare Tracker UI Dashboard Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `packages/shared/src/careWorkflows.ts`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowFields.tsx`, `apps/mobile/src/features/selfCare/WorkflowFields.tsx`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Ordered product routine, quantities, completion and expiry fields implemented; full dedicated visual and Android round-trip acceptance pending.
  - Acceptance: Skincare Add product: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **skincare-05 — Product details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Skincare Tracker UI Dashboard Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `packages/shared/src/careWorkflows.ts`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowFields.tsx`, `apps/mobile/src/features/selfCare/WorkflowFields.tsx`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Ordered product routine, quantities, completion and expiry fields implemented; full dedicated visual and Android round-trip acceptance pending.
  - Acceptance: Skincare Product details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **skincare-06 — Usage log**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Skincare Tracker UI Dashboard Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `packages/shared/src/careWorkflows.ts`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowFields.tsx`, `apps/mobile/src/features/selfCare/WorkflowFields.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Ordered product routine, quantities, completion and expiry fields implemented; full dedicated visual and Android round-trip acceptance pending.
  - Acceptance: Skincare Usage log: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **skincare-07 — Product list**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Skincare Tracker UI Dashboard Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `packages/shared/src/careWorkflows.ts`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowFields.tsx`, `apps/mobile/src/features/selfCare/WorkflowFields.tsx`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Ordered product routine, quantities, completion and expiry fields implemented; full dedicated visual and Android round-trip acceptance pending.
  - Acceptance: Skincare Product list: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **skincare-08 — Progress**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Skincare Tracker UI Dashboard Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`, `packages/shared/src/careWorkflows.ts`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowFields.tsx`, `apps/mobile/src/features/selfCare/WorkflowFields.tsx`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance); apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Ordered product routine, quantities, completion and expiry fields implemented; full dedicated visual and Android round-trip acceptance pending.
  - Acceptance: Skincare Progress: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **skincare-09 — Progress photos**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Skincare Tracker UI Dashboard Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `packages/shared/src/careWorkflows.ts`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowFields.tsx`, `apps/mobile/src/features/selfCare/WorkflowFields.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Ordered product routine, quantities, completion and expiry fields implemented; full dedicated visual and Android round-trip acceptance pending.
  - Acceptance: Skincare Progress photos: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **skincare-10 — Reminders**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: reminders CRUD; careNotifications.ts: notification-plan / snooze; lib/selfCareReminders.ts; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: ReminderEditor / ReminderToggle; Android — apps/mobile/src/features/selfCare/screens.tsx: CareReminderScreen / ReminderForm; notifications.ts: reconciliation.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Skincare Tracker UI Dashboard Mockup.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `packages/shared/src/careWorkflows.ts`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowFields.tsx`, `apps/mobile/src/features/selfCare/WorkflowFields.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Ordered product routine, quantities, completion and expiry fields implemented; full dedicated visual and Android round-trip acceptance pending.
  - Acceptance: Skincare Reminders: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Sleep

- [ ] **sleep-01 — Dashboard**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Sleep Tracker Dashboard Wireframe Collage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Sleep Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **sleep-02 — Log sleep**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Sleep Tracker Dashboard Wireframe Collage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Sleep Log sleep: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **sleep-03 — History**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Sleep Tracker Dashboard Wireframe Collage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Sleep History: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **sleep-04 — Details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Sleep Tracker Dashboard Wireframe Collage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Sleep Details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **sleep-05 — Trends**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Sleep Tracker Dashboard Wireframe Collage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Sleep Trends: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **sleep-06 — Settings**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: GAP_OR_PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Sleep Tracker Dashboard Wireframe Collage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Sleep Settings: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **sleep-07 — Insights**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Sleep Tracker Dashboard Wireframe Collage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Sleep Insights: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **sleep-08 — Tips**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Sleep Tracker Dashboard Wireframe Collage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Sleep Tips: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **sleep-09 — Cross-midnight duration**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Sleep Tracker Dashboard Wireframe Collage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Sleep Cross-midnight duration: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Reading

- [ ] **reading-01 — Dashboard**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reading-02 — Add book**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading Add book: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reading-03 — Book details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading Book details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reading-04 — Reading session**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading Reading session: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reading-05 — History**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading History: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reading-06 — Insights**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading Insights: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reading-07 — Goals**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading Goals: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reading-08 — Notes**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading Notes: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reading-09 — Highlights**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading Highlights: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reading-10 — Bookmarks**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading Bookmarks: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reading-11 — Reading queue**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Reading Tracker Dashboard Montage.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reading Reading queue: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Study

- [ ] **study-01 — Dashboard**
  - Implementation handlers: Backend — Canonical Study Plan / Daily Log; careWorkflows.ts rejects duplicate care study writes; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: Navigate to /study-plan; canonical /daily-log; Android — apps/mobile/src/features/selfCare/screens.tsx: Redirect to canonical Study / Daily Log.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: CANONICAL_STUDY. Integration: CANONICAL_STUDY.
  - Reference: `progressDesign/Study Tracker Dashboard and Mobile App Mockup.png`.
  - Sources: `apps/web/src/features/study`, `apps/mobile/src/features/learning`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Study Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **study-02 — Topic list**
  - Implementation handlers: Backend — Canonical Study Plan / Daily Log; careWorkflows.ts rejects duplicate care study writes; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: Navigate to /study-plan; canonical /daily-log; Android — apps/mobile/src/features/selfCare/screens.tsx: Redirect to canonical Study / Daily Log.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: CANONICAL_STUDY. Integration: CANONICAL_STUDY.
  - Reference: `progressDesign/Study Tracker Dashboard and Mobile App Mockup.png`.
  - Sources: `apps/web/src/features/study`, `apps/mobile/src/features/learning`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Study Topic list: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **study-03 — Topic details**
  - Implementation handlers: Backend — Canonical Study Plan / Daily Log; careWorkflows.ts rejects duplicate care study writes; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: Navigate to /study-plan; canonical /daily-log; Android — apps/mobile/src/features/selfCare/screens.tsx: Redirect to canonical Study / Daily Log.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: CANONICAL_STUDY. Integration: CANONICAL_STUDY.
  - Reference: `progressDesign/Study Tracker Dashboard and Mobile App Mockup.png`.
  - Sources: `apps/web/src/features/study`, `apps/mobile/src/features/learning`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Study Topic details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **study-04 — Study tasks**
  - Implementation handlers: Backend — Canonical Study Plan / Daily Log; careWorkflows.ts rejects duplicate care study writes; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: Navigate to /study-plan; canonical /daily-log; Android — apps/mobile/src/features/selfCare/screens.tsx: Redirect to canonical Study / Daily Log.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: CANONICAL_STUDY. Integration: CANONICAL_STUDY.
  - Reference: `progressDesign/Study Tracker Dashboard and Mobile App Mockup.png`.
  - Sources: `apps/web/src/features/study`, `apps/mobile/src/features/learning`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Study Study tasks: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **study-05 — Study timer**
  - Implementation handlers: Backend — Canonical Study Plan / Daily Log; careWorkflows.ts rejects duplicate care study writes; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: Navigate to /study-plan; canonical /daily-log; Android — apps/mobile/src/features/selfCare/screens.tsx: Redirect to canonical Study / Daily Log.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: CANONICAL_STUDY. Integration: CANONICAL_STUDY.
  - Reference: `progressDesign/Study Tracker Dashboard and Mobile App Mockup.png`.
  - Sources: `apps/web/src/features/study`, `apps/mobile/src/features/learning`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Study Study timer: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **study-06 — Study notes**
  - Implementation handlers: Backend — Canonical Study Plan / Daily Log; careWorkflows.ts rejects duplicate care study writes; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: Navigate to /study-plan; canonical /daily-log; Android — apps/mobile/src/features/selfCare/screens.tsx: Redirect to canonical Study / Daily Log.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: CANONICAL_STUDY. Integration: CANONICAL_STUDY.
  - Reference: `progressDesign/Study Tracker Dashboard and Mobile App Mockup.png`.
  - Sources: `apps/web/src/features/study`, `apps/mobile/src/features/learning`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Study Study notes: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **study-07 — Assessments**
  - Implementation handlers: Backend — Canonical Study Plan / Daily Log; careWorkflows.ts rejects duplicate care study writes; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: Navigate to /study-plan; canonical /daily-log; Android — apps/mobile/src/features/selfCare/screens.tsx: Redirect to canonical Study / Daily Log.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: CANONICAL_STUDY. Integration: CANONICAL_STUDY.
  - Reference: `progressDesign/Study Tracker Dashboard and Mobile App Mockup.png`.
  - Sources: `apps/web/src/features/study`, `apps/mobile/src/features/learning`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Study Assessments: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **study-08 — Progress**
  - Implementation handlers: Backend — Canonical Study Plan / Daily Log; careWorkflows.ts rejects duplicate care study writes; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: Navigate to /study-plan; canonical /daily-log; Android — apps/mobile/src/features/selfCare/screens.tsx: Redirect to canonical Study / Daily Log.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: CANONICAL_STUDY. Integration: CANONICAL_STUDY.
  - Reference: `progressDesign/Study Tracker Dashboard and Mobile App Mockup.png`.
  - Sources: `apps/web/src/features/study`, `apps/mobile/src/features/learning`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Study Progress: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **study-09 — Goals**
  - Implementation handlers: Backend — Canonical Study Plan / Daily Log; careWorkflows.ts rejects duplicate care study writes; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: Navigate to /study-plan; canonical /daily-log; Android — apps/mobile/src/features/selfCare/screens.tsx: Redirect to canonical Study / Daily Log.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: CANONICAL_STUDY. Integration: CANONICAL_STUDY.
  - Reference: `progressDesign/Study Tracker Dashboard and Mobile App Mockup.png`.
  - Sources: `apps/web/src/features/study`, `apps/mobile/src/features/learning`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Study Goals: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **study-10 — Daily Log integration**
  - Implementation handlers: Backend — Canonical Study Plan / Daily Log; careWorkflows.ts rejects duplicate care study writes; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: Navigate to /study-plan; canonical /daily-log; Android — apps/mobile/src/features/selfCare/screens.tsx: Redirect to canonical Study / Daily Log.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: CANONICAL_STUDY. Integration: CANONICAL_STUDY.
  - Reference: `progressDesign/Study Tracker Dashboard and Mobile App Mockup.png`.
  - Sources: `apps/web/src/features/study`, `apps/mobile/src/features/learning`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Study Daily Log integration: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Health

- [ ] **health-01 — Dashboard**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **health-02 — Record list**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Record list: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **health-03 — Add record**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Add record: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **health-04 — Record details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Record details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **health-05 — Vitals**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Vitals: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **health-06 — Timeline**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Timeline: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **health-07 — Trends**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Trends: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **health-08 — Notes**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Notes: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **health-09 — Conditions**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Conditions: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **health-10 — Allergies**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Allergies: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **health-11 — Vaccinations**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: GAP_OR_PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Records Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Health Vaccinations: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Appointments

- [ ] **appointments-01 — Dashboard**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Modern Appointments Dashboard UI.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`, `apps/api/migrations/0019_self_care_appointment_audit.sql`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowDetail.tsx`, `apps/mobile/src/features/selfCare/WorkflowDetail.tsx`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance); apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Audit captures reschedule, cancellation and deletion; owned follow-up links implemented; exhaustive controls and Android acceptance pending.
  - Acceptance: Appointments Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **appointments-02 — Calendar**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Modern Appointments Dashboard UI.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/api/migrations/0019_self_care_appointment_audit.sql`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowDetail.tsx`, `apps/mobile/src/features/selfCare/WorkflowDetail.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Audit captures reschedule, cancellation and deletion; owned follow-up links implemented; exhaustive controls and Android acceptance pending.
  - Acceptance: Appointments Calendar: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **appointments-03 — Add appointment**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Modern Appointments Dashboard UI.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/api/migrations/0019_self_care_appointment_audit.sql`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowDetail.tsx`, `apps/mobile/src/features/selfCare/WorkflowDetail.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Audit captures reschedule, cancellation and deletion; owned follow-up links implemented; exhaustive controls and Android acceptance pending.
  - Acceptance: Appointments Add appointment: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **appointments-04 — Details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Modern Appointments Dashboard UI.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/api/migrations/0019_self_care_appointment_audit.sql`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowDetail.tsx`, `apps/mobile/src/features/selfCare/WorkflowDetail.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Audit captures reschedule, cancellation and deletion; owned follow-up links implemented; exhaustive controls and Android acceptance pending.
  - Acceptance: Appointments Details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **appointments-05 — Reschedule**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Modern Appointments Dashboard UI.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/api/migrations/0019_self_care_appointment_audit.sql`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowDetail.tsx`, `apps/mobile/src/features/selfCare/WorkflowDetail.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Audit captures reschedule, cancellation and deletion; owned follow-up links implemented; exhaustive controls and Android acceptance pending.
  - Acceptance: Appointments Reschedule: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **appointments-06 — History**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/RecordCollection.tsx: RecordCollection; SelfCarePage.tsx: history/library view; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Modern Appointments Dashboard UI.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/api/migrations/0019_self_care_appointment_audit.sql`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowDetail.tsx`, `apps/mobile/src/features/selfCare/WorkflowDetail.tsx`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Audit captures reschedule, cancellation and deletion; owned follow-up links implemented; exhaustive controls and Android acceptance pending.
  - Acceptance: Appointments History: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **appointments-07 — Reminders**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: reminders CRUD; careNotifications.ts: notification-plan / snooze; lib/selfCareReminders.ts; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: ReminderEditor / ReminderToggle; Android — apps/mobile/src/features/selfCare/screens.tsx: CareReminderScreen / ReminderForm; notifications.ts: reconciliation.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Modern Appointments Dashboard UI.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/api/migrations/0019_self_care_appointment_audit.sql`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowDetail.tsx`, `apps/mobile/src/features/selfCare/WorkflowDetail.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Audit captures reschedule, cancellation and deletion; owned follow-up links implemented; exhaustive controls and Android acceptance pending.
  - Acceptance: Appointments Reminders: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **appointments-08 — Follow-up**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Modern Appointments Dashboard UI.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/api/migrations/0019_self_care_appointment_audit.sql`, `apps/api/src/routes/careWorkflows.ts`, `apps/web/src/features/selfCare/WorkflowDetail.tsx`, `apps/mobile/src/features/selfCare/WorkflowDetail.tsx`.
  - Evidence: apps/api/test/care-workflows.test.ts; apps/web/e2e/smoke/self-care-reference-flows.spec.ts (selected flows only; not full row certification).
  - Pending: Audit captures reschedule, cancellation and deletion; owned follow-up links implemented; exhaustive controls and Android acceptance pending.
  - Acceptance: Appointments Follow-up: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Habits

- [ ] **habits-01 — Dashboard**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Habits and Reminders Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Habits Dashboard: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **habits-02 — Add habit**
  - Implementation handlers: Backend — apps/api/src/routes/careWorkflows.ts: prepareCareWorkflow / POST records; selfCare.ts: registerCrud; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: EntryEditor; WorkflowFields.tsx: WorkflowFields; Android — apps/mobile/src/features/selfCare/screens.tsx: CareEdit / EditForm; WorkflowFields.tsx: WorkflowFields.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Habits and Reminders Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Habits Add habit: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **habits-03 — Details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: detail sheet; WorkflowDetail.tsx: WorkflowDetail; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDetail; WorkflowDetail.tsx: WorkflowDetail.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Habits and Reminders Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Habits Details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **habits-04 — Reminders**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: reminders CRUD; careNotifications.ts: notification-plan / snooze; lib/selfCareReminders.ts; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: ReminderEditor / ReminderToggle; Android — apps/mobile/src/features/selfCare/screens.tsx: CareReminderScreen / ReminderForm; notifications.ts: reconciliation.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Habits and Reminders Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Habits Reminders: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **habits-05 — Reminder details**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: reminders CRUD; careNotifications.ts: notification-plan / snooze; lib/selfCareReminders.ts; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: ReminderEditor / ReminderToggle; Android — apps/mobile/src/features/selfCare/screens.tsx: CareReminderScreen / ReminderForm; notifications.ts: reconciliation.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Habits and Reminders Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Habits Reminder details: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **habits-06 — Calendar**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Habits and Reminders Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Habits Calendar: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **habits-07 — Insights**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: DEDICATED_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Habits and Reminders Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/DedicatedDashboard.tsx`, `apps/api/src/routes/careInsights.ts`.
  - Evidence: apps/api/test/care-insights.test.ts; apps/web/e2e/smoke/self-care.spec.ts (route/viewport only; not full flow acceptance).
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Habits Insights: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **habits-08 — Settings**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: registerCrud / summary; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: GAP_OR_PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Habits and Reminders Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Habits Settings: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **habits-09 — Selected weekdays**
  - Implementation handlers: Backend — apps/api/src/routes/selfCare.ts: reminders CRUD; careNotifications.ts: notification-plan / snooze; lib/selfCareReminders.ts; Web — apps/web/src/features/selfCare/SelfCarePage.tsx: ReminderEditor / ReminderToggle; Android — apps/mobile/src/features/selfCare/screens.tsx: CareReminderScreen / ReminderForm; notifications.ts: reconciliation.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Habits and Reminders Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Habits Selected weekdays: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **habits-10 — Schedule-aware streak**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: GAP_OR_PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/Pastel Habits and Reminders Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Habits Schedule-aware streak: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

## Reports

- [ ] **reports-01 — Overview**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Overview: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-02 — Health**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Health: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-03 — Fitness**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Fitness: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-04 — Habits**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Habits: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-05 — Sleep**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Sleep: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-06 — Nutrition**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Nutrition: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-07 — Appointments**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Appointments: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-08 — Study**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Study: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-09 — Reading**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Reading: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-10 — Productivity**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: REFERENCE_SECONDARY_COMPONENT_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`, `apps/web/src/features/selfCare/RecordCollection.tsx`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Productivity: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-11 — Custom date range**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Custom date range: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.

- [ ] **reports-12 — Export**
  - Implementation handlers: Backend — apps/api/src/routes/careInsights.ts; selfCare.ts: summary / water insights; packages/shared/src/careInsights.ts; Web — apps/web/src/features/selfCare/DedicatedDashboard.tsx: DedicatedDashboard; Android — apps/mobile/src/features/selfCare/screens.tsx: CareDashboard.
  - Backend: PARTIAL; Web: GENERIC_OR_PARTIAL; Android: GENERIC_OR_PARTIAL.
  - CRUD: GENERIC_ENTRY_CONTRACT; flow-specific validation pending. Integration: SOURCE_SCHEDULE_CALENDAR; targets/task linkage pending.
  - Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`.
  - Sources: `apps/web/src/features/selfCare`, `apps/mobile/src/features/selfCare`, `apps/api/src/routes/selfCare.ts`, `packages/shared/src/selfCare.ts`.
  - Evidence: Complete flow evidence pending.
  - Pending: Dedicated reference implementation and per-flow acceptance audit pending.
  - Acceptance: Reports Export: all applicable controls in the corresponding reference perform the labelled action against owned account data; Create/edit/delete or applicable state actions persist after reload and native restart, with errors and rapid taps handled; Web create → native read/edit → web read/delete → native deletion read; verify derived totals and timezone; Capture and inspect dedicated web/native presentation; do not infer acceptance from route rendering.
