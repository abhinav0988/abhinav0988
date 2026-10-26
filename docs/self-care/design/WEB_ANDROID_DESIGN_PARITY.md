# Web / Android design parity

## Shared presentation contract

`packages/shared/src/careDesign.ts` defines overview order, Quick Log order, category unit presentation, trailing-week dates, card/progress dimensions, semantic accents and the status partition. `CARE` remains the shared category/goal source. The two panorama PNGs have identical bytes; SVG fallback assets remain available.

Both platforms use the same summary and insights endpoints. Numeric source amounts and goals are not rewritten for the image. Overdue rows are counted under Missed and removed from Pending. Cancelled rows are disclosed and excluded from the progress denominator. Canonical Study comes from existing study sources and its Quick Log reaches the existing daily-log workflow.

| Component | Reference | Web actual (rendered) | Android actual (rendered) | Gap | Priority |
|---|---|---|---|---|---|
| Shell | Navy gradient sidebar + search/header | Existing branded sidebar and header preserved | Native back/header + safe-area scrolling | Intentional platform navigation difference | P2 |
| Hero | Pastel mountain/sunrise, laptop person, pink heart | Standalone generated panorama, pink heart | Same asset contained in dedicated bounds | Scene/crop and native title wrapping differ | P2 |
| KPI | Water/Food/Fitness/Skincare/Medicine/Sleep/Reading/Study | Eight ordered categories with bars | Same order,2-column cards | Native labels wrap with scaled fonts | P2 |
| Units/goals | Mock meal/workout/routine quantities | Existing calorie/minute/step goals retained | Same source units, litre/hour display conversions | Intentional data-contract difference | P2 |
| Quick Log | Eight colorful tiles | Four columns ×two | Two columns ×four; native forms | Platform-specific forms; all8 destinations checked | P2 |
| Plan | Times, colored rail, category pill, state and more control | Rail, badge/meta, complete/detail/edit controls | Rail, badge, native Open/Done/Undo/Edit targets | Explicit Edit replaces ellipsis; native taller rows | P2 |
| Summary | Mint donut and four status rows | Mint ring with reconciled source totals | Same totals/status partition | Missed explicitly means overdue; cancelled disclosed | P1 fixed |
| Streaks | Seven weekday dots + counts | Last7 actual completion dates | Same dates/count calculation | Overview activity days distinguished from scheduled habit streaks | P1 fixed |
| Water | Intake graph and presets | Daily graph + real quick amounts | Labelled last7-day graph + log form | Overview native doesn't duplicate all module presets | P2 |
| Food/Fitness | Meals/workout summary and buttons | Existing record previews and actual log actions | Actual totals/record counts and log actions | Food images absent when no supplied image | P2 |
| Study/Reading | Two time rows/actions | Canonical study + reading values/actions | Same two sources and existing forms | Canonical study hub differs from reference tracker collage | P2 |
| Modules | Dedicated category compositions | Dedicated web dashboard branches | Existing Water/Medicine/Food plus distinct category opening compositions | Some mockup subflows remain unsupported; see module audits | P1 PARTIAL |
| Dark mode | No dark reference supplied | Semantic dark surfaces and action tiles | Native theme surfaces; insight panels corrected | Usability checked independently, not raster parity | P2 |

## Intentional differences

Native uses Ionicons and the system font; web uses Lucide and the existing web font. New care cards share12px/dp radii while app-shell cards retain the established platform theme. Mobile action controls are at least44dp where modified. At larger text scales, Overview timeline actions and weekly dots move onto separate rows. Reference proportions are adapted to the available width; no pixel-equality score compares different layouts. The user's account accent remains respected.

## Acceptance meaning

PASS applies only to a named verified behavior or measured rendering assertion. PARTIAL is used for retained functional implementations with visible or untested reference differences. Route rendering alone is never a visual PASS. Exact end-to-end reference parity is not claimed.
