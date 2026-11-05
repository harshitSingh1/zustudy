# Studyverse Route Map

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
| `/` | Explain Studyverse and convert visitors | Public | LandingHero, FeatureGrid, CTA band, Footer | Sign up, try demo, switch language | Auth | 1 |
| `/features` | Feature tour with screenshots/illustrations | Public | FeatureSection list | Jump to section, sign up | Landing | 1 |
| `/how-it-works` | Explain PLAN->STUDY->TRACK loop | Public | StepTimeline | Sign up | Landing | 1 |
| `/about` | Product mission and principles | Public | Static content | None beyond CTA | Landing | 1 |
| `/help` | Bilingual beginner guide and FAQ | Public | HelpCenter (accordion, search) | Search, expand FAQ | Shared with /app/help | 1 |
| `/login` | Demo sign-in | Guest-only | AuthCard, email+password form | Submit, go to signup/forgot | Auth store | 1 |
| `/signup` | Create demo account | Guest-only | AuthCard, signup form | Submit, go to login | Auth store, onboarding | 1 |
| `/forgot-password` | Reset entry point | Guest-only | AuthCard, email form | Submit shows explicit "not available yet" notice | None | 1 |
| `/onboarding` | Step wizard: name, language, exam, subjects, daily hours | Session | OnboardingWizard (one step per screen) | Next, back, skip optional steps, finish | Profile, Subjects, Preferences | 1 |
| `/app` | Redirect router | Session | none | none | Onboarding status | 1 |
| `/app/dashboard` | Daily command centre | Onboarded | DashboardHeader, TodayProgress, SubjectStories, SubjectRings, ActiveSessionCard, TodayTimetable, NextSession, StatsRow, MissionsList, RecentAchievements | Start study, open subject, open timetable, dismiss welcome-back card | Timetable, Subjects, Timer, Analytics, Gamification | 1 (basic), 3 (missions, achievements) |
| `/app/timetable/day` | Single-day plan editor | Onboarded | DateStrip, DayTimeline, TimetableBlock, BlockSheet, ScheduleConflictBanner, BuildPlanButton | Add/edit/delete block, drag to move, mark done/missed, build plan | Timetable repo, Scheduler, Timer | 1 |
| `/app/timetable/week` | Week grid | Onboarded | WeekGrid, TimetableBlock (compact) | Select day (opens day view), drag to move | Timetable | 1 |
| `/app/timetable/month` | Month calendar with load per day | Onboarded | MonthCalendar, DayLoadDot | Select day (opens day view) | Timetable, Analytics (load) | 1 |
| `/app/subjects` | All subjects grouped by category | Onboarded | SubjectGrid, SubjectCard, SubjectDialog (create/edit), CategoryFilter | Create, edit, archive, reorder, open workspace | Subject repo | 1 |
| `/app/subjects/:subjectId` | Subject workspace | Onboarded | SubjectHeader, TopicList, TopicDialog, SubjectStats, SubjectSessions | Add/edit topic, mark topic done, start study for subject, edit subject | Subjects, Sessions, Practice (Phase 2) | 1 |
| `/app/focus` | Full-screen study timer | Onboarded | TimerDisplay, TimerControls, SubjectPicker, BreakPanel, SessionSummaryDialog, RecoveryBanner | Start, pause, resume, break, end, save notes, recover | Study timer, Sessions repo | 1 |
| `/app/practice` | Arena home: subject tiles, recent quizzes | Onboarded | SubjectTileGrid, RecentAttemptsList, EmptyState | Open subject, start quick quiz | Practice repo | 2 |
| `/app/practice/:subject` | Topic list for a subject | Onboarded | TopicPicker, DifficultyFilter, QuestionCountSelector | Filter, start quiz | Practice repo | 2 |
| `/app/practice/:subject/:topic` | Topic question set and quiz setup | Onboarded | QuizSetupCard, QuestionPreviewList | Set count, difficulty, language, start | Practice repo | 2 |
| `/app/quiz/:quizId` | Active quiz | Onboarded | QuizHeader, QuestionView, OptionList, QuestionNavigator, QuizTimer | Select answer, flag, navigate, submit (confirm) | Quiz engine, Attempt repo | 2 |
| `/app/results/:attemptId` | Quiz result and explanations | Onboarded | ScoreSummary, AccuracyBar, ReviewList, ExplanationCard | Review answer, add to mistake notebook, retry | Attempt repo, Revision | 2 |
| `/app/revision` | Due revision tasks and mistake notebook | Onboarded | RevisionTabs, DueTaskList, MistakeList, RevisionEmpty | Complete task, reschedule, remove mistake, start revision quiz | Revision repo, Practice | 2 |
| `/app/analytics` | Reports | Onboarded | RangeTabs, KpiCards, PlannedVsActualChart, SubjectDistributionChart, ConsistencyHeatmap, AccuracyTrend | Switch range, hover tooltips, subject filter | Sessions, Timetable, Attempts | 3 |
| `/app/achievements` | Badges, XP and level progress | Onboarded | LevelCard, AchievementGrid, AchievementCard | Filter locked/unlocked, view criteria | Achievement repo, Gamification | 3 |
| `/app/profile` | Student identity, exam target, study preferences | Session | ProfileForm, ExamList, AvatarPicker | Edit profile, add exam target | Profile repo | 1 |
| `/app/settings` | Language, practice language, reduced motion, timetable prefs, data controls | Session | SettingsSections, LanguageSelect, DataControls (export, reset demo data) | Change language, export data, reset demo data (confirm) | Preference store, Repos | 1 (basic), 4 (notifications, PWA) |
| `/app/help` | In-app guide | Onboarded | HelpCenter | Search, expand | none | 1 |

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
