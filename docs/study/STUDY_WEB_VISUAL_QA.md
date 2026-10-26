# Study web visual QA — 21 October 2026

Status: **PARTIAL** visual reference parity; functional browser checks **PASS** where recorded.

Evidence: [1440px dashboard](evidence/web-1440.png), [390px responsive dashboard](evidence/web-390.png), [timer](evidence/web-timer.png), [practice review](evidence/web-practice-review.png), [measurements](evidence/visual-measurements.json). Current captures must be read with their result timestamps; earlier failed attempts remain in the evidence directory.

Implemented the desktop four-column composition, lavender hero with standalone vector illustration, six real-data KPIs, colored subject icons, goal progress bars, scheduled task timeline/actions, four chart periods with saved daily-goal comparison, six working quick actions, existing Targets goals, current topic/subtopics, and saved Schedule test/topic deadlines. Direct milestone completion updates the authoritative milestone record. The timer ring reflects actual elapsed/session-goal progress.

The existing app shell/sidebar is preserved. At narrower widths, columns stack; the 390px browser assertion verifies no horizontal overflow. Native HTML progress indicators now have theme-aware rounded tracks on both browser engines. Native `progress` semantics and button focus indicators remain available.

Reference sampling records the supplied board's 1536×1024 dimensions and saturated pixel colors. Measurements cover image dimensions and viewport overflow, not a pixel-difference acceptance threshold. Empty or sparse panels represent saved synthetic data; reference example hours, subjects and scores are not injected into application data.

Remaining visual qualifications: the existing vector hero is equivalent subject matter rather than the identical person artwork; shell width/navigation differ from the board; exact card geometry, typography and illustration similarity have not passed a measured pixel comparison. The responsive website is a stacked dashboard, while Android has dedicated routes. **No pixel-perfect claim.**

Bugs fixed: monochrome subject/action accents; unstyled progress tracks; static half-filled timer ring; read-only current-topic checkboxes; old/completed deadlines appearing upcoming; missing saved Schedule test deadlines; missing non-daily chart goal comparisons. Browser test selector for required Targets labels now accepts the required-field marker.

Final desktop layout places the Current Topic/deadline rail alongside the hero and KPI area, matching the reference hierarchy. [DOM measurements](evidence/web-layout-measurements.json) assert aligned rail/hero top edges, no overlap and no desktop horizontal overflow.
