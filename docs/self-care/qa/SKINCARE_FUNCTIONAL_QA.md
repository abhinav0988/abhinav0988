# Skincare functional QA

**PASS for exercised local API, website and Android-emulator workflows. Visual reference status remains PARTIAL.** Tested 2026-10-20 using the isolated synthetic `@example.test` account, local API/D1/R2, Chromium and Android API 35. No production or release-APK certification is claimed.

[Reference parity and per-layout statuses](../design/SKINCARE_REFERENCE_PARITY.md) · [comparison](../design/evidence/skincare/reference-comparison.html) · [source and evidence hashes](../design/evidence/skincare/source-final.json) · [verification summary](../design/evidence/skincare/verification-results.json).

## Twelve cross-platform workflows

1. **PASS:** website UI creates the synthetic serum with its own uploaded original photograph; Android reads the exact record. [Web creation](../design/evidence/skincare/web-create-results.json), [native attempts and completed assertions](../design/evidence/skincare/android-native-results.json).
2. **PASS:** Android document picker uploads a new photograph association; website displays it. Downloaded object bytes match the original fixture SHA-256. [Reconciliation](../design/evidence/skincare/web-reconcile-results.json).
3. **PASS:** website replaces the image with a new upload key; Android force-stop/restart reads and renders the new association. [Web verification](../design/evidence/skincare/web-verify-results.json), [Android restart](../design/evidence/skincare/android-verify-results.json).
4. **PASS:** Android creates a dated Morning routine with an actual saved-product step; website reads it. [Native continuation](../design/evidence/skincare/android-continue-results.json).
5. **PASS:** Android completes the routine step through versioned PATCH; both platforms show the persisted completion and calculated amount. Schedule source opens the saved completed routine.
6. **PASS:** Android records product usage; website Usage Log and real event totals include it. Manual usage and completed routine steps are distinct recorded events, not fabricated adherence.
7. **PASS:** website uploads a labelled synthetic gallery test image with Front metadata; Android displays it after restart. Actual clinical photographs are not fabricated for evidence.
8. **PASS:** Android enters mood, wellbeing 72 and concern rating 4/5; persisted exact values are independently read by the website. [Exact native value verification](../design/evidence/skincare/android-observe-results.json).
9. **PASS:** Android saves the Morning reminder with account timezone; website Reminders tab reads the saved enabled state/time. Existing quiet-hours and scheduling infrastructure remains in use.
10. **PASS:** website product deletion persists on Android restart. Backend/API checks protect pending routine references and retain completed routine/usage history; actual deletion retains history before scoped fixture cleanup. [Deletion history](../design/evidence/skincare/deleted-product-history.json), [web cleanup](../design/evidence/skincare/web-cleanup-results.json), [Android deletion](../design/evidence/skincare/android-deleted-results.json).
11. **PASS:** restart checks cover product association replacement, concerns, gallery and product deletion. Native removal additionally survives restart and renders the category fallback on the website. [Native removal](../design/evidence/skincare/android-remove-results.json), [website fallback](../design/evidence/skincare/web-removed-results.json).
12. **PASS:** an actual committed browser save whose response is lost retries with the same operation identity and creates exactly one record. Stale website edits retain unsaved input and preserve the remote value. Native connectivity is actually disabled: its write pauses without an early server insert, then resumes once after reconnection. [Browser error flows](../design/evidence/skincare/web-errors-results.json), [Android offline flow](../design/evidence/skincare/android-network-results.json).

## Regression and corrections

- **254 API tests / 21 files PASS**, including seven new Skincare cases and existing shared schema/ownership/timezone/notification regressions.
- **308 Android component tests / 19 suites PASS**, including six Skincare cases, cached-editor refresh and exact versioned step submission.
- **14 browser scenarios PASS** covering Skincare and existing Self-Care/Gym/Medicine flows. `--no-deps` preserved the shared cross-device QA account.
- Workspace type checks, workspace lint, Expo lint, web build and diff whitespace checks: PASS in the final verification summary.

A stray text node in the new native routine view was caught and corrected before final captures. Cached editor initialization now waits for a current server snapshot; a regression test covers it. Additive media validation rejects non-images for Skincare. Legacy routine roles remain recognized without rewriting records.

Automation issues are not silently reclassified as product defects: browser native-select accessible labels required prefix matching; Android picker selection needed the visible 2400-pixel bounds; native input labels initially hit text instead of input controls. The exact numeric values were re-entered through corrected UI inputs and independently asserted. The initial offline harness expected a manual retry, but the app correctly pauses writes and automatically resumes them; the revised actual run verifies that behavior. The long combined capture process was interrupted after all light and four dark screens; the remaining dark captures were completed separately. Initial failure screenshots/results remain historical artifacts. An older concurrent locator attempt overwrote the original successful creation JSON, so creation was replayed successfully with an isolated fixture and cleaned under `creation-replay/`; the overwritten attempt is preserved separately.

## Backend and media behavior

Reuse of care_entries JSON, stable `/records` operation IDs, versioned PATCH, owned R2 retrieval, schedule projection and existing reminders is verified. No SQL schema change or migration. Images are owned objects, not binary D1 data. Replacement/removal changes the association; old objects stay private under the existing object-storage lifecycle. No automatic unreferenced-object garbage collection was introduced. Product deletion clears linked log parent associations while preserving history; completed routine step IDs remain historical references.

## Remaining limits

No observed functional blocker remains in the exercised scope. Visual qualifications remain in the parity report, especially unsupported medical/adherence metrics and interval/master reminder presentation. Direct camera capture, signed APK, physical-device behavior, production storage/deployment, exhaustive screen-reader and font-scale coverage, and process-death persistence of an unsaved offline mutation are **NOT TESTED** or outside this implementation. Native offline writes remain memory-resident under the existing query infrastructure; saving offline is not represented as durable on-disk queueing.

Scoped acceptance records were removed after capture. Independent prior/regression QA records were preserved. No deployment, commit, push or persistent migration was performed.
