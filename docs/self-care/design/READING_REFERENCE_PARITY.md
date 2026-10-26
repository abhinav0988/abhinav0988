# Reading reference parity

One dedicated web dashboard and eight dedicated Android reference layouts are implemented, with auxiliary native Library and persistent Session screens. [Final acceptance](../qa/READING_FINAL_ACCEPTANCE.md), [comparison](evidence/reading/reference-comparison.html), [assets](READING_IMAGE_ASSET_INVENTORY.md), [initial gaps](READING_REFERENCE_GAP_MATRIX.md).

## Nine layouts

1. Web Dashboard: functional PASS in exercised scope; visual PARTIAL. Shared original hero, six actual KPIs, cover-aware reading plan/timers, pages/time/books bars, time target, descriptive insights, quick actions, current book/queue/categories. Library Books replaces the unsupported Reading Score. Existing shell/tracker controls and sheets add vertical space compared with the compact montage.
2. Native Dashboard: functional PASS; visual PARTIAL. Today/Week/Month statistics, year-book-goal ring, time/pages/streak, cover-aware plan, shared hero, library and quick actions. Explicit year-goal label remains while selected-period time/pages change. Existing touch spacing and in-content navigation differ from the reference bottom bar.
3. Add Book: functional PASS; visual PARTIAL. Manual title/author/category/start/target/pages/status, notes and cover preview/upload/replacement/removal. ISBN/online search is honestly unavailable without a configured provider; no decorative working-looking search/scan controls.
4. Book Details: functional PASS; visual PARTIAL. Large actual cover, status/progress, dates/category/daily goal, page editing, manual log, persistent timer and annotation tabs. Larger buttons and scrolling replace the denser montage composition.
5. Log Reading: functional PASS; visual PARTIAL. Selected book/cover, date/start/end, actual minutes/pages, starting-page range, notes and versioned save. Timer completion uses server-owned time and is not overwritten by manual input.
6. History: functional PASS; visual PARTIAL. Day/Week/30-day/365-day filters, through date, actual cover/date/pages/duration and session detail. Ranges are rolling rather than a calendar-month browser; longer rows preserve readability.
7. Insights: functional PASS; visual PARTIAL. Actual recorded-time bars, completed books/pages/averages, category counts, current/longest streak and period controls. No invented score or achievement series. Categories describe saved library composition; most-read category uses completed-session activity.
8. Goals: functional PASS for supported settings; visual PARTIAL. Actual daily minutes, monthly/yearly book goals, completion counts and reading reminders with saved timezone. No fake weekly-report/goal-notification subscriptions. Existing native fields replace compact +/- steppers.
9. Notes & Highlights: functional PASS; visual PARTIAL. All/Note/Highlight/Bookmark filtering, search, correct cover/title/date/page, preserved plaintext line breaks and real edit/delete forms. Rich-text formatting is not claimed by the plaintext model.

## Real data definitions

Books are reading library items excluding Goals. New annotation rows use an explicit Annotation role and zero minutes; shared summaries/Reports exclude them from sessions. Legacy reading logs remain sessions so existing data is not silently reclassified.

New sessions store a starting page and server-derived ending page = start+pages. Book progress is the maximum of its saved current page (plus legacy sessions without ranges) and completed range endpoints, bounded by total pages. Overlapping ranges do not advance the book twice; session activity totals still include legitimate rereading in distinct sessions. Operation-ID retries deduplicate identical submissions. Completed books are explicitly marked completed or have reached total pages. Explicit finished date takes precedence; otherwise the last completed session date is used. Reports derives completion from the same ranges and reverses inferred completion after a session is deleted.

Daily minutes/pages are sums of completed sessions. Average pages is per recorded day, not missing dates treated as zero. Most active date sorts recorded pages, then minutes. Most-read category uses completed pages/minutes and saved book metadata. Library categories count saved books. Streaks use consecutive completed reading dates with positive minutes or pages; current streak ends today, or yesterday before today's reading. No reading score is calculated.

Manual duration must be positive, fit within supplied local start/end times and be at most24h; midnight crossing and an account timezone are supported. Persistent timer actions remain the existing server-owned start/pause/resume/complete/cancel API with optimistic versions. Display ticks do not write elapsed seconds. Timers survive navigation/process restart; paused wall time is excluded. Pending sessions must be completed or cancelled before book deletion. Completed history and annotation snapshots remain readable after deletion.

## Visual qualifications

Original SVG differs in fine artwork detail; synthetic QA covers differ from commercial reference examples. Existing web shell, full-sized native fonts/controls, scroll forms, native selection sheets, safe areas and in-content navigation are retained. Web charts use bars with native equivalent bars; platform font/icon paths differ. Extra explicit data labels replace ungrounded scores/percent improvements. These differences are disclosed choices, not an assertion that the user has already accepted them. Visual acceptance remains PARTIAL.

Deletion retains record IDs/snapshots and clears parentId through the existing D1 ON DELETE SET NULL rule. The browser QA assertion was corrected to verify known IDs after deletion.
