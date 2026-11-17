# ZUSTUDY

ZUSTUDY is a competitive study management and exam preparation platform for Indian students. It combines a study timetable, a focus timer, subject tracking, the **LEAGUE** competitive arena (`1v1 Knockout` & `ZUSTUDY League`), a 62-topic / 3,100-MCQ bilingual question bank, and progress analytics, with English, Hindi, and Hinglish interface support.

## Tech stack

- React 19 and TypeScript, built with Vite 7
- Tailwind CSS v4 through the `@tailwindcss/vite` plugin (design tokens live in `src/styles/globals.css`)
- React Router 7 for routing, Zustand for client state, React Hook Form with Zod for forms
- Framer Motion for motion, Recharts for charts, date-fns for dates, Lucide React for icons
- Manrope and Inter variable fonts (self-hosted through Fontsource)
- Vitest with Testing Library for tests

## Getting started

```bash
npm install
npm run dev
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Type-check the application with TypeScript |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run validate:mcqs` | Validate all 62 topics and 3,100 bilingual MCQs |
| `npm run build` | Produce the production bundle in `dist/` |
| `npm run preview` | Serve the production bundle locally |

## ZUSTUDY LEAGUE Competitive Hub (`/app/practice`)

The **LEAGUE** page (`/app/practice`) is organized into three horizontal rows:
1. **Row 1 — Competitive Mode Toggle**:
   - **1v1 Knockout** (*Challenge an opponent*, default selection): Real-time 2-minute, 15-question Speed Maths head-to-head battles with Elo-style League Rating (`400` initial rating, 10 League Tiers from `Beginner` to `Elite`), permanent privacy-safe Student IDs, speed bonuses (`+15` for `<=3s`, `+10` for `<=6s`), mathematical early-victory detection, and tier-calibrated virtual opponents (`50 × 50` Indian names pool) when no human opponent is matched within `15–20 seconds`.
   - **ZUSTUDY League** (*Compete for the top rank*): **Weekly League** (7 days, 40 balanced MCQs) and **Biweekly League** (14 days, 40 balanced MCQs) with single-submission enforcement, automatic attempt resume, and tie-broken live leaderboards (ranked by highest score first, then earliest `submitted_at` timestamp).
2. **Row 2 — Active Competitive Experience**: Renders the active `1v1 Knockout` arena or `ZUSTUDY League` competition hub.
3. **Row 3 — Subject & Topic Discovery**: Displays all 7 canonical subjects (`Quantitative Aptitude`, `Verbal Reasoning`, `English`, `General Awareness`, `Professional Knowledge`, `Speed Maths`, `Computer Knowledge`) plus active supported curated subjects from the student's Academic Profile. Selecting any topic immediately starts or resumes its full **50-question** topic quiz without an intermediate setup dialog.

## Future Roadmap

- **Knowledge Knockout**: A planned multi-subject knockout tournament mode expanding competitive head-to-head and bracket elimination battles beyond Speed Maths into General Awareness, English, Reasoning, Computer Knowledge, and IT Officer Professional Knowledge. (Planned for a future release; intentionally not exposed in the active user interface.)
- **Expanded Live Tournament Brackets**: Scheduled seasonal championship brackets for top-tier (`Master` and `Elite`) League qualifiers.
