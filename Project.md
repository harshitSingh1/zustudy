# ZUSTUDY: Comprehensive Project, Product, Architecture & Strategy Specification

**Document Type:** Primary Internal Source of Truth (Product, Design, Architecture, Business & Roadmap)  
**Application Name:** ZUSTUDY  
**Current Stack:** React 19, TypeScript 5.5, Vite 7, Tailwind CSS v4, Zustand 5, IndexedDB (`study_app_db` v9), Supabase (`@supabase/supabase-js` v2.57 + PostgreSQL RLS)

---

## 1. Project Overview

### What is ZUSTUDY?
**ZUSTUDY** is an integrated study-management, competitive practice, cognitive training, and examination-preparation platform built primarily for Indian competitive examination aspirants and self-directed students. Rather than treating study planning, focus timers, question practice, spaced revision, and peer accountability as separate apps, ZUSTUDY connects them into a single, cohesive preparation loop.

### What Problem Does It Solve?
Millions of students preparing for high-stakes examinations (such as SSC CGL, SSC CHSL, Banking PO/Clerk/SO, Railway NTPC/Group D, UPSC/State PSC, engineering/medical entrances, and university exams) juggle disconnected tools: a paper or spreadsheet timetable, a generic Pomodoro app, scattered PDFs or test-series portals, and ad-hoc mistake lists. Because these tools do not share data, a student's timetable does not adapt when they miss a session, their wrong answers in practice quizzes do not automatically schedule spaced revision, and their daily study time does not reflect both timer sessions and quiz practice.

### Why Does It Exist & What Makes It Different?
ZUSTUDY exists to transform exam preparation from a fragmented, isolating routine into a **connected, measurable, and motivating student ecosystem**. What differentiates ZUSTUDY from conventional study planners and traditional test-series portals:
1. **Closed-Loop Preparation Workflow**: Onboarding defines the student's target exams, subjects, and weekly availability -> the Study Planner and Timetable schedule sessions -> Focus Mode and Quiz sessions track actual study time -> every wrong quiz or 1v1 Knockout answer automatically feeds the Mistake Notebook and Revision Centre -> progress updates XP, streaks, missions, and analytics.
2. **Bilingual Competitive Depth**: A standardized **7-subject, 26-chapter, 62-topic, 3,100-question bilingual (English + Hindi) 4-option MCQ bank** paired with topic-level learning studios (concepts, formulas, shortcuts, common mistakes, and solved examples).
3. **Skill-Based Competitive Arena**: Real-time **1v1 Knockout** Speed Maths battles (with Elo-style League Rating across 10 tiers and intelligent virtual opponent fallback), **Weekly & Biweekly ZUSTUDY Leagues** (40 balanced MCQs with single-submission integrity), and the **IQ Arena** (`Speed Math Sprint`, `Word Hunt`, `Pattern Forge`, and `Grid Recall`).
4. **Offline-First Resilience with Cloud Sync**: Local IndexedDB (`study_app_db` v9) and localStorage repositories allow full study, planning, practice, and revision in local/offline mode, while an outbox sync engine and Supabase Row-Level Security (RLS) synchronize authenticated user state across devices.

### Core Value Proposition
- **For Aspirants**: One workspace to plan your week, focus without distraction, practice exam-grade bilingual MCQs, sharpen calculation speed, revise every mistake until mastered, and stay consistent with friends.
- **Long-Term Vision**: Become India's most trusted, accessible, student-first preparation ecosystem that complements any teacher, coaching institute, book, or self-study routine.
- **Product Positioning**: A **connected study and exam-preparation ecosystem**, not merely a static productivity dashboard or a standalone mock-test portal.

---

## 2. Problem Statement and Product Goals

| Student Pain Point | How ZUSTUDY Addresses It in the Current Implementation |
| :--- | :--- |
| **Inconsistent study routines** | Daily study goals, streak tracking (`useConsistencyStore`), **Comeback Mode** when returning after missed days, and daily/weekly quests on the **Missions** board. |
| **Poor time management & unrealistic schedules** | **Study Planner** (`/app/planner`) calculates real daily availability, scores subjects by priority/exam weight, generates conflict-free session previews, and optimizes overloaded schedules. |
| **Difficulty maintaining revision schedules** | **Revision Centre** (`/app/revision`) automatically captures wrong answers from topic quizzes and 1v1 Knockout matches into the **Mistake Notebook** and removes a question once the student answers it correctly during revision. |
| **Lack of visibility into actual study progress** | **Unified Study Tracking** (`unifiedStudyTrackingService.ts`) aggregates Focus Mode timer sessions, manual study logs, and active quiz practice time into a 12-month activity heatmap and timeline on the **Progress** page (`/app/timetable`). |
| **Difficulty identifying weak subjects & topics** | **Weak Areas & Insights** in the Revision Centre surfaces total/monthly/weekly mistakes, solved vs. remaining counts, difficulty breakdown (Easy/Medium/Hard), Priority Weak Topics, and Subject Revision Load. |
| **Lack of motivation and accountability** | Earned-only **XP, 100-level progression, Achievements, Collectible Badges, Avatar Studio**, **1v1 Knockout**, **Weekly/Biweekly Leagues**, and **Collaborative Study Rooms** (`/app/community`). |
| **Fragmented study tools** | Unified navigation and shared domain stores (`src/store/`) ensure that actions in one module immediately update all related modules. |

---

## 3. Target Audience

### Current Primary Target Audience (Implemented & Supported in Curriculum)
1. **SSC Aspirants**: SSC CGL, SSC CHSL, SSC MTS, SSC GD Constable (`tax_exam_ssc`).
2. **Banking & Insurance Aspirants**: IBPS PO, IBPS Clerk, SBI PO, SBI Clerk, RBI Assistant, and Specialist Officer **IBPS SO / SBI SO IT Officer** (`tax_exam_banking`, including dedicated Professional Knowledge IT topics `PK-IT-001` and `PK-IT-002`).
3. **Railway Aspirants**: RRB NTPC, RRB Group D, RRB ALP & Technician (`tax_exam_railway`).
4. **UPSC & State PSC Aspirants**: Civil Services Preliminary CSAT & General Studies foundation (`tax_exam_upsc`, `tax_exam_state_psc`).
5. **School, Board & University Learners**: Class 9–12, JEE/NEET foundation, Undergraduate/Postgraduate, and campus placement aptitude learners configured via the 4-step Academic Profile onboarding catalog.

### Future Expansion Opportunities (Planned)
- Dedicated state-level examination packs (UPPSC, BPSC, MPSC, RPSC, SSC State cadres).
- Engineering & medical entrance deep-dive question banks (JEE Main/Advanced, NEET UG, GATE).
- Institutional cohorts for coaching institutes, study libraries (*Abhyasikas*), and college placement cells.

---

## 4. Product Features and Modules

Every module below has been audited directly against `src/features/`, `src/store/`, `src/services/`, and `src/app/router.tsx`.

### 4.1 Public Homepage & Legal Pages (`/`, `/privacy`, `/terms`)
- **Status**: **Fully Implemented** (`LandingPage.tsx`, `LegalPage.tsx`).
- **Purpose & Functionality**: Single-route public marketing page (`/`, with `/features`, `/how-it-works`, and `/home` resolving to `/`) featuring an editorial hero with an interactive 4-tab live product preview (*IQ Arena*, *League*, *Study Planner*, *Focus & Revision*), a 5-step student journey timeline, a 6-card core features grid with custom SVG illustrations, a 6-question FAQ accordion, a final CTA banner, and a 3-column footer. Includes dedicated Privacy Policy (`/privacy`) and Terms of Service (`/terms`) pages.

### 4.2 Authentication & Account Recovery (`/login`, `/signup`, `/forgot-password`, `/verify`, `/reset-password`, `/auth/callback`)
- **Status**: **Fully Implemented** (`src/features/auth/`, `useAuthStore.ts`, `supabaseClient.ts`).
- **Purpose & Functionality**: Supports email/password sign-up with 6-digit OTP email verification (`VerifyEmailPage.tsx`), password login, Google OAuth 2.0 redirect flow (`OAuthCallbackPage.tsx`), password reset email + recovery (`ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`), and explicit **Local / Demo Student Mode** when Supabase credentials are not configured or when a user studies offline.
- **Cross-Module Connection**: `RequireSession` guards all `/app/*` and `/onboarding` routes, triggers `migrateLocalDataToSupabase` upon first authenticated login, and isolates per-user local storage caches on logout or account switch.

### 4.3 Academic Profile & 4-Step Onboarding (`/onboarding`)
- **Status**: **Fully Implemented** (`OnboardingPage.tsx`, `useOnboardingStore.ts`, `onboardingCatalog.ts`).
- **Workflow**: Consolidated into 4 focused steps:
  1. **Education (`Step3Education`)**: Education stage (School, Board Exam, Competitive Exam, College/University, Professional/Self-Study), stream, and medium of instruction.
  2. **Examinations (`Step2Examinations`)**: Target competitive exams with exam dates and priority ordering.
  3. **Availability (`Step5Availability`)**: Daily study capacity (weekday vs. weekend hours) and preferred study time windows (Morning, Afternoon, Evening, Night).
  4. **Review & Launch (`Step8Review`)**: Summary verification and automatic provisioning of the student's core subjects and initial study targets.

### 4.4 Student Dashboard (`/app/dashboard`)
- **Status**: **Fully Implemented** (`DashboardPage.tsx`, `useDashboardStore.ts`).
- **Purpose & Functionality**: Central command center displaying:
  - First-run interactive Product Tour prompt (`dashboard-tour-banner`).
  - `DashboardWelcomeBanner`: Personalized greeting, exam countdown badge, daily study goal ring, and direct **Focus Mode** launch button (with blue flame icon).
  - `DashboardSubjectProgress`: Multi-color subject mastery cards with direct navigation to each Subject Workspace.
  - `DashboardTimetablePreview` & `DashboardPlannerOverview`: Today's scheduled sessions and adaptive planner quick actions.
  - `DashboardGoalsConsistency`: Weekly study time, active streak, and mission progress.
  - `LeagueProgressionCard`, `DashboardPracticeOverview`, and `DashboardRevisionOverview`: Live League Rating tier, recent quiz accuracy, and Mistake Notebook due count.

### 4.5 Subject Management, Subject Workspace & Daily Subject Stories (`/app/subjects`, `/app/subjects/:subjectId`)
- **Status**: **Fully Implemented** (`SubjectsPage.tsx`, `SubjectWorkspacePage.tsx`, `SubjectStoriesRow.tsx`, `useSubjectStore.ts`, `useDailyStoryStore.ts`).
- **Purpose & Functionality**:
  - **7 Core Standardized Subjects**: Quantitative Aptitude (`QA`), Verbal Reasoning (`VR`), English (`EN`), General Awareness (`GA`), Professional Knowledge IT (`PK`), Speed Maths (`SM`), and Computer Knowledge (`CK`), plus custom student-created subjects.
  - **Daily Subject Stories**: Instagram-style daily concept & quick-question story rings at the top of the Subjects page (`SubjectStoryViewerDialog.tsx`).
  - **Subject Learning Studio (`SubjectWorkspacePage.tsx`)**: Opening any subject automatically collapses the desktop sidebar so the student can study with maximum focus. Inside the workspace, students browse chapters and topics, read bilingual **Study Notes** (Introduction, Core Concepts, Formulas, Shortcuts & Tricks, Common Mistakes, and Solved Examples), and practice topic-specific 4-option MCQs inline or launch a full 50-question topic quiz.

### 4.6 Study Planner (`/app/planner`)
- **Status**: **Fully Implemented** (`StudyPlannerPage.tsx`, `usePlannerStore.ts`, `src/services/planner/`).
- **Purpose & Functionality**:
  - **Generate Plan (`PlanGenerationSection`)**: Computes available time slots across a 7-day, 14-day, or custom date horizon using `availabilityCalculator.ts`, scores subjects via `subjectPriorityScorer.ts`, and allocates topics via `topicAllocator.ts`. Students can lock, edit, or remove proposed sessions before accepting them into the Timetable.
  - **Schedule Optimization (`ScheduleOptimizationSection`)**: Detects overloaded days, back-to-back fatigue, and unbalanced subject distribution, proposing one-click schedule adjustments.
  - **Revision Topics Ready (`PlannerRevisionSection`)**: Displays subjects/topics with pending mistakes and redirects directly to the **Revision Centre** (`/app/revision`) so students revise their actual wrong questions rather than padding the timetable with unnecessary 15-minute blocks.
  - **Weekly Study Plan Strip**: Displays scheduled sessions with direct **Edit** (pencil icon) and **Delete** (trash icon) actions on each session card.

### 4.7 Progress & Timetable Page (`/app/timetable`, `/app/timetable/day`, `/app/timetable/week`, `/app/timetable/month`)
- **Status**: **Fully Implemented** (`TimetablePage.tsx`, `useTimetableStore.ts`, `useProgressStore.ts`).
- **Navigation Note**: Positioned in the **5th primary navigation slot** and labeled **Progress** (`nav.timetable`).
- **Purpose & Functionality**:
  - **12-Month Study Activity Heatmap (`ProgressActivityCalendar`)**: GitHub-style daily consistency grid with KPI summary cards (Total Study Time, Active Study Days, Current Streak, Longest Streak) and a click-to-inspect Day Detail Drawer.
  - **Subject Allocation Grid (`TimetableSubjectGrid`)**: Visual breakdown of scheduled vs. completed hours per subject, with ability to create/edit/delete subjects and filter the timeline.
  - **Interactive Calendar Timeline (`DailyCalendarView`, `WeeklyCalendarView`, `MonthlyCalendarView`)**: Switching between **Day / Week / Month** or clicking date navigation buttons automatically smooth-scrolls to `#timetable-timeline-section`. Supports recurring sessions (daily, weekly, custom weekdays), conflict detection (`conflictDetector.ts`), and occurrence-level vs. series-level edits (`RecurringScopeDialog.tsx`).

### 4.8 Focus Mode & Study Session Tracking (`/app/focus`, `/app/focus/history`)
- **Status**: **Fully Implemented** (`FocusPage.tsx`, `FocusHistoryPage.tsx`, `useFocusStore.ts`, `timerEngine.ts`).
- **Purpose & Functionality**:
  - **Precision Timer Engine**: Supports **Countdown** (25m, 45m, 60m, 90m, or custom 5–240m), **Pomodoro** (configurable focus/short-break/long-break cycles), and **Stopwatch** modes using wall-clock timestamp deltas (`Date.now()`) rather than drift-prone interval counters.
  - **Ambient Sound Controller**: Built-in Web Audio API procedural soundscapes (`AmbientSoundController.tsx`) for distraction-free study.
  - **Multi-Tab & Refresh Persistence**: BroadcastChannel + `localStorage` heartbeat synchronization prevents duplicate timers across browser tabs and resumes active sessions seamlessly after page reload.
  - **Active Focus Banner**: When navigating away from `/app/focus`, `ActiveFocusSessionBanner` stays pinned at the top of the app shell with live countdown and quick return/pause controls.

### 4.9 League & Competitive Practice Hub (`/app/practice`, `/app/practice/subject/:subjectId`, `/app/quiz/:attemptId`, `/app/results/:attemptId`)
- **Status**: **Fully Implemented** (`PracticeArenaPage.tsx`, `ZustudyLeagueView.tsx`, `KnockoutArenaView.tsx`, `PracticeSubjectDiscoveryPage.tsx`, `QuizSessionPage.tsx`, `QuizResultsPage.tsx`).
- **Navigation Note**: Labeled **League** (`nav.practice`) in the primary navigation bar. Quick Practice setup forms and the standalone Practice History page were intentionally removed to keep the workflow direct.
- **Three-Row Architecture on `/app/practice`**:
  1. **Row 1 (Competitive Mode Toggle & History Action)**: Switches between **1v1 Knockout** (default) and **ZUSTUDY League**, plus a **Practice History** button that navigates directly to `/app/revision?tab=knockout`.
  2. **Row 2 (Active Competitive Arena)**:
     - **1v1 Knockout (`KnockoutArenaView.tsx`)**: 2-minute, 15-question Speed Maths head-to-head match. Features Elo-style League Rating (`400` starting rating across 10 tiers from *Beginner* to *Elite*), speed bonuses (`+15` for `<=3s`, `+10` for `<=6s`), mathematical early-knockout detection, and automatic fallback to a tier-calibrated virtual opponent from a 10,000-combination Indian name pool (100 first names × 100 surnames, plus unique 3–4 digit suffixes) if no live human opponent joins within 15–20 seconds. Stores up to the **latest 7 match histories** (`MAX_KNOCKOUT_HISTORY_COUNT = 7`) and automatically prunes older records.
     - **ZUSTUDY League (`ZustudyLeagueView.tsx`)**: **Weekly League** (7-day window, 40 balanced MCQs) and **Biweekly League** (14-day window, 40 balanced MCQs). Enforces a strict single submission per season, supports mid-exam resume, and ranks participants on a live leaderboard by highest score first, then earliest submission timestamp.
  3. **Row 3 (Subject & Topic Discovery)**: Displays the 7 canonical subjects and active profile subjects. Clicking any topic immediately starts or resumes its **50-question bilingual MCQ quiz** (`QuizSessionPage.tsx`) without intermediate setup dialogs.

### 4.10 IQ Arena (`/app/progress`)
- **Status**: **Fully Implemented** (`ProgressDashboardPage.tsx`, `SpeedMathSprintView.tsx`, `CognitiveGameSessionView.tsx`, `IqArenaIllustrations.tsx`, `useIqArenaStore.ts`, `iqArenaEngine.ts`).
- **Navigation Note**: Labeled **IQ Arena** (`nav.progress`) in the primary navigation bar.
- **Purpose & Functionality**: A compact, colorful cognitive and calculation training arena built exclusively with custom inline SVG illustrations and zero external raster images:
  1. **Speed Math Sprint**: Two side-by-side mode panels:
     - **2-Minute Time Attack**: Total 2-minute (120-second) session timer to solve as many procedural arithmetic/algebra questions as possible, with a visible `MM:SS` countdown badge.
     - **Endless Survival**: 3 lives (`♥♥♥`) where each wrong answer or per-question timeout costs 1 life.
     - **10 Simplified Main Topics (All Selected by Default)**: *Addition*, *Subtraction*, *Multiplication*, *Division*, *Squares*, *Square Roots*, *Cubes*, *Cube Roots*, *Percentage*, and *Linear Equations* (with internal subtopics preserved in `iqArenaEngine.ts`), plus **Numeric Keypad** vs. **4-Option Multiple Choice** answer mode toggle.
  2. **Cognitive Training Games (3 Games)**:
     - **Word Hunt** (`word_hunt`, replacing the legacy Sequence Rush game): Letter-grid vocabulary and word-finding challenge.
     - **Pattern Forge** (`pattern_forge`): Visual/symbolic matrix deduction challenge.
     - **Grid Recall** (`grid_recall`): Spatial working-memory tile recall challenge.
  3. **My Best Records**: Minimal 4-card personal-best strip stored locally and synchronized to Supabase (`iq_arena_personal_bests` migration `20261116000001_iq_arena_personal_bests.sql`), kept exclusively inside IQ Arena.

### 4.11 Revision Centre, Mistake Notebook & 1v1 Knockout History (`/app/revision`, `/app/revision/calendar`, `/app/revision/question/:entryId`)
- **Status**: **Fully Implemented** (`RevisionCentrePage.tsx`, `RevisionCalendarPage.tsx`, `RevisionQuestionDetailPage.tsx`, `useRevisionStore.ts`).
- **Four-Tab Architecture on `/app/revision`**:
  1. **Mistake Notebook (`notebook`)**: Lists all active wrong questions captured from topic quizzes. Each card displays clean metadata and exactly two primary actions: **Revise Now** and **Save** (the redundant *Inspect* button and duplicate *Due Queue* tab were removed). **Mastery Rule**: Once a student answers a Mistake Notebook question correctly during revision (`RevisionRecallSessionView`), it is automatically removed from the Mistake Notebook so students are not asked the same mastered question repeatedly.
  2. **1v1 Knockout History (`knockout`)**: Stores up to the **latest 7 completed 1v1 Knockout matches**, showing match scores, opponent details, and every wrong question from those matches with **Practice** and **Save** buttons.
  3. **Saved Questions (`saved`)**: Bookmark vault with custom tags (`important`, `formula`, `concept`, `revisit`) and personal notes. **Persistence Rule**: Saved questions are never deleted even when their source 1v1 Knockout match is pruned after 7 games or when a Mistake Notebook item is mastered.
  4. **Weak Areas & Insights (`insights`)**: Scannable analytics dashboard displaying Total Mistakes, Monthly Mistakes, Weekly Mistakes, Mistakes Solved vs. Left, Difficulty Breakdown (Easy / Medium / Hard), Priority Weak Topics, Subject Revision Load, and Smart Revision Preferences. Fully localized across English, Hindi, and Hinglish.

### 4.12 Goals, Daily/Weekly Missions & Streaks (`/app/missions`)
- **Status**: **Fully Implemented** (`MissionsPage.tsx`, `useConsistencyStore.ts`, `missionEngine.ts`).
- **Purpose & Functionality**: Fantasy quest-board interface featuring an authoritative Level & XP progress bar, **3 Daily Quests** (Focus Quest, Session Quest, Subject Explorer), **3 Weekly Challenges** (Weekly Focus Journey, Session Explorer, Consistency Quest), and a Streak & Comeback Mode tracker. Rewards are granted automatically upon real study/quiz completion.

### 4.13 Gamification Hub, Achievements, Badges, Rewards Vault & Avatar Studio (`/app/gamification/*`)
- **Status**: **Fully Implemented** (`GamificationHubPage.tsx`, `AchievementsCollectionPage.tsx`, `BadgesShowcasePage.tsx`, `RewardsVaultPage.tsx`, `AvatarStudioPage.tsx`, `useGamificationStore.ts`).
- **Purpose & Functionality**:
  - **Earned-Only Progression**: 100-level progression curve (`levelEngine.ts`), milestone achievements across 5 categories (*Consistency*, *Focus*, *Subjects*, *Practice*, *Planner*), 3D SVG collectible badges (`BadgesShowcasePage.tsx`), and unlockable profile titles, frames, and themes (`RewardsVaultPage.tsx`).
  - **Avatar Studio (`/app/gamification/avatar`)**: Interactive SVG character customizer allowing students to equip unlocked hairstyles, outfits, accessories, expressions, aura effects, and frames (`StudentAvatarRenderer.tsx`).

### 4.14 Collaborative Study Rooms & Student Community (`/app/community`, `/app/community/rooms/:roomId`)
- **Status**: **Fully Implemented** (`CommunityHubPage.tsx`, `StudyRoomWorkspacePage.tsx`, `src/services/repositories/communityRepository.ts`).
- **Purpose & Functionality**:
  - Consolidated into a unified **Study Rooms & Friends** hub (`/app/community`, with legacy `/app/community/circles` and `/app/community/rooms` routes redirecting cleanly to `/app/community`).
  - Students can create Public or Private Study Rooms (with 6-character invite codes), join active focus rooms (`StudyRoomWorkspacePage.tsx`), synchronize shared room Pomodoro/focus timers, post real-time room activity updates, manage friends and friend requests, and report inappropriate content (`ReportContentDialog.tsx`).

### 4.15 Student Profile, Settings, Notifications, Help & Tour (`/app/profile`, `/app/settings`, `/app/notifications`, `/app/help`, `/app/tour`)
- **Status**: **Fully Implemented** (`StudentProfilePage.tsx`, `SettingsPage.tsx`, `NotificationCentrePage.tsx`, `NotificationSettingsPage.tsx`, `HelpCentrePage.tsx`, `ProductTourPage.tsx`).
- **Purpose & Functionality**:
  - **Profile & Settings**: Displays academic identity, equipped avatar/title/frame, profile completion score (`profileCompletion.ts`), interface language selector, light/dark theme toggle, JSON backup export/import (`backupService.ts`), and account deletion/sign-out controls.
  - **Notifications**: In-app notification center (`NotificationCentrePage.tsx`) and granular category preferences (`NotificationSettingsPage.tsx`).
  - **Help & Guided Tour**: Searchable FAQ & troubleshooting guide (`/app/help` and `/help`) and an interactive step-by-step spotlight product tour (`ProductTourOverlay.tsx`).

### 4.16 Admin Center & Question Bank Studio (`/app/admin/*`)
- **Status**: **Fully Implemented** (`AdminOverviewPage.tsx`, `AdminUsersPage.tsx`, `AdminUserDetailPage.tsx`, `AdminLeaguePage.tsx`, `AdminNotificationsPage.tsx`, `AdminAuditLogsPage.tsx`, `QuestionBankDashboardPage.tsx`, `QuestionEditorPage.tsx`, `QuestionImportPage.tsx`, `QuestionReviewQueuePage.tsx`, `QuestionTaxonomyPage.tsx`).
- **Purpose & Functionality**: Guarded by `RequireAdmin` (`useAdminStore.ts`). Enables authorized administrators to inspect platform KPIs, manage student accounts, schedule or override Weekly/Biweekly League seasons, upload/validate CSV & JSON question batches against 11 strict bilingual validation rules, edit questions, manage the 62-topic taxonomy, broadcast notifications, and audit administrative actions.

---

## 5. Detailed User Journey

```mermaid
flowchart TD
    A[First Visit: Public Homepage /] --> B{Sign Up / Log In or Local Mode}
    B -->|New Account| C[Email OTP Verification / Google OAuth]
    C --> D[4-Step Academic Onboarding /onboarding]
    B -->|Returning Student| E[Student Dashboard /app/dashboard]
    D -->|1. Education -> 2. Exams -> 3. Availability -> 4. Review| E
    E --> F[Study Planner /app/planner]
    F -->|Generate & Accept Schedule| G[Progress & Timetable /app/timetable]
    E --> H[Subjects & Learning Studio /app/subjects]
    H -->|Read Bilingual Notes & Shortcuts| I[50-Question Topic Quiz /app/quiz/:id]
    G -->|Start Scheduled Block| J[Focus Mode Timer /app/focus]
    E --> K[League Hub /app/practice]
    K -->|2-Min 15-Q Speed Maths| L[1v1 Knockout Battle]
    K -->|40-MCQ Seasonal Exam| M[Weekly / Biweekly ZUSTUDY League]
    E --> N[IQ Arena /app/progress]
    N -->|Speed Math Sprint / Word Hunt / Pattern Forge / Grid Recall| O[Personal Best Records]
    I -->|Wrong Answers Auto-Captured| P[Revision Centre /app/revision]
    L -->|Last 7 Matches & Wrong Questions| P
    P -->|Correct Answer in Recall Session| Q[Mastered & Removed from Mistake Notebook]
    J --> R[Unified Study Tracking + XP + Missions + Streaks]
    I --> R
```

1. **First Visit (`/`)**: The visitor explores the interactive 4-tab hero preview (*IQ Arena*, *League*, *Study Planner*, *Focus & Revision*), reviews the 5-step preparation workflow and 6 feature cards, switches between English, Hindi, or Hinglish, and clicks **Start Studying Free**.
2. **Registration & Authentication (`/signup`, `/verify`, `/login`)**: The student signs up via email/password (verifying via a 6-digit OTP or confirmation link) or Google OAuth. If working in a local/offline environment without Supabase configured, the app provisions a persistent local student session.
3. **Academic Onboarding (`/onboarding`)**: The student completes 4 steps: Education Stage, Target Competitive Exams, Daily/Weekly Study Availability, and Profile Review. Upon completion, ZUSTUDY provisions their canonical subjects and study targets.
4. **Planning & Scheduling (`/app/planner` -> `/app/timetable`)**: In the Study Planner, the student generates a conflict-free 7-day or 14-day study schedule weighted by subject priority and exam proximity, previews or edits individual blocks, and accepts them into their Timetable.
5. **Focused Study (`/app/subjects/:subjectId` & `/app/focus`)**: Opening a Subject Workspace automatically collapses the left sidebar so the student can read bilingual concepts, formulas, and shortcuts without distraction. Clicking any **Focus Mode** button (marked with the signature blue flame icon) launches the precision countdown, Pomodoro, or stopwatch timer with optional procedural ambient audio.
6. **Practice & Competitive Testing (`/app/practice` & `/app/progress`)**:
   - For deep syllabus mastery, the student selects any topic to launch or resume its **50-question bilingual MCQ quiz**.
   - For high-pressure calculation speed, the student enters **1v1 Knockout** (15 questions in 2 minutes) or **IQ Arena Speed Math Sprint** (2-Minute Time Attack or 3-Life Endless Survival).
   - For exam-style benchmarking, the student enters the active **Weekly or Biweekly ZUSTUDY League** (40 balanced MCQs).
7. **Mistake Recovery & Spaced Revision (`/app/revision`)**: Every wrong answer from topic quizzes lands in the **Mistake Notebook**, while the latest 7 **1v1 Knockout** matches and their wrong questions appear in the **1v1 Knockout History** tab. When the student clicks **Revise Now** and answers a notebook question correctly, it is immediately cleared from the Mistake Notebook. Important questions can be bookmarked to **Saved Questions** permanently.
8. **Progress, Gamification & Peer Accountability (`/app/timetable`, `/app/missions`, `/app/gamification`, `/app/community`)**: Completed sessions and quizzes update the 12-month activity calendar, advance daily/weekly quests, award XP toward levels and 3D badges, unlock avatar customizations, and can be shared inside live **Study Rooms**.

---

## 6. Design Philosophy and Visual Identity

### 6.1 Core UI Philosophy
ZUSTUDY is designed as a **premium, modern, student-first preparation ecosystem**:
- **Action-Oriented & Compact**: Removes decorative clutter, redundant status badges, and multi-step setup dialogs (e.g., clicking a topic starts its 50-question quiz immediately; IQ Arena opens directly to Speed Math Sprint; selecting Day/Week/Month on the Progress page automatically scrolls to the timeline).
- **Zero Em-Dash Punctuation Policy**: User-facing copy across English, Hindi, and Hinglish never uses the em dash character (`U+2014`), favoring clean colons, commas, full stops, parentheses, middle dots (`·`), en dashes (`–`), or standard hyphens (`-`).
- **100% Vector & SVG Artwork**: All illustrations across the public landing page, IQ Arena, Subject Heroes, Gamification Badges, and Avatar Studio are locally rendered inline SVG and CSS vector compositions, ensuring crisp scaling, fast load times, and zero broken external image dependencies.

### 6.2 Layout & Navigation Architecture (`AppLayout.tsx`, `AppSidebar.tsx`, `MobileMoreMenu.tsx`)
- **Desktop Sidebar (`AppSidebar.tsx`)**:
  - Sticky left navigation (`80px` collapsed, resizable between `196px` and `256px` when expanded via an interactive right-edge drag handle).
  - Features a single circular collapse/expand button positioned on the right border aligned with the *Main Navigation* heading, plus a subtle animated blue edge shimmer on the right border below the top header that appears **only on sidebar hover or active resize**.
  - **Auto-Focus Collapse**: Navigating into any Subject Workspace (`/app/subjects/:subjectId` or `/app/practice/subject/:subjectId`) automatically collapses the sidebar so the student can read and practice without visual clutter.
  - **Primary Navigation Order (First 5 Items)**:
    1. **Dashboard** (`/app/dashboard`)
    2. **Subjects** (`/app/subjects`)
    3. **League** (`/app/practice`)
    4. **IQ Arena** (`/app/progress`)
    5. **Progress** (`/app/timetable`)
  - **Secondary ("More") Navigation**: *Study Planner* (`/app/planner`), *Missions* (`/app/missions`), *Community* (`/app/community`), *Revision* (`/app/revision`), *Achievements* (`/app/gamification`), *Profile* (`/app/profile`), plus *Admin* (`/app/admin`) for authorized administrators and *Help* (`/app/help`) in the footer.
- **Mobile Navigation (`MobileBottomNavigation.tsx` & `MobileMoreMenu.tsx`)**:
  - Bottom bar provides instant thumb access to *Dashboard*, *Progress*, *League*, *IQ Arena*, and *Profile*.
  - Hamburger drawer slides in from the **right** (`w-64 max-w-[76vw] sm:w-72`) so the background page remains partially visible, organizing the first 5 primary items under **Main navigation** and the remaining items under **More**.

### 6.3 Typography, Color Tokens & Themes (`src/styles/globals.css`)
- **Self-Hosted Variable Fonts (via Fontsource)**:
  - **Headings (`--font-heading`)**: `Manrope Variable` with fallback to `Inter Variable` and `Noto Sans Devanagari Variable`.
  - **Body & UI (`--font-sans`)**: `Inter Variable` paired with `Noto Sans Devanagari Variable` for native Hindi script rendering.
  - **Timers & Telemetry (`--font-mono`)**: System monospace stack with `tabular-nums` for jitter-free countdowns.
- **Light & Dark Theme Tokens**:
  - **Light Mode (Default)**: Background `#f8fafc`, Surface `#ffffff`, Elevated Surface `#f1f5f9`, Primary `#0284c7` (Sky/Cobalt), Secondary `#7c3aed` (Violet), Success `#059669`, Warning/Achievement `#d97706`, Danger `#dc2626`, Text Primary `#0f172a`.
  - **Dark Mode (`[data-theme="dark"]` / `.dark`)**: Deep slate/navy canvas `#080d1b`, Surface `#111a2d`, Elevated Surface `#151f36`, Primary `#38bdf8`, Secondary `#8b5cf6`, Success `#34d399`, Achievement `#fbbf24`, Text Primary `#f8fafc`.
- **Distinctive Visual Signifiers**:
  - Every **Focus Mode** button across the entire application uses a signature **blue flame icon** (`text-sky-500` / `fill-sky-400`).

### 6.4 Trilingual Localization (`src/i18n/`)
- Full interface localization across **English (`en`)**, **Hindi (`hi`)**, and **Hinglish (`hinglish`)**, persisted via `usePreferenceStore`.
- Separate **Content Language** support (`en` / `hi`) for the 3,100-question MCQ bank and 62-topic learning studio notes.

---

## 7. Gamification System

ZUSTUDY's gamification architecture (`src/services/gamification/`, `src/services/consistency/`, `src/services/league/`) is built around a strict product rule: **rewards are earned exclusively through verified study, practice, and consistency, never purchased or granted for hollow clicks.**

| Component | Implementation Details |
| :--- | :--- |
| **XP & 100-Level Curve (`levelEngine.ts`)** | Deterministic XP ledger (`xpEngine.ts`) awards XP for completed Focus Mode minutes, finished topic quizzes, accuracy bonuses, daily/weekly mission claims, and streak milestones. Levels progress from Level 1 to Level 100 with celebratory level-up dialogs (`LevelUpCelebrationDialog.tsx`). |
| **Daily Goals & Streaks (`streakCalculator.ts`)** | Tracks consecutive qualifying study days. Includes **Comeback Mode**, which scales daily targets empathetically when a student returns after a multi-day gap so they are encouraged rather than penalized. |
| **Quest Board Missions (`missionEngine.ts`)** | Generates 3 Daily Quests and 3 Weekly Challenges calibrated to the student's target daily study minutes. |
| **Achievements & 3D Badges (`achievementEvaluator.ts`)** | Evaluates 5 milestone tracks (*Consistency*, *Focus*, *Subjects*, *Practice*, *Planner*) across Bronze, Silver, Gold, Platinum, and Diamond tiers, unlocking 3D SVG badges in the Badges Showcase. |
| **Rewards Vault & Avatar Studio (`avatarCatalog.ts`)** | Levels and achievements unlock profile titles, avatar frames, hairstyles, outfits, and aura effects that students equip in the Avatar Studio. |
| **1v1 Knockout & League Rating (`knockoutScoringEngine.ts`)** | Head-to-head 15-question Speed Maths sprints (+20 base points per correct answer, +15 speed bonus for `<=3s`, +10 for `<=6s`, 0 penalty for wrong answers). Updates an Elo-style **League Rating** (starting at `400`) across 10 competitive tiers (*Beginner*, *Learner*, *Challenger*, *Contender*, *Warrior*, *Specialist*, *Expert*, *Champion*, *Master*, *Elite*). |
| **Weekly & Biweekly ZUSTUDY Leagues (`zustudyLeagueEngine.ts`)** | Seasonal 40-question balanced exams with live leaderboards ranked by score and earliest completion timestamp. |

---

## 8. Study Tracking and Scheduling Logic

### 8.1 Unified Study Session Lifecycle (`useFocusStore.ts`, `timerEngine.ts`, `unifiedStudyTrackingService.ts`)
- **Wall-Clock Precision**: Active timers store `startedAt`, `accumulatedElapsedMs`, and `lastResumedAt` timestamps. Elapsed time is computed from `Date.now()` deltas so background tab throttling or browser sleep never skews study duration.
- **Pause, Resume & Break Handling**: Pomodoro sessions transition automatically or manually between focus intervals and short/long breaks while recording only genuine focus time toward study analytics.
- **Manual Study Logs**: Students can log offline study sessions (`logManualStudySession`) with subject, duration, and date, which merge into the unified study ledger alongside timer sessions and active quiz durations.
- **Refresh Persistence & Multi-Tab Sync**: Active timer state is persisted in `localStorage` (`study_app_active_focus_session`) and broadcast via `BroadcastChannel` (`study_app_focus_channel`). If another tab is running an active timer, secondary tabs display a synchronization notice (`focus-multi-tab-banner`).

### 8.2 Intelligent Timetable & Study Planner Logic (`src/services/planner/`, `src/services/timetable/`)
- **Availability Calculation (`availabilityCalculator.ts`)**: Subtracts existing locked/manual timetable occurrences and buffer gaps (`minimumGapMinutes`) from the student's weekday/weekend capacity windows.
- **Subject Priority Scoring (`subjectPriorityScorer.ts`)**: Weights each active subject by exam importance, current mastery gap, recent study deficit, and user priority rank.
- **Topic Allocation (`topicAllocator.ts`)**: Assigns concrete syllabus topics to generated study blocks so every planned session has a clear learning objective.
- **Recurrence & Conflict Engine (`recurrenceEngine.ts`, `conflictDetector.ts`)**: Expands master recurring blocks (`none`, `daily`, `weekly`, `weekdays`, `custom`) across any date range, supports single-occurrence overrides (`exdates` and override blocks), and detects overlapping time ranges before saving.

---

## 9. Technology Stack and Architecture

### 9.1 Verified Technology Stack

| Layer | Technology | Version / Implementation |
| :--- | :--- | :--- |
| **Frontend Framework** | React + TypeScript | React `^19.3.1`, TypeScript `~5.5.3` |
| **Build Tool & Dev Server** | Vite + `@vitejs/plugin-react` | Vite `^7.3.7` (Port `3000`), PWA via `vite-plugin-pwa` `^2.0.0` |
| **Styling & Design System** | Tailwind CSS v4 + CSS Custom Properties | `@tailwindcss/vite` `^4.3.3`, semantic tokens in `src/styles/globals.css` |
| **UI Primitives & Icons** | Radix UI + Lucide React + Sonner | `@radix-ui/react-*` primitives, `lucide-react` `^0.446.0`, `sonner` `^2.0.8` |
| **State Management** | Zustand | `zustand` `^5.0.16` (22 modular domain stores in `src/store/`) |
| **Routing** | React Router | `react-router-dom` `^7.18.5` (`createBrowserRouter` in `src/app/router.tsx`) |
| **Forms & Validation** | React Hook Form + Zod | `react-hook-form` `^7.91.0`, `zod` `^4.6.7`, `@hookform/resolvers` |
| **Animation & Charts** | Framer Motion + Recharts | `framer-motion` `^14.9.0`, `recharts` `^3.10.1` |
| **Local Persistence** | IndexedDB + LocalStorage | Custom typed IndexedDB wrapper (`src/services/storage/indexedDb.ts`, DB `study_app_db` v9) |
| **Backend & Database** | Supabase (PostgreSQL + Auth + Realtime + RLS) | `@supabase/supabase-js` `^2.57.4`, 13 SQL migrations in `supabase/migrations/` |
| **Data Import / Export** | SheetJS (`xlsx`) + JSON Backup | `xlsx` `^0.18.5` for MCQ spreadsheets; `backupService.ts` for full student data snapshots |
| **Testing & Linting** | Vitest + React Testing Library + ESLint 9 | `vitest` `^5.0.5`, `@testing-library/react` `^16.3.3`, `jsdom` `^30.1.3` |

### 9.2 High-Level Architecture Diagram

```mermaid
graph TB
    subgraph Presentation["Presentation Layer (React 19 + Tailwind CSS v4)"]
        PublicPages["Public Homepage & Legal Pages"]
        AuthPages["Auth & 4-Step Onboarding"]
        StudentApp["Protected Student Workspace (/app/*)"]
        AdminStudio["Protected Admin Center (/app/admin/*)"]
    end

    subgraph StateLayer["State Management Layer (22 Zustand Stores)"]
        CoreStores["useAuthStore / useOnboardingStore / usePreferenceStore"]
        StudyStores["useSubjectStore / usePlannerStore / useTimetableStore / useFocusStore"]
        ArenaStores["usePracticeStore / useLeagueStore / useIqArenaStore / useRevisionStore"]
        SocialGamification["useConsistencyStore / useGamificationStore / useProgressStore / useSyncStore"]
    end

    subgraph ServiceLayer["Domain Engines & Repository Layer (src/services/)"]
        Engines["Planner, Timer, IQ Arena, League, Knockout, Revision & Gamification Engines"]
        Repos["Dual-Mode Repositories (Local IndexedDB + Cloud Supabase)"]
        SyncEngine["Offline Outbox Queue & Conflict Resolver"]
    end

    subgraph Persistence["Storage & Backend Infrastructure"]
        IDB[("Browser IndexedDB (study_app_db v9) & localStorage")]
        Supabase[("Supabase PostgreSQL + Auth + Realtime + RLS Policies")]
    end

    Presentation --> StateLayer
    StateLayer --> ServiceLayer
    Repos --> IDB
    Repos --> SyncEngine
    SyncEngine --> Supabase
```

### 9.3 Repository Directory Structure
```text
/
├── content/mcqs/          # Canonical bilingual MCQ JSON topic files & manifest
├── docs/                  # Architectural, database, security, and editorial audit docs
├── public/                # Static PWA icons, manifest, _redirects, and brand assets
├── scripts/               # Node CLI scripts for MCQ validation, publishing, and reporting
├── src/
│   ├── app/               # App shell layouts (AppLayout, PublicLayout), router, navigation
│   ├── components/        # Reusable UI primitives (ui/), layout chrome, auth guards, PWA prompts
│   ├── features/          # 19 feature modules (landing, auth, onboarding, dashboard, subjects,
│   │                      # planner, timetable, focus, practice, progress, revision, missions,
│   │                      # gamification, community, notifications, help, tour, question-bank, admin)
│   ├── hooks/             # Custom React hooks (useTranslation, useNetworkStatus, engagement tracker)
│   ├── i18n/              # Trilingual dictionaries (en, hi, hinglish)
│   ├── lib/               # Constants, route paths, Supabase client, motion variants, utilities
│   ├── services/          # 24 domain service packages & dual-mode repositories
│   ├── store/             # 22 Zustand state stores
│   ├── styles/            # Tailwind CSS v4 entry & semantic design tokens (globals.css)
│   └── types/             # Strict TypeScript domain interfaces
├── supabase/              # Supabase config.toml and 13 sequential PostgreSQL/RLS migrations
└── tests/                 # Vitest integration, component, and unit test suites
```

---

## 10. Data Management and Security

### 10.1 Hybrid Offline-First Persistence Strategy
1. **IndexedDB (`study_app_db` v9 in `src/services/storage/indexedDb.ts`)**: Stores structured collections including subjects, topics, timetable blocks, focus sessions, planner drafts, quiz attempts, mistake notebook entries, revision schedules, saved questions, missions, achievements, and the offline sync outbox.
2. **Offline Outbox & Synchronization (`src/services/sync/syncEngine.ts`, `outboxQueue.ts`, `conflictResolver.ts`)**: When authenticated with Supabase, mutations are written immediately to local storage for zero-latency UI updates and queued in the outbox. When network connectivity is available, the sync engine flushes queued mutations to Supabase using deterministic timestamp and version conflict resolution.
3. **Local-to-Cloud Migration (`src/services/migration/localToSupabaseMigration.ts`)**: If a student starts in local mode and later registers or signs in, their local study data is migrated into their authenticated Supabase account without data loss.
4. **Full JSON Backup & Restore (`src/services/backup/backupService.ts`)**: Students can export and re-import a validated JSON snapshot of their entire study profile from the Settings page.

### 10.2 Database Architecture & Row-Level Security (`supabase/migrations/`)
- **13 Sequential PostgreSQL Migrations**: Cover user profiles, academic onboarding, subjects, topics, daily stories, timetable blocks, focus sessions, planner preferences, bilingual question bank, quiz attempts, mistake notebook, revision schedules, gamification/XP ledgers, study circles/rooms, admin audit logs, ZUSTUDY League seasons/attempts, 1v1 Knockout matches, and IQ Arena personal bests.
- **Row-Level Security (RLS)**: Every user-owned table enforces `auth.uid() = user_id` RLS policies so students can only read and mutate their own records. Admin mutations are verified via server-side role checks (`user_roles` and security-definer RPC functions).

### 10.3 Environment Variables (`.env.example`)
- Client-side variables use the `VITE_` prefix:
  - `VITE_SUPABASE_URL`: Public Supabase project URL.
  - `VITE_SUPABASE_ANON_KEY`: Public anonymous client key (safe for browser usage strictly because RLS policies enforce row ownership).
- Server/CLI-only variables (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_URL`) are never prefixed with `VITE_` and are never exposed to the client bundle.

---

## 11. Business Model and Monetization Strategy

> **Implementation Status Note**: All monetization tiers, pricing plans, payment gateways, and subscription paywalls described in this section are **Proposed / Planned Business Strategy**. Currently, **100% of implemented features in the codebase are accessible for free** without any active billing or paywall enforcement.

### 11.1 Primary Earning Model: Freemium + ZUSTUDY Plus
ZUSTUDY's core study-management and habit-building loop will remain permanently free so any student can organize their preparation. Monetization will focus on high-volume examination content, unlimited mock testing, and deep diagnostic analytics through **ZUSTUDY Plus**.

#### A. ZUSTUDY Free (Proposed Free Tier)
- Academic profile and 4-step onboarding.
- Core Study Planner, Timetable, and adaptive scheduling.
- Focus Mode timer, ambient sounds, and unified study-time tracking.
- Basic study progress and 12-month consistency calendar.
- Introductory learning content and a reasonable daily topic practice allowance.
- Core Mistake Notebook and Revision Centre access.
- IQ Arena games (`Speed Math Sprint`, `Word Hunt`, `Pattern Forge`, `Grid Recall`) and personal bests.
- Weekly and Biweekly ZUSTUDY League participation and 1v1 Knockout matches.
- Basic Study Rooms access, XP, achievements, and core progression.

#### B. ZUSTUDY Plus (Proposed Subscription Tier for Initial Validation)

| Plan | Proposed Validation Price (INR) |
| :--- | ---: |
| **Monthly** | ₹79 |
| **Quarterly (3 Months)** | ₹199 |
| **Annual (12 Months)** | ₹499 |

**Proposed ZUSTUDY Plus Benefits**:
- Unlimited access to the complete published bilingual MCQ question bank (3,100+ questions and expanding).
- Unlimited topic-wise practice sessions and custom practice sets.
- Exam-specific full-length timed mock tests (SSC, Banking, Railways, State PSC).
- Comprehensive bilingual step-by-step solutions, shortcut breakdowns, and previous-year question collections (subject to usage rights).
- Advanced subject and topic diagnostic insights, weak-area velocity tracking, and downloadable study reports.
- Unlimited saved questions, custom revision tags, and advanced spaced-revision analytics.

#### C. Additional Revenue Opportunities (Planned Future Phases)
1. **Exam-Specific Digital Packs**: Standalone one-time packs for SSC CGL, SSC CHSL, RRB NTPC, Banking PO/Clerk, and IBPS SO IT Officer.
2. **Institutional Licensing (B2B)**: Cohort dashboards and bulk licenses for coaching institutes, reading libraries (*Abhyasikas*), colleges, and campus placement cells.
3. **Curated Affiliate Partnerships**: Contextual, non-intrusive recommendations for standard reference books and verified educational programs.
4. **Sponsored League Seasons**: Clearly disclosed educational sponsorships for seasonal ZUSTUDY League tournaments.
5. **Ethical Advertising**: Considered only after substantial organic scale, strictly outside active study/quiz/focus flows.

#### D. Non-Negotiable Monetization Principles
1. **Never paywall core study management**: Timetable, Focus Mode, basic planning, and streak tracking remain free.
2. **Never sell student personal data**: Student contact details and study histories are strictly private.
3. **Zero Pay-to-Win**: League Rating, 1v1 Knockout matchmaking, seasonal League leaderboards, and XP levels cannot be bought or boosted with money.
4. **Zero Intrusive Interruptions**: Never interrupt an active Focus Mode timer, live quiz, revision recall session, or 1v1 Knockout match with advertisements or upsell modals.
5. **Transparent Billing & Honest Claims**: Simple pricing tiers, easy one-click cancellation, and zero false guarantees of exam selection.

#### E. Phased Rollout & Target Business Metrics
- **Rollout Sequence**:
  1. Validate core retention and daily habit formation with students.
  2. Build recurring weekly engagement across Study Planner, Focus Mode, League, and Revision.
  3. Introduce **ZUSTUDY Plus** billing and entitlement checks.
  4. Validate paid conversion and quarterly/annual renewal rates.
  5. Expand into exam-specific packs and institutional partnerships.
- **Key Metrics to Track**: Onboarding Activation Rate, Weekly Active Users (WAU), Day-7 and Day-30 Retention, Questions Practiced per Active Student, Free-to-Plus Conversion Rate, Subscription Renewal Rate, Average Revenue Per Paying User (ARPPU), and Customer Acquisition Cost (CAC).

---

## 12. Competitive Positioning

| Platform Category | Examples | Primary Focus | How ZUSTUDY Differentiates Its Positioning |
| :--- | :--- | :--- | :--- |
| **Traditional Mock-Test & Course Portals** | Testbook, Adda247, Oliveboard | Video courses, PDFs, and standalone mock test series | ZUSTUDY complements video courses by owning the student's **daily execution loop**: planning study hours, running Focus Mode, practicing topic-wise MCQs, and automatically converting mistakes into spaced revision. |
| **Live Coaching Platforms** | Physics Wallah, Unacademy | Educator-led live lectures and batch syllabi | Students watching lectures elsewhere use ZUSTUDY to schedule their self-study hours, track actual focus time, compete in 2-minute 1v1 Speed Maths knockouts, and retain what they learned. |
| **Gamified Consumer Learning Apps** | Duolingo | Bite-sized daily habit loops, streaks, and leagues | ZUSTUDY adapts consumer-grade habit design (streaks, Comeback Mode, quests, leagues, custom avatars) specifically to **rigorous Indian competitive exam syllabi** (62 topics across Quantitative Aptitude, Reasoning, English, GA, Computer, and IT Specialist). |
| **Generic Productivity & Timer Apps** | Notion, Forest, generic Pomodoro apps | Unstructured notes or standalone timers | ZUSTUDY is domain-aware: its timer, planner, and analytics understand exam dates, subject weights, topic accuracy, and mistake queues out of the box. |

---

## 13. Current Development Status

| Module / Feature | Status | Verification Notes (Source of Truth: Current Codebase) |
| :--- | :--- | :--- |
| **Public Homepage (`/`)** | **Implemented** | Consolidated single-route landing page with 4-tab interactive preview, 5-step timeline, 6-card feature grid, 6 FAQs, and trilingual copy. |
| **Authentication & OTP / OAuth** | **Implemented** | Email/password, 6-digit OTP verification, password recovery, Google OAuth callback, and local offline fallback (`src/features/auth/`). |
| **4-Step Academic Onboarding** | **Implemented** | Education, Target Exams, Availability, and Review (`OnboardingPage.tsx`). Legacy steps (1, 4, 6, 7) were consolidated and removed. |
| **Student Dashboard (`/app/dashboard`)** | **Implemented** | Welcome banner, daily goal ring, subject cards, timetable preview, planner overview, consistency summary, and League/Revision cards. |
| **Subjects & Learning Studio (`/app/subjects`)** | **Implemented** | 7 canonical subjects + custom subjects, daily subject stories, auto-collapsing sidebar on workspace entry, bilingual study notes, and inline/50-Q practice. |
| **Bilingual Question Bank (3,100 MCQs)** | **Implemented** | 62 active topics x 50 bilingual (English + Hindi) 4-option MCQs validated via `npm run validate:mcqs`. |
| **Study Planner (`/app/planner`)** | **Implemented** | Availability calculation, subject priority scoring, preview generation, schedule optimization, edit/delete session icons, and direct redirect to Revision Centre. |
| **Progress & Timetable (`/app/timetable`)** | **Implemented** | 12-month study activity heatmap, KPI cards, subject grid, Day/Week/Month views with auto-scroll to timeline, and recurring session management. |
| **Focus Mode (`/app/focus`)** | **Implemented** | Countdown, Pomodoro, and Stopwatch modes, blue flame branding, Web Audio ambient sounds, multi-tab BroadcastChannel sync, and persistent top banner. |
| **League & 1v1 Knockout (`/app/practice`)** | **Implemented** | 1v1 Speed Maths Knockout (Elo rating, 10 tiers, virtual opponent fallback, latest 7 match history cap), Weekly/Biweekly 40-MCQ Leagues, and direct 50-Q topic quizzes. |
| **IQ Arena (`/app/progress`)** | **Implemented** | Speed Math Sprint (2-Minute Time Attack with total 120s timer & 3-Life Endless Survival, 10 default topics), Word Hunt, Pattern Forge, Grid Recall, and My Best Records. |
| **Revision Centre (`/app/revision`)** | **Implemented** | Mistake Notebook (auto-removes question once answered correctly), 1v1 Knockout History (latest 7 games), permanent Saved Questions, and Weak Areas & Insights. |
| **Missions & Consistency (`/app/missions`)** | **Implemented** | 3 Daily Quests, 3 Weekly Challenges, Streak counter, and Comeback Mode. |
| **Gamification & Avatar Studio (`/app/gamification`)** | **Implemented** | 100-level XP engine, Achievements, 3D SVG Badges Showcase, Rewards Vault, and interactive SVG Avatar Studio. |
| **Study Rooms & Community (`/app/community`)** | **Implemented** | Public/Private Study Rooms, shared focus timer workspace, friend system, invitations, and content reporting. |
| **Admin Center (`/app/admin/*`)** | **Implemented** | Overview KPIs, User management, League season scheduler, CSV/JSON Question Bank importer & editor, Notifications broadcaster, and Audit Logs. |
| **PWA & Offline Sync** | **Implemented** | Service Worker (`public/sw.js`), Web App Manifest, IndexedDB (`study_app_db` v9), offline outbox sync, and JSON backup/restore. |
| **Public `/about` Route** | **UI Placeholder** | Currently renders `ModulePlaceholder` in `src/app/router.tsx` (while `/features` and `/how-it-works` render `LandingPage`). |
| **Knowledge Knockout (Multi-Subject)** | **Planned** | Documented in roadmap; intentionally not exposed in the current UI. |
| **ZUSTUDY Pro, Z-Coins & Admin Commerce (`/app/membership`, `/app/wallet`, `/app/rewards-shop`, `/app/admin/commerce`)** | **Implemented (External Razorpay Keys Pending)** | Centralized Free vs Pro entitlements, regional INR/USD plans, 6 Razorpay Edge Functions, Z-Coins ledger, Rewards Shop with Live Avatar Preview Studio, enabled Z-Coins to Pro loyalty redemption with admin toggle, and 11-tab Admin Commerce Center. `COMMERCE_LIVE_ENABLED=false` and `RAZORPAY_INTERNATIONAL_ENABLED=false` remain off pending Razorpay KYC and live credentials. |

---

## 14. Product Roadmap

### 14.1 Current Development Priorities
- Maintain 100% bilingual editorial quality across all 62 topics and 3,100 MCQs.
- Ensure seamless cloud synchronization and RLS verification on production Supabase instances.
- Gather real student telemetry on 1v1 Knockout matchmaking, IQ Arena session completion, and Mistake Notebook mastery rates.

### 14.2 Short-Term Roadmap
- Replace the `/about` `ModulePlaceholder` route with either a dedicated About page or a direct redirect to `/`.
- Expand real-time human-vs-human WebSocket matchmaking in **1v1 Knockout** using Supabase Realtime presence channels before falling back to the virtual opponent engine.
- Introduce full-length, multi-section timed Mock Tests (e.g., 100-question SSC CGL Tier-1 simulation with section switching).

### 14.3 Medium-Term Roadmap
- **Knowledge Knockout**: Expand head-to-head and bracket knockout modes beyond Speed Maths into General Awareness, English, Verbal Reasoning, and Computer Knowledge.
- **ZUSTUDY Plus Launch**: Integrate Razorpay / Stripe billing, subscription entitlement checks, and downloadable PDF performance reports.
- **Seasonal Championship Brackets**: Automated weekend elimination brackets for `Master` and `Elite` tier League qualifiers.

### 14.4 Long-Term Vision
- Native mobile packaging (Android / iOS wrapper or PWA Play Store distribution) with push notifications for scheduled study blocks and League season kickoffs.
- Institutional dashboard for coaching centers and study libraries to run private cohorts and custom mock tests on top of ZUSTUDY's core engine.

---

## 15. Known Limitations and Technical Debt

1. **Large Monolithic Feature Pages**: Several primary workspace files have grown large (`SubjectWorkspacePage.tsx` at ~2,650 lines, `RevisionCentrePage.tsx` at ~2,300 lines, `AvatarStudioPage.tsx` at ~1,310 lines). Decomposing these into smaller sub-components will improve maintainability.
2. **Large Client Bundle for Starter Question Bank**: Because `starterTaxonomy.ts` and `sampleQuestionBank.ts` bundle offline fallback study notes and starter MCQs directly into the client build for zero-latency offline support, the main JS chunk is ~3.3 MB minified (~832 KB gzipped). Moving non-active topic payloads to lazy-loaded dynamic chunks will reduce initial load size.
3. **1v1 Knockout Matchmaking Fallback**: When a live human opponent is not matched within the 15–20 second queue window (or when studying in local/offline mode), `virtualOpponentEngine.ts` pairs the student with a tier-calibrated simulated opponent so the 2-minute battle is always playable.
4. **Public `/about` Route Placeholder**: In `src/app/router.tsx`, `/about` still uses `placeholder(ROUTES.about, 'page.about')`.
5. **Fast-Refresh ESLint Warnings**: 20 non-blocking ESLint warnings exist across a few files that export helper constants alongside React components (`react-refresh/only-export-components`).

---

## 16. Development Setup and Contribution Guidelines

### 16.1 Prerequisites
- **Node.js**: `>=24.17.0 <25` (or compatible Node 20/22+ LTS runtime)
- **Package Manager**: `npm` (`>=11 <12`) or `bun`

### 16.2 Installation & Local Environment Setup
1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
3. *(Optional)* Populate `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` to enable cloud authentication and Supabase persistence. If omitted, ZUSTUDY runs in full-featured **Local / Offline Mode** backed by IndexedDB.
4. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```

### 16.3 Verified NPM Scripts (`package.json`)

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server on `http://0.0.0.0:3000` |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Serves the production build locally on port `3000` |
| `npm run typecheck` | Runs TypeScript compiler verification (`tsc --noEmit -p tsconfig.app.json`) |
| `npm run lint` | Runs ESLint across the repository (`eslint .`) |
| `npm run test` | Executes the Vitest test suite once (`vitest run`) |
| `npm run test:watch` | Runs Vitest in interactive watch mode |
| `npm run validate:mcqs` | Validates all 62 topics and 3,100 bilingual MCQs (`node scripts/mcq-cli.mjs validate`) |
| `npm run publish:mcqs` | Publishes validated MCQ batches (`node scripts/mcq-cli.mjs publish`) |
| `npm run report:mcqs` | Generates the MCQ bank coverage report (`node scripts/report-mcq-progress.mjs`) |
| `npm run import:mcqs` | Imports MCQ batches from CLI (`node scripts/mcq-cli.mjs import`) |
| `npm run catalogue:mcqs` | Initializes the MCQ topic catalogue (`node scripts/mcq-cli.mjs initialize`) |

### 16.4 Contribution Guidelines
1. **Strict TypeScript**: Avoid `any`; define domain models in `src/types/` and validate external inputs with `zod`.
2. **Semantic Design Tokens**: Use semantic Tailwind classes (`bg-background`, `bg-surface`, `text-foreground`, `border-border`) from `src/styles/globals.css` so every component supports both Light and Dark modes automatically.
3. **Trilingual Parity & Punctuation**: Add new user-facing keys to `en`, `hi`, and `hinglish` locale files in `src/i18n/locales/`. Never use the em dash character (`U+2014`) in any user-facing string.
4. **Pre-Commit Verification**: Always run `npm run typecheck`, `npm run lint`, and `npm run test` before opening a pull request.

---

## 17. Long-Term Vision

ZUSTUDY's long-term ambition is to democratize high-discipline competitive exam preparation. Whether a student is studying in a metropolitan coaching hub or preparing independently from a small town on a budget smartphone, ZUSTUDY gives them the structure of a personal academic mentor, the calculation sharpness of a daily mental gym, the diagnostic clarity of an intelligent mistake notebook, and the energy of a fair, supportive peer league.

---

## 18. ZUSTUDY 2.0 Visual Redesign & Unified Design System

ZUSTUDY 2.0 introduces the **Friendly Neo-Brutalist Learning Arcade** design system across the application:

1. **Zero-FOUC Theme Initialization (`index.html`)**: Synchronous `<head>` script reads `study_app_user_preferences_v1` from `localStorage` and applies `data-theme`, `.dark`, and `colorScheme` prior to first paint.
2. **Semantic Light & Dark Tokens (`src/styles/globals.css`)**: Unified surface, foreground, accent, and border tokens (`#F8FAFC` / `#FFFFFF` in Light mode; `#080D1B` / `#111A2D` in Dark mode), 6 shared gradient families (`--gradient-brand`, `--gradient-primary`, `--gradient-violet-magenta`, `--gradient-teal-emerald`, `--gradient-achievement`, `--gradient-cosmic`), and tactile neo-brutalist shadows (`--shadow-arcade`, `--shadow-arcade-hover`).
3. **Trilingual & Devanagari-Safe Typography**: Self-hosted `Manrope Variable` (display/headings), `Inter Variable` (body/controls), `Noto Sans Devanagari Variable` (Hindi with matra-safe line-heights), and `JetBrains Mono` (`tabular-nums` for timers and metrics).
4. **Expanded Reusable UI Primitives (`src/components/ui/`)**: Standardized `<Button />` (`gradient` variant, `compact` size), `<Card />` (`statistic`, `progress`, `reward`, `arcade`, `empty` variants), `<Badge />` (`info`, `platinum`, `diamond` variants), and layout helpers (`<PageHeader />`, `<ResponsiveGrid />`, `<PageActionGroup />`).
5. **5-Tier Gamification & 9-Layer Avatar Vector Artwork (`GamificationArtwork3D.tsx`, `StudentAvatarRenderer.tsx`)**: Procedural 3D vector medallions across **Bronze**, **Silver**, **Gold**, **Platinum**, and **Diamond** tiers, plus expressive sclera/iris/catchlight character layers and ornate collectible avatar frames (`frame_starter_ring`, `frame_explorer_compass`, `frame_scholar_laurel`, `frame_master_crest`, `frame_grandmaster_halo`).
6. **Documentation References**: See `/DESIGN_SYSTEM.md`, `/MONETIZATION.md`, and `/IMPLEMENTATION_ROADMAP.md` for full token tables, membership policy matrices, and verification details.

---

## 19. ZUSTUDY 2.0 Part 1: Free vs Pro Membership & Entitlement Architecture

ZUSTUDY 2.0 Part 1 implements a centralized **Free vs Pro** membership architecture (`src/services/membership/`, `src/store/useMembershipStore.ts`, `src/components/membership/`, and `supabase/migrations/20261119000001_user_membership_entitlements.sql`):

1. **Topic Question Bank & Quizzes**: Free tier provides 25 deterministic, difficulty-balanced MCQs per topic across all subjects; Pro unlocks all 50 MCQs per topic.
2. **Study Planner Horizons**: Free tier supports Today, Tomorrow, and Next 7 Days; Pro unlocks Next 14 Days, 1 Month (30 Days), and Custom Date Range planning.
3. **1v1 Academic Knockout & League**: 100% Free and equal for all students with zero pay-to-win advantages.
4. **IQ Arena & Speed Math Sprint**: 2-Minute Time Attack and all other IQ Arena modules are 100% Free; Endless Survival Mode in Speed Math Sprint is exclusive to Pro.
5. **Collaborative Study Rooms**: Free tier includes joining rooms and creating 1 Public Study Room (with existing private rooms grandfathered); Pro unlocks creating up to 5 Public or Private Study Rooms.
6. **Progress & Weak Area Insights**: Core progress metrics, 12-Month Activity Calendar, Mistake Notebook, and Top 3 Weak Topics are Free; Pro unlocks Advanced Performance Analytics and full Weak Topic Ranking, difficulty breakdown, and resolution trends.
7. **Avatar Studio & Pro Cosmetics**: Core Avatar Studio and all XP/Level/Achievement rewards are Free; Pro unlocks the ZUSTUDY Pro Collection (with live preview enabled for Free users in Avatar Studio).

---

## 20. ZUSTUDY 2.0 Part 2: Pro Subscriptions, Regional Pricing, Razorpay, Z-Coins, Referrals & Admin Commerce Center

ZUSTUDY 2.0 Part 2 extends Part 1 without duplicating membership entitlements (`supabase/migrations/20261119000002_commerce_monetization_and_zcoins.sql`, `src/services/commerce/`, `src/store/useCommerceStore.ts`, `supabase/functions/`, `src/features/commerce/`, and `src/features/admin/pages/AdminCommercePage.tsx`):

1. **Regional Pricing & Compliance (`/app/membership`)**: One-time prepaid Monthly, Quarterly, and Annual Pro plans stored in integer minor units (INR paise for India; USD cents for International). Crossed-out comparison prices and percentage savings render only when backed by verifiable 30-day lowest charged price history. International checkout remains honestly disabled while `RAZORPAY_INTERNATIONAL_ENABLED=false`.
2. **Razorpay Server Verification & Edge Functions**: Six Supabase Edge Functions (`get-checkout-summary`, `validate-coupon`, `create-razorpay-order`, `verify-razorpay-payment`, `razorpay-webhook`, `get-membership-status`) perform server-side pricing, coupon validation, HMAC-SHA256 verification, webhook deduplication, and atomic Pro activation/extension using UTC calendar-month arithmetic.
3. **Promotions & Coupon Engine**: Supports festival/seasonal promotions, shared and bulk-generated unique coupon codes, checkout hold reservations with automatic release on failed orders, per-user and total caps, and direct 100% scholarship coupon activation.
4. **Z-Coins Closed-Loop Study Economy (`/app/wallet`)**: Completely separate from Study XP, backed by an immutable ledger. Students earn Z-Coins from verified signup (+200), first League participation (+50 one-time), League submissions (+10), League final ranks (#1 +700, #2 +300, #3 to #10 +100 using frozen season reward snapshots), and qualified friend referrals (+300 to inviter after invitee verifies account, finishes onboarding, and completes first study activity).
5. **Rewards Shop & Permanent Ownership (`/app/rewards-shop`)**: Students redeem earned Z-Coins for permanent profile themes (including the original warm editorial Community Scholar Theme), avatar frames, auras, decorations, and outfits that stay unlocked even if Pro expires.
6. **Admin Monetization & Commerce Center (`/app/admin/commerce`)**: 11-tab admin suite with revenue/circulation KPIs, regional price editor with mandatory audit reasons, promotion & coupon manager, manual Pro grant/extension/revocation, payment & webhook inspector, Z-Coins rule editor, League reward snapshot viewer, referral review queue, Rewards Catalog manager, full coin ledger, and commerce audit logs.

---

## 21. ZUSTUDY 2.0 Final Polish, Global Rewards Navigation & Enabled Z-Coins Pro Redemption

1. **Unified Typography & Palette (`src/styles/globals.css`, `src/main.tsx`, `index.html`)**: Upgraded display and body typography to self-hosted `Plus Jakarta Sans`, `Manrope`, and `Noto Sans Devanagari` with semantic Midnight Indigo, Electric Purple, Vivid Blue, Cyan, Coral, and Warm Gold tokens across Light and Dark themes, plus semantic token alignment on Revision Centre pages.
2. **Global `ZUSTUDY Rewards` 2x2 Navigation (`ZustudyRewardsMenu.tsx`, `AppHeader.tsx`, `MobileMoreMenu.tsx`)**: Consolidated commerce and discovery links into an animated 2x2 header popover (and 2x2 mobile quick hub) linking directly to **ZUSTUDY Pro**, **Z-Coin Wallet** (live balance), **Rewards Shop**, and **Explore ZUSTUDY** (Website Tour).
3. **Bespoke Collectible SVG Artwork & Live Avatar Preview Studio**: Built custom layered SVG artwork (`ZCoinIcon.tsx`, `CosmeticArtworkPreview.tsx`, upgraded `StudentAvatarRenderer.tsx`) for every Pro pass and cosmetic item, paired with an interactive multi-slot Live Avatar Preview Studio, balance-math confirmation modal, instant `Equip Now`, and animated unlock celebration modal on `RewardsShopPage.tsx`.
4. **Z-Coins to Pro Closed-Loop Loyalty Redemption & Admin Controls (`20261119000003` -> Hardened in `20261119000004`)**: Implemented atomic idempotent ledger debit + Pro activation/stacking with an admin-controlled toggle (`admin_set_subscription_coin_redemption` and `AdminPlansPricingTab.tsx`) and audit logging.

---

## 22. Production Readiness, Security Hardening & National Launch Preparation (`https://zustudy.xyz`)

1. **Additive Production Security Migration (`supabase/migrations/20261119000004_production_security_hardening.sql`)**:
   - Repaired `admin_set_subscription_coin_redemption` and `redeem_zcoin_reward_atomic` to reference `public.is_admin()`, `public.coin_wallets`, and `public.admin_audit_logs`.
   - Locked national launch commerce flags to `false` by default (`COMMERCE_LIVE_ENABLED=false`, `RAZORPAY_INTERNATIONAL_ENABLED=false`, `ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false`, `is_server_locked = true`).
   - Installed append-only `coin_ledger` immutability trigger (`trg_prevent_coin_ledger_mutation`), explicit `REVOKE INSERT, UPDATE, DELETE` across all 23 commerce tables, `idx_membership_periods_order_id_unique`, `revoke_membership_period_for_refund(UUID, TEXT)`, and `FOR UPDATE` row-locked coupon hold RPCs.
2. **Hardened Edge Functions (`supabase/functions/`)**:
   - Enforced raw-body HMAC-SHA256 validation before JSON parsing or DB writes in `razorpay-webhook`, scoped order idempotency by `user_id` (IDOR prevention), centralized authoritative server pricing/coupon/GST calculation in `_shared/commerce.ts`, enforced strict `&&` server environment flag ceiling, and restricted CORS to `https://zustudy.xyz` / `https://www.zustudy.xyz` (`ALLOWED_ORIGINS`).
3. **Hosting, SEO, Headers & Legal Readiness (`https://zustudy.xyz`)**:
   - Removed invalid Netlify-style `public/_redirects` (SPA deep-linking handled by Cloudflare Workers `not_found_handling: "single-page-application"`, `www.zustudy.xyz` -> `zustudy.xyz` `301` configured via Cloudflare Redirect Rules + Always Use HTTPS); created Cloudflare Workers-compatible `public/_headers` (CSP, HSTS, `X-Frame-Options: DENY`, immutable `/assets/*`, `no-cache` on `/`, `/index.html`, `/sw.js`, `/registerSW.js`), `public/robots.txt`, `public/sitemap.xml`, and `src/hooks/useDocumentHeadSeo.ts` (`noindex` on `/app/*` and `/admin/*`); disabled production local-mode admin fallback in `adminAuthService.ts`; updated `LegalPage.tsx` with DPDP Act 2023 / DPDP Rules 2025 student disclosures and explicit non-fabricated operator placeholders.
4. **Production Audit & Deployment Suite**: See `/PRODUCTION_READINESS_AUDIT.md`, `/SECURITY_AUDIT.md`, `/PRIVACY_AND_COMPLIANCE.md`, `/PAYMENT_AUDIT.md`, `/DEPLOYMENT_GUIDE.md`, and `/LAUNCH_CHECKLIST.md`.




