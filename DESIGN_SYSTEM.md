# ZUSTUDY 2.0 Design System: Friendly Neo-Brutalist Learning Arcade

**Version:** 2.0  
**Scope:** Application-wide Visual Language, Typography, Semantic Theme Tokens, Gradients, Component Primitives, and Gamification Vector Artwork  
**Supported Languages:** English (`en`), Hindi (`hi`), Hinglish (`hinglish`)  
**Supported Themes:** Light Mode (`data-theme="light"`) and Dark Mode (`data-theme="dark"` / `.dark`)

---

## 1. Visual Identity & Design Philosophy

ZUSTUDY 2.0 adopts the **Friendly Neo-Brutalist Learning Arcade** aesthetic, engineered specifically for Indian school and competitive-exam students (Classes 6 to 12, JEE, NEET, CUET) and Gen Z learners:

1. **Tactile & Energetic Without Clutter:** Crisp `1.5px`–`2px` structural borders, subtle neo-brutalist offset elevation (`--shadow-arcade`), and high-contrast cards that make daily study targets, streaks, and XP feel rewarding while keeping question-solving and reading screens calm and distraction-free.
2. **Dual First-Class Themes:** Light mode uses cool alabaster (`#F8FAFC`) and pure white (`#FFFFFF`) surfaces for daytime legibility; Dark mode uses deep obsidian navy (`#080D1B`) and midnight slate (`#111A2D`) for late-night revision sessions without eye strain.
3. **100% Procedural Vector Artwork:** Every subject hero banner, rank emblem, achievement medallion, treasure chest, and composable 9-layer student avatar is rendered via inline SVG with unique gradient IDs (`useId()`), ensuring zero layout shift, instant offline rendering, and crisp scaling at any DPI.
4. **Trilingual & Devanagari-Safe Typography:** Line heights and vertical badge paddings are calibrated so Hindi Devanagari matras (`ि`, `ी`, `ु`, `ू`, `े`, `ै`, `ो`, `ौ`, `ं`, `ँ`) never clip across headings, pills, or buttons.

---

## 2. Typography System

Defined in `/src/styles/globals.css` and self-hosted via `@fontsource-variable/*` for full offline PWA support:

| Role | Font Family Token | Font Stack | Usage |
| :--- | :--- | :--- | :--- |
| **Display & Headings** | `--font-display` | `'Manrope Variable', 'Noto Sans Devanagari Variable', sans-serif` | Page titles, hero headlines, section headers, card titles, rank banners |
| **Body & UI Controls** | `--font-sans` | `'Inter Variable', 'Noto Sans Devanagari Variable', sans-serif` | Question stems, explanations, navigation items, buttons, inputs, tables |
| **Timers & Metrics** | `--font-mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace` | Focus Mode Pomodoro clock, IQ Arena countdowns, XP counters, accuracy stats |

### Standardized Type Scale Classes

- `.heading-display`: `clamp(2.25rem, 4vw + 1rem, 3.5rem)`, `font-weight: 800`, `line-height: 1.12` (`1.28` in Hindi)
- `.heading-page`: `clamp(1.625rem, 2.2vw + 0.75rem, 2.25rem)`, `font-weight: 800`, `line-height: 1.2` (`1.34` in Hindi)
- `.heading-section`: `clamp(1.25rem, 1.5vw + 0.5rem, 1.5rem)`, `font-weight: 700`, `line-height: 1.28` (`1.4` in Hindi)
- `.heading-card`: `1.125rem` (`18px`), `font-weight: 700`, `line-height: 1.35` (`1.45` in Hindi)
- `.text-body`: `1rem` (`16px`), `font-weight: 400`, `line-height: 1.6` (`1.72` in Hindi)
- `.text-supporting`: `0.875rem` (`14px`), `font-weight: 500`, `line-height: 1.55`
- `.text-meta`: `0.75rem` (`12px`), `font-weight: 600`, `line-height: 1.45`
- `.timer-display`: `clamp(2.5rem, 6vw, 4.5rem)`, `font-weight: 700`, `font-variant-numeric: tabular-nums`
- `.metric` / `.numeric-tabular`: `font-variant-numeric: tabular-nums`

---

## 3. Semantic Color Tokens (Light & Dark Mode)

All components consume semantic CSS variables from `/src/styles/globals.css` rather than hardcoded hex values:

| Semantic Token | Light Mode (`:root`) | Dark Mode (`.dark`) | Purpose |
| :--- | :--- | :--- | :--- |
| `--background` | `#F8FAFC` | `#080D1B` | Primary page canvas |
| `--background-elevated` | `#F1F5F9` | `#0D1526` | Secondary canvas / nested containers |
| `--surface` | `#FFFFFF` | `#111A2D` | Primary card, sidebar, and panel surface |
| `--surface-elevated` | `#FFFFFF` | `#16223A` | Modals, popovers, dropdowns, floating sheets |
| `--surface-hover` | `#F1F5F9` | `#1A2742` | Interactive hover surface |
| `--surface-selected` | `#E0F2FE` | `#172B4D` | Active/selected row or option card |
| `--foreground` | `#0F172A` | `#F8FAFC` | Primary high-contrast text |
| `--foreground-soft` | `#475569` | `#CBD5E1` | Supporting descriptions and secondary copy |
| `--foreground-muted` | `#64748B` | `#94A3B8` | Captions, timestamps, and helper labels |
| `--primary` | `#0284C7` | `#38BDF8` | Primary brand action blue |
| `--secondary` | `#7C3AED` | `#8B5CF6` | Secondary electric violet accent |
| `--success` | `#059669` | `#34D399` | Mastery, accuracy, completed tasks |
| `--achievement` | `#D97706` | `#FBBF24` | XP, streaks, gold badges, level-up highlights |
| `--warning` | `#EA580C` | `#FB923C` | Caution states, timers running low |
| `--danger` | `#E11D48` | `#F43F5E` | Destructive actions, errors, missed targets |
| `--info` | `#0284C7` | `#38BDF8` | Informational callouts and tips |
| `--border` | `#E2E8F0` | `#1E2D4A` | Standard card and section hairlines |
| `--border-strong` | `#CBD5E1` | `#334155` | Emphasized input and interactive card borders |

---

## 4. Shared Gradient System

Six curated gradient tokens provide visual depth across hero banners, progress bars, and gamification headers:

1. **Brand Gradient (`--gradient-brand` / `.bg-gradient-brand`):** Electric Sky (`#0284C7`) to Indigo (`#4F46E5`) to Electric Violet (`#7C3AED`).
2. **Primary Action Gradient (`--gradient-primary` / `.bg-gradient-primary`):** Sky (`#0EA5E9`) to Royal Blue (`#2563EB`).
3. **Violet-Magenta Arcade Gradient (`--gradient-violet-magenta` / `.bg-gradient-violet`):** Violet (`#7C3AED`) to Fuchsia (`#C026D3`).
4. **Teal-Emerald Mastery Gradient (`--gradient-teal-emerald` / `.bg-gradient-emerald`):** Emerald (`#059669`) to Cyan (`#0D9488`).
5. **Achievement Gold Gradient (`--gradient-achievement` / `.bg-gradient-achievement`):** Amber Gold (`#F59E0B`) to Warm Orange (`#EA580C`).
6. **Cosmic Prestige Gradient (`--gradient-cosmic` / `.bg-gradient-cosmic`):** Deep Indigo (`#0F172A` / `#1E1B4B`) to Royal Purple (`#311042`).

---

## 5. Layout Grid, Spacing & Elevation Rules

- **Page Container (`<PageContainer />`):** Responsive horizontal padding (`px-4 sm:px-6 lg:px-8`) and vertical rhythm (`py-6 lg:py-8`), with `narrow` (`max-w-3xl`), `default` (`max-w-6xl`), `wide` (`max-w-[90rem]`), and `full` (`max-w-[1720px]`) width constraints.
- **Responsive Grid (`<ResponsiveGrid cols={1|2|3|4} />`):** Standardized `gap-4 sm:gap-5` grid system that collapses cleanly to a single column on `360px` mobile viewports.
- **Elevation Hierarchy:**
  - `--shadow-card`: Subtle everyday card elevation.
  - `--shadow-card-hover`: Elevated hover state for interactive cards.
  - `--shadow-arcade`: Tactile `3px 3px 0px` neo-brutalist offset shadow for primary arcade CTAs and featured cards.
  - `--shadow-floating`: Deep modal/popover elevation.

---

## 6. Reusable UI Component Primitives (`/src/components/ui/`)

- **`<Button />` (`button.tsx`):**
  - Variants: `primary`, `gradient`, `secondary`, `outline`, `ghost`, `destructive`, `link`, `gaming`, `achievement`.
  - Sizes: `compact` (`h-8`), `xs` (`h-8`), `sm` (`h-9`), `md` (`h-10`), `default` (`h-11 sm:h-10`), `lg` (`h-12`), `icon`, `icon-sm`.
- **`<Card />` (`card.tsx`):**
  - Variants: `default`, `elevated`, `interactive`, `highlighted`, `statistic`, `progress`, `reward`, `arcade`, `empty`, `glass`, `achievement`, `minimal`.
- **`<Badge />` (`badge.tsx`):**
  - Variants: `default`, `primary`, `secondary`, `info`, `success`, `warning`, `danger`, `achievement`, `platinum`, `diamond`, `outline`, `gaming`.
- **`<SectionHeading />`, `<PageHeader />`, `<ResponsiveGrid />`, `<PageActionGroup />` (`section-heading.tsx`):**
  - Standardized section and page headers with optional icon badges, supporting descriptions, and right-aligned action groups.

---

## 7. Gamification & Vector Artwork System

1. **5-Tier Achievement & Reward Material System (`GamificationArtwork3D.tsx`):**
   - **Bronze:** Warm copper-amber rim (`#FDBA74` to `#78350F`) with orange core accent.
   - **Silver:** Brushed steel-slate rim (`#F8FAFC` to `#334155`) with sky-blue core accent.
   - **Gold:** Radiant solar-gold rim (`#FEF08A` to `#92400E`) with crown gem rivet and ambient glow.
   - **Platinum:** Frosted sapphire-platinum octagonal rim (`#E0F2FE` to `#1E3A8A`) with indigo crystal rivet.
   - **Diamond:** Prismatic cyan-violet octagonal rim (`#A5F3FC` to `#4C1D95`) with magenta crystal core and aura.
2. **Composable 9-Layer Student Avatar Studio (`StudentAvatarRenderer.tsx`):**
   - Layers: Background gradient stage, high-rank aura ring, neck/shoulder silhouette, outfit + collar trim, ears, head + forehead highlight + chin contour + cheeks, archetype expression (sclera, iris, dual catchlights, nose bridge, brows, smile), hairstyle, eyewear with lens glint, headwear, lapel accessory, and ornate collectible avatar frames (`frame_starter_ring`, `frame_explorer_compass`, `frame_scholar_laurel`, `frame_master_crest`, `frame_grandmaster_halo`).
