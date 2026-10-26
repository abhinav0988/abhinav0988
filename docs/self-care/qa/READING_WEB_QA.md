# Reading website QA

Functional **PASS in exercised scope**; visual **PARTIAL**. [Nine-layout comparison](../design/evidence/reading/reference-comparison.html), [source/evidence hashes](../design/evidence/reading/source-final.json).

## Actual browser results

The browser UI created a manual book (300 total pages, initial45), formatted note, daily45/monthly4/yearly20 goals and a persistent timed session. Android read them, paused the timer, uploaded a cover and changed title/author. The website independently read those exact values and matched the uploaded cover file's SHA256. Android resumed/completed the timer and saved15 manual pages/30 minutes; web book details showed60/300 pages,20%. The Android highlight appeared with zero annotation minutes. Persisted timer amount equals elapsedMs/60000, and the resume delta was bounded independently so long paused wall time was not counted.

Web replaced the cover; Android restarted and matched the replacement's cached bytes. Web removed the association; Android restarted to a labelled fallback. A new web upload restored the QA cover. Actual file-key/hash evidence distinguishes image persistence from merely rendering a URL.

[Create](../design/evidence/reading/web-create-results.json), [native edit/cover/timer verification](../design/evidence/reading/web-verify-native-results.json), [manual log/highlight](../design/evidence/reading/web-verify-log-results.json), [replace](../design/evidence/reading/web-replace-results.json), [remove](../design/evidence/reading/web-remove-results.json), [Schedule/Reports](../design/evidence/reading/web-reconcile-results.json), [delete](../design/evidence/reading/web-delete-results.json).

Browser regression: **18 PASS** across Reading, Sleep, Skincare, Gym, Medicine and shared self-care. Final Reading-only rerun: **2 PASS** after final palette refinements. An actual committed response was dropped in transit; retry persisted one book. Stale editor submission retained unsaved author and did not overwrite the remote value. Session create retry, notes exclusion and explicit page endpoints also verified. Initial run exposed missing accessible labels on select fields; corrected and retested. A QA cover locator was refined to select the large image rather than both large/annotation thumbnails.

## Reference comparison

Actual1440px and390px captures include the dashboard, Add Book sheet and details; dark dashboard also captured. Existing shell and expanded tracker controls add vertical space; responsive cards stack, tracker navigation scrolls, and main content has no horizontal overflow. Six KPIs use actual data: Books Read, Reading Time, Daily Goal, Current Streak, Total Pages and Library Books. A library count replaces unsupported Reading Score. Person/lamp/plants hero and purple semantic controls are original code assets; no board crops are used in the application.

Correct covers appear in current reading, queue/library, sessions/history and annotations. Old synthetic books without uploaded covers intentionally retain fallback illustrations. This shared synthetic account contains prior QA books/sessions, so screenshots show those real saved records as well as the new QA book; they were not deleted to beautify the montage.

[1440 dashboard](../design/evidence/reading/web-1440-dashboard.png), [390 dashboard](../design/evidence/reading/web-390-dashboard.png), [book form](../design/evidence/reading/web-1440-book-form.png), [book details](../design/evidence/reading/web-1440-book-details.png), [dark](../design/evidence/reading/web-dark-dashboard.png).

No ISBN search/scan, undocumented reading score, rich-text renderer or fabricated trade-cover catalogue is claimed. Accessibility labels were fixed, but a complete independent accessibility audit and every possible control/network/date permutation remain NOT TESTED.
