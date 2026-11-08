# ZUSTUDY

ZUSTUDY is a gamified study management and exam preparation platform for Indian students. It combines a study timetable, a focus timer, subject tracking, practice quizzes, and progress analytics, with English and Hindi interface support.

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
| `npm run build` | Produce the production bundle in `dist/` |
| `npm run preview` | Serve the production bundle locally |

## Folder structure

```
src/
  app/            App root, router, layouts, and providers
  components/     Shared UI: common pieces and the layout header
  features/       Feature modules (landing, auth, onboarding, dashboard, design-system)
  hooks/          Shared React hooks
  i18n/           Typed translation keys and English/Hindi messages
  lib/
    constants/    App and route constants
    date/         Safe date and duration formatting
    utils/        cn, stable IDs, error messages
    validation/   Zod schemas for stored data
  services/
    repositories/ Repository interfaces and local implementations
    storage/      Namespaced, versioned localStorage wrapper
  store/          Zustand stores
  styles/         Global stylesheet and design tokens
  types/          Shared domain types
tests/            Vitest setup and smoke tests
docs/             Architecture, data model, design, and roadmap documents
```

Path imports use the `@/` alias, which maps to `src/`.

## Architecture

ZUSTUDY is local-first. Components never touch localStorage, IndexedDB, or any backend directly. They call repository interfaces in `src/services/repositories/interfaces/`, and the local implementations in `src/services/repositories/local/` store data in the browser. Each stored record carries a schema version, so data written by older versions is ignored safely instead of crashing the app.

Records are tagged with a source (`demo` or `user`) so sample data can be separated from real student data.

### Future Supabase strategy

Supabase is planned for Phase 6. The repository interfaces are the seam: a Supabase-backed implementation will be added alongside the local one and selected in `src/services/repositories/index.ts`, without changing any screen. No Supabase code or credentials are used in the current build.

## Current status

This foundation includes the public landing page, authentication interfaces, interactive 8-step student onboarding (`/onboarding`), personalized student dashboard (`/app/dashboard`), routing for every route in the route map, English and Hindi message structure, design tokens, and local repositories (`preferenceRepository`, `onboardingRepository`, `dashboardRepository`).

## Environment variables

None are required today. See `.env.example`.
