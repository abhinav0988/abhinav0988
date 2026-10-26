# Study integration QA — 21 October 2026

Status: **PARTIAL**, with actual results separated from implementation claims.

Source ownership remains unchanged: Study topics/milestones define learning progress; Schedule/Tasks define planned sessions and timing; Daily Log defines recorded durations; Targets owns goals; Notes owns topic notes; Resources owns learning material; Weak Points owns failed concepts; Calendar derives task/deadline events. Self-Care summaries do not create parallel Study entries.

Evidence from this run:

- **PASS** — actual web UI creates a topic, actual Android topic list reads it. [Web create](evidence/web-create-results.json), [Android operations](evidence/android-initial-results.json).
- **PASS** — Android adds/completes a canonical subtopic and saves a topic-linked Note; independent API reads verify their IDs and values. [Android operations](evidence/android-initial-results.json).
- **PASS** — Android resource editor updates the canonical topic, and dedicated native form creates a canonical Schedule task. [Native canonical results](evidence/android-canonical-results.json).
- **PASS** — browser timer start/break/pause/reload recover server state; browser practice selection/submission/review yields real server-calculated results and linked Weak Points. [Browser runtime](evidence/web-runtime-results.json).
- **PASS** — real Targets UI creates a Study goal displayed on Study dashboard. [Browser runtime](evidence/web-runtime-results.json).
- **PASS** — API ownership, stale writes, retry-safe tasks, once-only Daily Log completion, no invented task hours, practice answer concurrency, immutable results and Weak Points linkage. [Backend report](STUDY_BACKEND_QA.md).
- **PASS** — related browser regressions: jobs, Schedule, Study, Targets/tasks, Weak Points/code changes: eight Playwright cases including authentication setup.

- **PASS** — browser reads Android's edited topic, completed milestone and saved Note; completes the Android-created task; network abort retains the task draft; rapid retry creates exactly one task; deleting that task removes its Calendar event; Targets UI goal is displayed. [Canonical browser results](evidence/web-canonical-results.json).
- **PASS** — actual Android timer resumes, recovers after force-stop/restart, pauses, switches both break modes and completes the same task. Native practice answers, Previous/Next, submission and review use server results. [Android runtime](evidence/android-runtime-results.json).

These passes apply to the named controls, not every control reachable from each route.

Limits: reminder delivery is not proven by toggling a switch; resource creation, Notes history/search edge cases and actual reminder delivery are not fully covered by this focused run. Native structured Notes edits/deletion and Targets edits/deletion additionally pass in [edit results](evidence/android-edit-results.json). Concurrency proof comes primarily from isolated API tests and the browser network-failure case, not from simultaneous physical-device writers. Production and a second physical Android device are **NOT TESTED**.
