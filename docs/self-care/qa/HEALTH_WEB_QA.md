# Health web QA

PASS — actual Chromium script `apps/web/scripts/health-parity-qa.mjs` uses an isolated @example.test account on local Vite/Hono/D1/R2. Browser upload/save/preview, type filters, weight edit, Android-created BP read, upload failure with preserved form and successful retry, attachment replacement, and report deletion executed. Result JSON and screenshots are in design/evidence/health.

PASS — dashboard captures at 1440 and 390 px, with document/main horizontal overflow assertion. Shared original clinician illustration and six health KPIs. Latest values include saved units and recorded dates; adherence explicitly counts taken/(taken+skipped) over seven days. No inferred diagnosis or score.

PASS — web build, workspace lint and shared/web/API typechecks; final logs stored alongside evidence. Browser suite totals recorded in FINAL_ACCEPTANCE after completion.

PARTIAL — visual comparison is manual, not pixel-diff acceptance. The existing application sidebar and responsive wrapping differ from the reference. Dark mode and every report MIME fallback are not separately captured in this health run. Native-roundtrip opt-in legacy test is separate from dedicated health round-trip driver.

Failures fixed: old generic insights-error and KPI selectors, shared-editor parity test using specialist form destinations, chart screenshot captured mid-animation. Initial failed attempts are retained.

Refresh: final 1440/390 dashboard captures show Android-edited conditions/allergies and the canonical appointment. Browser independently verifies all three persisted titles and the retained appointment identity. Current Self-Care suite: 12 passed / 1 opt-in case skipped; specialist suite: 13 passed.
