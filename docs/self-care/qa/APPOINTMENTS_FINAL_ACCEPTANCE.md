# Appointments final acceptance

Verification: 22 October 2026. Local synthetic @example.test account only. No production writes, deployment, commit, push or persistent migration performed. Existing uncommitted implementation preserved.

Overall: PARTIAL. Premium dashboard and eight dedicated native screens exist in the current app, with fresh browser/emulator evidence and real canonical persistence. Full visual and exhaustive OS acceptance is not established.

PASS — 281 API regression tests; final focused appointments suite 5/5; native suite 409/409; workspace type checks, repository lint, Expo lint, web build. Fresh web 1440/390 screenshots and eight Android screenshots. Web → Android and Android → web source identity verified. Original architecture, record IDs and existing uncommitted changes preserved.

Fixes in this verification: timezone-aware chronological sorting with account fallback; native Edit/Reschedule strict-schema crash; missing-ID details recovery; inaccurate overdue details status; collapsed generic browse controls; real switch styling; consistent dental icon geometry; corrected QA retry selector. Regression tests added for chronology and native draft flows.

PARTIAL — exact reference appearance, exhaustive module UI synchronization, native action matrix and OS transitions. Review APPOINTMENTS_REFERENCE_PARITY.md and platform QA files for per-layout results and remaining tests. No claim of pixel parity or externally confirmed medical booking.

No deployment, commit, push or persistent migration performed. All runtime writes used an isolated synthetic local account.

Additional PASS evidence: actual background Android appointment notification delivered once after fixing permission-grant synchronization; native reminder-offset changes verified in web switch state; existing Self-Care Playwright regression suite 3/3. Final native suite 409/409. Calendar native header made compact and accidental black unselected category borders corrected following screenshot review.

PASS — three rapid native Save taps produce one custom visit; native confirmed cancellation persists and removes canonical reminder rules.

Evidence seal: ../design/evidence/appointments/verification-run.json and screenshot-manifest.json. Failed attempts remain in failure screenshots; final scenario JSON files record rerun results.
