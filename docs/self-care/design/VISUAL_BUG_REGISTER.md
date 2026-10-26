# Visual bug register

Date: 2026-10-19. Status is supported by linked rendered evidence and named tests; visual acceptance is distinct from route/functional checks.

| ID | Priority | Defect / reference gap | Resolution / evidence | Status |
|---|---|---|---|---|
| V01 | P1 | Android Overview was only a generic tracker-card list | Dedicated OverviewModule with all reference overview sections. [Before](evidence/android-before.png), [after](evidence/android-after-light-top.png), scroll captures | PASS |
| V02 | P1 | Missing overview KPI progress bars/order; Study purple | Shared overview order, green Study, 8px bars and real goal calculations on both platforms; web API-percentage assertions | PASS |
| V03 | P1 | Summary could count overdue and planned twice, and omit canonical Study | Shared mutually exclusive status partition;3 shared presentation tests and identical rendered summary totals | PASS |
| V04 | P1 | Tiny native ring labels wrapped 100% into multiple lines | Ring label sizes to diameter; native module/report captures | PASS |
| V05 | P1 | Native Medicine stat cards stretched beyond their row and overlapped actions | Removed nested unbounded flex; intrinsic wrapped-card sizing. [Defect](evidence/android-medicine-stretch-before-fix.png), [fixed](evidence/android-medicine-after.png) | PASS |
| V06 | P1 | Web dark timeline white background + near-white inherited text | Semantic dark timeline surfaces/text, theme-aware borders and library/metric panels. [Fixed dark overview](evidence/web-1440-after-dark-top.png) | PASS |
| V07 | P2 | Generic medical hero differed from supplied scene | New standalone generated mountain/laptop panorama on both Overview screens, pink heart, SVG fallback | PASS for shared asset; PARTIAL exact scene fidelity |
| V08 | P2 | Overview streak counts lacked weekly dots | Real trailing7-day completion dots; actual scheduled habit streaks separately on Habits | PASS |
| V09 | P2 | Android remaining trackers shared the same opening ring/list | Distinct Reading, Sleep, Fitness, Skincare, Health, Appointments and Habits sections; category reports selection | PASS for implemented compositions; PARTIAL exact subflow fidelity |
| V10 | P2 | Generic bottom charts omitted reference category summaries | Distinct Water/Food/Fitness/Study+Reading widgets and real log actions | PASS for supported contents |
| V11 | P2 | Native Food displayed `of 0 kcal` when no goal exists | Explicit `No calorie goal set`; overview shows `No goal` and no invented denominator | PASS |
| V12 | P2 | Native RecordedInsights used hardcoded light backgrounds in dark theme | Existing theme muted surface now used | PASS |
| V13 | P2 | Supplied food/search/camera scan flow not supported in existing product | Retained clear unavailable copy and existing manual nutrition workflow | PARTIAL — unsupported existing capability |
| V14 | P2 | Reference clinical/sleep/reading/skin scores not derivable from recorded data | Omitted inferred scores; explicit missing-record states and self-reported fields retained | PARTIAL — intentional data constraint |
| V15 | P2 | Book cover/exercise photo and skincare thumbnail-rich subflows differ | Existing uploads/details preserved; no fabricated images or cover records | PARTIAL |
| V16 | P2 | Study reference depicts a separate tracker/practice workflow | Existing canonical Study/daily-log routes retained, shared overview totals/color | PARTIAL |
| V17 | P2 | Native typography/icons and screen density differ from desktop raster | Native system font, Ionicons,44dp targets, contained art; web uses existing font/Lucide | PARTIAL — intentional adaptation |
| V18 | P2 |160% font stress exposed wrapped timestamps and crowded streak rows | Wider single-line times; actions and weekday dots wrap onto separate rows. [Before timeline](evidence/android-font-timeline-before-fix.png), [after](evidence/android-overview-font-160-scroll-2.png), [streak adaptation](evidence/android-overview-font-160-scroll-4.png). Emulator scale restored to1.0 | PASS for Overview at160%; other module font-scale stress NOT TESTED |

Raw Android harness failure images are retained. Water's first navigation attempt raced the route transition; Study's form button is `Create log entry`, not `Save`. Corrected checks pass for both; these are not presented as unresolved app bugs.
