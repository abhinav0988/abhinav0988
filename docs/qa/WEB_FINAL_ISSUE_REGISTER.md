# Web Final Issue Register

**Date:** 2026-10-27  
**Supersedes live counts in:** `WEB_VISUAL_DEFECT_REGISTER.md`  
**Evidence:** `docs/qa/evidence/web-audit/{before,after,closure}/`

| ID | Area | P | Description | Fix | Retest | Status |
| --- | --- | --- | --- | --- | --- | --- |
| WEB-001 | Auth `AuthInput` | P1 | Label + placeholder stacked inside short control | External labels, min-h-12, gap-2, a11y ids | `e2e/visual/auth-input-layout.spec.ts` | **Fixed** |
| WEB-002 | Shared `Field` | P3 | 6px label↔control gap felt tight in sheets | `gap-1.5` → `gap-2` | Companies UI sheet | **Fixed** |
| WEB-003 | Shared input focus | P1 | Double focus: wrapper/`ps-field` ring + global `:focus-visible` outline | Class-scoped outline opt-out (`.ps-field` / `.ps-focus-within`); AuthInput/TagInput/fieldBase aligned; Login DataSafeNote claims revised | `e2e/visual/input-single-focus.spec.ts` | **Fixed** |

## Counts

| Metric | Value |
| --- | ---: |
| Unique issues found | **3** |
| Unique issues fixed | **3** |
| Remaining open | **0** |
| Blocked | **0** |

## Non-issues / test-only

| Observation | Resolution |
| --- | --- |
| Resources list empty after create while stats showed 1 | Test selected page “Bookmarked” filter `<select>` instead of form Type; product default filter is “All resources” |
| Weak Point submit timeout | Multi-step wizard — submit only on Review; suite now advances Next ×4 |
| 404 assertion strict-mode | Both “404” and “doesn't exist” match regex — assertion split |
| Auth seed races after long suites | `ensureAuthed` + account.json login fallback in closure/error suites |
