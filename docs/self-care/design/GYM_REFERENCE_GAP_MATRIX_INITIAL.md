# Gym reference gap matrix

Reference: [supplied board](evidence/gym/reference-board.png). Audit performed before this Gym implementation. Existing medicine and other tracker changes are preserved.

1. Web dashboard: existing generic dedicated-dashboard branch; partial visual match, real summaries, generic history/goals. Missing six Gym KPIs, exercise timeline/media, body measurements and frequency goals. Existing generic browser coverage.
2. Web library: user-item list and starter datalist only. Missing searchable categorized media library, muscle illustrations and rich details. Existing item CRUD works.
3. Web workout form: generic care form and per-set editor. Working validated persisted sets and session lifecycle, but missing reference composition and library selection. Existing workflow API tests cover lifecycle and stale versions.
4. Android dashboard: generic PremiumModule; partial real metrics, no dedicated Gym composition. Existing module smoke coverage.
5. Android active workout: generic WorkflowDetail with authoritative server timer, pause/resume, rest and set actions. Preserve lifecycle. Missing dedicated timer ring/next exercise/progress layout.
6. Android library: generic item cards, missing category/search/media composition.
7. Android exercise details: generic detail; equipment and user instructions available, media/muscle presentation missing.
8. Android log set: generic set completion buttons and generic editor; dedicated weight/repetition controls missing.
9. Android history: generic history list, missing type/date filters and richer workout metadata.
10. Android progress: generic recorded-insights section; dedicated measurement history/graphs/date filters missing.
11. Android goals: daily minutes target only; dedicated frequency/weight/measurement targets missing.

## Architecture and data audit

`care_entries` already stores exercises, workout logs, JSON sets, attachments and session state. `care_goals` stores the existing daily minutes target. Existing `/records` operation IDs prevent retry duplication; entry PATCH and session/set actions use version conflicts. `/workout-action` owns timing; `/set-action` owns completion/rest. No replacement timer or migration is needed. My Schedule and Reports already read fitness logs. Auxiliary measurements/goals must remain items so they cannot inflate workout history or timed totals.

`CARE_STARTERS.fitness` already lists the ten reference exercises. These may be presented as read-only catalog definitions; selecting them must not write workout history. No exercise photographs existed in the repository. Existing media is a standalone fitness SVG hero plus private user attachments. The authenticated upload/file contracts support custom exercise images; no public exercise catalog/R2 media prefix is configured. No production R2 access is assumed.

Final implementation, evidence, bugs and outstanding verification are tracked in `GYM_REFERENCE_PARITY.md`, `../qa/GYM_FUNCTIONAL_QA.md` and `../qa/GYM_EXERCISE_ASSET_AUDIT.md`.
