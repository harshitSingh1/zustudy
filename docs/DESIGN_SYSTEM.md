# ZUSTUDY Design System

Visual direction: **Midnight Gaming Productivity**. Futuristic, friendly and motivating, with calm readable surfaces. Glow is a highlight, not a background.

All colours, radii and shadows are defined once in the Tailwind v4 `@theme` block in `src/styles/globals.css` (CSS-first; there is no `tailwind.config.js`) and exposed to Tailwind as semantic names (for example `bg-surface`, `text-muted`, `ring-primary`). Components never hardcode hex values.

## 1. Colour tokens

### 1.1 Foundation (Light Mode default + Dark Mode midnight theme)

Light mode (`data-theme="light"`, default for new users):
| Token | Value | Use |
|---|---|---|
| background | #F8FAFC | App background |
| surface | #FFFFFF | Cards, sidebar, bottom navigation |
| surface-elevated | #F1F5F9 | Dialogs, sheets, popovers |
| surface-hover | #E2E8F0 | Row and button hover |
| border | rgba(15, 23, 42, 0.10) | Dividers and card borders |
| border-strong | rgba(15, 23, 42, 0.20) | Inputs and focused containers |
| text-primary | #0F172A | Headings and main body |
| text-secondary | #475569 | Labels, helper text, metadata |
| text-disabled | #64748B | Subtle/disabled text |

Dark mode (`data-theme="dark"`, `.dark` class):
| Token | Value | Use |
|---|---|---|
| background | #080D1B | App background |
| surface | #111A2D | Cards, sidebar, bottom navigation |
| surface-elevated | #151F36 | Dialogs, sheets, popovers, hover of cards |
| surface-hover | #1C2942 | Row and button hover |
| border | rgba(148, 163, 184, 0.14) | Dividers and card borders |
| border-strong | rgba(148, 163, 184, 0.28) | Inputs and focused containers |
| text-primary | #F8FAFC | Headings and main body |
| text-secondary | #94A3B8 | Labels, helper text, metadata |
| text-disabled | #5B6B82 | Disabled text only (never for essential information) |

### 1.2 Semantic ramps (each with 50, 300, 400, 500, 700 steps)

| Ramp | Base (500) | Role |
|---|---|---|
| primary (sky) | #38BDF8 | Primary actions, active navigation, progress, links |
| secondary (violet) | #8B5CF6 | Secondary accents, Practice Arena identity, focus-mode accents. Never a full-page gradient |
| success (mint) | #34D399 | Completed blocks, positive deltas, streak active |
| warning (amber) | #F59E0B | Behind target, conflict warnings, approaching exam |
| achievement (gold) | #FBBF24 | XP, level, achievements only |
| accent (pink) | #F472B6 | Highlights in charts and subject colour options |
| error (rose) | #FB7185 | Validation errors and destructive actions. Distinct from the pink accent |
| neutral | slate scale derived from surface and text tokens | Everything else |

Rule: no information is communicated by colour alone. Every status has an icon and a text label.

### 1.3 Subject colour palette

Six colour keys for subjects so every subject is distinguishable: `sky`, `mint`, `amber`, `pink`, `violet`, `rose`. Each subject colour provides a base, a 15% tint for backgrounds and a text-safe variant. Subject colours are used for icons, rings and timetable block edges; block text always sits on the neutral surface.

### 1.4 Contrast requirements

- Body text on surface: at least 4.5:1 (WCAG AA). `text-secondary` on `surface` is about 6:1.
- Text on primary buttons uses `background` (#080D1B) on `primary` (about 9:1), not white.
- Large timer digits and headings: at least 3:1.
- Header and any transparent-to-solid transitions must keep text readable in both states; the header switches to `surface` with a border before any text moves over content.

## 2. Typography

| Role | Font | Weight | Size (mobile / desktop) | Line height |
|---|---|---|---|---|
| Display (timer, big numbers) | Manrope | 700 | 48 / 72 px | 120% |
| H1 | Manrope | 700 | 28 / 36 px | 120% |
| H2 | Manrope | 600 | 22 / 28 px | 120% |
| H3 | Manrope | 600 | 18 / 20 px | 120% |
| Body | Inter | 400 | 16 / 16 px | 150% |
| Small | Inter | 400 | 14 / 14 px | 150% |
| Label and button | Inter | 600 | 14 / 15 px | 120% |
| Caption | Inter | 400 | 12 px minimum | 150% |

- Maximum three weights in use: 400, 600, 700.
- Numbers in timers, times, percentages and statistics use `font-variant-numeric: tabular-nums`.
- Hindi fallback chain: `Manrope, Inter, "Noto Sans Devanagari", system-ui, sans-serif`. Noto Sans Devanagari loads only for Hindi.
- Minimum text size is 14px for interactive content; 12px is allowed only for captions.
- Headings and paragraphs use a maximum measure of about 70 characters for readability.

Fonts are loaded once in `index.html` with `preconnect` and `display=swap`.

## 3. Spacing, radii, elevation

- Spacing: 8px base scale. Allowed steps: 4 (half-step for tight icon gaps only), 8, 16, 24, 32, 48, 64.
- Page padding: 16px on mobile, 24px on tablet, 32px on desktop. Content max width 1200px.
- Radii: `sm` 8px (chips, small inputs), `md` 12px (buttons, inputs), `lg` 16px (cards), `xl` 20px (dialogs and sheets). No fully rounded cards; pills only for badges and avatars.
- Elevation: `shadow-card` (subtle, low opacity black), `shadow-raised` (dialogs), `glow-primary` and `glow-achievement` used only on the listed focus elements.
- Control heights: 40px default button and input, 48px on mobile for primary actions, 32px for compact chips.
- Touch targets: minimum 44x44px on mobile.

## 4. Glass and glow

- Glass: `surface` at 80% opacity with `backdrop-filter: blur(12px)` on the header, bottom navigation and the active-session bar only. Fallback to solid `surface` when blur is not supported or on low-power mode (detected by reduced-motion preference).
- Glow allowed on: active session ring, progress ring at 100%, achievement unlocks, the primary Start Study action, and the focus-mode timer.
- Glow not allowed on: ordinary cards, list rows, charts.

## 5. Components (style rules)

| Component | Rules |
|---|---|
| Button | Variants: primary (filled sky), secondary (outlined sky), ghost (text), danger (rose outline; filled only inside confirm dialogs), achievement (gold, rewards only). Loading state keeps width. Disabled state at 50% opacity plus `aria-disabled`. |
| Input and select | 40px height, `border` at rest, `primary` ring on focus, error text below in rose with an icon. Labels always visible; placeholders are never the only label. |
| Card | Surface background, `border`, `radius-lg`, 16/24px padding. Interactive cards get a hover `surface-hover` and a 2px `primary` focus ring. |
| Stat tile | Label in text-secondary, value in Manrope with tabular numerals, optional trend with arrow icon and text. |
| Progress bar | 8px track, rounded, with label and percentage text. |
| Progress ring | SVG, stroke width 8px on desktop and 6px on mobile, subject colour, centre label. Animates only when motion is allowed. |
| Subject avatar | Circle with subject icon on a 15% tint of the subject colour, 1px ring in the subject colour. Initials fallback when no icon. |
| Timetable block | Left 4px accent in subject colour, neutral surface background, time range and planned duration in text, status badge with icon and label. Height proportional to duration with a 44px minimum for tapping. |
| Dialog | Centred on desktop, max width 520px; full-width bottom sheet on mobile with drag handle, focus trap, Escape to close, returns focus to trigger. |
| Bottom navigation | Five items, icon plus label always, active item in primary with a top indicator. Height 64px plus safe-area inset. |
| Sidebar | 256px expanded, 72px icon rail collapsed (preference saved). Active item has a primary left bar and tinted background. |
| Toast | Top on desktop, above bottom navigation on mobile. Success, error, info variants with icon and text. Auto-dismiss 5 seconds except errors, which stay until dismissed. |
| Tooltip | Used only for icon-only controls; never contains essential information. |
| Empty state | Lucide icon in a tinted circle, a one-line title, one sentence of guidance, and one primary action. |
| Skeleton | Surface-hover shimmer matching final layout dimensions. Shimmer disabled under reduced motion. |
| Chart | Recharts with `primary` for actual, `text-secondary` dashed line for planned, consistent legend, tooltip, and a text summary beneath. |

## 6. Layout and responsive rules

Breakpoints (Tailwind defaults, kept unchanged):
- Base: 0 to 639px (phones). Bottom navigation, single column, sheets.
- sm: 640px. Two-column stat tiles where space allows.
- md: 768px (tablets). Sidebar becomes an icon rail; bottom navigation hidden; two-column content.
- lg: 1024px (laptops). Full sidebar; three-column dashboard.
- xl: 1280px. Max content width reached.

Rules:
- No horizontal page scroll. Only the timetable week grid and subject story row scroll horizontally inside their own containers.
- Fixed bottom navigation adds bottom padding to the page equal to its height plus safe area.
- Forms use single-column layouts on phones; the keyboard must not cover the focused field (scroll into view on focus).
- Charts are wrapped in a responsive container with a fixed aspect ratio and minimum height.
- Use `dvh` for full-height mobile layouts, not `vh`.

## 7. Motion

Framer Motion is used for:
- Dialog and sheet enter and exit (200 to 250 ms, ease-out).
- Page transition: 150 ms fade and 8px rise between routes.
- Progress ring fill and number count-up on dashboard (400 ms).
- Timer pulse on the active-session bar (subtle, 2 second cycle, only while running).
- Achievement unlock toast (one-time spring).

CSS transitions are used for hover, focus and colour changes (120 to 180 ms).

Reduced motion:
- Respect `prefers-reduced-motion` by default.
- Preference in Settings: System (default), On, Off. Implemented with `MotionConfig reducedMotion` set from the preference.
- When reduced: no shimmer, no ring animation, no count-up, no page transitions. The interface must remain fully understandable.

Motion never blocks input. Animations are under 400 ms except one-time celebrations, which are under 800 ms.

## 8. Iconography

- Lucide React only. Icon sizes: 16px inline, 20px buttons, 24px navigation, 32 to 48px empty states.
- Icons are paired with text in navigation and status. Icon-only buttons have `aria-label` and a tooltip.
- Logo: the centralized `BrandLogo` / `ZustudyLogoSymbol` component (`src/components/layout/BrandLogo.tsx`) renders the official ZUSTUDY emblem asset (`/assets/aistudio/zustudy_8338b01b.png`) with `object-contain` aspect ratio preservation alongside the vertical divider, `ZU` (cyan) + `STUDY` (foreground) wordmark, and curved gradient underline swoosh matching `/assets/aistudio/zustudy_full_design_244f7a80.png`. Supports `logo-only` (`collapsed`) and `full` variants across light and dark modes.
- Subject icons come from a fixed catalogue of about 24 Lucide icons mapped to `iconKey` values (book, calculator, globe, landmark, flask, code, pen, music, etc.).

## 9. Imagery

- Photography only through the Pexels tool for landing and feature sections, with a consistent treatment (dark overlay gradient in neutral tones).
- No large background images in the app shell. Images are lazy-loaded with explicit width and height.
- Every meaningful image has descriptive alt text; decorative images use empty alt.

## 10. Accessibility

- WCAG 2.2 AA targets: contrast, focus visibility, target size (44px), no colour-only meaning, reduced motion, text resize to 200% without loss.
- Focus ring: 2px `primary` outline with 2px offset on every interactive element. Never removed.
- Semantic structure: one `h1` per page, landmarks for header, nav, main, and footer.
- Keyboard: every action reachable; timeline blocks and reorder actions have keyboard equivalents (move with arrow keys or menu buttons).
- Live regions: timer updates are announced only at minute intervals and on state changes, not every second.
- Forms: visible labels, `aria-describedby` for helper and error text, errors announced via a polite live region on submit.

## 11. Dark theme and tokens in code

```css
:root {
  --background: 8 13 27;      /* #080D1B as RGB triplet for Tailwind alpha */
  --surface: 17 26 45;
  --surface-elevated: 21 31 54;
  --surface-hover: 28 41 66;
  --primary: 56 189 248;
  --secondary: 139 92 246;
  --success: 52 211 153;
  --warning: 245 158 11;
  --achievement: 251 191 36;
  --accent-pink: 244 114 182;
  --error: 251 113 133;
  --text-primary: 248 250 252;
  --text-secondary: 148 163 184;
}
```

Tailwind v4 generates colour utilities directly from the `@theme` values in `src/styles/globals.css`. Opacity modifiers (for example `bg-surface/80`) work through Tailwind's colour-mix support. Components use semantic names only.

## 12. Brand and voice

- Tone: encouraging and specific. "You studied 2 hours 15 minutes today" rather than "Great job!!!".
- No shame language. Missed sessions use "Rescheduled to Thursday" or "Ready to restart?".
- Hinglish labels are short and plain. Technical jargon is avoided in all visible text.

## 13. Design review checklist (applies to every screen)

1. The most important action is visible within five seconds.
2. All text meets contrast and size rules; no colour-only status.
3. Works at 375px without horizontal scroll and with bottom navigation clear of content.
4. Empty, loading, error and success states exist.
5. Focus order and labels are correct; reduced-motion version reads well.
6. Uses only tokens; no new colours, fonts or radii.
7. Violet appears as an accent, never as a dominant background or gradient.
