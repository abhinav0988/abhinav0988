# UI and functional bug report

Date: 15 Oct 2026. Environment: Android emulator (API 35, 1080x2400, development build from Metro) against the local Cloudflare Worker (`wrangler dev`) and local D1. Website: local Vite dev server. Test account: a synthetic local account (`qa.full.…@example.test`); throwaway accounts were created and deleted for sign-up, password reset and account deletion. No production database, deployment, commit or push. iOS was not tested.

## Bugs found in this test pass

| # | Bug | Where | Severity | Status | Fix / retest |
|---|---|---|---|---|---|
| 13 | Goal form showed an editable "Current value" for auto-tracked goals; the server computes that value, so a typed value was silently replaced (typed 2, stored 0) | Goals form | Medium | Fixed | Field shown only when auto-track is off (`visible`); regression test in registry.test.ts; device retest PASS |
| 14 | Editing a goal prefilled the derived status (e.g. Overdue) instead of the stored status, so saving overwrote it | Goals form | Medium | Fixed | `toForm` uses `storedStatus`; regression test; device retest PASS |
| 15 | Creating a code change with files failed: "Expected object, received string" | Code changes form | High | Fixed | Files sent as `{path, sortOrder}` (`beforeParse`); regression test; device create PASS ("1 files") |
| 16 | Search box on salary lists did nothing (the API has no search for them) | Market benchmarks, Offers, Negotiations, Job posts | Low | Fixed | Search box hidden (`searchable: false`), matching the website (no search there); regression test; verified on device |

## Observations (not fixed)

- **Deep link during cold start (Low, FAIL kept):** a `progressstack://` link sent while the development build is still loading (~15 s on the emulator) lands on the dashboard. A link that starts the app (cold start) and a link sent after load both work. Not re-checked on a release build.
- **Development-only LogBox toast:** the "Open debugger to view warnings" toast blocks taps on controls just above it (seen on Save buttons, "Show completed", tab bar). Release builds have no LogBox. Underlying dev warnings come from Reanimated.
- **Cosmetic at small sizes:** dashboard greeting ellipsised at 720×1280; tab labels truncated ("My Sched…", "Job Track…") at 720×1280 and at font scale 1.3; on a 1600×2560 tablet content stretches full width.
- **Task status option labelled "Cancel"** (enum label) sits next to the form's Cancel button; works, but can confuse.
- **Offline test scope:** Wi-Fi and data were switched off, but the local API stays reachable through `adb reverse`; the test proves the app's offline state handling (banner, paused write sent once on reconnect), not a real network outage. The API-down test covers an unreachable server.
- **API `tsc` error (pre-existing):** `apps/api/src/lib/crypto.ts(21)` `Uint8Array` vs `BufferSource`; the file was not changed by the mobile work. API tests pass.
- **Bugs 1–12** were found and fixed in the earlier test pass (see `13_FEATURE_TEST_REPORT.md`); they were not re-opened here.

## UI, lifecycle and network scenarios

| Module | Screen | Scenario | Result | Evidence / note |
|---|---|---|---|---|
| Network & lifecycle | Deep links | Cold-start deep link (app closed) opens job post form, companies list and salary hub | PASS | landed in 14.0-14.8s on emulator |
| Network & lifecycle | Deep links | Deep link sent while a launcher start is still booting (~15s on this emulator) is dropped; lands on dashboard | FAIL | salary-negotiations-04-list observed in batch; app start is slow on emulator (dev bundle). Driver now waits for dashboard. Classified as low-severity observation |
| Network & lifecycle | Companies | Background 8s then resume keeps screen and session | PASS | net-01-resume Navigate up / Companies (4) /  / Search companies / All statuses / All statuses / Applied / Applied / OA Round / OA Rou |
| Network & lifecycle | Global | Offline banner appears when network drops | PASS | net-02-offline-banner |
| Network & lifecycle | Companies | Cached list stays readable offline | PASS | net-02-offline-banner |
| Network & lifecycle | Job posts | Uncached screen while offline stays open (no crash); state observed | PASS | net-03-offline-uncached Navigate up / Saved job posts /  / No job posts saved / Paste real job descriptions to see which skills the market asks for. / Add job post /  / Add job post  |
| Network & lifecycle | Companies | Create while offline does not crash (state observed) | PASS | net-04-offline-create Navigate up / Add company / Company name * / QA Offline Co 123652 / Website / https:// / Industry / Industry / Company size / Company size: not set / Select… /  / Notes / Notes  |
| Network & lifecycle | Global | Offline banner clears after reconnect | PASS |  |
| Network & lifecycle | Applications | Slow network (GPRS delay, GSM speed) still loads list | PASS | net-06-slow 6.3s, loading indicator seen=False |
| Network & lifecycle | Negotiations | API unreachable shows error state with Try again | PASS | net-07-api-down Navigate up / Negotiation log /  / You're offline / Network error. Check your connection and try again. / Try again /  / Try again / Add negotiation /  |
| Network & lifecycle | Negotiations | Try again recovers once API is back | PASS | net-08-api-back Navigate up / Negotiation log (1) / QA company 064439, Offer ₹11 LPA · Counter ₹14 LPA · Final ₹13 LPA, Accepted /  / QA company 064439 / Accepted /  / Offer  |
| Network & lifecycle | Companies | Triple-tap Create sends one request | PASS | net-09-dup-tap records=1 |
| Network & lifecycle | Application detail | Attach document uploads PDF (API lists it) | PASS | net-10-upload {"fileName": "qa-doc-124225.pdf", "mimeType": null, "size": 45} |
| Network & lifecycle | Application detail | Uploaded document listed in Documents section | PASS | net-10-upload found on the application detail screen |
| Network & lifecycle | Application detail | Delete document with confirm removes it | PASS | net-11-doc-deleted |
| Network & lifecycle | Companies | Write made offline is sent once after reconnect | PASS | net-05-after-reconnect Re-counted with a fresh API session: exactly 1 "QA Offline Co 123652" record; the app opened its detail after reconnect. The in-run count of 0 was most likely the test API sessi |
| UI | Key screens | Small phone 720x1280 @ xhdpi: 7 screens render without crash (screenshots for review) | PASS | ui-small-* |
| UI | Key screens | Large tablet 1600x2560 @ xhdpi: 7 screens render without crash (screenshots for review) | PASS | ui-large-* |
| UI | Key screens | Default size, font scale 1.3: 7 screens render without crash (screenshots for review) | PASS | ui-font-* |
| UI | Key screens | Small/large/font-scale screenshots reviewed by eye | PASS | ui-*.png No overlap or clipped content. Cosmetic: greeting ellipsised at 720x1280; tab labels truncated ("My Sched…", "Job Track…") at 720x1280 and font 1.3; tablet layout stretches full width (no max |
