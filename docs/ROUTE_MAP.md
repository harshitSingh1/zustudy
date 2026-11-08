# ZUSTUDY Route Map

Routing library: React Router DOM (v7 API, `react-router` package re-exports). Routes are declared in one place: `src/app/router.tsx`. Routes are lazy-loaded per feature with `React.lazy`.

Access levels:
- **Public**: anyone.
- **Guest-only**: redirects to /app/dashboard when a demo session exists.
- **Session**: requires a session (demo session in Phase 1, Supabase session in Phase 6).
- **Onboarded**: session plus completed onboarding. Otherwise redirect to /onboarding.

## 1. Hierarchy

```
/                         Public landing
/features                 Public
/how-it-works             Public
/about                    Public
/help                     Public help guide (same component as /app/help)

/login                    Guest-only
/signup                   Guest-only
/forgot-password          Guest-only (UI only, shows "coming soon" message)
/onboarding               Session

/app                      Redirect: /app/dashboard (onboarded) or /onboarding
  /app/dashboard          Onboarded
  /app/timetable          Redirect to /app/timetable/day
    /app/timetable/day    Onboarded
    /app/timetable/week   Onboarded
    /app/timetable/month  Onboarded
  /app/subjects          Onboarded
    /app/subjects/:subjectId   Onboarded
  /app/focus              Onboarded (study timer)
  /app/practice           Onboarded (Phase 2)
    /app/practice/:subject         Phase 2 (subject = subject id)
    /app/practice/:subject/:topic  Phase 2 (topic = topic id)
  /app/quiz/:quizId       Phase 2 (active quiz, full-focus layout)
  /app/results/:attemptId Phase 2
  /app/revision           Phase 2 (tabs via ?tab=due|mistakes)
  /app/analytics          Phase 3 (?range=daily|weekly|monthly)
  /app/achievements       Phase 3
  /app/profile            Session
  /app/settings           Session
  /app/help               Onboarded (in-app help, shares /help content)

/app/community, /app/groups, /app/focus-rooms   Future, no routes until built
/admin                                           Future, Phase 6, role-protected
/*                        Not-found page
```

## 2. Route details

| Route | Purpose | Access | Main components | Interactions | Related modules | Phase |
|---|---|---|---|---|---|---|
| `/` | Explain ZUSTUDY and convert visitors | Public | LandingHero, FeatureGrid, CTA band, Footer | Sign up, try demo, switch language | Auth | 1 |
| `/features` | Feature tour with screenshots/illustrations | Public | FeatureSection list | Jump to section, sign up | Landing | 1 |
| `/how-it-works` | Explain PLAN->STUDY->TRACK loop | Public | StepTimeline | Sign up | Landing | 1 |
| `/about` | Product mission and principles | Public | Static content | None beyond CTA | Landing | 1 |
| `/help` | Bilingual beginner guide and FAQ | Public | HelpCenter (accordion, search) | Search, expand FAQ | Shared with /app/help | 1 |
| `/login` | Demo sign-in | Guest-only | AuthCard, email+password form | Submit, go to signup/forgot | Auth store | 1 |
| `/signup` | Create demo account | Guest-only | AuthCard, signup form | Submit, go to login | Auth store, onboarding | 1 |
| `/forgot-password` | Reset entry point | Guest-only | AuthCard, email form | Submit shows explicit "not available yet" notice | None | 1 |
| `/onboarding` | Step wizard: name, language, exam, subjects, daily hours | Session | OnboardingWizard (one step per screen) | Next, back, skip optional steps, finish | Profile, Subjects, Preferences | 1 |
| `/app` | Redirect router | Session | none | none | Onboarding status | 1 |
| `/app/dashboard` | Daily command centre | Onboarded | SubjectStoriesStrip, DashboardWelcomeBanner, DashboardMotivationBanner, DashboardStudyOverview, DashboardQuickActions, DashboardTimetablePreview, DashboardSubjectProgress, DashboardGoalsConsistency | Open subject stories, start focus, open subject workspace, open timetable | Timetable, Subjects, Timer, Onboarding | 1 |
| `/app/timetable`, `/app/timetable/day` | Interactive daily study timetable & calendar | Onboarded | TimetablePage, TimetableHeaderControls, TimetableSummaryBar, DailyCalendarView, TimetableSessionDialog, TimetableSessionDetailDialog | Add/edit/delete/duplicate session, drag-to-move, drag-to-resize, mark completed/skipped/planned, recurrence rules, conflict detection | TimetableRepository, DashboardRepository, SubjectRepository | 1 |
| `/app/timetable/week` | Interactive 7-day weekly study calendar | Onboarded | TimetablePage, WeeklyCalendarView, TimetableSummaryBar | Cross-day drag-and-drop, resize, slot click scheduling, daily & weekly planned duration totals | TimetableRepository | 1 |
| `/app/timetable/month` | Monthly study calendar & day inspector | Onboarded | TimetablePage, MonthlyCalendarView, TimetableSummaryBar | Inspect any day's schedule, view session counts and planned duration per day, schedule on selected date | TimetableRepository | 1 |
| `/app/planner` | Intelligent study planner, schedule optimizer & missed-session recovery | Onboarded | StudyPlannerPage, PlannerOverviewHeader, PlanGenerationSection, ScheduleOptimizationSection, MissedSessionRecoverySection, PlannerSettingsSection | Generate daily/weekly/custom study plan preview, inspect priority scores, accept/discard/edit preview, optimize existing timetable, recover overdue sessions | PlannerRepository, TimetableRepository, SubjectRepository, OnboardingRepository | 1 |
| `/app/subjects` | Complete subject management & discovery | Onboarded | SubjectStoriesStrip, SubjectsPage, SubjectCard, SubjectFormDialog, DeleteSubjectConfirmDialog, TopicFormDialog | Search, filter by category/priority/status, sort, toggle grid/list view, create/edit/delete subject, add topic | SubjectRepository, OnboardingRepository | 1 |
| `/app/subjects/:subjectId` | Individual subject learning workspace | Onboarded | SubjectWorkspacePage, TopicListSection, TopicFormDialog, SubjectFormDialog | View separated planned/timer/manual study time, upcoming scheduled study sessions for subject, update daily target, add/edit/delete/reorder topics, start focus per topic | SubjectRepository, TimetableRepository, DashboardRepository | 1 |
| `/app/focus` | Immersive Focus Mode & precision study timer | Onboarded | FocusPage, FocusTimerDial, FocusControlsBar, FocusSetupPanel, FocusRecoveryBanner, FocusCompletionDialog, FocusSettingsDialog, FocusSessionHistorySection | Stopwatch, countdown (`15–90m` presets + custom), Pomodoro cycles, break mode, interrupted-session recovery, distraction-free toggle, session completion summary, notes | FocusSessionRepository, TimetableRepository, SubjectRepository, DashboardRepository | 1 |
| `/app/focus/history` | Study session history & manual study logging | Onboarded | FocusHistoryPage, FocusSessionHistorySection | Filter by subject/date/method/search, inspect daily & weekly totals, edit recorded session, delete session with confirmation, log manual study block | FocusSessionRepository, DashboardRepository, SubjectRepository | 1 |
| `/app/practice`, `/app/practice/setup` | Practice Arena landing hub & configurable session setup | Onboarded | PracticeArenaPage, PracticeSetupDialog, PracticeSetupPanel | Browse published question bank & student attempt stats, resume unfinished attempt, launch 6 practice modes, browse competitive exams & subjects, configure custom quiz | QuestionBankRepository, QuizAttemptRepository | 2 (Prompt 16) |
| `/app/practice/subject/:subjectId`, `/app/practice/subject/:subjectId/topic/:topicId`, `/app/practice/:subject`, `/app/practice/:subject/:topic` | Subject & topic practice discovery | Onboarded | PracticeSubjectDiscoveryPage, PracticeSetupDialog | Inspect topic & subtopic published question counts, difficulty breakdown, and student accuracy; launch topic/subtopic practice or custom setup | QuestionBankRepository, QuizAttemptRepository | 2 (Prompt 16) |
| `/app/practice/session/:attemptId`, `/app/quiz/:quizId` | Active 6-type interactive quiz session | Onboarded | QuizSessionPage | Answer 6 question types, timestamp countdown/elapsed timer, pause/resume (if allowed), reveal hints, mark for review, check immediate feedback, navigate via 5-state palette, submit quiz | QuizAttemptRepository, quizTimerEngine, quizAttemptEngine | 2 (Prompt 16) |
| `/app/practice/results/:attemptId`, `/app/results/:attemptId` | Detailed quiz results, analytics & solution review | Onboarded | QuizResultsPage | Inspect score, accuracy, positive/negative marks, provisional manual-review badge, subject/topic/difficulty/type breakdowns, filterable question review, and retry incorrect questions | QuizAttemptRepository, quizResultBuilder | 2 (Prompt 16) |
| `/app/practice/history` | Searchable & filterable practice attempt history | Onboarded | PracticeHistoryPage | Search and filter past attempts by status/mode/subject, sort, paginate, view results, resume or abandon in-progress attempts | QuizAttemptRepository | 2 (Prompt 16) |
| `/app/revision` | Smart Revision Centre overview hub | Onboarded | RevisionCentrePage, RevisionHeaderNav | Inspect 6 revision KPIs, launch due recall session or practice retry, inspect urgent due queue, weak topics, and recent mistakes | RevisionRepository, QuizAttemptRepository | 2 (Prompt 17) |
| `/app/revision/notebook` | Mistake Notebook browser & manager | Onboarded | MistakeNotebookPage, RevisionHeaderNav | Search, filter by subject/topic/exam/difficulty/type/status/reason/repeated/notes, sort, tag mistake reasons, edit personal notes, snooze, mark mastered, reopen, or retry in quiz | RevisionRepository | 2 (Prompt 17) |
| `/app/revision/saved` | Saved Questions & Bookmarks library | Onboarded | SavedQuestionsPage, RevisionHeaderNav | Search & filter bookmarked questions, edit personal notes & collection tags, explicitly `Add to Revision` schedule, or practice saved questions | RevisionRepository | 2 (Prompt 17) |
| `/app/revision/due` | Due Revision Queue & Interactive Spaced-Repetition Recall Session | Onboarded | DueRevisionPage, RevisionRecallSessionView | Reorder/filter due & overdue items, run interactive 6-type recall session, reveal answer & solution steps, record recall outcome (`recalled_cleanly`, `recalled_with_effort`, `forgot_again`), or launch Practice Quiz retry | RevisionRepository, spacedRepetitionEngine | 2 (Prompt 17) |
| `/app/revision/calendar` | Monthly & Weekly Revision Calendar | Onboarded | RevisionCalendarPage, RevisionHeaderNav | Switch between Month and Week views, inspect overdue/due/upcoming/completed reviews on any date, and launch due revision from day inspector | RevisionRepository, revisionQueueAndCalendarEngine | 2 (Prompt 17) |
| `/app/revision/insights` | Weak Areas & Revision Analytics Insights | Onboarded | RevisionInsightsPage, RevisionHeaderNav | Inspect weak subjects, weak topics, mistake reason breakdown, and 5-stage spaced-repetition mastery pipeline; launch targeted weak-topic revision or practice | RevisionRepository, revisionInsightsEngine | 2 (Prompt 17) |
| `/app/revision/question/:entryId` | Individual Mistake / Saved Question Detail & Review History | Onboarded | RevisionQuestionDetailPage | Inspect full question snapshot, student response vs. correct answer, solution steps, mistake reason & personal note editor, spaced-repetition stage timeline, and review history log | RevisionRepository | 2 (Prompt 17) |
| `/app/progress`, `/app/analytics` | Progress Analytics & Productivity Dashboard | Onboarded | ProgressDashboardPage, ProgressHeaderControls, ProgressKpiGrid, PlannedVsActualSection, ProductivityChartsSection, ProductivityInsightsSection, GoalProgressSection, SubjectAnalyticsSection | Switch reporting period (`today`..`custom`), inspect 6 KPIs, compare planned vs. actual, filter/sort subject analytics, open daily/weekly/monthly/custom reports | FocusSessionRepository, TimetableRepository, SubjectRepository, OnboardingRepository | 1 |
| `/app/progress/daily` | Daily Study Analytics Report | Onboarded | ProgressDashboardPage, DailyReportSection | Select date (`?date=YYYY-MM-DD`), inspect chronological timeline, strongest study period, subject distribution, and missed/partial sessions | FocusSessionRepository, TimetableRepository | 1 |
| `/app/progress/weekly` | Weekly Study Analytics Report | Onboarded | ProgressDashboardPage, WeeklyReportSection | Select week (Mon–Sun), inspect 7-day planned vs. actual chart, most productive day, and previous-week comparison | FocusSessionRepository, TimetableRepository | 1 |
| `/app/progress/monthly` | Monthly Study Analytics Report | Onboarded | ProgressDashboardPage, MonthlyReportSection | Select month (`YYYY-MM`), inspect weekly buckets, monthly calendar heatmap, and previous-month comparison | FocusSessionRepository, TimetableRepository | 1 |
| `/app/progress/subjects` | Subject-Wise Analytics Report | Onboarded | ProgressDashboardPage, SubjectAnalyticsSection | Filter/sort subjects (`?subjectId=...`), compare study time vs. syllabus topic completion, open subject workspace | SubjectRepository, FocusSessionRepository, TimetableRepository | 1 |
| `/app/progress/reports` | Custom Date Range Analytics Report | Onboarded | ProgressDashboardPage, ProgressHeaderControls | Select custom start/end date range with validation and inspect complete period breakdown | FocusSessionRepository, TimetableRepository | 1 |
| `/app/goals` | Goals Centre & Target Management | Onboarded | GoalsPage, GoalFormDialog, GoalHistoryDialog, RecoveryComebackBanner | Create/edit/pause/resume/archive/delete goals across 5 goal types, inspect version history & recent performance, accept/customize/dismiss data-driven recommendations | GoalRepository, ConsistencyRepository, FocusSessionRepository, SubjectRepository | 1 |
| `/app/missions` | Daily Missions & Weekly Challenges | Onboarded | MissionsPage, RecoveryComebackBanner | Track 2–4 Daily Missions and 3–4 Weekly Challenges derived from real study sessions and topics, start linked focus/subject/timetable actions, dismiss/restore missions | MissionRepository, GoalRepository, FocusSessionRepository, TimetableRepository | 1 |
| `/app/consistency` | Streak & Consistency Calendar | Onboarded | ConsistencyPage, RecoveryComebackBanner | Inspect authoritative current/longest streak, configure qualifying threshold rules, toggle preferred study & rest days, inspect monthly consistency calendar & day details, activate/exit 3-day Comeback Mode | ConsistencyRepository, GoalRepository, FocusSessionRepository | 1 |
| `/app/gamification`, `/app/achievements` | Gamification & Rewards Hub + XP Transaction Ledger | Onboarded | GamificationHubPage, GamificationHeaderNav | Inspect Level (`1–100`), Rank Tier, Total/Today/Week XP, Pinned Badges Showcase, 11-tier Rank Ladder, Closest Milestones, and recent XP Ledger | GamificationRepository, useGamificationStore | 3 (Prompt 18) |
| `/app/gamification/achievements` | 45-Achievement Collection across 10 categories | Onboarded | AchievementsCollectionPage, GamificationHeaderNav | Filter by category (`10` categories) and status (`unlocked`, `in_progress`, `locked`), search, inspect progress & rarity, open Achievement Detail Modal, pin/unpin badge | GamificationRepository, achievementEngine | 3 (Prompt 18) |
| `/app/gamification/badges` | Badges & Pinned Profile Showcase (`3..5` slots) | Onboarded | BadgesShowcasePage, GamificationHeaderNav | Pin/unpin earned badges to Student Profile Showcase, inspect locked badge progress | GamificationRepository | 3 (Prompt 18) |
| `/app/gamification/rewards` | Cosmetic Rewards Vault | Onboarded | RewardsVaultPage, GamificationHeaderNav | Filter and equip unlocked Profile Titles, Avatar Frames, Avatar Accessories, Profile Banner Themes, Study Environments, and Showcase Expansions | GamificationRepository, rewardEngine | 3 (Prompt 18) |
| `/app/gamification/avatar` | Interactive Layered SVG Student Avatar Studio | Onboarded | AvatarStudioPage, StudentAvatarRenderer | Customize base persona, skin tone, hair style/color, outfit style/color, eyewear, headwear, accessories, backdrop, and frame; Save, Randomize Unlocked, or Reset | GamificationRepository, rewardEngine | 3 (Prompt 18) |
| `/app/gamification/environments` | Virtual Study Environments & Synthesized Web Audio | Onboarded | StudyEnvironmentsPage, AmbientSoundController | Preview and activate 8 Virtual Study Environments (`4` starter + `4` progression) and optional synthesized ambient sound (`soft_rain`, `library_hum`, `night_breeze`, `forest_calm`) | GamificationRepository, rewardEngine | 3 (Prompt 18) |
| `/app/profile` | Personalized Student Profile | Onboarded | StudentProfilePage, StudentAvatarRenderer | Edit academic identity (`displayName`, `motto`, `examTarget`, `classGrade`, `favoriteSubjectId`), switch equipped Title & Banner Theme, view Pinned Badges & progression stats | GamificationRepository, SubjectRepository | 1, 3 (Prompt 18) |
| `/app/settings` | Student Settings & Gamification Preferences | Onboarded | SettingsPage | Toggle level-up celebrations, achievement notifications, celebration sound effects, dashboard gamification card, focus ambient sound bar, interface language (`en`/`hi`), and color theme | GamificationRepository, PreferenceRepository | 1, 3–4 (Prompt 18) |
| `/app/help` | In-app guide | Onboarded | HelpCenter | Search, expand | none | 1 |
| `/app/admin/question-bank`, `/admin` | Question Bank Admin Studio overview & searchable browser | Onboarded | QuestionBankDashboardPage, QuestionBankHeaderNav, QuestionPreviewCard | View real question bank metrics, seed/remove illustrative sample questions, search/filter/sort/paginate questions, bulk status & tag actions | QuestionRepository, QuestionTaxonomyRepository, QuestionImportRepository | 2 (Prompt 15) |
| `/app/admin/questions/new`, `/app/admin/questions/:questionId` | 9-section Question Editor & Live Student Preview | Onboarded | QuestionEditorPage, QuestionPreviewCard | Create/edit/duplicate/publish/archive questions across 6 question types, reorder options with stable IDs, inspect live duplicate warnings & version history | QuestionRepository, QuestionTaxonomyRepository | 2 (Prompt 15) |
| `/app/admin/question-bank/import` | Bulk CSV & JSON Import + Round-Trip Export | Onboarded | QuestionImportPage | Download CSV/JSON templates, parse & preview rows before saving, inspect duplicate/update diffs, import with 4 conflict modes, export filtered questions | QuestionRepository, QuestionTaxonomyRepository, QuestionImportRepository | 2 (Prompt 15) |
| `/app/admin/question-bank/review` | Content Quality Review & Publishing Queue | Onboarded | QuestionReviewQueuePage, QuestionPreviewCard | Filter by workflow status, inspect quality checklist & student preview, approve/publish/reject (with required reason)/archive single or bulk questions | QuestionRepository, QuestionTaxonomyRepository | 2 (Prompt 15) |
| `/app/admin/question-bank/taxonomy` | Global Subject, Topic/Subtopic & Exam Taxonomy Manager | Onboarded | QuestionTaxonomyPage | Create/edit/archive/delete global subjects, hierarchical topics/subtopics, and exam tags; map global subjects to student subject keys | QuestionTaxonomyRepository, QuestionRepository | 2 (Prompt 15) |

## 3. Relationships between routes

- Dashboard links into every daily module. Its "Start study" opens the focus timer with the chosen subject pre-selected.
- The active-session bar lives in the shell, so a running timer stays visible on every route, including /app/timetable/* and /app/subjects/*.
- A timetable block links to Focus (start) and to its subject workspace.
- Subject workspace links to practice (Phase 2) and to analytics filtered by subject.
- Quiz results link to the mistake notebook and revision tasks.
- Analytics links back to the timetable when a plan is under target.

## 4. Mobile bottom navigation mapping

| Tab | Route |
|---|---|
| Home | /app/dashboard |
| Plan | /app/timetable/day (last used view remembered) |
| Practice | /app/practice |
| Progress | /app/analytics |
| Profile | /app/profile |

Subjects, Focus, Revision, Achievements, Settings and Help are reached from the dashboard, the "More" sheet on mobile, or the desktop sidebar. Focus is reached from a prominent Start Study action on Home and Plan.

## 5. Routing rules

- Routes keep their paths stable; renames require a redirect entry.
- Dynamic segments use stable IDs (`subjectId`, `topicId`), never display names.
- Unknown IDs render a not-found state inside the shell with a link back to the parent route.
- Query parameters are used for view state (`?tab=`, `?range=`) not new routes, to avoid duplicating layouts.
- Guards are implemented as layout routes (`<RequireSession>`, `<RequireOnboarding>`), not per-page checks.
