# Web Responsive Audit

**Date:** 2026-10-26  
**Viewports exercised:** 390, 768, 1440 (+ salary matrix e2e across phone widths)  
**Evidence:** `docs/qa/evidence/web-audit/responsive/`

## Method

1. Harness screenshots at 390 / 768 / 1440 for dashboard, companies, self-care, analytics.  
2. Auth pages at 390 + 1440.  
3. `e2e/smoke/salary.spec.ts` overflow matrix desktop→small phones.  
4. `e2e/smoke/self-care.spec.ts` desktop + phone dashboard fit.  
5. `e2e/responsive/mobile-sidebar.spec.ts` drawer.

## Results

| Breakpoint | Sidebar | Overflow (doc) | Key pages | Status |
| --- | --- | --- | --- | --- |
| 390 | Drawer | No doc overflow in harness sample | Dashboard, Companies, Auth, Self-Care | **PASS** sample |
| 768 | Collapses / drawer behavior | OK | Sample captures | **PASS** sample |
| 1024–1440 | Fixed sidebar | OK | Full route crawl | **PASS** |
| 1920 | Same desktop layout | Not separately captured | Inherits 1440 | **PARTIAL** |

## Issues

No P0/P1 responsive defects confirmed this pass. Status filter chips on mobile companies may require horizontal scroll inside the tab strip (intentional overflow container — not marked FAIL).

## Remaining

Short-height viewports and every Self-Care sheet at 320px still need dedicated captures for absolute PASS.
