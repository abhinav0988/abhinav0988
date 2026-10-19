# Visual parity matrix — progressDesign vs implementation

Status date: 2026-10-19 (updated after dedicated native screens + illustration replacement).

| # | Reference PNG | Primary web route | Primary Android route | Web visual | Native visual | Notes |
|---|---|---|---|---|---|---|
| 1 | Pastel Self-Care Wellness Dashboard.png | `/self-care` | `/self-care` | PARTIAL | PARTIAL | Heroes replaced with standalone SVG; collage density not cloned. |
| 2 | ProgressStack Water Tracking UI Suite.png | `/self-care/water` | `/self-care/water` | PARTIAL | PASS | Native `WaterModule` (ring, quick-add, insights, goal, reminders). Web insights chart added. |
| 3 | ProgressStack Medicine Tracker UI Wireframes.png | `/self-care/medicine` | `/self-care/medicine` | PARTIAL | PASS | Native `MedicineModule` with today/schedule/history/inventory. Web medicine detail tabs. |
| 4 | Food Tracker Dashboard and Mobile App UI.png | `/self-care/food` | `/self-care/food` | PARTIAL | PASS | Native `FoodModule`; meal cards on web; search/scan unavailable (honest). |
| 5 | ProgressStack Food Tracker UI Mockup.png / (1).png | same | same | PARTIAL | PASS | Same as #4. |
| 6 | Gym & Fitness Dashboard UI Wireframe.png | `/self-care/fitness` | `/self-care/fitness` | PARTIAL | PARTIAL | Premium shell + timed session; active workout remains detail workflow. |
| 7 | Skincare Tracker UI Dashboard Mockup.png | `/self-care/skincare` | `/self-care/skincare` | PARTIAL | PARTIAL | Morning/Night filter; photo gallery still attachment-based. |
| 8 | Sleep Tracker Dashboard Wireframe Collage.png | `/self-care/sleep` | `/self-care/sleep` | PARTIAL | PARTIAL | Premium shell + trends. |
| 9 | Reading Tracker Dashboard Montage.png | `/self-care/reading` | `/self-care/reading` | PARTIAL | PARTIAL | Timer + library. |
| 10 | Study Tracker Dashboard and Mobile App Mockup.png | `/study-plan` (redirect) | `/(tabs)/study` | PASS redirect | PASS redirect | Canonical Study Plan only. |
| 11 | ProgressStack Health Records Dashboard.png | `/self-care/health` | `/self-care/health` | PARTIAL | PARTIAL | No invented vitals. |
| 12 | Modern Appointments Dashboard UI.png | `/self-care/appointments` | `/self-care/appointments` | PARTIAL | PARTIAL | Web month calendar; native upcoming list. |
| 13 | Pastel Habits and Reminders Dashboard.png | `/self-care/habits` | `/self-care/habits` | PARTIAL | PARTIAL | Web weekly streak dots added. |
| 14 | ProgressStack Health Analytics Dashboard.png | `/self-care/reports` | `/self-care/reports` | PARTIAL | PARTIAL | Category reports on web; native overview trends. |

## Architecture (post-pass)

Android module routes no longer render a single generic visual shell for Water/Medicine/Food. Opening `/self-care/water` mounts `WaterModule`.

## Illustration (post-pass)

`ReferenceArt.tsx` uses standalone SVGs under `apps/web/src/assets/illustrations/care/`. Cropped mockup PNGs are design references only.

## Related docs

See `15`–`19` for completion detail, web deltas, illustration audit, QA evidence, and final report.
