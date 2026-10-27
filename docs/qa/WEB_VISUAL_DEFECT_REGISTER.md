# Web Visual & Functional Defect Register

**Date:** 2026-10-27  
**Scope:** `apps/web` only (Desktop / Tablet / Mobile Web)  
**Evidence root:** `docs/qa/evidence/web-audit/`

IDs use `WEB-###`. Do not double-count historical mobile `UI-` / `FP-` IDs.

| ID | Area | Route / viewport | P | Description | Expected | Actual | Root cause | Fix | Before | After | Retest | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WEB-001 | Auth forms | `/login` `/signup` `/forgot-password` · 1440 & 390 | P1 | Label + placeholder stacked inside a short bordered control; focus ring made the stack feel crowded | External label; single-line control with comfortable padding; clear focus | In-box label over placeholder with `py-2` | `AuthInput` nested label+input | External `<label htmlFor>`; `min-h-12` control; gap-2; ring-4 focus; a11y ids | `before/WEB-001-login-crowded.png` | `after/WEB-001-login-desktop.png` | Playwright `e2e/visual/auth-input-layout.spec.ts` + visual shots | **Fixed** |
| WEB-002 | Shared forms | All `Field` consumers (CRUD sheets) · desktop | P3 | Label-to-control gap only 6px (`gap-1.5`) — felt tight next to dense sheet layouts | Clearer label separation without redesign | 6px gap | `Field` spacing token | `gap-1.5` → `gap-2` in `components/ui/form.tsx` | `crud/companies-add-sheet.png` | `after/WEB-002-field-gap-company-sheet.png` | Companies UI create + visual | **Fixed** |
| WEB-003 | Shared inputs | Auth + `Field` / TagInput · 320–1920 | P1 | Double focus chrome: outer wrapper/`fieldBase` ring **plus** inner native `:focus-visible` outline | Exactly one intentional focus treatment; keyboard focus still visible | Password/email showed rounded blue ring and rectangular inner outline | Global `:focus-visible` outline in `index.css` stacked on controls that already paint `focus-within` / `focus:ring` | Opt-out via `.ps-field` / `.ps-focus-within`; AuthInput/TagInput inner outline cleared only when wrapper owns focus; DataSafeNote copy revised (no unsupported encryption claims) | `before/WEB-003-login-password-double-focus-1440.png` | `after/WEB-003-login-password-focus-*.png` | Playwright `e2e/visual/input-single-focus.spec.ts` (8/8) | **Fixed** |

## Counts (live)

| Metric | Value |
| --- | ---: |
| Unique defects found (this audit) | **3** |
| Fixed & retested | **3** |
| Open | **0** |
| Blocked | **0** |

## Notes

- Shared app forms use `components/ui/form.tsx` (`Field` + top label) — different from auth `AuthInput`.
- No separate `/reset-password` route; reset is `/forgot-password`.
- Bare Self-Care / report inputs still use the global `:focus-visible` outline (they have no custom ring).
