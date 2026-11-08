# ZUSTUDY Development Roadmap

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

### Prompt 05–10: Completed Milestones (ZUSTUDY)
- **Prompt 07 (Completed)**: 8-step interactive student onboarding & academic profile setup (`/onboarding`), local repository persistence, draft auto-save, and bilingual (EN/HI) support.
- **Prompt 08 (Completed)**: Global ZUSTUDY brand audit and personalized student dashboard (`/app/dashboard`) with welcome banner, study overview, timetable preview, subject progress grid, weekly consistency, and quick actions.
- **Prompt 09 (Completed)**:
  - Official ZUSTUDY brand logo asset (`/assets/aistudio/zustudy_8338b01b.png`) and lockup (`BrandLogo.tsx`) matching `/assets/aistudio/zustudy_full_design_244f7a80.png`.
  - Light mode as default theme (`data-theme="light"`) with full dark mode (`data-theme="dark"`) support and dedicated header `ThemeToggle` persisted via `preferenceRepository`.
  - Subject Stories strip (`SubjectStoriesStrip`) and interactive `SubjectStoryViewerDialog` on `/app/dashboard` and `/app/subjects`.
  - Complete Subject Management (`/app/subjects`) with CRUD, search, category/priority/status filters, sorting, grid/list view toggle, and onboarding subject synchronization.
  - Individual Subject Workspaces (`/app/subjects/:subjectId`) with separated planned, timer-recorded, and manually logged study time metrics, plus full topic/syllabus CRUD, status tracking, and reordering.
- **Prompt 10 (Completed)**:
  - Complete Timetable & Interactive Calendar Management (`/app/timetable`, `/app/timetable/day`, `/app/timetable/week`, `/app/timetable/month`) with Daily, Weekly, and Monthly views, period navigation, `Today` jump, date picker, and subject filtering.
  - Complete Study Session Editor (`TimetableSessionDialog`) and Session Details & Quick Actions Panel (`TimetableSessionDetailDialog`) with subject/topic linking, priority, session type, auto-calculated duration, and status toggles (`planned`, `completed`, `skipped`).
  - Pure Recurrence Engine (`src/services/timetable/recurrenceEngine.ts`) supporting `none`, `daily`, `weekdays`, `weekly`, `custom_weekdays`, and `monthly` (including month-end and leap-year clamping) plus `'single'`, `'future'`, and `'all'` modification/deletion scopes.
  - Interactive pointer drag-to-move and bottom-edge drag-to-resize (snapping to 15-minute increments) plus accessible keyboard/button time and date adjustment controls.
  - Onboarding-aware Conflict Detector (`src/services/timetable/conflictDetector.ts`) detecting hard overlaps (study sessions & fixed commitments/coaching) and soft advisories (unavailable days, outside wake/sleep or preferred study hours, exceeding daily target) with explicit user override confirmation.
  - Full integration with `/app/dashboard` and `/app/subjects/:subjectId`, English & Hindi localization, and unit/integration test coverage (`tests/timetable.test.tsx`).
- **Prompt 11 (Completed)**:
  - Intelligent Study Planner & Automated Schedule Optimization (`/app/planner`) with entry points from Sidebar/More navigation, Dashboard, Timetable, Subject Management, and Individual Subject Workspaces.
  - Pure, deterministic scheduling engine (`src/services/planner/`): `availabilityCalculator.ts`, `subjectPriorityScorer.ts`, `topicAllocator.ts`, `scheduleGenerator.ts`, `scheduleOptimizer.ts`, and `missedSessionRecovery.ts`.
  - Interactive Preview-Before-Save workflow (`PlanGenerationSection`) with side-by-side comparison of protected existing sessions, replaced generated sessions, and new proposed sessions, plus session locking, time editing, removal, and subject exclusion.
  - Smart Schedule Optimization (`ScheduleOptimizationSection`) with strict safeguards for completed, locked, recurring, and manual sessions, and selective before/after improvement acceptance.
  - Missed Session Recovery (`MissedSessionRecoverySection`) detecting overdue planned sessions, supporting 6 recovery strategies (`next_available`, `preferred_period`, `tomorrow`, `next_week`, `selected_date`, `split_sessions`) plus `Skip Intentionally`, `Dismiss Suggestion`, and Bulk Recovery Preview while preserving historical session records and linking via `recoveredFromSessionId`.
  - Complete English & Hindi localization (`src/i18n/locales/en/planner.ts`, `src/i18n/locales/hi/planner.ts`) and automated test suite (`tests/planner.test.tsx`).
- **Prompt 12 (Completed)**:
  - Immersive Focus Mode & Precision Study Timer (`/app/focus`) and dedicated Session History page (`/app/focus/history`) supporting URL pre-population (`?subjectId=...`, `?sessionId=...`/`?blockId=...`, `?topicId=...`, `?mode=stopwatch|countdown|pomodoro`).
  - Pure timestamp-based timer engine (`src/services/focus/timerEngine.ts`) deriving elapsed and remaining time from wall-clock timestamps, supporting Stopwatch, Countdown (`15–90m` presets + custom duration), and customizable Pomodoro focus/short-break/long-break cycles while keeping break and paused time strictly separate from focused study time.
  - Refresh, crash, and interrupted-session recovery (`FocusRecoveryBanner`) with clock anomaly detection (`hasClockAnomaly`) and multi-tab synchronization (`src/services/focus/tabCoordinator.ts`).
  - Session Completion Summary (`FocusCompletionDialog`), Session History filtering/editing/deletion & manual study logging (`FocusSessionHistorySection`), global `ActiveFocusSessionBanner` in `AppLayout`, English & Hindi localization (`src/i18n/locales/en/focus.ts`, `src/i18n/locales/hi/focus.ts`), and automated test suite (`tests/focus.test.tsx`).
- **Prompt 13 (Completed)**:
  - Complete Progress Analytics & Productivity Dashboard (`/app/progress`, `/app/analytics`, `/app/progress/daily`, `/app/progress/weekly`, `/app/progress/monthly`, `/app/progress/subjects`, `/app/progress/reports`).
  - Pure, deterministic analytics engine (`src/services/analytics/`): `dateRangeUtils.ts`, `studyTimeAggregator.ts`, `plannedActualCalculator.ts`, `subjectAnalytics.ts`, `productivityInsights.ts`, and `analyticsEngine.ts`.
  - 6 primary KPI cards (Total Study Time distinguishing timer vs. manual and excluding break/paused time, Daily Average across elapsed days, Study Sessions, Goal Completion, Timetable Adherence, and real Current Study Streak).
  - Planned vs. Actual Study Analytics enforcing strict rules (planned sessions and unlogged `'completed'` timetable blocks never fabricate actual study time; linked focus sessions are never double-counted; midnight-spanning timer sessions split proportionally across local dates).
  - Subject-Wise Analytics preserving archived/deleted subjects with historical study time and strictly separating study-time metrics from syllabus topic completion.
  - 5 core productivity visualizations (Daily Study-Time Trend, Planned vs. Actual grouped bar chart, Subject Study Distribution, 5-level Study Activity Heatmap, and Weekday & Time-of-Day Productivity) with screen-reader accessible summaries.
  - Complete English & Hindi localization (`src/i18n/locales/en/progress.ts`, `src/i18n/locales/hi/progress.ts`) and automated test suite (`tests/progress.test.tsx`).
- **Prompt 14 (Completed)**:
  - Complete Goals Centre (`/app/goals`), Daily Missions & Weekly Challenges (`/app/missions`), and Streak & Consistency Calendar (`/app/consistency`).
  - Single authoritative streak & consistency engine (`src/services/consistency/streakEngine.ts`) shared across Dashboard, Progress Analytics, Goals, Missions, and Consistency Calendar, supporting `unconfigured`, `custom_minutes`, and `daily_goal` qualification modes, rest-day streak continuity, and `[3, 7, 14, 30, 60, 100]` day milestones.
  - Full Goal Management across 5 goal types (`daily_study_time`, `weekly_study_time`, `subject_study_time`, `study_sessions`, `topic_completion`) with immutable `GoalHistoryEntry[]` audit logs, target-change confirmation notice, and 7-day data-driven goal recommendations (`computeGoalRecommendations`).
  - Deterministic Daily Missions (`2–4`) and Weekly Challenges (`3–4`) (`src/services/consistency/missionEngine.ts`) persisted per period via `MissionRepository` and updated strictly from real recorded study slices and topic completions.
  - Missed-day recovery detection and optional 3-eligible-day Comeback Mode (`src/services/consistency/comebackEngine.ts`, `RecoveryComebackBanner.tsx`), bilingual EN/HI localization (`src/i18n/locales/en/consistency.ts`, `src/i18n/locales/hi/consistency.ts`), and automated test suite (`tests/consistency.test.tsx`).
- **Prompt 15 (Completed)**:
  - Question Bank Management, Admin Studio & Content Pipeline (`/app/admin/question-bank`, `/app/admin/questions/new`, `/app/admin/questions/:questionId`, `/app/admin/question-bank/import`, `/app/admin/question-bank/review`, `/app/admin/question-bank/taxonomy`, and `/admin` redirect).
  - Global Question Taxonomy (`QuestionTaxonomyRepository`) decoupling global subjects, hierarchical topics/subtopics, and competitive exams from private student `SubjectRecord` IDs while supporting `mappedStudentSubjectKeys` for seamless Practice Arena integration.
  - Normalized 6-type Question Engine (`single_choice`, `multiple_select`, `true_false`, `numerical`, `fill_blank`, `short_answer`) with stable option IDs (`opt_a`, `opt_b`, ...), strict publication readiness validation (`validateQuestionInput`), exact & high-similarity duplicate detection (`detectQuestionDuplicates`), and immutable version history (`QuestionVersionEntry[]`).
  - Bulk CSV (RFC-4180) and JSON (`zustudy.question-bank.export.v1`) import/export pipeline with Preview-Before-Save, 4 conflict-handling modes (default `import_as_draft`), before/after field diff inspection for `update_existing`, and atomic transactional writes with rollback.
  - 24 original illustrative sample questions (`src/services/questionBank/sampleQuestionBank.ts`) across 7 subjects loaded only via explicit admin action, student-safe Practice Arena retrieval (`getPublishedQuestionsForPractice`), complete English & Hindi localization (`src/i18n/locales/en/questionBank.ts`, `src/i18n/locales/hi/questionBank.ts`), and automated test suite (`tests/questionBank.test.tsx`).
- **Prompt 16 (Completed)**:
  - Complete Student-Facing Practice Arena (`/app/practice`, `/app/practice/setup`), Subject & Topic Discovery (`/app/practice/subject/:subjectId`, `/app/practice/subject/:subjectId/topic/:topicId`, `/app/practice/:subject`, `/app/practice/:subject/:topic`), Interactive 6-Type Quiz Engine (`/app/practice/session/:attemptId`, `/app/quiz/:quizId`), Detailed Quiz Results (`/app/practice/results/:attemptId`, `/app/results/:attemptId`), and Practice History (`/app/practice/history`).
  - Pure deterministic practice services (`src/services/practice/`): `questionSelector.ts`, `answerEvaluator.ts`, `scoringEngine.ts`, `quizTimerEngine.ts`, `quizAttemptEngine.ts`, and `quizResultBuilder.ts`.
  - Immutable `QuizQuestionSnapshot[]` captured per attempt so later Question Bank edits or archiving never corrupt historical attempt results; `short_answer` responses flagged as `pending_manual_review` with a `Provisional Score` badge; and `Retry Incorrect Questions` flow creating a new attempt from incorrect/unanswered snapshots.
  - Timestamp-based quiz timer with pause policy enforcement (`allowed` vs `disabled` for exam simulations), reload/sleep accuracy, clock anomaly clamping, automatic idempotent expiry submission, and multi-tab ownership coordination (`quizTabCoordinator`).
  - Cross-app integrations on Dashboard (`DashboardPracticeOverview`), Subject Workspace (`SubjectWorkspacePracticeSection`), and Progress Analytics (`PracticeAnalyticsSection`), keeping quiz duration and attempts strictly separate from focused study-timer hours, plus bilingual EN/HI localization and automated test suite (`tests/practice.test.tsx`).
- **Prompt 17 (Completed)**:
  - Complete Mistake Notebook (`/app/revision/notebook`), Saved Questions Library (`/app/revision/saved`), Spaced-Repetition Due Queue & Interactive Recall Session (`/app/revision/due`), Revision Calendar (`/app/revision/calendar`), Weak-Area & Revision Insights (`/app/revision/insights`), Question Detail View (`/app/revision/question/:entryId`), and Revision Centre Hub (`/app/revision`).
  - Pure deterministic revision engines (`src/services/revision/`): `spacedRepetitionEngine.ts` (`[1, 3, 7, 14, 30]` day intervals), `mistakeCaptureEngine.ts` (idempotent automatic capture of genuinely incorrect answers excluding `pending_manual_review` and `unanswered`, plus manual addition and bookmarking), `revisionQueueAndCalendarEngine.ts`, and `revisionInsightsEngine.ts`.
  - Live quiz bookmarking in `QuizSessionPage` and post-quiz mistake/bookmark/note management in `QuizResultsPage` without ever mutating historical `QuizAttemptRecord` or `QuizQuestionSnapshot` data.
  - Cross-app integrations on Dashboard (`DashboardRevisionOverview`), Study Planner (`PlannerRevisionSection` with explicit student-selected timetable block scheduling), Subject Workspaces (`SubjectWorkspaceRevisionSection`), and Progress Analytics (`ProgressRevisionAnalyticsSection`), plus bilingual EN/HI localization (`src/i18n/locales/en/revision.ts`, `src/i18n/locales/hi/revision.ts`) and automated test suite (`tests/revision.test.tsx`).
- **Prompt 18 (Completed)**:
  - Complete Gamification & Rewards Hub (`/app/gamification`, `/app/achievements`), 45-Achievement Collection (`/app/gamification/achievements`), Pinned Badges Showcase (`/app/gamification/badges`), Cosmetic Rewards Vault (`/app/gamification/rewards`), Interactive Layered SVG Avatar Studio (`/app/gamification/avatar`), 8 Virtual Study Environments (`/app/gamification/environments`), Personalized Student Profile (`/app/profile`), and Student Settings & Gamification Preferences (`/app/settings`).
  - Deterministic, idempotent XP Ledger (`src/services/gamification/xpEngine.ts`), 100-Level & 11-Rank Tier Progression Engine (`levelEngine.ts`), 45-Achievement Evaluator across 10 categories (`achievementEngine.ts`), Cosmetic Reward & Avatar Sanitization Engine (`rewardEngine.ts`), and 2-pass Event Processor (`gamificationEventProcessor.ts`).
  - Synthesized local Web Audio API ambient sound controller (`AmbientSoundController.tsx`) and non-intrusive `LevelUpCelebrationDialog.tsx` (automatically suppressed during active focus timers).
  - Cross-app integrations in App Shell (`ProfileMenu.tsx`, `AppLayout.tsx`), Dashboard (`DashboardGamificationWidget.tsx`), Focus Mode (`FocusPage.tsx`), and Progress Analytics (`ProgressGamificationAnalyticsSection.tsx`), plus bilingual EN/HI localization (`src/i18n/locales/en/gamification.ts`, `src/i18n/locales/hi/gamification.ts`) and automated test suite (`tests/gamification.test.tsx`).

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
