# Web Full Audit Progress

**Updated:** 2026-10-27 (WEB-003 double-focus fix)  
**Local:** Vite `:5173` + Worker `:8787`  
**Evidence:** `docs/qa/evidence/web-audit/` · `closure/` · `interactions-inventory.json`

| Metric | Count |
| --- | ---: |
| Total routes discovered (path patterns) | **25** (+ catch-all) |
| URL/page states visually checked | **40+** (prior) + closure shots |
| Controls discovered (live crawl) | **2774** |
| Controls exercised via UI CRUD / nav / fault suites | **Major actions on Notes, Resources, Calendar, Journal, Weak Points, Communication, Companies, Self-Care, Analytics** |
| Navigation paths (sidebar) | **19/19 PASS** (prior) |
| Closure UI CRUD + nav + fault + responsive tests | **13/13 PASS** |
| Error/offline suite | **4/4 PASS** |
| Viewport matrix (companies sheet + analytics) | **10 widths** 320→1920 PASS |
| Unique defects found (all-time this audit) | **3** (WEB-001, WEB-002, WEB-003) |
| Unique defects fixed | **3** |
| Unique defects open | **0** |
| Blocked workflows | **0** |

## Defects

| ID | Status |
| --- | --- |
| WEB-001 AuthInput crowding | **Fixed** (prior) |
| WEB-002 Shared `Field` gap | **Fixed** (prior) |
| WEB-003 Double input focus border | **Fixed** — `.ps-field` / `.ps-focus-within` opt-out of global outline; DataSafeNote copy revised; `e2e/visual/input-single-focus.spec.ts` **8/8 PASS** |

## Closure E2E executed (all PASS)

`e2e/closure/complete-ui-crud.spec.ts` (13) + `e2e/error/error-offline.spec.ts` (4) + setup = **18 passed**.

## Regression

| Check | Result |
| --- | --- |
| `tsc --noEmit` | **exit 0** |
| `eslint src/**/*.{ts,tsx}` | **exit 0** |
| `pnpm run build` (web) | **exit 0** |

## Remaining honesty limits

Not every one of the 2774 discovered controls was clicked individually (e.g. every chart tooltip, every Self-Care quick-action variant). Acceptance for those rests on module smoke/parity suites + representative deep CRUD. Absolute per-control PASS is not claimed.
