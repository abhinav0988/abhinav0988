# Habits image asset inventory

Verification date: 22 October 2026. Existing ProgressStack architecture; isolated local @example.test accounts. No production writes, deployment, commit, push or persistent migration.

- Reference board: progressDesign/Pastel Habits and Reminders Dashboard.png; supplied new attachment is a Health Records board, retained only as context.
- Web hero: apps/web/src/assets/illustrations/care/habits.svg, standalone 480 × 200 original vector depicting person/laptop/desk/plants/window in a warm lavender room. No dashboard screenshot crops.
- Native artwork registry: habits entry in apps/mobile/src/features/selfCare/artwork.ts contains the same vector. Dedicated native home follows the reference ring composition and omits the desktop hero.
- Category icons: HABIT_CATEGORIES in packages/shared/src/habits.ts contains shared 24px outline paths and semantic colors for Health, Fitness, Productivity, Personal, Learning and Custom. React SVG and react-native-svg render identical geometry.
- Screenshots are actual local browser/emulator captures in design/evidence/habits. They are QA evidence, not application artwork.
