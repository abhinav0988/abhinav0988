# Visual QA evidence

Status date: 2026-10-19.

## Automated functional evidence

| Suite | Result | Notes |
|---|---|---|
| API Vitest (full) | PASS — 228/228 | Includes `self-care`, `care-insights`, `care-workflows` |
| Mobile Jest `src/features/selfCare` | PASS — 9/9 | Water quick-add, edit validation, health honesty |
| Mobile `tsc --noEmit` | PASS | |
| Web `tsc -p tsconfig.json` | PASS | |

## Visual evidence status

| Surface | Capture | Status |
|---|---|---|
| Web 1440 / 390 viewports | Not re-captured in this agent turn after illustration swap | BLOCKED pending local browser run against running web + API |
| Android emulator screenshots | Emulator E2E not re-run in this turn | BLOCKED pending device |

Prior session evidence under `docs/self-care/evidence/2026-10-17/` remains valid for **functionality** of the care API and older UI shells. It does **not** prove the new dedicated native Water/Medicine/Food chrome or the new SVG heroes.

## Recommended capture checklist (manual / next CI)

For each reference PNG:

1. Note PNG name + intended route.
2. Open web route at 1440 and 390; screenshot.
3. Open Android route; screenshot.
4. Score layout resemblance (PASS/PARTIAL/FAIL) without inventing percentages.
5. Exercise create / edit / view / delete / persistence on that module.
6. Store under `docs/self-care/evidence/YYYY-MM-DD/`.

## Interaction smoke (code-level)

Verified via Jest against live module routing:

- Water `+ 250 ml` posts to `/self-care/records` with `module: water`, `amount: 250`.
- Health insights show only supplied measurements (no invented BP/score).
- Edit form still validates required name before save.
