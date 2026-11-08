# ZUSTUDY Product Architecture

Status: Planning baseline (Prompt 01). Authoritative product source: the ZUSTUDY Project Knowledge document.

## 1. Product statement

ZUSTUDY is a student study operating system. Its job is to help Indian competitive-exam aspirants and college students plan their time, track real study effort, practise questions, revise mistakes and see whether their preparation is improving.

Core loop: PLAN -> STUDY -> TRACK -> PRACTICE -> ANALYZE -> IMPROVE -> ACHIEVE.

Priority order (never reversed):
1. Timetable, study timer, subject tracking, daily and weekly analytics.
2. Practice Arena, question bank, quiz engine, mistake notebook, revision.
3. XP, achievements, streaks, daily missions.
4. Hindi/Hinglish, guided tour, notifications, PWA and offline support.
5. Community, study groups, focus rooms, AI assistant, advanced analytics.

## 2. User personas

| Persona | Need | What the product must do well |
|---|---|---|
| Full-time aspirant (SSC, Banking, RRB, Police, State PSC) | A realistic daily plan across many subjects and mock practice | Subject rotation, daily targets, quizzes, accuracy trends |
| College student preparing for exams | Fit college classes, assignments and exams into one timetable | Subject categories (competitive, college, personal), exam-date awareness, conflict detection |
| Small-town or first-time digital user | Simple, guided, low-jargon experience | Onboarding wizard, plain labels, Hindi/Hinglish UI, large touch targets |
| Student who restarts often | Motivation without shame | Gentle "welcome back" flow, smart rescheduling, streaks that forgive gaps, no negative copy |

## 3. Core workflows

### 3.1 Plan a day
1. Student opens Timetable > Day view (default view for the Plan tab on mobile).
2. Either adds a block manually or taps "Build my plan" to run the scheduler (see TECHNICAL_ARCHITECTURE section 8).
3. Blocks are saved to the timetable repository. Planned minutes are shown per subject.

### 3.2 Study and track
1. Student taps Start Study on the dashboard, a timetable block or a subject workspace.
2. The study timer starts a session linked to the subject (and block, if chosen).
3. Pauses, breaks and end actions are recorded as session events. Ending the session writes a timer-recorded study session.
4. Dashboard, subject progress and analytics update from the saved session.

### 3.3 Practise and learn
1. Student opens Practice Arena, picks subject, topic, difficulty and question language.
2. Quiz runs with a timer and question navigator. Each answer is saved as a question attempt.
3. Results show score, accuracy and time per question. Wrong answers go to the mistake notebook and create revision tasks.

### 3.4 Revise
1. Revision Centre lists due revision tasks (spaced intervals: 1, 3, 7, 14, 30 days).
2. Completing a task moves its next due date forward. Missed tasks stay visible with no penalty copy.

### 3.5 Review progress
1. Analytics shows daily, weekly and monthly views of planned versus actual study time, subject distribution, consistency heatmap and accuracy.
2. Achievements and XP are awarded only from real, saved activity.

### 3.6 Return after absence
1. On return after 2 or more missed days, the dashboard shows a "Welcome back" card with a one-tap "Rebuild my week" action.
2. Missed blocks are rescheduled into free future slots within daily workload limits.

## 4. Application modules

| Module | Responsibility | Phase |
|---|---|---|
| Shell | Sidebar, bottom navigation, header, dedicated Light/Dark `ThemeToggle`, language switch, profile menu, official ZUSTUDY `BrandLogo` | 1 |
| Landing (public) | Explain product, CTA to sign up or try demo, theme and language controls | 1 |
| Auth (demo) | Login, signup and forgot-password UI backed by a local demo session | 1 |
| Onboarding | 8-step interactive academic profile setup (welcome, exams, education, subjects, availability, preferences, goals, review) | 1 |
| Dashboard | Personalized welcome banner, `SubjectStoriesStrip` with interactive story viewer, today's study overview, timetable preview, subject progress grid, weekly consistency | 1 |
| Subjects | `SubjectStoriesStrip`, full subject CRUD (`/app/subjects`) with search/filter/sort/view toggle, and individual subject workspace (`/app/subjects/:subjectId`) with syllabus topic tracker, upcoming scheduled sessions, and separated planned/timer/manual time metrics | 1 |
| Timetable | Interactive Day, Week, and Month calendar views (`/app/timetable`, `/app/timetable/day`, `/app/timetable/week`, `/app/timetable/month`), study session editor (`TimetableSessionDialog`), session details & quick actions (`TimetableSessionDetailDialog`), deterministic recurrence engine (`recurrenceEngine.ts`), pointer drag-to-move/resize + keyboard alternatives, and onboarding-aware conflict detection (`conflictDetector.ts`) | 1 |
| Study Planner | Deterministic, explainable study schedule generator, smart timetable optimizer, and missed-session recovery engine (`/app/planner`) with interactive preview-before-save, subject priority scoring breakdown, and Dashboard/Subject Workspace integration | 1 |
| Study timer (Focus) | Immersive Focus Mode (`/app/focus`) & Session History (`/app/focus/history`) with timestamp-based timer engine, Pomodoro cycles, recovery, and manual logging | 1 |
| Practice Arena | Complete Practice Arena (`/app/practice`, `/app/practice/setup`), Subject & Topic Discovery (`/app/practice/subject/:subjectId`, `/app/practice/subject/:subjectId/topic/:topicId`), 6-type Interactive Quiz Engine (`/app/practice/session/:attemptId`, `/app/quiz/:quizId`) with timestamp-based countdown/elapsed timer, multi-tab coordination, immediate vs. review-at-end feedback, Quiz Results & Performance Breakdown (`/app/practice/results/:attemptId`, `/app/results/:attemptId`), Retry Incorrect Questions flow, and Practice History (`/app/practice/history`) | 2 (Prompt 16) |
| Mistake notebook and Revision | Complete Mistake Notebook (`/app/revision/notebook`), Saved Questions Library (`/app/revision/saved`), Spaced-Repetition Due Queue & Interactive Recall Session (`/app/revision/due`), Revision Calendar (`/app/revision/calendar`), Weak-Area & Revision Insights (`/app/revision/insights`), Question Detail View (`/app/revision/question/:entryId`), and Revision Centre Hub (`/app/revision`) | 2 (Prompt 17) |
| Analytics (Progress) | Complete Progress Analytics & Productivity Dashboard (`/app/progress`, `/app/analytics`, `/app/progress/daily`, `/app/progress/weekly`, `/app/progress/monthly`, `/app/progress/subjects`, `/app/progress/reports`) with 6 KPIs, Planned vs. Actual analysis, Subject-Wise analytics, productivity visualizations, and deterministic rule-based insights | 1 |
| Goals, Missions & Consistency | Goals Centre (`/app/goals`), Daily Missions & Weekly Challenges (`/app/missions`), and Streak & Consistency Calendar (`/app/consistency`) powered by a single authoritative streak engine, rest-day continuity, data-driven goal recommendations, and supportive 3-day Comeback Mode | 1 |
| Achievements and XP | Complete Gamification & Rewards Hub (`/app/gamification`, `/app/achievements`), 45-Achievement Collection (`/app/gamification/achievements`), Pinned Badges Showcase (`/app/gamification/badges`), Cosmetic Rewards Vault (`/app/gamification/rewards`), Layered SVG Avatar Studio (`/app/gamification/avatar`), and 8 Virtual Study Environments (`/app/gamification/environments`) | 3 (Prompt 18) |
| Preferences and profile | Personalized Student Profile (`/app/profile`) with banner themes, titles, academic identity, and Student Settings & Gamification Preferences (`/app/settings`) | 1 (basic), 3–4 (Prompt 18) |
| Notifications, PWA, offline | Reminders, install, cached shell | 4 |
| Community, groups, focus rooms, AI assistant | Social and advanced features | 5 |

## 5. MVP scope

MVP is Phase 1 plus Phase 2 (see DEVELOPMENT_ROADMAP.md). The MVP runs entirely on local demo persistence with no paid services. Analytics beyond simple daily totals, gamification and Hindi translations are not required for MVP completion, but the i18n keys and repository layers they depend on must exist from the start.

## 6. Future features (explicitly not in MVP)

- Real authentication, cloud sync, multi-device use (Phase 6).
- Community, study groups, focus rooms, AI assistant, leaderboards (Phase 5, optional leaderboards only).
- Server-enforced multi-author RBAC for `/app/admin/*` (Phase 6; local content curation studio delivered in Prompt 15).
- Mobile app wrapper (after PWA is complete).

## 7. Scope guardrails

- ZUSTUDY does not track usage of other apps, does not verify offline reading, and does not invent study time.
- Timer, manual and practice data are never merged into one "study time" number (see DATA_MODEL.md section 3).
- Focus Mode (`/app/focus`) derives all elapsed time from wall-clock timestamps rather than `setInterval` tick counts, never mixes paused or break time into focused study time, and safely recovers unfinished sessions across reloads with clock-anomaly verification.
- Question Bank Admin Studio (`/app/admin/question-bank`) displays a transparent **Local Admin / Content Studio Mode** notice clarifying that questions are persisted in browser storage (`VersionedStore`) until Phase 6 Supabase role-based access control is connected.
- Student-facing Practice Arena retrieval (`getPublishedQuestionsForPractice`) strictly returns only valid `published` questions in active, non-archived taxonomy—never exposing `draft`, `pending_review`, `approved`, `rejected`, or `archived` questions.
- Practice Arena quiz attempts (`QuizAttemptRecord`) snapshot question stems, options, and answer keys at session creation so later question-bank edits or archiving never alter historical attempt results; `short_answer` responses are labeled `Pending Manual Review` with a `Provisional Score` badge; and practice quiz duration/attempts remain strictly separate from focused study-timer hours and focus session counts.
- Mistake Notebook & Smart Revision Centre (`/app/revision/*`) automatically captures only genuinely incorrect evaluated responses (`isCorrect === false && evaluationStatus !== 'pending_manual_review' && evaluationStatus !== 'unanswered'`), never mutates historical `QuizAttemptRecord` or `QuizQuestionSnapshot` data when editing personal notes or recording spaced-repetition reviews (`[1, 3, 7, 14, 30]` days), keeps Saved Questions separate from spaced repetition unless explicitly added via `Add to Revision`, and never silently adds revision blocks to the student's Timetable without explicit user action.
- Illustrative starter sample questions (`24` original questions) are loaded only via explicit user/admin action (`Load Sample Questions`) and carry `isSample: true` and `sourceType: 'sample'`.
- Gamification & Student Personalization (`/app/gamification/*`, `/app/profile`, `/app/settings`) rewards only genuine persisted study activity via an idempotent `XpTransactionRecord` ledger keyed by `eventId`, never awards XP for paused/break timer durations or page clicks, keeps XP strictly separate from study hours in Progress Analytics, and contains zero paid mechanics, loot boxes, or public leaderboards.
- No public study profiles by default.
- Sample data is always labelled as demo.
