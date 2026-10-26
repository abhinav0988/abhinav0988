# Appointments reference parity

Verification: 22 October 2026. Local synthetic @example.test account only. No production writes, deployment, commit, push or persistent migration performed. Existing uncommitted implementation preserved.

Overall visual result: PARTIAL. The nine reference layouts have corresponding implementations and fresh screenshots, but exact pixel parity is not claimed. The uploaded board is 1536 × 1024, with a desktop panel above eight mobile thumbnails. Actual web captures use 1440 × 1000 and 390 × 1000 viewports; Android screenshots are 1080 × 2400. Screenshot dimensions and SHA-256 hashes are recorded in evidence/appointments/screenshot-manifest.json.

The product uses a standalone lavender SVG illustration with a person holding a phone, calendar and plants, shared semantic category colors, white cards, purple actions, badges and reminder controls. Intentional adaptations: real manual provider inputs replace fictional directory/ratings; normal date/time controls replace unsupported availability slots; existing accessible native control sizes create taller forms; provider initials replace absent photographs. Existing application navigation remains. The illustration is simpler than the reference, and native typography/density and header proportions differ.

## Layout 1 — Web dashboard

Route /self-care/appointments. Visual PARTIAL; functional PASS for form creation, six real KPIs, search, selected-day filter, month controls, canonical details, reschedule, completion and retry. Backend/persistence PASS via actual local D1. Cross-platform PASS for web-create/native-read and native-edit/web-read. Evidence: evidence/appointments/web-1440-dashboard.png and web-390-dashboard.png. Fixed: expanded generic controls displaced the dashboard; timezone sorting could select the wrong next visit; overdue details had an inaccurate status; reminder switches used plain checkboxes; dental used a smile symbol.

## Layout 2 — Android home

Route /self-care/appointments. Visual PARTIAL; functional PASS for actual data loading and dedicated navigation. Backend/persistence/cross-platform PASS for web-created visit. Screenshot evidence/appointments/android-home.png. Search, Upcoming/Past and cards implemented; exhaustive native search and tab interactions NOT TESTED.

## Layout 3 — Android calendar

Route /self-care/appointment-calendar. Visual PARTIAL; functional PARTIAL (dedicated month grid, markers, category/date navigation implemented; exhaustive native date interactions NOT TESTED). Canonical backend PASS; cross-platform read PASS at account level. Screenshot evidence/appointments/android-calendar.png.

## Layout 4 — Android add

Route /self-care/appointment-add. Visual PARTIAL; functional PASS for category → manual provider → date/time navigation; canonical custom category save PASS in component test. PASS — three actual rapid native Save taps persisted one custom appointment. Screenshot evidence/appointments/android-add.png.

## Layout 5 — Android provider

Route /self-care/appointment-provider. Visual PARTIAL; functional PASS for native title edit and forward navigation. Backend/persistence/cross-platform PASS for save/read on web. Manual provider data and saved account-owned providers are supported without fictional doctors, ratings or availability. Screenshot evidence/appointments/android-provider.png.

## Layout 6 — Android date/time

Route /self-care/appointment-time. Visual PARTIAL; functional PASS for native edit save and date/time preservation; exhaustive picker interactions NOT TESTED. Backend/persistence/cross-platform PASS. Screenshot evidence/appointments/android-time.png. Fixed crash caused by passing server-only fields to strict input schema; regression component test covers versioned existing-record save.

## Layout 7 — Android details

Route /self-care/appointment-details?id=<original ID>. Visual PARTIAL; functional PASS for source read, edit and restart; cancellation results are in Android QA. Backend/persistence PASS. Screenshot evidence/appointments/android-details.png, android-edited.png and android-restart.png. Fixed missing-ID infinite loading and Edit/Reschedule crash.

## Layout 8 — Android My Appointments

Route /self-care/appointment-history. Visual PARTIAL; functional PARTIAL (dedicated status tabs/search implemented and screen captured; exhaustive tab/search actions NOT TESTED). Canonical backend PASS. Screenshot evidence/appointments/android-history.png.

## Layout 9 — Android reminders

Route /self-care/appointment-reminders?id=<original ID>. Visual PARTIAL; functional PASS for OS permission action; offsets/enable/custom controls use versioned canonical metadata. Persistence/reminder plan PASS in D1 tests. See Android QA for actual OS delivery result and untested OS transitions. Screenshot evidence/appointments/android-reminders.png.
