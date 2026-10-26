# Web Forms & CRUD Report

**Date:** 2026-10-26  
**Evidence:** `docs/qa/evidence/web-audit/{forms,crud,after}/`

## Shared controls

| Control | File | Audit notes | Status |
| --- | --- | --- | --- |
| `AuthInput` | `features/auth/AuthPages.tsx` | WEB-001: external labels, min-h-12, focus ring | **PASS** after fix |
| `Field` / `Input` / `Select` / `Textarea` | `components/ui/form.tsx` | WEB-002: gap-2; labels already external | **PASS** after fix |
| `FormSheet` | `components/shared/FormSheet.tsx` | Consumes `Field`; Companies/Applications sheets inspected | **PASS** smoke |
| Checkbox / password toggle | Auth + forms | Show/hide works; remember me works | **PASS** (auth e2e) |

## Auth forms

| Flow | Empty | Focus | Invalid | Success | Evidence |
| --- | --- | --- | --- | --- | --- |
| Login | PASS | PASS | PASS (wrong password) | PASS | auth e2e + shots |
| Signup | PASS | — | Rules checklist | PASS | auth e2e |
| Forgot password | PASS | — | Mismatch + success | PASS | auth e2e |

## Resource CRUD (UI and/or e2e)

| Resource | List nav | Create UI | Persist | Edit/Delete | Status |
| --- | --- | --- | --- | --- | --- |
| Companies | PASS | PASS (`e.g. Google` + role) | PASS | Sample via jobs e2e cleanup | **PASS** |
| Applications | PASS | Sheet opened | Seed + e2e | e2e | **PASS** |
| Interviews | PASS | — | Seeded e2e | e2e | **PASS** |
| Tasks / Targets | PASS | e2e create + complete | PASS | PASS | **PASS** |
| Study topics + daily log | PASS | e2e | PASS | — | **PASS** |
| Schedule | PASS | Timeline actions e2e | PASS | — | **PASS** |
| Salary | PASS | Profile/practice e2e | PASS | — | **PASS** |
| Self-Care (log/edit/library/goals) | PASS | e2e persist | PASS | PASS | **PASS** |
| Notes / Resources / Journal / … | Deep-link visual | Not every UI create filled this pass | — | — | **PARTIAL** |

## Validation / failure handling

| Case | Result |
| --- | --- |
| Auth invalid credentials | Visible error |
| Password mismatch (forgot) | Visible error |
| Required fields on company sheet | Role + name required (UI) |

## Duplicate-submit

`useSubmitOnce` / button `loading` used on auth submit; jobs e2e did not observe duplicate companies from single click.
