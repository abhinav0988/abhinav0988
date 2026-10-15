# UI redesign audit — 15 October 2026

## Boundaries
Design only. Keep API, auth, schemas, permissions, calculations, data and navigation behavior intact. No self-care module. Existing deleted jobtrackerDesign assets and unrelated mobile evidence are pre-existing user changes.

## Foundation
Web: React 19, Vite 8, Tailwind 4, Radix dialogs/tabs, Lucide, Recharts. Shared PageHeader/StatCard, Card, form controls, DataTable, EmptyState and AppShell offer broad coverage. Dashboard has a separate photographic banner. Inter is named but not bundled; use system fallback without external font requests. Breakpoints are Tailwind sm/md/lg plus 430px topbar adjustment. Theme and accent/density/font-size/contrast/motion preferences already exist.

Mobile: Expo 57, React Native 0.86, Expo Router, Ionicons, react-native-svg; shared token palette, Screen, primitives, fields, Sheet, charts and resource list/detail/form templates. Safe-area and keyboard behavior already exist. Preserve these. No existing onboarding should be invented. Consulted versioned Expo 57 docs before changing native presentation.

## Visual findings
Plain repeated page headings leave most modules without the illustration identity shown in the supplied references. Cards have minimal separation; typography and muted text need a more deliberate hierarchy. Empty states are isolated icons. Dark surfaces are strongly saturated blue. Shared controls provide an opportunity for consistent polish without per-screen business-code edits.

## Recommendation
Use compact category-specific original vector scenes, a softly tinted header with readable text area, restrained card elevation, semantic neutrals, distinct purple/blue accents, accessible focus and reduced-motion treatment. Give mobile resource lists compact native illustrated headers and preserve virtualized lists. Keep original charts' datasets and all event handlers.

## Scope and evidence
This is a large multi-screen redesign. Source-level shared coverage is not proof of per-screen visual QA. Record actual browser/device runs separately and never infer PASS from compilation.

Read inventory: 63 web TSX files and 92 mobile TSX files.

## Web screen scope

- `/login`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/signup`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/forgot-password`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/companies`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/applications`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/interviews`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/salary-intelligence`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/study-plan`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/daily-log`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/targets`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/schedule`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/tasks`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/analytics`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/calendar`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/notes`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/resources`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/settings`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/dev`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/code-changes`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/journal`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/weak-points`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/communication`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.
- `/*`: existing page with shared shell, controls and page-specific sections. Retain list/detail/create/edit actions; improve header, surfaces, empty states and controls. Mobile equivalent is Expo route or resource template. Estimated scope: medium; salary/schedule/settings: large.

## Continuation findings

The workspace already contained the initial audit, shared presentation changes and captures when this work began. The earlier read-count is inherited documentation, not a claim that this continuation reread every source line. The expanded inventories replace the generic per-route descriptions above with concrete workflows.

Rendered QA found Profile grid minimum-content sizing could push its whole page beyond a narrow viewport while the shell hid overflow. Fixed using a single minmax grid column, shrinkable content, wrapping email and a two-column mobile summary. Native list badges competed with titles; now they sit below titles. Native button labels required explicit width limits and vertical padding to avoid Android measurement clipping. Resource empty-state artwork now uses the resource key instead of guessing solely from icons. Backend signup rate limiting blocked two existing accessibility tests; no auth/backend workaround was made.
