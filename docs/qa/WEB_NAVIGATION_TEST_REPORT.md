# Web Navigation Test Report

**Date:** 2026-10-26  
**Method:** Playwright click-through of sidebar + deep links + mobile drawer  
**Evidence:** `docs/qa/evidence/web-audit/nav/`, `responsive/mobile-drawer-open.png`

## Sidebar (desktop)

| Item | Result | Landed URL |
| --- | --- | --- |
| Dashboard … Resources (14 main) | **PASS** | Expected paths |
| Self-Care Overview / Medicine / Water / Gym / Reports | **PASS** | `/self-care…` |
| Dev group | Reachable via nav config; deep-linked in route crawl | `/dev` … `/communication` |
| Settings | Deep-link + settings e2e | `/settings` |

## Soft redirects

| From | To | Result |
| --- | --- | --- |
| `/self-care/study` | `/study-plan` | **PASS** |
| Unknown `/self-care/*` | In-page unknown | Captured in inventory |
| Invalid path | 404 component | **PASS** (`not-found` route) |

## Mobile drawer (390px)

| Step | Result |
| --- | --- |
| Open hamburger | **PASS** |
| Navigate to Companies | **PASS** |

## Browser / session

| Test | Result | Source |
| --- | --- | --- |
| Login → home | **PASS** | auth e2e + harness |
| Logout → login | **PASS** | auth e2e |
| Protected routes without session | Redirect login | auth setup behavior |
| Command palette / notifications | Existing shell; not fully re-audited this pass | PARTIAL |

## Issues found

None P0/P1 in navigation this pass.
