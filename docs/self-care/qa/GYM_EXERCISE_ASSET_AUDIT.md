# Gym exercise asset audit

The existing `CARE_STARTERS.fitness` list supplies ten read-only starter definitions. Opening or searching this catalog writes no workout history. Custom exercises are persisted separately through the existing authenticated care-entry and upload contracts.

## Original media

All eleven raster assets were created with the built-in image-generation tool for this project. No photographs were extracted from the reference collage and no third-party photographs were downloaded. People depicted are generated subjects. Source generations remain in the local Codex generated-images folder; optimized, project-owned WebP exports are in `packages/shared/assets/gym/`.

Every catalog identifier has one original exercise image, used as thumbnail and detail image. The exercise/motion and equipment were visually reviewed individually:

- `bench-press`: supine flat-bench barbell press; Chest / Barbell.
- `incline-dumbbell-press`: supported incline bench, two dumbbells; Chest / Dumbbell.
- `shoulder-press`: seated upright dumbbell press; Shoulders / Dumbbell.
- `lat-pulldown`: seated high cable bar toward upper chest; Back / Cable.
- `seated-row`: supported feet, low cable handle toward torso; Back / Cable.
- `bicep-curl`: standing dumbbell curl; Arms / Dumbbell.
- `triceps-pushdown`: standing high cable rope pushdown; Arms / Cable. The existing starter title uses “Tricep Pushdown”; both spellings resolve to the same media identifier.
- `squat`: barbell back squat inside rack; Legs / Barbell.
- `leg-press`: reclined leg-press machine; Legs / Machine.
- `plank`: forearms/toes, side view; Core / Bodyweight.

Exercise exports are 720 × 480 (3:2). The original lavender illustrated hero is 1200 × 400 (3:1). Combined optimized size: **385,140 bytes**, with one shared copy of each asset referenced by both web and Android. Web uses lazy images and fingerprinted build URLs; Android uses bundled image sources. Custom native photos use the existing authenticated disk cache. No public R2 exercise catalog is configured; private attachments use the existing owned-file contract.

Unknown exercises and failed images render the relevant shared muscle/category illustration, never a different exercise photograph. Custom uploaded photos take priority. JPG, PNG and WebP are accepted; PDF and oversized uploads are rejected in the photo flow. Generic legacy care attachments retain their existing contracts.

## Muscle illustrations and icons

Shared outline geometry and coral highlighted regions provide Chest, Back, Shoulders, Arms, Legs and Core illustrations; the same geometry is rendered as web SVG and native `react-native-svg`. Cardio and Flexibility use the same illustration family. These are category symbols, not clinical anatomy diagrams. Web action icons use Lucide; Android uses the existing outlined icon infrastructure and shared vector muscle artwork.

## Generation prompts

Hero prompt: “Use case: illustration-story. Asset type: premium Gym & Fitness application hero banner, original illustration, wide 3:1 panorama. Soft lavender dawn gym with broad windows, distant pale violet mountains, leafy plants and a man in navy/purple athletic clothing lifting a single dumbbell on the far right. Premium crisp editorial digital illustration with subtle dimensional shading, muted blue and lavender, tiny coral accent. Left half fades to almost white lavender mist with plenty of negative space for separately rendered application heading. No text, logos, typography, charts or UI. Do not reproduce a screenshot or collage. Professional calm visual identity.”

Each exercise was generated separately using this common prompt, with its exercise-specific motion description listed above: “Use case: photorealistic-natural. Original exercise library photograph for ProgressStack, horizontal 3:2 frame. [Exercise and motion]. Professional unbranded dark navy gym with soft daylight, realistic adult athlete in plain navy sportswear, no logos. Entire relevant equipment and body visible, clean composition, natural anatomy. Match a consistent premium editorial fitness photography series. No text, no UI, no collage, no watermark. This is an illustrative exercise thumbnail, not a medical or coaching diagram.”

No new coaching instructions were fabricated. The built-in catalog lists equipment and primary category; instruction content is shown only when supplied in a saved custom exercise. The UI explicitly identifies the absence of verified instructions.

## Verification

Actual browser checks loaded all ten exercise images at desktop and phone widths. Native emulator captures show the shared bundled photos in library rows, details and set/workout screens. Asset/error and custom-photo results are recorded alongside the functional QA report. This audit establishes descriptive image correspondence, not certification of exercise technique.
