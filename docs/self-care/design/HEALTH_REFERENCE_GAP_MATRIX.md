# Health reference gap matrix

Audit started 21 October 2026. Primary reference: user-attached composite PNG (desktop plus eight Android layouts). Screenshot values are design examples, never application defaults.

## Existing architecture

Web `/self-care/health` uses DedicatedDashboard's generic activity composition. Android `/self-care/health` uses PremiumModule. Both use canonical `/self-care/entries`, `/self-care/records`, `/self-care/reminders`, and `/self-care/insights`. Shared validation is in selfCare.ts. D1 care_entries stores metadata and R2 FILES stores binaries, retrieved through authenticated `/files/*`. Medicine items and appointment logs already have canonical module identities. No health-specific migration is necessary for records or measurements.

## Layout 1: web dashboard

PARTIAL. Generic activity totals and goals differ from reference health KPIs, three-column composition, latest measurements and actual measurement trends. Existing editor/detail provide CRUD and attachment upload. Required: dedicated dashboard, canonical cross-module panels, report filtering, profile/condition/note presentation and actual charts. Existing standalone health SVG is reusable but simpler than reference. Runtime screenshots pending.

## Layout 2: Android dashboard

PARTIAL. Generic period/goal/consistency controls differ from health Overview/Vitals/Medicines tabs. Required: dedicated composition, latest vitals, navigation and recorded activities. Do not reproduce reference's invented clinical score. Runtime pending.

## Layout 3: Android add record

PARTIAL. Shared editor supports reports, log measurements, medicine, appointments, conditions/allergies and notes, but has no dedicated chooser. Required six destination cards. Runtime pending.

## Layout 4: Android details

PARTIAL. Shared detail has metadata, edit/delete and authenticated file open/share. No inline document preview. Required dedicated detail, image preview, meaningful PDF presentation with external viewer, provider/date/notes and named download/share actions. Runtime pending.

## Layout 5: Android vitals

PARTIAL. Shared editor has all five numeric measurement fields, date/time and notes. Required dedicated tabbed health form, paired blood pressure validation, save guard and no generic amount input. Runtime pending.

## Layout 6: Android medicines

PARTIAL. Canonical Medicine module exists. Required health-context active/completed/paused list, details and add navigation without copying records. Runtime pending.

## Layout 7: Android appointments

PARTIAL. Canonical appointments exist with edit, cancellation and follow-up. Required dedicated upcoming/past/cancelled health list. No provider booking integration. Runtime pending.

## Layout 8: Android timeline

PARTIAL. Generic health history excludes medicines and appointments. Required source-qualified deduplication, type/date filters and details navigation. Runtime pending.

## Layout 9: Android insights

PARTIAL. Generic activity chart counts records. Required actual weight, paired blood pressure, heart rate, range filters, latest/change/statistics. Runtime pending.

## Backend/storage audit

Existing CRUD checks account ownership, validates details, uses optimistic versions and supports stable operation IDs. Upload checks MIME and size; attachment references are account-prefixed and checked against R2. Numeric vitals allow zero and unpaired BP: fix shared validation. Verify ownership, retries, edits and deletion with isolated tests; source review is not runtime evidence. File replacement/deletion lifecycle requires explicit runtime verification. Profile fields are absent from the existing health item definition; extend metadata only.

## Post-implementation reconciliation

All nine layouts now have dedicated health compositions. Web route remains `/self-care/health`; Android routes are `/self-care/health`, `/health-add`, `/health-record`, `/health-vitals`, `/health-medicines`, `/health-appointments`, `/health-timeline`, `/health-insights` under `/self-care`. `HEALTH_REFERENCE_PARITY.md` records each component, functional/visual/backend/database/parity status, actual screenshot and remaining differences.

PASS — source-record ownership, idempotency, optimistic edits, actual measurement trends and canonical medicine/appointment data exercised against Hono/D1/R2. PASS — real browser report upload, retry, preview, replacement, deletion and mobile image/PDF handling. PASS — real native BP save/edit, rapid taps, browser weight read and app restart persistence. PASS — full API/native/shared browser/specialist regression logs retained. PARTIAL — native upload outage/retry and permission-revocation matrix not exhausted, PDF viewing delegated to OS, visual parity deliberately does not recreate the reference's fabricated clinical score/normal labels.

Backend fix added after audit: post-success health file replacement/deletion cleans unreferenced owned R2 documents and retains shared references. D1 compound SELECT limit exposed by regression; reference guard rewritten with EXISTS and verified by runtime tests. No schema migration.

## Current-workspace verification refresh — 21 October 2026

The dedicated implementation was already present when this request was resumed. Existing unrelated working-tree changes were preserved. Re-ran the actual suites and local browser/native workflows rather than treating the earlier acceptance document as new evidence.

Fixed desktop density and cascade conflicts: panel headers retain compact spacing when shared styles load later; KPI cards are shorter; Quick Actions use icon-and-copy rows; Conditions & Allergies sits beneath recent records; notes and conditions have distinct icons; Preventive Care displays an honest empty state. Android now gates summary content on successful data loading, excludes cancelled events from today's activities, shows an explicit empty activity state, uses matching medicine/appointment colors, and has compact icon navigation. The add-medicine subtitle describes the user workflow.

The rapid-save QA case now uses a distinct title and records its ID for cleanup, so it can run after the native edit scenario without mistaking that existing record for a duplicate submission.

Fresh suite logs and refreshed screenshots are retained in design/evidence/health. Development setup failures (stale Metro address and onboarding automation) were resolved before native assertions; they are not counted as product passes.

Additional runtime defect fixed: directly opened native health/source forms could dispatch Back without history after saving. They now choose the matching dashboard when no back stack exists. The resulting development overlay had intercepted later QA taps; live native input selection, save completion waits and a focused regression test make this behavior reproducible. Native source edits of Condition, Allergy and Appointment now pass with independent browser rereads.
