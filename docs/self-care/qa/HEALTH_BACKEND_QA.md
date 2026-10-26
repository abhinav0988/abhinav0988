# Health backend QA

PASS — full API regression: 25 suites, 277 tests. Test runtime is workerd with actual ephemeral local D1 migrations and R2 bindings. No production or persistent schema migration was run. See design/evidence/health/backend-regression.log.

Health-specific tests (`apps/api/test/health-parity.test.ts`) exercise persistent values, stable operation IDs, duplicate submission identity, invalid vitals, stale version conflict, cross-account read/edit denial, canonical Medicine/Appointment source IDs, profile/conditions/allergies/notes/preventive metadata, chart values after edit, deletion and authenticated R2 ownership.

PASS — attachment replacement and deletion removes unreferenced owned docs; a second care record referencing the original prevents premature deletion. Cleanup checks other canonical file-reference tables before R2 removal. Additional health-file checks rerun after final reference guard extension.

PASS — schema remains care_entries JSON metadata plus R2; no binary in D1. Positive values and field maximums validate input only, never medical classification. Existing note/document logs without measurements remain supported.

PARTIAL — new uploads abandoned before record save can remain as unreferenced R2 objects, consistent with existing generic upload infrastructure. There is no new orphan-upload collection job. Native permission revocation and forced R2 outage coverage are not established by unit tests.
