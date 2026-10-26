# Test harness corrections

These are not counted as application defects.

- `self-care-dashboard.spec.ts`: obsolete Food/Food Report expectations replaced with current Nutrition category, selected state and rendered report KPIs. Original full desktop suite timed out; targeted current scenario retest passed.
- `jobs.spec.ts`: global text selector matched Interviews in the hidden desktop sidebar on MWeb. Error context shows Companies Applied in visible main content. Assertion scoped to main and exact Companies Applied label; mobile retest required.
- Native driver: Android confirmation dialog uses uppercase SIGN OUT; matching made case-insensitive. Startup check changed from fixed three seconds to bounded polling after actual delayed dashboard was observed. Early failed attempts retained separately.
- Sidebar driver: Self-Care is an expandable parent, not always a mounted link; open it before choosing Overview. Avoid reopening an already-open touch drawer. Corrected final direct run: 74/74 scenario checks pass.
- `salary.spec.ts` and `schedule.spec.ts`: open the touch drawer based on the viewport and let the locator wait for the app; an immediate isVisible check raced initial rendering. Final targeted mobile navigation retests passed.
- `auth.spec.ts`: scope account-name assertion to the visible main dashboard heading; the former global first text match selected a hidden sidebar profile on MWeb. Both mobile auth tests passed on retest.
- Added chart probe initially tried hovering the center of a donut sector bounding box, which is its empty hole. Final test uses a real pointer position on the filled ring. All three populated geometry/tooltip probes passed. This was not a graph defect.
