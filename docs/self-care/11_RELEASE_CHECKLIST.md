# Release checklist

- [ ] Every feature inventory row has acceptance evidence.
- [ ] Dedicated web and Android reference screens implemented.
- [ ] Canonical study and schedule integration verified.
- [ ] Dose audit, stock idempotency and corrections tested.
- [ ] Native notification delivery/denial/background tested.
- [ ] All seven browser widths captured and inspected.
- [ ] Android emulator and platform parity tested.
- [ ] Physical device limitations documented.
- [ ] Existing features regression-tested.
- [ ] Migration reviewed and explicitly approved before application.
- [ ] Deployment separately approved.

No release authorization is inferred from this checklist.

## Continuation gates

- [x] Read all 13 documents and verify implementation sources.
- [x] Execute full API/native unit suites and focused rendered browser tests.
- [x] Run actual Android emulator E2E for initial water/account/restart parity.
- [x] Verify medication audit/inventory correction and concurrent duplicate guard in isolated D1.
- [x] Verify meal projections, saved timers, source Schedule links and selected weekday logic.
- [x] Check all seven browser widths; inspect overview captures.
- [x] Full local browser regression: 94/94 passed; final focused Self-Care rerun: 5/5 passed.
- [ ] Complete every reference inventory row and module parity flow.
- [ ] Complete native OS notification acceptance matrix.
- [ ] Complete physical-device acceptance (BLOCKED: none connected).
- [x] Obtain reference-image locations (`progressDesign`).
- [ ] Certify dedicated design parity.
- [ ] Approve/review persistent migration rollout and legacy reconciliation.
- [ ] Approve deployment separately.

## Reference-driven continuation checkpoint

[x] Locate all reference images and map 128 acceptance rows. [x] Add owner-scoped real-data insights and dedicated web dashboards. [ ] Complete native and detailed reference acceptance. [ ] Complete every platform round trip. [ ] Complete notification matrix. Release gates remain open.


## Current continuation — 2026-10-17

See [reference continuation report](13_REFERENCE_CONTINUATION_2026-10-17.md) and `evidence/2026-10-17/summary.json` for current implementation and executed results. Earlier counts above are historical. The 128-flow mapping/checklist remains authoritative; no blanket reference or Android acceptance is claimed.
