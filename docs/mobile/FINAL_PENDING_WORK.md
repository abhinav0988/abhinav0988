# Final pending work

Date: 15 Oct 2026. Environment: Android emulator (API 35, 1080x2400, development build from Metro) against the local Cloudflare Worker (`wrangler dev`) and local D1. Website: local Vite dev server. Test account: a synthetic local account (`qa.full.…@example.test`); throwaway accounts were created and deleted for sign-up, password reset and account deletion. No production database, deployment, commit or push. iOS was not tested.

## Scenarios that did not pass

| Module | Screen | Scenario | Result | Note |
|---|---|---|---|---|
| Network & lifecycle | Deep links | Deep link sent while a launcher start is still booting (~15s on this emulator) is dropped; lands on dashboard | FAIL | observed in batch; app start is slow on emulator (dev bundle). Driver now waits for dashboard. Classified as low-severity observation |
| Automated checks | api | tsc typecheck | FAIL | Pre-existing: src/lib/crypto.ts(21) Uint8Array not assignable to BufferSource; file not touched by mobile work |

## Not covered in this pass

- iOS: not tested (BLOCKED on this Linux host).
- Physical Android device and a release build: not tested.
- Salary resume **Delete** button and "Retry with this version" in practice: not exercised by name.
- Unmatched element labels in `SCREEN_BUTTON_TEST_REPORT.md` are not claimed as passed even where generic screens cover them.
- Push/local notification delivery on the device was not tested (the notification list screen was).
- Fix the pre-existing API `tsc` error (`crypto.ts`) — outside the mobile scope; needs your approval to change backend code.
