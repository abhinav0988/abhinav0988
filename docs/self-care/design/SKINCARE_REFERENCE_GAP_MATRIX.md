# Skincare reference gap matrix

Audit baseline: 2026-10-20 (account local day). Reference: supplied Skincare Tracker board. Existing generic views are not counted as dedicated-screen parity.

1. Web Dashboard — PARTIAL: generic timeline/chart/library; missing six skin-specific KPIs, routine thumbnails, actual observation chart, concern ratings and gallery. Implement SkincareDashboard.tsx; reuse entry/reminder APIs.
2. Web Add/Edit Product — PARTIAL: generic editor has category/brand/price and attachment but no purpose multi-select, frequency, preview/replacement layout. Dedicated SkincareForm in SkincareDashboard.tsx.
3. Web Product Details — PARTIAL: generic details lack image hero, tabs and usage statistics. Dedicated SkincareDetail.
4. Android Dashboard — PARTIAL: generic PremiumModule. Dedicated SkincareDashboard in skincare/SkincareScreens.tsx.
5. Android Routine — PARTIAL: generic workflow field supports steps but no dedicated photo timeline. Dedicated SkincareRoutine.
6. Android Add Product — PARTIAL: generic form only. Dedicated SkincareForm plus route.
7. Android Product Details — PARTIAL: generic detail. Dedicated SkincareProduct.
8. Android Log Usage — PARTIAL: generic linked log. Dedicated SkincareLog with date/time/routine and idempotent records API.
9. Android Progress — PARTIAL: generic activity chart. Dedicated SkincareProgress with recorded ratings only.
10. Android Photos — PARTIAL: generic attachments. Dedicated SkincarePhotos with viewpoint metadata/filter/preview/deletion.
11. Android Reminders — PARTIAL: generic reminder editor exists. Dedicated list/presets/editor reusing quiet-hour-aware infrastructure.

Backend foundations: existing care_entries JSON details, owned R2 uploads, /records operation IDs, versioned PATCH, reminder CRUD and schedule integration. Reuse without SQL migrations. Extend validated JSON detail fields for role/frequency/viewpoint and 0–5 user concern ratings. Product deletion must preserve historical usage and prevent dangling editable routine references. No automatic photograph scoring or fabricated adherence/medical metrics.

Assets: existing standalone skincare SVG is original but sparse. Refine separately from reference chrome. Uploaded product photos must remain tied to their actual product; category bottle illustrations are explicitly fallbacks, not brand photos. Progress gallery contains only user uploads.

Verification pending: actual 11 layouts, all twelve cross-platform workflows, isolation/validation tests and complete regression suite. This baseline does not claim implementation or runtime PASS.

## Final verification

All eleven dedicated layouts are implemented and captured. See [per-layout final statuses](SKINCARE_REFERENCE_PARITY.md), [functional QA](../qa/SKINCARE_FUNCTIONAL_QA.md) and [actual comparison](evidence/skincare/reference-comparison.html). Functional PASS in tested local scope; visual PARTIAL with disclosed data, native-layout and supported-reminder differences. The baseline above is preserved as the original audit, not a claim that generic screens now count as dedicated screens.
