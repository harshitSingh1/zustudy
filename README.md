<div align="center">
  <img src="public/assets/aistudio/zustudy_full_design_244f7a80.png" alt="ZUSTUDY Logo" width="280" />

  # ZUSTUDY
  ### Plan Smart. Focus Deep. Compete Daily. Master Every Mistake.

  <p>
    An integrated study-management, competitive practice, cognitive training, and spaced-revision platform built for Indian competitive examination aspirants and self-directed learners.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19.3-0284c7?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.5-3178c6?logo=typescript&logoColor=white" alt="TypeScript 5.5" />
    <img src="https://img.shields.io/badge/Vite-7.3-646cff?logo=vite&logoColor=white" alt="Vite 7" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-3ecf8e?logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/PWA-Offline_Ready-7c3aed" alt="PWA Offline Ready" />
  </p>
</div>

---

## Overview

Preparing for competitive examinations requires more than isolated mock tests or a static calendar. Students often lose momentum because their study timetable, focus timer, practice questions, and revision notes live in disconnected apps.

**ZUSTUDY** brings the entire preparation lifecycle into one connected workspace:
- **Plan & Schedule**: Build an adaptive study plan around your target exams and daily availability.
- **Study & Focus**: Read bilingual topic notes and shortcuts in distraction-free Subject Workspaces and track deep work with a precision Focus Mode timer.
- **Compete & Practice**: Solve **3,100+ bilingual (English & Hindi) 4-option MCQs** across **62 core topics**, battle in 2-minute **1v1 Speed Maths Knockouts**, and climb **Weekly & Biweekly ZUSTUDY Leagues**.
- **Train & Revise**: Sharpen mental agility in the **IQ Arena** and eliminate weak areas in the **Revision Centre**, where every mistake is automatically captured until mastered.

---

## Key Value Proposition

```mermaid
flowchart LR
    A[1. Academic Onboarding] --> B[2. Adaptive Study Planner]
    B --> C[3. Focus Mode & Subject Studio]
    C --> D[4. League, 1v1 Knockout & IQ Arena]
    D --> E[5. Mistake Notebook & Spaced Revision]
    E --> B
```

- **Connected Preparation Loop**: Every focus session, topic quiz, and 1v1 Knockout match automatically updates your study analytics, Mistake Notebook, daily quests, and XP progression.
- **Exam-Relevant Bilingual Curriculum**: Standardized taxonomy covering **7 Core Subjects**, **26 Chapters**, and **62 Active Topics** in both **English** and **Hindi**, plus full **English, Hindi, and Hinglish** interface support.
- **Offline-First PWA with Cloud Sync**: Works seamlessly offline via IndexedDB (`study_app_db`) and synchronizes across devices through Supabase Authentication and Row-Level Security (RLS).

---

## Features and Modules

| Module | Route | What It Offers Today |
| :--- | :--- | :--- |
| **Student Dashboard** | `/app/dashboard` | Daily study goal ring, exam countdown, subject mastery cards, today's schedule preview, active quests, and League standing. |
| **Subjects & Learning Studio** | `/app/subjects` | 7 core subjects (*Quantitative Aptitude*, *Verbal Reasoning*, *English*, *General Awareness*, *Professional Knowledge IT*, *Speed Maths*, *Computer Knowledge*), daily concept stories, bilingual study notes, formulas, shortcuts, and 50-question topic quizzes. |
| **League & 1v1 Knockout** | `/app/practice` | **1v1 Knockout**: 2-minute, 15-question Speed Maths head-to-head battles with Elo-style League Rating across 10 tiers. **ZUSTUDY League**: 7-day Weekly and 14-day Biweekly 40-MCQ competitions with live leaderboards. |
| **IQ Arena** | `/app/progress` | **Speed Math Sprint** (*2-Minute Time Attack* and *3-Life Endless Survival* across 10 core arithmetic/algebra topics), **Word Hunt**, **Pattern Forge**, **Grid Recall**, and **My Best Records**. |
| **Progress & Timetable** | `/app/timetable` | 12-month daily study activity heatmap, streak KPIs, subject hour distribution, and interactive **Day / Week / Month** calendar views with recurring session support. |
| **Study Planner** | `/app/planner` | Availability calculator, subject priority scoring, conflict-free schedule generator, schedule optimizer, and direct revision topic launcher. |
| **Focus Mode** | `/app/focus` | Drift-free Countdown, Pomodoro, and Stopwatch timers, procedural Web Audio ambient soundscapes, multi-tab sync, and a persistent active-session banner. |
| **Revision Centre** | `/app/revision` | **Mistake Notebook** (auto-captures wrong answers and removes them once answered correctly in revision), **1v1 Knockout History** (latest 7 matches), **Saved Questions** vault, and **Weak Areas & Insights**. |
| **Missions & Quests** | `/app/missions` | Daily quests, weekly consistency challenges, streak tracking, and empathetic **Comeback Mode** targets after missed days. |
| **Achievements & Avatar Studio** | `/app/gamification` | 100-level XP progression, 5-track achievement milestones, 3D SVG collectible badges, Rewards Vault, and an interactive **Avatar Studio**. |
| **Study Rooms & Community** | `/app/community` | Public and private virtual Study Rooms with invite codes, shared focus timers, friend management, and moderation reporting. |
| **ZUSTUDY Pro Membership** | `/app/membership` | Regional one-time prepaid INR/USD plans, 30-day price-history compliance, coupon checkout, Fair Play comparison table, and active membership status. |
| **Z-Coin Wallet & Referrals** | `/app/wallet` | Closed-loop Z-Coin study reward vault, live balance, League payout ladder, friend referral invites, and immutable transaction ledger. |
| **Rewards Shop & Live Preview** | `/app/rewards-shop` | Interactive Live Avatar Preview Studio, custom SVG collectibles (themes, frames, auras, outfits), instant `Equip Now`, and Z-Coins to Pro pass redemption. |
| **Admin Commerce Center** | `/app/admin/commerce` | 11-tab admin dashboard for regional pricing, promotions/coupons, subscriptions, Razorpay payments, Z-Coins rules, catalog editing, and audit logs. |

---

## Gamification Experience

ZUSTUDY's gamification is designed to reward **genuine learning and daily consistency**, never hollow clicks:
- **XP & 100 Levels**: Earn XP by completing focused study minutes, finishing topic quizzes, maintaining streaks, and clearing daily/weekly quests.
- **10 Competitive League Tiers**: Progress from *Beginner* (`400` starting rating) through *Learner*, *Challenger*, *Contender*, *Warrior*, *Specialist*, *Expert*, *Champion*, *Master*, and *Elite* in 1v1 Knockout battles.
- **Collectible Badges & Avatar Customization**: Unlock 3D vector badges, profile titles, avatar frames, outfits, and aura effects purely through study milestones.

---

## Who Is ZUSTUDY For?

- **SSC Aspirants**: SSC CGL, SSC CHSL, SSC MTS, and SSC GD Constable.
- **Banking & Insurance Aspirants**: IBPS PO/Clerk, SBI PO/Clerk, RBI Assistant, and **IBPS SO / SBI SO IT Officer** (including specialist DBMS, OS, Networking, and Software Engineering topics).
- **Railway Aspirants**: RRB NTPC, RRB Group D, and RRB ALP.
- **UPSC & State PSC Aspirants**: CSAT and General Studies foundation.
- **School, College & Placement Learners**: Board exam students, campus aptitude aspirants, and independent self-study learners.

### ZUSTUDY Free, ZUSTUDY Pro & Z-Coins Ecosystem
Every student on **ZUSTUDY Free** gets the complete daily habit workspace: Focus Mode, 7-day Study Planner, 25 deterministic difficulty-balanced MCQs per topic across all 62 topics, Mistake Notebook, 1v1 Academic Knockout (100% fair and free), IQ Arena cognitive training, 1 Public Study Room, and full XP/Level/Achievement progression. **ZUSTUDY Pro** expands access to all 50 MCQs per topic, 14-day/30-day/custom planning horizons, Speed Math Sprint Endless Survival, up to 5 Public/Private Study Rooms, Advanced Performance Analytics, and the Pro Cosmetic Collection, without ever granting pay-to-win advantages. Students also earn closed-loop **Z-Coins** through onboarding, League participation/rankings, and qualified referrals, redeemable via the global **ZUSTUDY Rewards** 2x2 navigation hub for permanent cosmetics. For national launch safety on `https://zustudy.xyz`, `COMMERCE_LIVE_ENABLED=false`, `RAZORPAY_INTERNATIONAL_ENABLED=false`, and `ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false` remain off by default pending Razorpay KYC, TEST-mode verification, and legal/tax sign-off.

---

## Visual Preview & Brand Identity

<div align="center">
  <img src="public/assets/aistudio/zustudy_8338b01b.png" alt="ZUSTUDY Brand Emblem" width="120" />
</div>

ZUSTUDY 2.0 features a unified **Light & Dark theme design system** (`src/styles/globals.css`) built with self-hosted **Plus Jakarta Sans**, **Manrope**, and **Noto Sans Devanagari** variable fonts and 100% custom inline SVG vector artwork across the homepage, `ZUSTUDY Rewards` hub, IQ Arena, Subject Studios, Badges Showcase, Rewards Shop, and Avatar Studio.

> **Interactive Preview**: Run `npm run dev` and open `http://localhost:3000` to explore the interactive 4-tab live showcase on the homepage (*IQ Arena*, *League*, *Study Planner*, and *Focus & Revision*) or launch directly into the student workspace.

---

## Technology Stack

- **Frontend**: React 19, TypeScript 5.5, Vite 7
- **Styling & Motion**: Tailwind CSS v4 (`@tailwindcss/vite`), CSS Custom Properties, Framer Motion 14, Lucide React
- **State & Routing**: Zustand 5, React Router 7, React Hook Form + Zod 4
- **Charts & Utilities**: Recharts 3, `date-fns` 4, SheetJS (`xlsx`)
- **Storage & Backend**: Browser IndexedDB (`study_app_db` v9), Supabase (`@supabase/supabase-js` v2.57, PostgreSQL, Row-Level Security, Realtime)
- **PWA**: `vite-plugin-pwa`, custom Service Worker (`public/sw.js`), Web App Manifest
- **Testing**: Vitest 5, React Testing Library, jsdom

---

## Getting Started

### Prerequisites
- **Node.js**: `>=24.17.0 <25` (or Node 20/22+ LTS)
- **npm**: `>=11 <12` (or `bun`)

### Installation

```bash
# 1. Clone the repository
git clone <your-repository-url>
cd zustudy

# 2. Install dependencies
npm install

# 3. Copy the environment template
cp .env.example .env.local
```

### Environment Configuration

Edit `.env.local` if you want to connect a live Supabase backend:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key-here
```

> **Local / Offline Mode**: If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are left blank, ZUSTUDY automatically runs in full-featured **Local Mode** using IndexedDB and `localStorage`.

---

## Development Commands

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the Vite development server at `http://localhost:3000` |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally on port `3000` |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit -p tsconfig.app.json`) |
| `npm run lint` | Run ESLint across the codebase |
| `npm run test` | Run the Vitest test suite once |
| `npm run test:watch` | Run Vitest in interactive watch mode |
| `npm run validate:mcqs` | Validate all 62 topics and 3,100 bilingual MCQs |
| `npm run report:mcqs` | Generate a progress and coverage report for the MCQ bank |

---

## Project Structure

```text
/
├── content/mcqs/          # Bilingual (EN/HI) 4-option MCQ topic banks & manifest
├── docs/                  # Architecture, data model, security, and curriculum guides
├── public/                # PWA icons, manifest, and official ZUSTUDY brand assets
├── scripts/               # CLI utilities for validating, importing, and reporting MCQs
├── src/
│   ├── app/               # Application router, navigation config, and shell layouts
│   ├── components/        # Shared UI primitives (ui/), layout chrome, auth & PWA components
│   ├── features/          # Feature modules (landing, auth, onboarding, dashboard, subjects,
│   │                      # planner, timetable, focus, practice, progress, revision,
│   │                      # missions, gamification, community, notifications, help, tour, admin)
│   ├── hooks/             # Custom React hooks (translation, network status, engagement)
│   ├── i18n/              # English, Hindi, and Hinglish locale dictionaries
│   ├── lib/               # Route constants, Supabase client, motion presets, utilities
│   ├── services/          # Domain engines, IndexedDB storage, sync outbox, and repositories
│   ├── store/             # 22 Zustand domain stores
│   ├── styles/            # Tailwind CSS v4 configuration and theme tokens (globals.css)
│   └── types/             # TypeScript domain interfaces
├── supabase/              # Supabase config, Edge Functions, and PostgreSQL + RLS migrations
├── tests/                 # Vitest unit and integration test suites
└── Project.md             # Comprehensive internal product, technical, and strategy documentation
```

---

## Roadmap

- [x] 4-step Academic Profile onboarding & adaptive Study Planner
- [x] Precision Focus Mode timer with Web Audio ambient soundscapes & multi-tab sync
- [x] 62-topic, 3,100-question bilingual (English & Hindi) 4-option MCQ bank
- [x] **League** hub with 2-minute **1v1 Speed Maths Knockout** & **Weekly/Biweekly Leagues**
- [x] **IQ Arena** with *Speed Math Sprint*, *Word Hunt*, *Pattern Forge*, and *Grid Recall*
- [x] **Revision Centre** with auto-clearing *Mistake Notebook*, *1v1 Knockout History*, and *Weak Areas & Insights*
- [x] Collaborative *Study Rooms*, *Missions*, *Achievements*, and *Avatar Studio*
- [ ] **Knowledge Knockout**: Multi-subject head-to-head and bracket knockout tournaments across General Awareness, English, Reasoning, and Computer Knowledge
- [ ] **Full-Length Exam Mock Tests**: Timed multi-section exam simulations with section-level analytics
- [ ] **Seasonal Championship Brackets**: Weekend tournament brackets for top-tier League qualifiers

For deep architectural details, domain logic, and product specifications, see [**Project.md**](./Project.md).

---

## Contribution Guidelines

Contributions, bug reports, and curriculum improvements are welcome:

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Follow strict TypeScript typing (`src/types/`) and use semantic theme tokens (`src/styles/globals.css`) so both Light and Dark themes remain consistent.
3. Keep all user-facing strings localized across English (`en`), Hindi (`hi`), and Hinglish (`hinglish`) in `src/i18n/locales/`.
4. Verify your changes before submitting a pull request:
   ```bash
   npm run typecheck
   npm run lint
   npm run test
   ```

---

## Production Readiness, Security & Deployment Documentation

Target Production Domain: **`https://zustudy.xyz`**

- **Row-Level Security (RLS) & Immutability**: All 86 PostgreSQL tables across 18 migrations (`supabase/migrations/`) enforce strict RLS, explicit write revocations on commerce tables, `service_role`-locked financial RPCs, and an append-only immutability trigger on `public.coin_ledger`.
- **Hardened Razorpay & Webhook Integrity**: Raw-body HMAC-SHA256 verification executes before JSON parsing or database writes, paired with atomic order transitions, row-locked coupon holds, and automatic refund period revocation.
- **Offline Ownership & Privacy**: Local study data is isolated per user account and exportable as a portable JSON backup from **Settings**. Only public client keys (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) are exposed to the browser.

### Audit & Launch Runbooks
- [`PRODUCTION_READINESS_AUDIT.md`](./PRODUCTION_READINESS_AUDIT.md) — Executive verdict, verification metrics, and severity-ranked findings
- [`SECURITY_AUDIT.md`](./SECURITY_AUDIT.md) — Threat model, RLS/Edge Function audit, CSP/headers, and remediations
- [`PRIVACY_AND_COMPLIANCE.md`](./PRIVACY_AND_COMPLIANCE.md) — Data inventory, DPDP Act 2023 / DPDP Rules 2025 timeline, and student compliance
- [`PAYMENT_AUDIT.md`](./PAYMENT_AUDIT.md) — Razorpay prepaid checkout, concurrency locks, TEST-mode runbook, and go-live gates
- [`DEPLOYMENT_GUIDE.md`](./DEPLOYMENT_GUIDE.md) — Step-by-step deployment guide for `https://zustudy.xyz` (`gen.xyz`, Cloudflare Pages/Netlify, Supabase)
- [`LAUNCH_CHECKLIST.md`](./LAUNCH_CHECKLIST.md) — Actionable Soft Launch and Paid Launch Go/No-Go checklist
- [`IMPLEMENTATION_ROADMAP.md`](./IMPLEMENTATION_ROADMAP.md) — Delivered phases and post-launch engineering roadmap

---

## License

This project is currently marked as `"private": true` in `package.json`. Please consult the repository owner before redistributing or deploying commercial derivatives.

---

## Contact and Support

- **In-App Help Centre**: Visit `/help` (public) or `/app/help` (in-app) for FAQs, keyboard shortcuts, and troubleshooting guides.
- **Internal Specification**: Refer to [`Project.md`](./Project.md) and the [`docs/`](./docs/) directory for complete technical and architectural documentation.
