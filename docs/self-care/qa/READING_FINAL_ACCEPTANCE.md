# Reading final acceptance — 20 October2026

**Backend PASS · Website PASS · Android PASS in exercised local scope. Visual reference parity PARTIAL.**

One dedicated Reading web dashboard and eight dedicated Android reference screens are implemented. Additional native Library and persistent Session routes support the reference interactions. Existing Hono/D1/R2, server-owned timers, ownership, version conflicts and operation-ID retries are preserved. No Study Plan duplication, external metadata fabrication or reading score is introduced.

[Reference comparison](../design/evidence/reading/reference-comparison.html) · [Design explanation](../design/READING_REFERENCE_PARITY.md) · [Assets and caching](../design/READING_IMAGE_ASSET_INVENTORY.md) · [Source/evidence hashes](../design/evidence/reading/source-final.json)

## Fourteen requested cross-platform scenarios

1. **PASS:** Web UI added a manual300-page book with initial45 pages; Android read its exact title and values.
2. **PASS:** Android document picker uploaded original synthetic Field Notes cover; web matched the stored bytes by SHA256.
3. **PASS:** Android changed title and author; web read the exact Android suffix and QA Android Author.
4. **PASS:** Web started a persistent session; Android paused it through actual native controls.
5. **PASS:** Saved paused state survived process restart. Native resume/pause added3856ms of active time, excluding the much longer paused interval. Completion stored100660ms as amount100660/60000 minutes.
6. **PASS:** Android logged15 pages/30 minutes with45→60 page range; website showed60/300 pages,20%.
7. **PASS:** Web-created two-line note appeared on Android with text formatting retained as plaintext line breaks.
8. **PASS:** Android created a Highlight; web read the exact text, type and zero annotation minutes.
9. **PASS:** Web daily45/monthly4/yearly20 goals appeared on Android. Stable first-save operation identity is additionally covered by native tests.
10. **PASS:** Web replacement persisted after native restart; native cached PNG SHA256 matched the replacement fixture. Removal persisted to native fallback, then re-upload restored the QA cover.
11. **PASS:** Web deleted the book after its timer completed. Native Library removed it while linked completed session/annotation snapshots remained readable. API tests reject deletion with pending/active sessions.
12. **PASS:** Android process restarts preserved login, book edits, covers and paused/completed session state without creating another timer.
13. **PASS:** Three rapid native Save taps created exactly one disposable book. Browser committed-response loss and retry created exactly one record. Actual native/web stale edits retained input and protected remote changes.
14. **PASS:** Independent completed-minute sum matches shared summary, annotations excluded; My Schedule resolves the actual completed reading log and Reports renders shared data. API regression checks inferred book completion and reversal after session removal.

[Web create](../design/evidence/reading/web-create-results.json), [native pause/read](../design/evidence/reading/android-pause-results.json), [native cover/edit](../design/evidence/reading/android-cover-edit-results.json), [web verification](../design/evidence/reading/web-verify-native-results.json), [native resume](../design/evidence/reading/android-resume-results.json), [native pages/highlight](../design/evidence/reading/android-log-note-results.json), [web exact records](../design/evidence/reading/cross-platform-records.json), [cover cache hashes](../design/evidence/reading/android-cover-cache-hashes.json), [rapid saves/errors/reminder](../design/evidence/reading/android-errors-repeat-results.json), [Schedule/Reports](../design/evidence/reading/web-reconcile-results.json), [web delete](../design/evidence/reading/web-delete-results.json), [native linked-history reconciliation](../design/evidence/reading/android-deleted-results.json), [cleanup](../design/evidence/reading/web-cleanup-results.json).

## Nine layouts — separate functional and visual status

For each supported layout below, backend and cross-platform status are **PASS within the fourteen workflows and listed automated tests**. This is not a claim that every possible control/date/network permutation was exercised.

1. **Web Dashboard:** functional PASS; visual PARTIAL; backend PASS; cross-platform PASS. Six real-data KPIs, original hero, cover-aware plan/timer actions, bars/time goal, insights, quick actions, current book/queue/library/categories. Existing shell and tracker controls add vertical space; Library Books replaces unsupported Reading Score. [1440](../design/evidence/reading/web-1440-dashboard.png), [390](../design/evidence/reading/web-390-dashboard.png), [dark](../design/evidence/reading/web-dark-dashboard.png).
2. **Android Dashboard:** functional PASS; visual PARTIAL; backend PASS; cross-platform PASS. Period stats, year-goal ring, shared hero, actual plan and navigation; existing native typography/cards are larger. [Light](../design/evidence/reading/android-light-01.png), [lower](../design/evidence/reading/android-light-01-bottom.png), [dark](../design/evidence/reading/android-dark-01.png).
3. **Android Add Book:** functional PASS for manual entry; visual PARTIAL; backend PASS; cross-platform PASS. Explicit book fields and cover preview/upload/replacement/removal. Search/scan requires an unconfigured provider and is unavailable. [Light](../design/evidence/reading/android-light-02.png), [lower](../design/evidence/reading/android-light-02-bottom.png), [dark](../design/evidence/reading/android-dark-02.png).
4. **Android Book Details:** functional PASS; visual PARTIAL; backend PASS; cross-platform PASS. Actual cover/progress/category/dates/goal, edit/log/timer/annotation actions and type tabs. Taller composition scrolls. [Light](../design/evidence/reading/android-light-03.png), [lower](../design/evidence/reading/android-light-03-bottom.png), [dark](../design/evidence/reading/android-dark-03.png).
5. **Android Log Reading:** functional PASS; visual PARTIAL; backend PASS; cross-platform PASS. Real book/date/time/minutes/pages/range/notes; timer duration cannot be overwritten by manual input. [Light](../design/evidence/reading/android-light-04.png), [lower](../design/evidence/reading/android-light-04-bottom.png), [dark](../design/evidence/reading/android-dark-04.png).
6. **Android History:** functional PASS; visual PARTIAL; backend PASS; cross-platform PASS. Actual cover/date/pages/duration and session navigation, rolling Day/Week/30/365 ranges and through date. [Light](../design/evidence/reading/android-light-05.png), [dark](../design/evidence/reading/android-dark-05.png).
7. **Android Insights:** functional PASS; visual PARTIAL; backend PASS; cross-platform PASS. Actual time bars, totals, recorded-day averages, categories and defined streaks. No achievement score or fabricated weekly series. [Light](../design/evidence/reading/android-light-06.png), [dark](../design/evidence/reading/android-dark-06.png).
8. **Android Goals:** functional PASS for supported settings; visual PARTIAL; backend PASS; cross-platform PASS. Daily minutes, monthly/yearly books, actual completion counts and reminder time/enabled/timezone. Fields replace compact steppers; unsupported weekly-report subscriptions are omitted. [Light](../design/evidence/reading/android-light-07.png), [lower](../design/evidence/reading/android-light-07-bottom.png), [dark](../design/evidence/reading/android-dark-07.png).
9. **Android Notes & Highlights:** functional PASS in exercised annotation scope; visual PARTIAL; backend PASS; cross-platform PASS. Actual covers/title/date/page/text, type/search and edit/delete forms. Bookmark persistence is API-tested; actual native creation in this run focused on Highlight, with type filtering component-tested. [Light](../design/evidence/reading/android-light-08.png), [dark](../design/evidence/reading/android-dark-08.png).

## Validation

- Full API/schema/Workers/D1/R2 regressions: **268 tests,23 files PASS**; final focused Reading rerun **7 PASS** after finished-date precedence fix.
- Full native regression: **354 tests,21 suites PASS**; final focused Reading rerun **8 PASS** after fallback typography polish.
- Full selected browser regression: **18 PASS** across Reading/Sleep/Skincare/Gym/Medicine/shared self-care; final Reading rerun **2 PASS**.
- Workspace typecheck, repository lint, Expo lint and web production build: **PASS**.
- Actual browser/emulator cross-platform workflows, media hashes, native restarts, stale conflicts, repeated saves and Schedule/Reports: **PASS**, links above.

## Reproduced defects fixed

Missing dedicated screens, cover preview/cache handling and original hero; missing select accessible labels; annotations/goals inflating session/book counts; range-based progress and Reports completion mismatch; missing finished-date precedence; duplicate-prone initial book-goal settings saves; missing pending-session book-delete protection; cramped native fallback text. Existing timer actions remain server-owned. Historical harness failures involved a hidden picker entry, development reload and an ambiguous thumbnail locator; corrected and rerun. Those screenshots/results are retained as historical evidence, not counted as functional PASS.

## Open differences, limits and release gates

No open reproduced functional blocker in the supported tested scope. **Visual acceptance remains PARTIAL:** original art and synthetic QA covers differ from the commercial reference, existing navigation replaces fixed reference bottom navigation, native controls/forms are taller, History uses rolling ranges, and missing metadata/scoring providers are labelled unavailable. These are disclosed choices; the user has not explicitly approved them. The visual review gate remains open for accepting or refining these differences.

No licensed commercial-cover catalogue, ISBN lookup, reading score, rich-text model or fake reminder subscription is claimed. Reading-specific timed OS notification delivery, exhaustive native controls/accessibility, OEM/physical-device/release-build behavior and every concurrency interleaving remain NOT TESTED. Reminders were verified for native persistence and account timezone. No exact delivery guarantee.

Only exact synthetic local QA rows are cleaned; prior preferences, original book-goal record and reminder settings restored. If no daily-goal row existed, the30-minute default is retained as an equivalent QA setting. Existing older QA books remain; no data was removed to beautify screenshots. Underlying stored cover objects remain available to historical snapshots rather than being forcibly destroyed.

No deployment, commit, push, persistent migration or production change. [Backend QA](READING_BACKEND_QA.md), [web QA](READING_WEB_QA.md), [Android QA](READING_ANDROID_QA.md).

Book deletion follows the existing D1 `ON DELETE SET NULL` constraint: the book association clears while stable session/annotation IDs, snapshots and stored files remain readable. The initial browser follow-up incorrectly filtered by the former parent ID; final verification fetches all four known IDs directly. This was a corrected QA assertion, not lost history. [Retained records](../design/evidence/reading/deleted-book-retained-records.json).
