# Sleep image and icon inventory

Reference board: `evidence/sleep/reference-board.png`, supplied screenshot retained for comparison only. No board crop is used as an application asset.

Hero: `apps/web/src/assets/illustrations/care/sleep.svg`. Original editable, optimized vector illustration with sleeping person, pillow/blanket, bedside lamp, moon/window and plant. Blue/lavender palette. Exact SVG source is exported as `SLEEP_HERO` from `packages/shared/src/sleep.ts` for native `SvgXml`; web uses the standalone SVG. No external image download, brand artwork or patient image.

Icons: web uses the existing Lucide outline family; Android uses the existing Ionicons outline family. Semantic roles are shared for moon/bed/sunrise/alarm/brain/streak, caffeine/screen/exercise/stress/temperature/environment. Native outlines differ in path geometry rather than mixing filled and outline sets. Tips use category-appropriate icons and source-linked factual text.

Charts and rings are code-native SVG/Recharts, rendered from recorded data and a saved goal. A duration ring is goal progress, not a clinical score. There is no generated sleep-stage illustration disguised as measurement data. Empty/unreported stages show unavailable states; no stock graph or staged history is used.

Semantic palette: `SLEEP_DESIGN` in `packages/shared/src/sleep.ts`, consumed by native primitives and web CSS role variables. Reference colors #101744, #635BFF, #6366F1, #2563EB, #A78BFA, #F5F7FF, #FFFFFF, #10B981 and #F59E0B.
