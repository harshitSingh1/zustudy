# Studyverse Development Roadmap

Each prompt delivers one scoped, working increment. A phase is complete only when its acceptance criteria are met, `npm run typecheck`, `npm run lint` and `npm run build` pass, and existing functionality still works.

## 1. Dependency graph

```
Prompt 02 Foundation (React 19, libraries, folders, tokens, repositories, Vitest)
  -> Prompt 03 App shell and design primitives
     -> Prompt 04 Public landing, demo auth, onboarding
        -> Prompt 05 Dashboard (basic) and Subjects
           -> Prompt 06 Timetable (day, week, month) and manual block editing
              -> Prompt 07 Study timer, session persistence, recovery
                 -> Prompt 08 Scheduler preview and missed-session rescheduling
                    -> Phase 2 Practice, quiz, mistakes, revision
                       -> Phase 3 Analytics, XP, achievements, missions
                          -> Phase 4 Hindi/Hinglish, guided tour, notifications, PWA, offline
                             -> Phase 5 Community, groups, focus rooms, AI
                                -> Phase 6 Supabase, real auth, RLS, deployment
```

Timer depends on subjects and timetable (block linking). Scheduler depends on the timer's session data for "time already done this week". Analytics depends on sessions and attempts. Gamification depends on analytics events. Nothing in Phases 1 to 3 depends on social or AI modules.

## 2. Phase 1: Core foundation

### Prompt 02: Foundation
Scope:
- Upgrade React and React types to 19. Verify build.
- Add react-router-dom, zustand, react-hook-form, zod, @hookform/resolvers, date-fns, framer-motion, vitest.
- Create folder structure as in COMPONENT_ARCHITECTURE section 1 (only folders with content).
- Domain types (`src/types`), constants, Zod schemas.
- Repository contracts and local implementations (IndexedDB wrapper, localStorage preferences).
- Seed data module with clearly labelled demo records.
- Timer machine and scheduler as pure services, with unit tests.
- Design tokens in CSS and Tailwind config. Font loading in index.html. Replace the Vite default title.

Acceptance:
- App starts, existing starter content replaced by a router root.
- Unit tests cover timer transitions and scheduler rules and pass.
- Repository round-trip tests pass for each local repository.
- No component imports storage APIs (verified by grep in review).

### Prompt 03: App shell and primitives
Scope:
- AppShell, Sidebar (collapsible), BottomNav with five tabs, MoreSheet, Header with title, language selector placeholder and profile menu.
- UI primitives: Button, Input, Select, Dialog, Sheet, Tabs, Badge, Switch, Toast, Skeleton, ProgressBar, ProgressRing, EmptyState, ErrorState, ConfirmDialog.
- Layout guards (`RequireSession`, `RequireOnboarding`) with a demo session.
- Route stubs for every MVP route, each showing its real header and an honest empty state where the feature is not built yet.

Acceptance:
- Sidebar and bottom navigation both reach every MVP route; active state correct.
- No horizontal overflow at 375px; bottom navigation does not cover content.
- Keyboard can open and close dialogs; focus returns to the trigger.
- Reduced-motion setting disables animation.

### Prompt 04: Landing, demo auth and onboarding
Scope:
- Landing (/, /features, /how-it-works, /about) with real content and CTAs.
- Login, signup and forgot-password UI on a local demo session. Forgot-password shows that reset is not available in the demo.
- Onboarding wizard (name, language, education stage, exam targets, starting subjects, daily hours) saving to the profile and subject repositories.
- /help public guide (bilingual structure ready; English content in Phase 1, Hindi in Phase 4).

Acceptance:
- A new visitor can sign up, complete onboarding and reach the dashboard.
- Signing out and back in keeps the profile, subjects and settings.
- Every form validates with visible messages; invalid submissions do not write data.
- Demo badge is visible; no copy claims real account security.

### Prompt 05: Dashboard and Subjects
Scope:
- Dashboard (basic): welcome header, Start Study action, today's progress ring, subject stories and rings, today's timetable list, next session, stat tiles, welcome-back card.
- Subjects: grid with category filter, create/edit/archive dialog with icon and colour pickers, subject workspace with topic list (add, edit, complete, delete with confirmation) and subject stats.

Acceptance:
- Creating, editing, archiving a subject updates the dashboard and pickers immediately after reload too.
- Subject names are unique among active subjects (validated).
- Empty states offer "Add your first subject".
- Filters truly filter.

### Prompt 06: Timetable
Scope:
- Day view: timeline, add/edit/delete block sheet with validation (time order, no overlap warning), mark status (done, partial, missed), break blocks.
- Week grid and month calendar with daily load; selecting a day opens the day view.
- Exception days (unavailable, reduced hours) managed in the block editor's day menu.
- Schedule conflict banner.

Acceptance:
- Blocks persist across reload and appear in dashboard "Today" and "Next session".
- Overlaps are detected and explained; blocks can still be saved only when the student confirms overlap.
- Layout works on phones (day view as a vertical list with time labels).

### Prompt 07: Study timer
Scope:
- Timer machine wired to the store and persistence, with timer modes (stopwatch and countdown), subject and topic picker, pause, resume, break, end with summary dialog (notes, topic completed).
- Active-session bar in the shell; Focus page; Start Study from dashboard and blocks, with block linking.
- Recovery banner with Continue, End at last activity and Discard.
- Session history list (grouped by day) and manual session entry (marked "Logged by you").
- Multi-tab ownership: second tab sees "running elsewhere" with take-over.
- Coordinator updates block status and subject totals on save.

Acceptance:
- Refresh during a running session recovers it; no time is credited for a closed tab beyond the last heartbeat.
- Ending twice or retrying a failed save does not create duplicate sessions.
- Dashboard and subject totals match session history.
- Sleep gap prompt appears after a simulated gap in tests.

### Prompt 08: Scheduler and rescheduling
Scope:
- Build plan sheet: inputs (daily hours, break rules, subject weights), preview with per-subject totals and warnings, accept or discard.
- Accept writes planned blocks, never replacing done, partial or edited blocks.
- Missed-block detection and rescheduling panel with limits from TECHNICAL_ARCHITECTURE section 8.4.
- Welcome-back flow after 2+ missed days.

Acceptance:
- Same inputs produce the same proposal.
- Daily workload limits respected in all tests.
- Accepting a plan never deletes study records.

Phase 1 is complete after Prompt 08 and a full pass of the verification checklist (TECHNICAL_ARCHITECTURE section 12).

## 3. Phase 2: Practice and learning

- Practice Arena home, subject and topic pages, quiz setup with difficulty and language filters.
- Quiz engine: timer, navigator, flags, submit confirmation, saved in progress and resumable.
- Results page with accuracy, explanations and mistake capture (SavedQuestion reason "mistake").
- Revision tasks created from mistakes with the 1, 3, 7, 14, 30 day intervals; Revision Centre with due and mistake tabs.
- Demo question bank (about 60 questions across three subjects) labelled as demo, with bilingual support only where content is authored in both languages.
- Scheduler gains revision reservation and weakness weights.

Acceptance: a quiz can be started, submitted, reviewed; wrong answers appear in the mistake notebook and due revision; results survive reload; practice time is shown separately from study time.

## 4. Phase 3: Analytics and motivation

- Analytics with daily, weekly and monthly ranges; planned versus actual chart; subject distribution; consistency heatmap; accuracy trend. Each chart has a text summary and empty state.
- XP rules and level table in constants; achievement catalogue; unlock evaluation after coordinated events; achievement grid and detail.
- Streak logic that forgives missed days within a grace rule (documented in gamification service).
- Daily missions generated deterministically from the plan and recent activity.

Acceptance: analytics totals equal the sum of the underlying sessions and attempts (tested); unlocking an achievement is idempotent; no XP for an idle running timer.

## 5. Phase 4: Accessibility and personalization

- Full Hindi translation of all keys; language switch test that proves no data is lost.
- Practice language setting, with a clear message when a question is not available in the chosen language.
- Guided tour for first-time users (dismissible, replayable from Help).
- Notifications: in-app centre first; browser notification permission only on explicit opt-in.
- PWA: manifest, icons, service worker with cached app shell.
- Offline: timetable and timer work offline (already local); cache verified by a manual offline test before claiming it.

Acceptance: switching to Hindi translates every visible screen; PWA install prompt works; offline reload shows the app shell and existing data.

## 6. Phase 5: Advanced features

- Community and study groups: opt-in sharing levels, invite codes, optional leaderboards that show streak or consistency rather than raw hours by default.
- Group focus rooms: shared timer display with presence, no audio or video in the first version.
- AI study assistant: suggestions only, always previewed, never silent writes. Requires a server-side key and is built only after Phase 6.
- Extended analytics.

Each of these is a separate prompt with its own acceptance criteria. None begins before Phase 4 is accepted.

## 7. Phase 6: Production backend

1. Supabase project tables matching DATA_MODEL with RLS, per-verb policies scoped to `auth.uid()`.
2. Supabase repository implementations passing the same contract tests as local.
3. Real authentication replacing the demo session; signup and login flows, email confirmation as decided at that time.
4. Outbox sync for offline writes with idempotent upserts.
5. One-time user-initiated import of local user data.
6. Security review: advisors run, no secrets in frontend, admin role for /admin.
7. Deployment: GitHub as source, Cloudflare Pages for the frontend, Supabase for the backend, environment variables documented in an `.env.example`.

## 8. Testing strategy by phase

| Layer | Tool | When | What |
|---|---|---|---|
| Pure logic | Vitest | From Prompt 02 | Timer machine, scheduler, analytics, gamification, validators |
| Repository contracts | Vitest | From Prompt 02, extended in Phase 6 | Same suite for local and Supabase |
| Types and build | TypeScript, ESLint, Vite build | Every prompt | Must pass before completion |
| UI manual pass | Checklist | End of each prompt | Viewports 375, 768, 1280; keyboard; reduced motion; Hindi when available |
| Browser automation | Not in MVP | Consider in Phase 4 | Critical flows: sign up, onboarding, start and end session |

## 9. Definition of done per prompt

- The scoped feature works end-to-end, including its empty, loading, error and success states.
- Every control performs its labelled action.
- Data persists through a repository and survives reload.
- Responsive at 375, 768 and 1280 widths.
- Typecheck, lint and build pass.
- Existing routes and features still work.
- Remaining limitations are reported plainly.

## 10. Open decisions to confirm before Prompt 02

These are recorded so they are not decided silently later.

1. Supabase timing: the Project Knowledge document defers Supabase to Phase 6, while the platform default is to use Supabase for persistence. This plan follows the Project Knowledge document (local-first with repository contracts). Confirm this before Phase 6.
2. Email confirmation and password rules are decided when real auth is built, not now.
3. Violet is used as a secondary accent per the Project Knowledge palette. The platform guidance against purple-led designs is respected by keeping violet out of backgrounds and gradients.
4. Error colour: rose (#FB7185) is added so errors are not confused with the pink accent.
5. Hindi translation quality is reviewed by a native speaker before Phase 4 is accepted.
