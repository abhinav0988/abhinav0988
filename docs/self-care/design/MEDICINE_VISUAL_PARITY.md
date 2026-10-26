# Medicine visual parity

Reference: the user-supplied **ProgressStack Medicine Tracker UI Wireframes(3).png**, preserved as [reference-board.png](evidence/medicine/reference-board.png). Scope: three web layouts and eight Android flows. No iOS work.

All eleven layouts have dedicated implementations. The results below distinguish functional completion from **visual correspondence**. PASS means the listed composition, palette, hierarchy and controls were checked in actual renders; it does not mean pixel-perfect equality. No numerical similarity score or pixel-perfect claim is made.

## Evidence and comparison method

Web was rendered at 1440 × 900 and 390 × 900. The regression suite additionally checked horizontal overflow across 360, 390, 768, 1024, 1280, 1440 and 1920 widths. Android captures came from the running API 35 emulator at 1080 × 2400, with light and dark account themes. Scrolling, native selection sheets, the system document picker and the system sharing sheet were exercised.

Screenshots show persisted synthetic QA records in the local test account, including the same record created on web and changed on Android. Reference sample names, counts and percentages were not hardcoded into the product. Empty days remain empty. Capture files represent successive workflow states, so their stock and adherence figures can differ.

Before captures: [desktop dashboard](evidence/web-1440-medicine-baseline.png), [phone web dashboard](evidence/web-390-medicine-baseline.png), [old Android dashboard](evidence/android-medicine-before.png). The old Android module combined views in a long dashboard; the eight dedicated routes did not exist, so there are no invented per-route before screenshots. Existing add/detail flows were reused and improved; their first captured iterations remain in the evidence directory.

## Results for all eleven reference layouts

1. **Web Medicine Dashboard — PARTIAL visual parity.** Six KPIs, the schedule/status filters, seven-day adherence bars, inventory, six quick actions and reminders follow the reference composition. [Desktop](evidence/medicine/web-1440-dashboard-after.png), [phone](evidence/medicine/web-390-dashboard-after.png), [dark](evidence/medicine/web-dark-dashboard.png). The original generated illustration follows the lavender landscape/medicine theme but differs from the reference character and scene. The existing application sidebar and header retain their own proportions. Collapsed tracker/date controls preserve access without pushing the dashboard down.

2. **Web Add/Edit Medicine — PARTIAL visual parity.** Name, category, dosage, frequency, multiple times, food instructions, dates, reminders, refill threshold, units, notes and prescription controls are present. The final Medicine-specific inspector is 400 px wide on desktop, replacing the original 512 px default sheet; tighter field spacing, paired fields, lavender inputs and reminder switches bring it closer to the reference. [Final desktop form](evidence/medicine/web-1440-light-compact-form-top.png), [final phone form](evidence/medicine/web-390-light-compact-form-top.png), [dark lower form](evidence/medicine/web-390-dark-compact-form-bottom.png). Earlier [filled add](evidence/medicine/web-add-filled.png) and [edit](evidence/medicine/web-1440-edit-after.png) captures retain functional evidence. Status, weekdays, inventory consumption and notification privacy still require more vertical space than the reference; the form scrolls rather than shrinking text.

3. **Web Medicine Details — PASS.** Overview, Schedule, History, Inventory and Notes tabs, medication facts, remaining stock, attachment access, pause, edit and delete were rendered and exercised. [Overview](evidence/medicine/web-1440-detail-overview.png), [Schedule](evidence/medicine/web-1440-detail-schedule.png), [History](evidence/medicine/web-1440-detail-history.png), [Inventory](evidence/medicine/web-1440-detail-inventory.png), [Notes](evidence/medicine/web-390-detail-notes.png). The audit log extends the reference’s simpler history.

4. **Android Medicine List — PASS.** Lifecycle filters, rounded medicine cards, status/low-stock badges and floating add action are separate from the dose schedule. [Light](evidence/medicine/android-light-list.png), [dark](evidence/medicine/android-dark-list.png). Navigation links replace the reference board’s global bottom tabs within the existing nested app route.

5. **Android Today’s Medicines — PASS.** Dedicated dated timeline, completed-dose progress, status indicators and Take/Undo actions. [Light](evidence/medicine/android-light-today.png), [dark](evidence/medicine/android-dark-today.png), [Taken state](evidence/medicine/android-today-taken.png). Longer recorded names wrap instead of truncating the prescribed information.

6. **Android Add/Edit Medicine — PARTIAL visual parity.** Dedicated responsive medicine form, native date/time pickers, selection sheets, multiple times, inventory and prescription upload. [Add](evidence/medicine/android-light-add.png), [edit](evidence/medicine/android-light-edit.png), [dark edit](evidence/medicine/android-dark-edit.png), [lower form](evidence/medicine/android-edit-bottom.png). Larger touch targets and additional audit/settings fields require scrolling; the reference’s entire tiny form is not compressed into one viewport.

7. **Android Medicine Details — PASS.** Dedicated summary, facts, Overview/Schedule/History/Notes sections, inventory/reminder links, attachment access and lifecycle controls. [Light](evidence/medicine/android-light-detail.png), [dark](evidence/medicine/android-dark-detail.png), [Notes](evidence/medicine/android-detail-notes.png). Inventory opens its own dedicated flow.

8. **Android Log Dose — PASS.** Dedicated medicine context, date/time, Taken/Skipped/Missed/Pending/Snoozed choices, notes, correction reason and Save. [Light](evidence/medicine/android-light-log.png), [dark](evidence/medicine/android-dark-log.png), [correction form](evidence/medicine/android-correction-before.png). The final form uses inline outcome rows with colored status indicators, following the reference. Pending is an additional correction/Undo state.

9. **Android Dose History — PASS.** Month navigation, calendar indicators, selected-day events, status filters and correction entry points. [Light](evidence/medicine/android-light-history.png), [dark](evidence/medicine/android-dark-history.png), [retained completed history after deletion](evidence/medicine/android-deleted-medicine-history.png). The selected day is shown below the calendar instead of a long unbounded list of days.

10. **Android Inventory — PASS.** Medicine stock, units, low-stock state and audited stock adjustment flow. [Light](evidence/medicine/android-light-inventory.png), [dark](evidence/medicine/android-dark-inventory.png), [web refill reflected on Android](evidence/medicine/android-stock-web-refill.png). Update actions are attached to their medicine and expand an adjustment form.

11. **Android Reminder Settings — PASS.** Enable, scheduled times, weekday recurrence, snooze duration, refill threshold, name visibility, quiet hours, snooze and cancellation are connected to persisted settings. [Light](evidence/medicine/android-light-reminders.png), [dark](evidence/medicine/android-dark-reminders.png), [snooze](evidence/medicine/android-snooze-settings.png), [cancelled rule](evidence/medicine/android-cancelled-reminder.png). Reminder times follow the medicine schedule to avoid a separate contradictory dose schedule.

## Shared identity and resolved defects

Shared `MEDICINE_DESIGN` tokens define purple primary actions, lavender selection surfaces, teal completion, amber stock warnings, red missed outcomes and violet scheduled states. Web uses Lucide icons; native uses the existing icon infrastructure and an outlined SVG capsule. Cards retain theme-aware surfaces. Native controls retain touch-size and safe-area spacing rather than scaling the board literally.

The dedicated hero is original bitmap artwork, with matching project copies for web and the native shared hero component. The compact native list intentionally omits the panorama, as in the reference. [Artwork provenance and full generation prompt](evidence/medicine/ARTWORK_PROVENANCE.md).

Screenshot review found and fixed: a flex rule that pushed web details sideways, a missing stock value in the Inventory tab, missing form select labels, awkward checkbox alignment, a stray native text node, chip-heavy medicine selects, and inconsistent primary button color. An older emulator bundle was explicitly reloaded for the final lifecycle verification.

The remaining PARTIAL ratings concern visual differences listed above. Functional results and test limitations are recorded separately in [MEDICINE_FUNCTIONAL_QA.md](../qa/MEDICINE_FUNCTIONAL_QA.md).

## Final form refinement verification

The compact inspector was rendered again at 360, 390 and 1440 px in both light and dark themes. All six runs passed bounds/overflow checks, scrolling to Save/Cancel, adding/removing a scheduled time, pointer and keyboard reminder toggling, and Cancel. Twelve additional screenshots preserve the top and bottom of each form. [Machine-readable results](evidence/medicine/web-form-layout-results.json). The shared sheet component and Android implementation were unchanged in this refinement; earlier native evidence remains applicable.
