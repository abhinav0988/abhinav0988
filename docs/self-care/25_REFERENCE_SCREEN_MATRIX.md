# Reference screen matrix — 2026-10-19

All 15 PNGs present under `progressDesign/`. Mapping uses inventory flows (128), not one-row-per-PNG.

| Ref PNG | Module | Web route | Android route | Visual | Functional | Notes |
|---|---|---|---|---|---|---|
| Pastel Self-Care Wellness Dashboard | Overview | `/self-care` | `/self-care` | PARTIAL | PARTIAL | Dedicated overview; collage density not cloned |
| Water Tracking UI Suite | Water | `/self-care/water` | `/self-care/water` | PARTIAL | PARTIAL | Dedicated native module; browser water CRUD PASS |
| Medicine Tracker Wireframes | Medicine | `/self-care/medicine` | `/self-care/medicine` | PARTIAL | PARTIAL | Web tabs; refill+audit PASS |
| Food Tracker Dashboard / Mockup / (1) | Food | `/self-care/food` | `/self-care/food` | PARTIAL | PARTIAL | Search/scan NOT IMPLEMENTED (honest) |
| Gym & Fitness Wireframe | Fitness | `/self-care/fitness` | `/self-care/fitness` | PARTIAL | PARTIAL | Timers/sets PASS in browser |
| Skincare Tracker | Skincare | `/self-care/skincare` | `/self-care/skincare` | PARTIAL | PARTIAL | Ordered routine PASS |
| Sleep Tracker Collage | Sleep | `/self-care/sleep` | `/self-care/sleep` | PARTIAL | PARTIAL | Premium shell |
| Reading Tracker Montage | Reading | `/self-care/reading` | `/self-care/reading` | PARTIAL | PARTIAL | Library + session |
| Study Tracker Mockup | Study | `/study-plan` | Study tab | PASS redirect | PARTIAL | No duplicate care Study |
| Health Records | Health | `/self-care/health` | `/self-care/health` | PARTIAL | PARTIAL | Vaccination library PASS |
| Appointments Dashboard | Appointments | `/self-care/appointments` | `/self-care/appointments` | PARTIAL | PARTIAL | Follow-up + calendar PASS |
| Habits and Reminders | Habits | `/self-care/habits` | `/self-care/habits` | PARTIAL | PARTIAL | Week dots fixed to use 31d window |
| Health Analytics | Reports | `/self-care/reports` | `/self-care/reports` | PARTIAL | PARTIAL | Category tabs + export PASS |

**Independent screens inside collages** are represented as separate rows in `acceptance/128-flows.json`; none are marked `accepted: true` without dedicated screenshot+interaction evidence.
