> Latest verification (2026-10-19 UTC): [Final Gym acceptance report](../qa/GYM_FINAL_ACCEPTANCE.md) and [fresh 11-layout comparison](evidence/gym/acceptance-2026-10-19/reference-comparison.html). Final regressions: API 247, Android 288, browser 12 PASS. Functional PASS in tested local scope; visual PARTIAL. Earlier results below are historical evidence.

# Gym image asset inventory

Status: **PASS for original image identity and supported custom-media lifecycle; verified coaching/secondary metadata remains unavailable where noted.** The active supplied reference is `Gym & Fitness Dashboard UI Wireframe(3).png`; its board is available.

## Storage and provenance

Ten distinct exercise images and one hero are original generated assets, individually reviewed against their named exercise/equipment. No reference collage pixels or unlicensed third-party photos were used. Generated people are illustrative. The generation prompts, descriptions and source paths are in [asset audit](../qa/GYM_EXERCISE_ASSET_AUDIT.md) and [manifest](evidence/gym/asset-manifest.json). Optimized copies are repository-owned WebP files shared across web and Android. There is no remote stock-photo dependency or new public R2 catalog.

Web uses fingerprinted bundled URLs and lazy image loading. Android uses bundled static assets. Private custom images persist the real owned R2 key and retrieve through the existing authenticated file contract; Android downloads a local cached copy because its image loader does not attach API bearer credentials. Replacement uses a distinct object key, avoiding stale-cache ambiguity. Removal clears the association, not other records' files. Existing orphan-file cleanup behavior is unchanged.

## Exercise records

### Bench Press

- Stable ID: `bench-press`. Existing starter title retained; category: Strength.
- Primary: Chest. Secondary muscle groups: **not verified/not supplied**; no invented dataset or clinical mapping.
- Equipment: Barbell.
- Thumbnail: `packages/shared/assets/gym/bench-press.webp`.
- Detail: the same 720 × 480 original, displayed larger without a second download.
- Size: 43,646 bytes. SHA-256: `ca72128dc37e370080bdd43bd79d7d9ff47c066533d1f2b5ee296100b703e898`.
- Fallback: Chest anatomical vector, not another exercise photo.
- License/provenance: original generated media; no third-party attribution required. The source generation path is recorded in the manifest.
- Web result: PASS, decoded at desktop and narrow widths. Android result: PASS, bundled list/detail/set rendering verified across the eight screen captures. Backend result: PASS, read-only catalog exposes the stable ID without inserting history.

### Incline Dumbbell Press

- Stable ID: `incline-dumbbell-press`. Existing starter title retained; category: Strength.
- Primary: Chest. Secondary muscle groups: **not verified/not supplied**; no invented dataset or clinical mapping.
- Equipment: Dumbbell.
- Thumbnail: `packages/shared/assets/gym/incline-dumbbell-press.webp`.
- Detail: the same 720 × 480 original, displayed larger without a second download.
- Size: 34,864 bytes. SHA-256: `12b3ae023a4b2ae19d512533b33fb4ad23464bdad09e6391538d9677d94ee456`.
- Fallback: Chest anatomical vector, not another exercise photo.
- License/provenance: original generated media; no third-party attribution required. The source generation path is recorded in the manifest.
- Web result: PASS, decoded at desktop and narrow widths. Android result: PASS, bundled list/detail/set rendering verified across the eight screen captures. Backend result: PASS, read-only catalog exposes the stable ID without inserting history.

### Shoulder Press

- Stable ID: `shoulder-press`. Existing starter title retained; category: Strength.
- Primary: Shoulders. Secondary muscle groups: **not verified/not supplied**; no invented dataset or clinical mapping.
- Equipment: Dumbbell.
- Thumbnail: `packages/shared/assets/gym/shoulder-press.webp`.
- Detail: the same 720 × 480 original, displayed larger without a second download.
- Size: 28,022 bytes. SHA-256: `5ecd79cf428f905b662b18ed746ea041b10fe50cbab4ccbbddf9ff52a78d5182`.
- Fallback: Shoulders anatomical vector, not another exercise photo.
- License/provenance: original generated media; no third-party attribution required. The source generation path is recorded in the manifest.
- Web result: PASS, decoded at desktop and narrow widths. Android result: PASS, bundled list/detail/set rendering verified across the eight screen captures. Backend result: PASS, read-only catalog exposes the stable ID without inserting history.

### Lat Pulldown

- Stable ID: `lat-pulldown`. Existing starter title retained; category: Strength.
- Primary: Back. Secondary muscle groups: **not verified/not supplied**; no invented dataset or clinical mapping.
- Equipment: Cable.
- Thumbnail: `packages/shared/assets/gym/lat-pulldown.webp`.
- Detail: the same 720 × 480 original, displayed larger without a second download.
- Size: 36,018 bytes. SHA-256: `93ae2bf15bfd5c29e398f565848d81677dc90be0157a2baa369fb229476cf426`.
- Fallback: Back anatomical vector, not another exercise photo.
- License/provenance: original generated media; no third-party attribution required. The source generation path is recorded in the manifest.
- Web result: PASS, decoded at desktop and narrow widths. Android result: PASS, bundled list/detail/set rendering verified across the eight screen captures. Backend result: PASS, read-only catalog exposes the stable ID without inserting history.

### Seated Row

- Stable ID: `seated-row`. Existing starter title retained; category: Strength.
- Primary: Back. Secondary muscle groups: **not verified/not supplied**; no invented dataset or clinical mapping.
- Equipment: Cable.
- Thumbnail: `packages/shared/assets/gym/seated-row.webp`.
- Detail: the same 720 × 480 original, displayed larger without a second download.
- Size: 44,584 bytes. SHA-256: `1e6446440522d011cc77fd64ab0c45b86f613bdb06680b700b702bd2dc6a525f`.
- Fallback: Back anatomical vector, not another exercise photo.
- License/provenance: original generated media; no third-party attribution required. The source generation path is recorded in the manifest.
- Web result: PASS, decoded at desktop and narrow widths. Android result: PASS, bundled list/detail/set rendering verified across the eight screen captures. Backend result: PASS, read-only catalog exposes the stable ID without inserting history.

### Bicep Curl

- Stable ID: `bicep-curl`. Existing starter title retained; category: Strength.
- Primary: Arms. Secondary muscle groups: **not verified/not supplied**; no invented dataset or clinical mapping.
- Equipment: Dumbbell.
- Thumbnail: `packages/shared/assets/gym/bicep-curl.webp`.
- Detail: the same 720 × 480 original, displayed larger without a second download.
- Size: 32,658 bytes. SHA-256: `34a489ac29dbfd3fe6720cf2c250ccd346974a9d736471128417c52df534c811`.
- Fallback: Arms anatomical vector, not another exercise photo.
- License/provenance: original generated media; no third-party attribution required. The source generation path is recorded in the manifest.
- Web result: PASS, decoded at desktop and narrow widths. Android result: PASS, bundled list/detail/set rendering verified across the eight screen captures. Backend result: PASS, read-only catalog exposes the stable ID without inserting history.

### Tricep Pushdown

- Stable ID: `triceps-pushdown`. Existing starter title retained; category: Strength.
- Primary: Arms. Secondary muscle groups: **not verified/not supplied**; no invented dataset or clinical mapping.
- Equipment: Cable.
- Thumbnail: `packages/shared/assets/gym/triceps-pushdown.webp`.
- Detail: the same 720 × 480 original, displayed larger without a second download.
- Size: 28,702 bytes. SHA-256: `659a5b5a5735af904e17326bae1d3e11190b12c26a43bf5103d8b0e49938a721`.
- Fallback: Arms anatomical vector, not another exercise photo.
- License/provenance: original generated media; no third-party attribution required. The source generation path is recorded in the manifest.
- Web result: PASS, decoded at desktop and narrow widths. Android result: PASS, bundled list/detail/set rendering verified across the eight screen captures. Backend result: PASS, read-only catalog exposes the stable ID without inserting history.

### Squat

- Stable ID: `squat`. Existing starter title retained; category: Strength.
- Primary: Legs. Secondary muscle groups: **not verified/not supplied**; no invented dataset or clinical mapping.
- Equipment: Barbell.
- Thumbnail: `packages/shared/assets/gym/squat.webp`.
- Detail: the same 720 × 480 original, displayed larger without a second download.
- Size: 33,646 bytes. SHA-256: `8ef35f225872eb1f478f449ff19d6a05d85a5d207b2e26ccbd9eaae0802e68f1`.
- Fallback: Legs anatomical vector, not another exercise photo.
- License/provenance: original generated media; no third-party attribution required. The source generation path is recorded in the manifest.
- Web result: PASS, decoded at desktop and narrow widths. Android result: PASS, bundled list/detail/set rendering verified across the eight screen captures. Backend result: PASS, read-only catalog exposes the stable ID without inserting history.

### Leg Press

- Stable ID: `leg-press`. Existing starter title retained; category: Strength.
- Primary: Legs. Secondary muscle groups: **not verified/not supplied**; no invented dataset or clinical mapping.
- Equipment: Machine.
- Thumbnail: `packages/shared/assets/gym/leg-press.webp`.
- Detail: the same 720 × 480 original, displayed larger without a second download.
- Size: 46,308 bytes. SHA-256: `e66a53ff2a0955489e079f4b1c7a234d90d9c55c30e0c524db27f72c8b7a09d6`.
- Fallback: Legs anatomical vector, not another exercise photo.
- License/provenance: original generated media; no third-party attribution required. The source generation path is recorded in the manifest.
- Web result: PASS, decoded at desktop and narrow widths. Android result: PASS, bundled list/detail/set rendering verified across the eight screen captures. Backend result: PASS, read-only catalog exposes the stable ID without inserting history.

### Plank

- Stable ID: `plank`. Existing starter title retained; category: Core.
- Primary: Core. Secondary muscle groups: **not verified/not supplied**; no invented dataset or clinical mapping.
- Equipment: Bodyweight.
- Thumbnail: `packages/shared/assets/gym/plank.webp`.
- Detail: the same 720 × 480 original, displayed larger without a second download.
- Size: 20,930 bytes. SHA-256: `3bef37a3df19e01f966d7f769a9be4c1ea14b2a3232286a80584057b5dc8a0e1`.
- Fallback: Core anatomical vector, not another exercise photo.
- License/provenance: original generated media; no third-party attribution required. The source generation path is recorded in the manifest.
- Web result: PASS, decoded at desktop and narrow widths. Android result: PASS, bundled list/detail/set rendering verified across the eight screen captures. Backend result: PASS, read-only catalog exposes the stable ID without inserting history.

## Anatomical vector family

Original project-authored vector outlines use a 64 × 96 viewBox with internal muscle contours. Runtime source: `packages/shared/src/fitness.ts`; exported standalone assets below match the same geometry. Back uses posterior contours, rather than recoloring the front Chest symbol.

- `chest`: `packages/shared/assets/gym/anatomy/chest.svg`; paired pectorals, anterior view; original vector, no third-party license. Web SVG and native react-native-svg: PASS.

- `back`: `packages/shared/assets/gym/anatomy/back.svg`; trapezius/lats/lumbar region, posterior view; original vector, no third-party license. Web SVG and native react-native-svg: PASS.

- `shoulders`: `packages/shared/assets/gym/anatomy/shoulders.svg`; deltoid caps; original vector, no third-party license. Web SVG and native react-native-svg: PASS.

- `arms`: `packages/shared/assets/gym/anatomy/arms.svg`; biceps and forearms; original vector, no third-party license. Web SVG and native react-native-svg: PASS.

- `legs`: `packages/shared/assets/gym/anatomy/legs.svg`; quadriceps and calves; original vector, no third-party license. Web SVG and native react-native-svg: PASS.

- `core`: `packages/shared/assets/gym/anatomy/core.svg`; segmented abdominals and obliques; original vector, no third-party license. Web SVG and native react-native-svg: PASS.

## Custom photos and errors

Accepted types: JPEG, PNG, WebP; maximum 10 MiB. Both clients reject unsupported formats/sizes; the server verifies ownership and stored image MIME on saving a new-style custom Exercise. Failed uploads do not replace the previous association. Missing/failed image loads render the primary muscle illustration. No object URL is guessed after upload.

Actual evidence: [browser lifecycle results](evidence/gym/web-final-image-results.json), [native lifecycle results](evidence/gym/android-final-image-results.json), [original native upload](evidence/gym/android-photo-results.json). Native replacement and removal, original/replaced image after force-stop, browser same-file retry after a failed upload, refresh persistence and simulated 404 fallback were exercised. Native runtime forced-404/offline upload is NOT TESTED; component/API error coverage is recorded separately.
