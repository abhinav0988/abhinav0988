# Study Android visual QA — 21 October 2026

Status: **PARTIAL** reference parity. Actual emulator interactions use the installed app, current Metro bundle and disposable local D1, with synthetic records. Emulator is API 35, 1080×2400. iOS is excluded.

All eight dedicated routes are present: Study tab, Add Study Task, Topic List, Topic Details, Timer, Notes, Practice, Progress & Goals. Their results are distinct from screenshot availability.

Evidence links: [dashboard](evidence/android-01-dashboard.png), [task](evidence/android-02-task.png), [topics](evidence/android-03-topics.png), [topic](evidence/android-04-topic.png), [notes](evidence/android-06-notes.png), [progress](evidence/android-08-progress.png). [Timer](evidence/android-05-timer.png), [practice review](evidence/android-07-practice.png), [practice result](evidence/android-07-practice-result.png) and [runtime results](evidence/android-runtime-results.json) now include successful actual controls and process restart; older `*-blocked.png` files describe the earlier unmigrated runtime and are retained as historical evidence.

Matched elements include themed surfaces, rounded cards, shared colored subject icons, progress ring, canonical task rows, topic progress/counts, category filters, focus/break choices, answer selection and results, goal charts, and shared navigation. The native month-goal denominator now uses elapsed calendar days. Touch targets and scrolling retain Android accessibility/safe-area conventions.

Intentional adaptations: the real application bottom navigation is preserved; long topic names wrap or truncate in headings; forms scroll rather than shrinking native controls to the reference board's miniature screens; the dedicated Notes editor uses supported Markdown formatting and links to existing Notes history instead of presenting an unsupported rich toolbar. The saved user theme/accent takes precedence over forcing a static screenshot theme.

Visual qualifications: existing vector artwork differs from the reference person illustration; exact density/card geometry and reference typography have not passed a measured pixel-difference threshold. Some early screenshots show dark system appearance and Metro warning overlays. They are not proof of matching the light reference. Image dimensions and palette sampling are recorded in [measurements](evidence/visual-measurements.json).

QA harness issues: a partly visible Save control and a Metro warning toast obstructed native taps. The driver now requires the full control to be visible and dismisses the development overlay before interaction. Successful native edit/task reruns are in [canonical results](evidence/android-canonical-results.json). Product changes are not inferred from failed harness taps.

Final runtime captures are in light mode, with development overlays dismissed. All eight screenshots were refreshed after the successful timer/practice flow. The existing saved blue accent is retained; the reference uses a stronger violet.

Additional actual UI results: [Notes/Targets edits](evidence/android-edit-results.json) verify reading a structured web-style Note as Markdown, saving canonical formatted content, deleting that exact Note through existing Notes, changing an existing Study target and deleting the exact synthetic target. [Goal edit capture](evidence/android-goal-edit.png).
