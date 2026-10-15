# 05 — Design system

Source: `apps/mobile/src/theme/tokens.ts` and `apps/mobile/src/ui/*`. The neutral palettes mirror the website
(`apps/web/src/index.css`) so both clients look like one product. The accent follows the user's `primaryColor`
preference, as on the website.

## Tokens

| Token | Values |
| --- | --- |
| Accents | blue `#2563EB`, violet `#7C3AED` (default), pink `#DB2777`, orange `#EA580C`, green `#16A34A`, teal `#0D9488`. Each has a light and a dark soft tint. |
| Light neutrals | background `#F4F6FB`, card `#FFFFFF`, text `#0F172A`, muted text `#5A6678`, border `#E5E9F2` |
| Dark neutrals | background `#070B1F`, with matching card, text and border values in `tokens.ts` |
| Status | success, warning, danger and info, each with a soft background |
| Spacing | xs 4 · sm 8 · md 12 · lg 16 · xl 20 · xxl 28 |
| Radius | sm 8 · md 12 · lg 16 · xl 22 · pill |
| Type scale | caption 12 · small 13 · body 15 · bodyLg 16 · title 18 · heading 22 · display 28 |
| Font size setting | small ×0.92 · medium ×1 · large ×1.12 (user setting) |
| Touch target | 48 minimum |
| Category colours | `CATEGORY_COLORS` (study, DSA, exercise, office, …), shared by the schedule and charts |

## Themes and accessibility

- Theme: system, light or dark (`settings/appearance.tsx`), plus a high-contrast option, a font size and reduce motion.
- Only display settings are stored, in AsyncStorage (`theme/appearance.ts`).
- Components set `accessibilityRole` and labels. For example, `StatCard` announces "label: value" when it is
  tappable, `OfflineBanner` is a polite live region, and chips and tag pills announce "Remove …".
- Screen-reader and contrast checks on a device are still UNVERIFIED (no device run).

## Components

| Group | Components |
| --- | --- |
| Layout | `Screen` (scroll, pull to refresh, safe areas), `Card`, `Row`, `Stack`, `Divider`, `SectionHeader`, `Sheet` (bottom sheet) |
| Actions | `Button` (primary, secondary, ghost, danger; loading), `IconButton`, `Fab`, `Chip`, `Segmented` |
| Display | `Text` (variants and tones), `Icon` (Ionicons), `Badge`, `Dot`, `ProgressBar`, `StatCard` |
| Charts | `BarChart`, `GroupedBarChart`, `LineChart`, `Ring`, `HBarList`, `ShareBar` (react-native-svg; values come only from API data) |
| Fields | `TextField`, `PasswordField`, `SelectField` (searchable sheet, option descriptions), `MultiSelectField`, `DateField`, `TimeField`, `DateTimeField`, `SwitchField`, `ListField` (chips, optional suggestions) |
| States | `Skeleton`, `LoadingState`, `EmptyState` (with action), `ErrorState` (with retry), `QueryView`, `NotFound`, `OfflineBanner` |
| Feature widgets | `StatStrip`, `Milestones`, `Documents`, `AssessmentRecorder`, salary `RangeChart`, `Calculator`, `FreshnessBadge` |

## Rules

- Use tokens, never raw spacing or colour values, in feature code. Charts use category or accent colours.
- Every list and detail screen has loading, empty and error states. Empty states offer the primary action where one exists.
- Buttons are never decorative: each one calls a real API route or navigates.
