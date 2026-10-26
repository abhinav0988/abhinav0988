# Sleep reference gap matrix — audit baseline

Reference: supplied Sleep Tracker board, one desktop composition plus eight numbered mobile layouts (nine total). Existing routes render generic views and are not dedicated-layout parity. Read existing Self-Care/Gym/Skincare reports and existing sleep/notification/date contracts before changes.

1. Web dashboard: `/self-care/sleep`, `DedicatedDashboard`/generic recorded insights. Existing logs/goals/history/reminders work. Missing six dedicated KPIs, last-night ring, target trend, factors/plan and original sleeping-person hero. Build `SleepDashboard.tsx`, shared analytics and scoped styles. API `/entries`, `/summary`, `/reminders`, `/goals/sleep`; existing screenshots are historical only.
2. Android dashboard: `/self-care/sleep`, `PremiumModule`. Missing dedicated period ring, metrics/plan/navigation. Replace module dispatch with `sleep/SleepScreens.tsx` dashboard.
3. Log Sleep: generic `/self-care/edit`, CareForm. Existing bed/wake/quality/latency/notes and timezone calculations. Missing dedicated composition, explicit wake-date semantics, analytics choice and stable bedtime association. Add `/self-care/sleep-edit`.
4. History: generic history view, no dedicated route. Add `/self-care/sleep-history`, date/month navigation, Day/Week/Month and detail links. Existing paginated API supports date filters.
5. Details: generic `/self-care/detail`. Add `/self-care/sleep-detail`, actual-duration ring, recorded quality/latency/stages/notes and real clock interval. No invented physiological timeline.
6. Trends: generic recorded-activity chart. Add `/self-care/sleep-trends`, real daily series, range, target, averages/best/shortest and defined consistency.
7. Settings: generic reminder and app preferences routes. Add `/self-care/sleep-settings`, stable bedtime/wake reminders, actual quiet hours, goal and existing display preferences. No pretend health-device integration.
8. Insights: generic `RecordedInsights`. Add `/self-care/sleep-insights`, defined shared calculations, recorded factors and general tips.
9. Tips: missing. Add `/self-care/sleep-tips`, category filters, illustrated rows and source-linked details. Use factual general guidance, not diagnosis.

Backend: existing Hono care entries JSON details, D1, operation-ID retries, versioned PATCH, goals and timezone/DST conversion. Existing notification-plan endpoint and Expo scheduler already enforce ownership/quiet hours with stable occurrence identifiers. Extend validated details for explicitly recorded factors and analytics opt-out; preserve legacy records. Avoid new tables/migrations. Verify OS delivery, editing/cancellation, background/restart and duplicates on the emulator; do not equate persistence with actual delivery.

Initial visual/API/persistence/parity statuses: PARTIAL across all nine layouts; final evidence will supersede baseline status. All route/component/source/API mappings and expected missing features above are audit findings, not PASS claims.

Final implementation and current-source evidence supersede this baseline: [reference parity](SLEEP_REFERENCE_PARITY.md), [final acceptance](../qa/SLEEP_FINAL_ACCEPTANCE.md). Visual status remains PARTIAL after actual comparison; supported functional workflows PASS.
