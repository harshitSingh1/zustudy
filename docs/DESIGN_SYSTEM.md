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
