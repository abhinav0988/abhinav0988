# Mobile visual QA — 15 October 2026

Platform: Android only. Device: emulator `NovaPlay_API35` (API 35, 1080×2400, 420 dpi, system font scale 1.0), Expo development build with Metro, local `wrangler dev` API through `adb reverse`. Account: the synthetic local QA account (seeded test records only). iOS was not tested: no macOS/Xcode is available on this machine, so every iOS cell is NOT TESTED.

Tool: `apps/mobile/scripts/design-qa.py` opens each route by deep link, dumps the UI tree with `uiautomator`, and saves a screenshot. Create forms are only counted when their expected title (for example "Add company") is present in the UI tree.

## Captures

| Set | Screens | Route verified | Location |
|---|---|---|---|
| Light | 59 (24 main routes, salary/settings/schedule/study/dashboard sub-screens, 14 create forms) | 59 / 59 | `docs/design/evidence/android-light/` |
| Dark | 59, same routes | 59 / 59 | `docs/design/evidence/android-dark/` |

The theme was switched through the app's own Appearance setting and restored to its original value (System) afterwards.

All 118 captures were inspected visually as contact sheets (12 screens per sheet), and the key screens were also inspected at full resolution. No clipped labels, overlapping hero art, unreadable text or broken layouts remain in either theme. The Search capture shows the keyboard because that screen autofocuses its field.

## Defects found and fixed

| Defect | Cause | Fix | Verified |
|---|---|---|---|
| White rectangle covering the hero illustration on every resource list and on Analytics, Calendar, Dev, Notifications, Search, Salary | `IllustratedHeader` gave the title block an opaque card-coloured panel stretched to 82% width | Text column limited to 58% with no backing panel | Companies, Salary, Dev, Weak Points, Analytics (light and dark) |
| "Add Task" rendered as "Add" or "Add / Task" on the dashboard | Android measures the semibold label roughly 1.5dp narrower than it draws, so the last word wraps or is clipped. It reproduced with and without centring and with the simple break strategy | Button labels are single-line with `adjustsFontSizeToFit` (minimum scale 0.75) and may shrink | Dashboard |
| "This week" shown as "This" in the My Schedule period switcher | Same measurement issue on the bold active segment | Same single-line fit on segmented-control labels | My Schedule |

## Not covered

- iOS (no device or simulator available).
- Physical Android hardware, other screen sizes, and font scales above 1.0 were not captured in this pass.
- Native splash screen and app icon are unchanged and were not redesigned.
- The release (non-Metro) build was not rebuilt for this redesign.
