# Web Accessibility Report

**Date:** 2026-10-26  
**Automated:** Playwright + `@axe-core/playwright` (`e2e/a11y/axe.spec.ts`) — **PASS** (login/signup + app light/dark)  
**Manual / harness:** Auth label `htmlFor` association (WEB-001); focus ring on auth controls; mobile drawer

## Checks

| Area | Result |
| --- | --- |
| Auth input labels associated | **PASS** after WEB-001 |
| Visible focus on auth fields | **PASS** |
| Axe WCAG 2.1 AA (configured suite) | **PASS** |
| Keyboard-only full app traversal | **PARTIAL** (not fully re-walked) |
| Dialog focus trap every sheet | **PARTIAL** (FormSheet used widely; spot-checked Companies) |
| Color contrast (design tokens) | No axe serious issues in suite |
| Touch targets mobile | Sample OK; not every icon measured |

## Defects

None new beyond WEB-001 (which improved label semantics).
