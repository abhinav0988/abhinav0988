# Skincare premium reference parity

**Functional: PASS in the exercised local web/API + Android API-35 emulator scope. Visual: PARTIAL.** Dedicated implementations now exist for all three web and eight Android layouts. This is not a pixel-perfect or production release certification.

Primary reference: [supplied board](evidence/skincare/reference-board.png). [Eleven-layout comparison](evidence/skincare/reference-comparison.html), [rendered comparison](evidence/skincare/reference-versus-actual.png), [functional QA](../qa/SKINCARE_FUNCTIONAL_QA.md), [web review](../qa/SKINCARE_WEB_VISUAL_QA.md), [Android review](../qa/SKINCARE_ANDROID_VISUAL_QA.md), [image inventory](SKINCARE_IMAGE_ASSET_INVENTORY.md), [source/evidence manifest](evidence/skincare/source-final.json).

## Implemented layout status

Each layout has functional PASS for the exercised supported behavior. Separate visual statuses:

1. Web Dashboard — **PARTIAL**: six persisted-data KPIs, original skincare hero, routine timeline, filters, observation chart, concern ratings, six working quick actions and actual uploaded gallery. The reference's medical score/concern percentages are deliberately replaced by explicit personal ratings.
2. Web Add/Edit Product — **PASS**: full category/brand/optional price/skin type/purposes/frequency/notes/status form, validated image upload, preview, replacement/removal and save/cancel/delete.
3. Web Product Details — **PARTIAL**: product image, metadata, status, Overview/Usage Log/Reminders/Notes, real usage/streak and edit/log actions. Frequency replaces an unsupported adherence percentage.
4. Android Dashboard — **PARTIAL**: period tabs, routine ring, real streak/mood/self-rating, photo rows and quick navigation; no inferred medical skin score.
5. Android Routine — **PASS**: Morning/Night, date selection, ordered product rows, completion/Undo and add/edit/remove steps. Scheduled time is the saved routine time, not invented per-step offsets.
6. Android Add/Edit Product — **PASS**: complete dedicated form, purpose choices, picker uploads, preview/replacement/removal and validation.
7. Android Product Details — **PARTIAL**: large owned image, metadata, actual usage/streak, Overview/Usage Log/Notes and actions; no inferred adherence.
8. Android Log Usage — **PASS**: selected product, native date/time controls, Morning/Night, notes and idempotent save.
9. Android Skin Progress — **PARTIAL**: 7/30/90-day chart, historical observations and 0–5 concern ratings; no clinical scoring or fabricated percentages.
10. Android Progress Photos — **PASS**: actual private uploads, stored-angle filters, newest-first dates, preview/edit/delete flow.
11. Android Reminders — **PARTIAL**: persisted toggles, Morning/Night/Sunscreen/Custom presets, edit/cancel and existing timezone/quiet-hour behavior. Existing once/daily/weekly scheduling is preserved; the board's every-three-hours schedule and master toggle are not simulated.

## Deliberate differences and limits

The existing application shell, native safe areas, readable typography/touch targets, modal date/select controls, scrolling forms and in-content navigation links are retained. Native navigation is not a new fixed reference-style bottom tab bar. Native cards and product image heroes are taller than the compact board; longer real/QA names wrap. Web forms/details use the established side sheet. The original vector hero and category packaging differ from the board's subjects and brand artwork. These differences are disclosed, not asserted as newly approved by the user.

Product/photos are never seeded into ordinary accounts. The generated serum photograph is an explicitly synthetic isolated QA upload. The gallery test uses a labelled test image rather than fabricating patient photographs or outcomes. A one-record observation period renders one dot, not invented historical points. Direct camera acquisition is not added; the action is accurately labelled Add Photo and opens the upload flow.

## Source and safety

Shared semantics and packaging paths: `packages/shared/src/skincare.ts`. Additive validated JSON detail fields in `selfCare.ts`; no SQL schema or migration. Web: `SkincareDashboard.tsx`/`skincare.css`; Android: `skincare/SkincareScreens.tsx` and seven `skin-*` Expo routes plus the dedicated dashboard. Existing idempotent records, versioned patch, private R2 files, schedule and reminder infrastructure are reused. Pending routine references block product deletion; completed history survives. Observation/photo records contribute zero routine amount.

No deployment, production operation, commit, push or persistent migration was performed. Existing Gym, Medicine and unrelated working-tree changes were preserved.
