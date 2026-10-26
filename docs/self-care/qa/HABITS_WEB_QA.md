# Habits web QA

Verification: 22 October 2026 (Asia/Riyadh). Local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations. Existing unrelated work was preserved.

PASS — current synthetic-account browser runs: create habit/reminder, native-created edit/completion visibility, web undo, disable, category/color/notes persistence, reminder schedule editor, API outage/retry, and 1440/390 screenshots with no horizontal overflow. Each executed stage has its own `web-*-results.json`.

PASS — dedicated `habits-lifecycle.spec.ts`: 3/3. Repeated confirmed toggles preserve history and produce unique notification-plan identities; rejected writes retain the saved enabled state; concurrent changes reject a stale editor while retaining its local draft. The suite can reuse an explicitly supplied synthetic account and cleans up its own rule.

PASS — existing Self-Care regression rerun: 6 passed, 1 skipped (the pre-existing conditional native-edit follow-up). Its shared-editor test previously timed out looking for Add Activity on the dedicated Habits screen. Habits now has dedicated lifecycle/form round-trip coverage instead of pretending to use the generic log editor. The failed first run is retained in the evidence log.

The first new toggle test used Playwright's immediate setChecked semantics; the app correctly waits for persistence. The test now clicks and awaits the confirmed saved state. Signup throttling also stopped a setup attempt; reruns used the existing synthetic account without altering auth protections.

Visual status PARTIAL: the existing chrome/density and simplified illustration differ from the primary board. Current screenshot inventory is in the manifest.
