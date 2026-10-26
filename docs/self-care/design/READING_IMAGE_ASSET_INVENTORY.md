# Reading image and asset inventory

## Shared hero

Original scalable SVG: [reading.svg](/home/abhinav/Videos/MyProjects/personalProject3/ProgressStack/apps/web/src/assets/illustrations/care/reading.svg). A person reads beside a warm lamp, plants and pastel window. Native uses the identical SVG string exported as `READING_HERO` in [reading.ts](/home/abhinav/Videos/MyProjects/personalProject3/ProgressStack/packages/shared/src/reading.ts). No crop or raster extraction from the reference board. SVG is resolution independent; illustration details intentionally differ from the supplied artwork.

Semantic palette: navy#101744, primary#635BFF, reading-purple#8B5CF6, amber#F59E0B, blue#EFF6FF, lavender#F5F3FF, white and success#10B981. Web Lucide and native Ionicons remain the existing outline icon families. Book/clock/target/streak/pages/notes/library/category roles are consistent; path geometry differs between platform libraries.

## Book covers

No licensed trade-cover catalogue or ISBN provider is configured. Deep Work/Atomic Habits and other trade covers are not copied from the montage or assigned to unrelated titles. Manual books work without external services. Existing authenticated stored image keys remain supported. User uploads accept PNG/JPG/WebP, max8MB; ownership and image content type are checked server-side for dedicated books.

Web `BookCover` and native `BookCover` display the associated book's actual cover on dashboard/current-reading/queue/library/details/history/sessions/annotations. Historical rows retain their own stored file key and book metadata after book removal. A live linked book takes precedence for current cover display in lists. Replacement gives a new key; removing a cover persists a null association. Removal does not destroy historical image references or delete an underlying shared stored object.

Thumbnail boxes: web44×66, native42×63; large images use contain fitting in200/210px-high frames. No stretching/cropping to a square. Without a cover, an original book-outline/title illustration says “No cover uploaded”; this is a labelled fallback rather than a guessed cover. Load failures also show the fallback.

Web authenticated file responses use private max-age3600 caching. Native downloads with the session bearer token into the existing private file cache, keyed by immutable upload key; replacement uses a different cache path. Existing logout cleanup is retained.

## Actual QA imagery

[EditionA](evidence/reading/qa-cover-a.png) and [EditionB](evidence/reading/qa-cover-b.png) are original synthetic Field Notes cover designs made for the synthetic QA book. They are clearly labelled SYNTHETIC LOCAL QA, not claimed commercial covers. They were rendered from code, uploaded through actual native/web file pickers and compared by SHA256. [Native cached bytes](evidence/reading/android-cover-cache-hashes.json) exactly match EditionB. Web independently matched the native-uploaded EditionA bytes; [results](evidence/reading/web-verify-native-results.json).

The copied [reference board](evidence/reading/reference-board.png) is only a design-comparison artifact, never a UI asset. All final source and screenshot hashes are indexed in [source-final.json](evidence/reading/source-final.json).
