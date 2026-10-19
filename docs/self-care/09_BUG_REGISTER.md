# Bug register

| ID | Finding | Status |
|---|---|---|
| SC-01 | Generic Study duplicates existing Study/Daily Log | PARTIAL — new writes blocked, canonical Daily Log totals and existing Study screens connected; legacy reconciliation pending |
| SC-02 | Food starter estimates have no documented nutrition source | PASS — unsupported starter estimates removed; manual entry retained |
| SC-03 | Food goal defaults to 2000 without user choice | PASS — no automatic calorie target; user-selected goals retained |
| SC-04 | Generic timers do not survive navigation/restart | FAIL |
| SC-05 | Dose edits lack immutable audit trail | FAIL |
| SC-06 | Most reference screens use generic layouts | PARTIAL |
| SC-07 | No native reminder delivery implementation | NOT IMPLEMENTED |
| SC-08 | Schedule/calendar/Targets integration absent | NOT IMPLEMENTED |
| SC-09 | Activity-day streak ignores selected weekdays/rest days | PARTIAL |
| SC-10 | Meals/workouts lack normalized child item/set operations | NOT IMPLEMENTED |

## Continuation corrections

- SC-04: PARTIAL — page-local timers replaced by server-persisted reading/workout lifecycle; API and browser persistence verified, full native lifecycle pending.
- SC-05: IMPLEMENTED LOCALLY — existing medicine audit triggers tested; full dose correction UX/device acceptance still partial.
- SC-07: PARTIAL — native notification code and reconciliation tests exist; OS acceptance is separate.
- SC-08: PARTIAL — source-linked Schedule overview and unified Calendar implemented; Targets and task reconciliation remain open.
- SC-10: IMPLEMENTED LOCALLY — existing atomic meal/set projections and form/detail flows tested; full module acceptance pending.

New fixed defects: Taken outcome prevented Undo; conflicting operation ID reuse silently returned the wrong record; invalid sleep times/negative latency were accepted by duration helper; excessive derived meal totals bypassed input bounds; concurrent duplicate parent/date/time doses were possible; quiet-hour edits kept stale device alarm identities; timer state could be cleared through generic edits; native notification responses assumed non-null data; primary medicine schedule edits could suppress the new slot. These nine product defects have code fixes and relevant tests/type checks; this does not certify every original bug as resolved.

Test harness corrections: Study redirect expectation, Android selector/deep-link shell quoting and deterministic synthetic account selection. Harness errors are not product successes.

- SC-21: fixed premature cancellation of nominally due Android alarms. Device plans retain still-valid delayed alarms for up to 60 minutes; deletion still removes them immediately. Isolated API regression verifies retention and deletion. This is the tenth product defect fixed in this continuation; OS delivery must still be tested.

## Reference-driven continuation checkpoint

A new emulator driver attempt failed to find quick water after the longer category summary shifted the control below the viewport. Quick logging was moved above the summary and scrolling support added to the driver; rerun required. Scheduled streak arithmetic now treats an explicit skipped occurrence today as a break while allowing an unfinished today occurrence to remain pending.


## Current continuation — 2026-10-17

See [reference continuation report](13_REFERENCE_CONTINUATION_2026-10-17.md) and `evidence/2026-10-17/summary.json` for current implementation and executed results. Earlier counts above are historical. The 128-flow mapping/checklist remains authoritative; no blanket reference or Android acceptance is claimed.

- SC-22: fixed explicit weekly habit weekdays being intersected with the original weekly anchor, which skipped other selected weekdays. Isolated API regression covers Monday/Wednesday/Friday expansion.
- SC-23: fixed stale amount/status around the web workflow detail after server-owned session actions by sharing the refreshed entry query.
- Medicine inventory: explicit versioned adjustments with required reason now retain prior/supplied stock in the existing immutable audit. Full correction policy remains pending.

- Skincare analytics label corrected: a completed routine log is now labelled as a completed skincare log, rather than claiming each log is one product usage.
