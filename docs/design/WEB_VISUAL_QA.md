# Web visual QA — 15 October 2026

All results below come from real Chromium runs against the local stack (Vite dev server on 127.0.0.1:5173, `wrangler dev` API on 127.0.0.1:8787, local D1). The signed-in account is the synthetic Playwright account created by `e2e/auth.setup.ts`; no production data was read or written.

Tool: `apps/web/scripts/design-qa.mjs` (Playwright + axe-core). Raw output lives next to the screenshots in `docs/design/evidence/web/`.

## Sweeps

| Sweep | Command | Scope | Result |
|---|---|---|---|
| Layout | `node scripts/design-qa.mjs` | 20 routes × 7 widths (360, 390, 768, 1024, 1280, 1440, 1920) × light/dark = 280 renders | 280 / 280 pass: no horizontal overflow, page heading fully inside the viewport, hero measured on every route |
| Detail states | `node scripts/design-qa.mjs --details` | Every Settings, My Schedule and Salary Intelligence tab, plus every create form opened via `?new=1` (33 states) × 360/390/1440 × light/dark = 198 renders | 198 / 198 pass |
| Accessibility | `node scripts/design-qa.mjs --a11y` | 20 routes × light/dark at 1440, axe tags wcag2a/wcag2aa/wcag21aa | 40 / 40 pages with zero violations (after the fixes below) |

Measured hero height: 156px minimum on desktop routes, 140px on the compact Dev Dashboard header, growing to 298px where actions or descriptions wrap on narrow screens (`layout-results.json`).

Screenshots are saved for 1440 light and 390 dark per route and state (`<route>-light-1440.png`, `<route>-dark-390.png`): 52 + 52 images. All 104 were inspected visually as contact sheets, and Dashboard, Companies, My Schedule, Calendar, Salary Intelligence and the Add Weak Point dialog were also inspected at full resolution. Every page shows its category hero, KPI tiles, illustrated empty states and readable dialogs in both themes.

## Defects found and fixed during visual QA

| Defect | Where | Cause | Fix |
|---|---|---|---|
| Active tab text 3.16:1 in dark mode | My Schedule, Salary Intelligence tab bars | Redesigned tab trigger uses `data-[state=active]:text-primary`, which bypassed the existing dark `.text-primary` contrast override | `index.css`: the dark override also covers `[role='tab'][data-state='active']` |
| Filter/sort selects without accessible names (critical) | Companies, Applications, Study Plan, Analytics, Resources, Code Changes, applications chart range | Pre-existing; visible placeholder only | `aria-label` on each filter select; no behaviour change |
| Date input without label | Daily Log | Pre-existing | `aria-label="Log date"` |
| Small status text below 4.5:1 | Analytics deltas, Code Changes/Journal diff counts, Resources read state, auth password rules, My Schedule missed counts | Pre-existing Tailwind emerald-600/red-500 on white | Light mode uses emerald-700/red-600; dark keeps 400 shades (`text-red-500` remapped once in `index.css`) |
| Out-of-month dates and event chips too faint | Calendar, mini calendar, journal heatmap | Pre-existing opacity-reduced muted text; raw event colour on its own tint | Full muted foreground; chip text blended toward the theme foreground; completed chips keep strike-through instead of 60% opacity |
| `<p>` as a direct child of `<ul>` | Study Plan empty task lists | Pre-existing markup | Empty message rendered as `<li>` |

Earlier in this redesign, rendered QA also found and fixed a Settings profile grid that could exceed narrow viewports (recorded in `UI_REDESIGN_AUDIT.md`).

## Not covered

- Real Safari/Firefox and real mobile browsers were not run; all web evidence is Chromium.
- Populated-data visual states depend on what the synthetic account contains; dense tables with many rows were not stress-tested visually.
- 768/1024/1280/1920 widths were checked by layout assertions only (no screenshots saved at those widths).
