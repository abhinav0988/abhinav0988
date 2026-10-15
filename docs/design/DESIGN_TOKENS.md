# Design tokens

Web source: `apps/web/src/index.css`. Native source: `apps/mobile/src/theme/tokens.ts`.

- Background: light #F7F8FF, dark #0B1020.
- Surface: light #FFFFFF, dark #171F35; raised dark #202A43.
- Text: light #101828, dark #F5F7FF.
- Secondary text: light #667085, dark #A7B0C5.
- Border: light #E6EAF2, dark #2C3750.
- Primary: existing account accent remains authoritative; blue, violet, pink, orange, green and teal remain supported.
- Status colors and category identities remain unchanged. Never rely on color alone: retain badge labels.
- Web typography: Inter if available locally, Segoe UI/system fallback; no new remote font dependency or unverified font license.
- Native typography: platform system font with existing font-scale and accessibility text scaling.
- Compact web hero: 156px minimum desktop, 140px narrow; expands for wrapping actions/text.
- Native hero: minimum 108dp, flexible height; tab title/actions arranged separately.
- Shared cards: existing rounded corners, thin semantic borders, subtle elevation.
- Reduced motion: saved preferences and OS media query on web; existing native reduceMotion behavior retained.

Decorative SVGs contain no text or external references. Their opacity adapts to the dark palette. All data and calculations remain outside the illustration layer.

Native `primaryText` is distinct from filled-control `primary`, with light/dark mappings for all six saved accents. Buttons, chips and segmented controls use 48dp minimum touch height; labels may wrap. Shared web labels use 14px, and dialogs use dynamic viewport height with scroll containment.
