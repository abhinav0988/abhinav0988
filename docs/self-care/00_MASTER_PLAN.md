# Implementation plan

Status: PARTIAL. The earlier generic core does not satisfy full reference parity.

Execution order: audit → shared architecture → overview → water/habits/reminders → medicine → food → fitness → skincare → sleep → reading → existing study integration → health/appointments → reports → platform parity → visual/device QA.

Preserve existing authentication, Hono routes, D1/R2 ownership, web shell and Expo navigation. No deployment, migration application, commit or push without approval. iOS is out of scope.

Required release gates: all inventory rows verified, isolated synthetic-account tests, browser widths 360/390/768/1024/1280/1440/1920, Android emulator flows, documented physical-device limitations. Do not equate passing generic CRUD tests with completed product flows.

## Continuation audit — 2026-10-16

Re-read all thirteen documents and inspected shared schemas, Hono CRUD/workflow routes, SQL triggers, both clients and reminder jobs. Existing uncommitted workflows were retained and tested. This work does not certify the complete premium reference implementation.

Completed increments: database duplicate-dose protection; correction/inventory regression; idempotent client create requests; persistent reading/workout lifecycle controls; selected reminder weekdays; source-linked Schedule and Calendar projections; browser and Android E2E execution. Full per-module acceptance remains open. No deployment, commit or push. New migrations applied only to disposable `/tmp/progressstack-self-care-qa` and isolated test databases.

## Reference-driven continuation checkpoint

Reference groups are located in `progressDesign` (15 PNGs, 13 groups). The 128 acceptance rows now have explicit pending criteria in `acceptance/128-flows.json`. Work remains PARTIAL; located references do not establish accepted flows.


## Current continuation — 2026-10-17

See [reference continuation report](13_REFERENCE_CONTINUATION_2026-10-17.md) and `evidence/2026-10-17/summary.json` for current implementation and executed results. Earlier counts above are historical. The 128-flow mapping/checklist remains authoritative; no blanket reference or Android acceptance is claimed.
