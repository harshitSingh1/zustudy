# ZUSTUDY Component Architecture

## 1. Folder layout

Follows the structure in the Project Knowledge document. Folders are created as each phase needs them, not all at once.

```
src/
  app/                 App root, router, providers (theme, i18n, toasts, error boundary)
  components/
    ui/                Primitives: Button, Input, Select, Dialog, Sheet, Tabs, Badge, Switch, Tooltip, Toast, Skeleton, Progress
    layout/            AppShell, Sidebar, BottomNav, Header, Breadcrumbs, MoreSheet, ActiveSessionBar
    common/            PageHeader, Card, EmptyState, ErrorState, LoadingState, ConfirmDialog, SectionHeading, StatTile, DataTable
    dashboard/         Dashboard-only composition blocks
    timetable/         Timetable blocks, grids, block editor, scheduler UI
    subjects/          SubjectCard, SubjectDialog, IconPicker, ColorPicker, TopicList
    tracker/           TimerDisplay, TimerControls, BreakPanel, SessionSummary, RecoveryBanner
    practice/          Quiz UI, navigator, option list, results
    analytics/         Chart wrappers and report panels
    gamification/      XpBar, StreakBadge, AchievementCard, MissionItem
  features/            Route-level modules: each owns its page, hooks and feature-specific components
    auth/ onboarding/ dashboard/ timetable/ subjects/ study-tracker/ practice/ revision/ analytics/ achievements/ profile/
  hooks/               Cross-feature hooks (useNow, useVisibility, useMediaQuery, useReducedMotion, useTranslation)
  lib/
    utils/             Generic helpers (cn, id generation)
    constants/        Subject icon/color catalog, timer defaults, XP table, scheduler defaults
    date/              date-fns wrappers and duration formatters
    validation/        Zod schemas shared by forms and repositories
  services/
    repositories/      Interfaces only (contracts) + repository index
    local/             Local implementations (IndexedDB + localStorage)
    supabase/          Future Supabase implementations (Phase 6)
    scheduler/         Pure timetable engine
    timer/             Pure timer state machine + persistence adapter
    gamification/      Pure XP / streak / achievement rules
    analytics/         Pure aggregation functions over sessions and attempts
  store/               Zustand stores (see TECHNICAL_ARCHITECTURE section 4)
  types/               Shared domain types (one file per entity group)
  i18n/                index.ts, locales/en/*.ts, locales/hi/*.ts
  data/seed/           Versioned demo seed data (clearly labelled as demo)
  styles/              Tokens CSS (if separated from index.css)
```

Rules:
- `components/*` never imports from `services/*` directly. Feature hooks call services and pass data down.
- `components/ui` and `components/common` have no knowledge of business entities.
- Pure logic (`services/scheduler`, `services/timer`, `services/gamification`, `services/analytics`) has no React imports so it can be unit tested.

## 2. Page layout pattern

Every authenticated page uses the same skeleton:

```
AppShell
  Sidebar (desktop >= 1024px)           | BottomNav (mobile < 768px, tablet uses sidebar rail)
  Header (page title, breadcrumbs, actions, language, notifications, profile menu)
  ActiveSessionBar (only when a session is running or paused)
  <main>
    PageHeader (title, description, primary action)
    Page content (grid of Card components, max width 1200px, 16px mobile / 24px desktop padding)
  </main>
```

Pages are thin: they compose feature hooks and presentational components. Target size is under about 150 lines per page file; anything larger is split into section components inside the feature folder.

## 3. Component groups and responsibilities

### A. Application shell
| Component | Responsibility | Reuse |
|---|---|---|
| AppShell | Layout frame, outlet, active-session bar slot | App-wide |
| Sidebar | Desktop navigation, collapsible to icon rail (state in preference store) | Shell only |
| BottomNav | Five-tab mobile navigation with active state and safe-area padding | Shell only |
| MoreSheet | Bottom sheet listing secondary destinations on mobile | Shell only |
| Header | Page title and actions, language switch, notification bell, profile menu | Shell only |
| Breadcrumbs | Shown on workspace routes (subject, quiz, results) only | Reusable in any nested route |
| NotificationCentre | Dropdown listing in-app notices (Phase 4 content; Phase 1 hides bell if no items) | Shell only |
| ProfileMenu | Account summary, settings, help, sign out (demo) | Shell only |
| LanguageSelect | Changes interface language; reused in onboarding and settings | Shared |
| ActiveSessionBar | Shows running/paused timer with pause/resume/open actions; hidden on /app/focus | Shell only |

### B. Dashboard
| Component | Responsibility |
|---|---|
| WelcomeHeader | Greeting, streak label, one primary action (Start Study) |
| WelcomeBackCard | Shown after 2+ missed days; offers Rebuild my week |
| TodayProgress | Planned vs actual minutes for today as a progress ring |
| SubjectStories | Horizontal row of subject avatar circles with progress ring; opens subject workspace |
| SubjectRingGrid | Circular progress per subject for the week |
| ActiveSessionCard | Full timer summary when a session is active (links to focus) |
| TodayTimetable | Compact list of today's blocks with status |
| NextSessionCard | The next upcoming block with time remaining |
| StatsRow | Study today, this week, sessions count, accuracy (if practice exists) |
| MissionsList | Daily missions (Phase 3) |
| RecentAchievements | Last three unlocked achievements (Phase 3) |

Dashboard components are dashboard-specific. Progress rings and subject avatars are shared (see section 4).

### C. Subject management (`src/features/subjects/`)
| Component | Responsibility |
|---|---|
| SubjectStoriesStrip | Horizontal circular story strip with SVG progress rings and unstarted/progress badges on `/app/dashboard` and `/app/subjects` |
| SubjectStoryViewerDialog | Interactive story modal with segmented progress bar, prev/next buttons, keyboard ArrowLeft/ArrowRight navigation, touch swipe, and workspace link |
| SubjectCard | Supports comfortable card (`grid`) and compact row (`list`) views with quick actions |
| SubjectFormDialog | Reusable Add/Edit subject modal with icon/color pickers, duplicate name prevention, and Zod validation |
| DeleteSubjectConfirmDialog | Confirmation dialog before deleting a subject and its syllabus topics |
| TopicListSection | Syllabus topic tracker inside `/app/subjects/:subjectId` with status filters, status dropdowns, up/down reordering, and notes |
| TopicFormDialog | Create or edit syllabus topic (name, description, notes, status, priority, difficulty, estimatedMinutes, targetCompletionDate) |
| SubjectWorkspacePage | Individual subject workspace (`/app/subjects/:subjectId`) with header, separated planned/timer/manual study time cards, and topic management |

### D. Timetable
| Component | Responsibility |
|---|---|
| DateStrip | Horizontal day selector on mobile |
| DayTimeline | Hour-based timeline with blocks positioned by time |
| WeekGrid | Seven columns of compact blocks |
| MonthCalendar | Month grid with load indicator per day |
| TimetableBlock | Single block: subject colour, time, status, planned duration |
| BreakBlock | Non-study block (break, rest, meal) |
| TimetablePage | Main `/app/timetable` container coordinating Day, Week, and Month views, filters, summary bar, and modals |
| TimetableHeaderControls | Period navigation (Prev/Today/Next), date jump picker, Day/Week/Month switcher, subject filter, and study-window vs. 24h toggle |
| TimetableSummaryBar | Planned study duration vs. daily target, Scheduled/Completed/Pending/Skipped counts, and subject-wise planned breakdown |
| DailyCalendarView | Vertical hour timeline grid, fixed commitments display, current-time indicator, side-by-side overlapping blocks, pointer drag-to-move & bottom-edge resize |
| WeeklyCalendarView | 7-day column timeline grid, daily planned totals, cross-day pointer drag-and-drop & resize, and slot click creation |
| MonthlyCalendarView | 7-column month calendar grid with per-day session count, planned duration, subject pills, and selected-day schedule inspector |
| TimetableSessionDialog | Add/edit study session modal with subject/topic selection, auto-calculated duration, recurrence rule builder, and live conflict detection banner |
| TimetableSessionDetailDialog | Session details & quick actions modal with status toggles, keyboard time/date nudges (±15m / ±1d), duplicate, move to date, edit, and scoped delete |
| RecurringScopeDialog | Scope selection prompt (`single`, `future`, `all`) when moving or resizing a recurring session occurrence |

### E. Study tracker
| Component | Responsibility |
|---|---|
| TimerDisplay | Large tabular-numeral readout of elapsed or remaining time |
| TimerModeToggle | Stopwatch or countdown |
| TimerControls | Start, pause, resume, break, end |
| SubjectPicker | Choose subject and optional topic before starting |
| BreakPanel | Shows break state and break length |
| SessionSummaryDialog | Shown after ending: duration, notes, topic completed checkbox |
| SessionHistoryList | Past sessions grouped by day |
| RecoveryBanner | Shown when an interrupted session is found on load |
| ProgressRing | Shared ring (see section 4) |

### E2. Intelligent Study Planner (`/app/planner`)
| Component | Responsibility |
|---|---|
| `StudyPlannerPage` | Main `/app/planner` page orchestrating overview header, tab navigation (`generate`, `optimize`, `recovery`, `settings`), and query-param entry points |
| `PlannerOverviewHeader` | Displays personalized greeting, current planning horizon, available study hours, planned hours, unallocated target time, subjects included, and quick primary actions |
| `PlanGenerationSection` | Interactive plan generation setup form, subject priority scoring breakdown cards, and full `ProposedSchedulePlan` preview-before-save workflow (accept, discard, regenerate, lock/unlock, time adjust, remove, exclude subject) |
| `ScheduleOptimizationSection` | Analyzes existing timetable for conflicts/imbalances, displays safeguard counts, and renders selectable before/after `OptimizationProposedChange` cards |
| `MissedSessionRecoverySection` | Supportive overdue session recovery hub with 4 KPI cards, per-session recovery strategy actions (`next_available`, `preferred_period`, `tomorrow`, `next_week`, `selected_date`, `split_sessions`), skip/dismiss actions, and bulk recovery preview modal |
| `PlannerSettingsSection` | Persists default scheduling rules (`PlannerPreferencesRecord`) without silently modifying the active timetable |
| `DashboardPlannerOverview` | Integrated planner & recovery summary card on `/app/dashboard` |

### E3. Focus Mode, Precision Study Timer & Session Management (`/app/focus`, `/app/focus/history`)
| Component | Responsibility |
|---|---|
| `FocusPage` | Main `/app/focus` workspace orchestrating URL query pre-population (`subjectId`, `sessionId`/`blockId`, `topicId`, `mode`), timestamp ticker, distraction-free toggle, recovery banner, and inline history |
| `FocusHistoryPage` | Dedicated `/app/focus/history` page for browsing, filtering, editing, deleting, and manually logging study sessions |
| `FocusTimerDial` | Precision circular SVG progress ring, high-contrast tabular clock readout, Pomodoro cycle indicator dots, break wellness tips, and live session metrics |
| `FocusControlsBar` | Accessible Start, Pause, Resume, Take Break, Pause/Resume Break, Resume Focus Early, Finish & Save, Reset confirmation, and `Space` keyboard shortcut |
| `FocusSetupPanel` | Mode switcher (`stopwatch`, `countdown`, `pomodoro`), countdown presets (`15–90m`) + validated custom duration, subject/topic pickers, session title/type, and linked timetable badge |
| `FocusRecoveryBanner` | Shown on reload when an active/interrupted session is restored; displays reconstructed focused duration, clock anomaly review input, and Resume / Finish & Save / Discard actions |
| `FocusCompletionDialog` | Post-session summary comparing actual vs. planned time, pauses, separate break duration, personal notes, linked timetable completion checkbox, and post-session navigation actions |
| `FocusSettingsDialog` | Configures default timer mode, countdown duration, Pomodoro intervals, auto-start toggles, sound chime, and browser notifications without resetting an active timer |
| `FocusSessionHistorySection` | Session history summary cards, subject/method/date/search filters, controlled session edit dialog, delete confirmation, and manual study log dialog |
| `ActiveFocusSessionBanner` | Global bar in `AppLayout` keeping an active timer visible across all non-focus routes |

### F. Practice arena (Phase 2)
| Component | Responsibility |
|---|---|
| SubjectTileGrid | Subject tiles with question counts |
| TopicPicker, DifficultyFilter | Filters that really filter the question list |
| QuizSetupCard | Count, difficulty, question language |
| QuestionView | Question text, optional image, language-aware font |
| OptionList | Keyboard-accessible answer choices |
| QuestionNavigator | Grid of question numbers with answered, flagged and current states |
| QuizTimer | Shares the timer core in count-down mode |
| ScoreSummary, AccuracyBar | Results |
| ExplanationCard | Explanation with source attribution where provided |

### G. Progress Analytics & Productivity Dashboard (`src/features/progress/` — Prompt 13)
| Component | Responsibility |
|---|---|
| `ProgressDashboardPage` | Main container for `/app/progress`, `/app/analytics`, and sub-routes (`/daily`, `/weekly`, `/monthly`, `/subjects`, `/reports`) with query parameter synchronization (`?date=`, `?subjectId=`) |
| `ProgressHeaderControls` | Page header, report navigation tabs (`overview`, `daily`, `weekly`, `monthly`, `subjects`, `reports`), 9 reporting period presets, custom date range inputs with validation error banner, and recalculate button |
| `ProgressKpiGrid` | 6 primary KPI cards: Total Study Time (timer + manual, break/pause excluded), Daily Average, Study Sessions, Goal Completion, Timetable Adherence, and Current Study Streak |
| `PlannedVsActualSection` | Compares planned timetable time against verified timer and manual study time, displays completed/partial/missed/skipped occurrence counts, unlogged completion callout, and subjects falling behind plan |
| `ProductivityChartsSection` | Responsive SVG Daily Study-Time Trend chart, Planned vs. Actual grouped bar chart, Subject Study Distribution bar & legend, 5-level Study Activity Heatmap calendar grid, Weekday Productivity (Mon–Sun), and Time-of-Day Study Windows |
| `SubjectAnalyticsSection` | Subject-wise analytics cards with search, category filter, sorting (`study_time`, `progress`, `adherence`, `recent_activity`), archived/deleted subject preservation, and strictly separated study-time vs. syllabus topic completion bars |
| `GoalProgressSection` | Daily, Weekly, Selected Period, and Subject target progress bars with remaining time or configure-goals empty state |
| `ProductivityInsightsSection` | Deterministic rule-based insights with safe period-over-period comparisons and deep-link action buttons |
| `DailyReportSection` | Single-day report with date picker, chronological study activity timeline, strongest study period badge, subject distribution, and missed/partial sessions |
| `WeeklyReportSection` | Monday–Sunday report with week selector, 7-day planned vs. actual chart, most productive day, and previous-week comparison |
| `MonthlyReportSection` | Full-month report with month selector, weekly buckets within the month, monthly activity calendar heatmap, and previous-month comparison |

### H. Gamification & Consistency Engine (`src/features/goals/`, `src/features/missions/`, `src/features/consistency/` — Prompt 14)
| Component | Responsibility |
|---|---|
| `GoalsPage` | Main `/app/goals` page with Goals & Consistency Overview rings, data-driven 7-day goal recommendations, status filter tabs (`all`, `active`, `paused`, `archived`), and goal management cards |
| `GoalFormDialog` | Create or edit goals across all 5 goal types (`daily_study_time`, `weekly_study_time`, `subject_study_time`, `study_sessions`, `topic_completion`) with target-change confirmation notice |
| `GoalHistoryDialog` | Displays recent 7-day / 4-week period performance bars and `GoalHistoryEntry[]` version log |
| `MissionsPage` | Main `/app/missions` page displaying Daily Missions summary ring, encouraging guidance, recommended next step, Daily Mission cards with real navigation actions, and Weekly Challenges |
| `ConsistencyPage` | Main `/app/consistency` page with authoritative streak KPIs, unconfigured threshold callout, interactive monthly Consistency Calendar & day detail inspector, Streak Milestones (`3..100` days), qualification rule selector, and Preferred Study / Rest Day weekday toggles |
| `RecoveryComebackBanner` | Supportive banner rendered when returning after missed eligible days or while 3-day Comeback Mode is active |

### I. Question Bank Management, Admin Studio & Content Pipeline (`src/features/question-bank/` — Prompt 15)
| Component | Responsibility |
|---|---|
| `QuestionBankHeaderNav` | Shared Admin Studio header with Local Content Studio Mode notice, live status badges (`Published`, `In Review`, `Drafts`), and sub-route tab bar (`Overview & Browser`, `Create Question`, `Bulk Import / Export`, `Review Queue`, `Taxonomy Manager`) |
| `QuestionPreviewCard` | Student-view and solution-view preview card rendering all 6 question types, options with stable IDs (`opt_a`..`opt_f`), numerical/fill-in-the-blank/short-answer answer keys, step-by-step solutions, hints, common mistake callouts, and provenance badges |
| `QuestionBankDashboardPage` | `/app/admin/question-bank` overview with 6 real KPI cards, breakdown by subject/exam/difficulty, recent import batches, recently edited questions, explicit sample seeding (`Load Sample Questions`), and full Question Bank Browser with 11 filters, sorting, pagination, and bulk actions |
| `QuestionEditorPage` | `/app/admin/questions/new` & `/app/admin/questions/:questionId` 9-section structured editor with dynamic type-specific answer configuration, option reordering with stable IDs, live duplicate warning banner, validation readiness checklist, live student preview, and version history |
| `QuestionImportPage` | `/app/admin/question-bank/import` CSV & JSON bulk import/export pipeline with template downloads, 4 conflict-handling modes (default `import_as_draft`), row-by-row validation & before/after diff preview, transactional execution, and filtered CSV/JSON export |
| `QuestionReviewQueuePage` | `/app/admin/question-bank/review` content QA queue with status filter tabs (`pending_review`, `draft`, `approved`, `rejected`, `published`, `archived`), side-by-side student preview & quality checklist, required rejection reason validation, and single/bulk status transitions |
| `QuestionTaxonomyPage` | `/app/admin/question-bank/taxonomy` global subject, hierarchical topic/subtopic, and exam taxonomy manager with student subject key mapping (`mappedStudentSubjectKeys`) and referential integrity guards |

### J. Practice Arena, Subject Discovery & Interactive Quiz Engine (`src/features/practice/` — Prompt 16)
| Component | Responsibility |
|---|---|
| `PracticeArenaPage` | Main `/app/practice` & `/app/practice/setup` hub displaying real question bank & student attempt metrics, active unfinished session resume/abandon banner, 6 Practice Modes (`Quick`, `Topic-Wise`, `Exam-Wise`, `Timed Quiz`, `Mixed`, `Weak-Area`), Competitive Exam Discovery, Subject & Topic Discovery with search, Weak-Area recommendations, and Recent Practice Attempts |
| `PracticeSetupDialog` / `PracticeSetupPanel` | Configurable session setup modal & dedicated page supporting mode, exam, subject, topic/subtopic, difficulty, question type, language, question count, timer mode (`untimed`, `total_timer`, `per_question`), pause policy, negative marking, feedback mode (`immediate`, `review_at_end`), shuffling, hints, and live matching question pool preview |
| `PracticeSubjectDiscoveryPage` | `/app/practice/subject/:subjectId` & `/app/practice/subject/:subjectId/topic/:topicId` topic & subtopic discovery page with published question counts, difficulty breakdown, student accuracy, link to Student Subject Workspace, and 1-click topic practice launch |
| `QuizSessionPage` | `/app/practice/session/:attemptId` & `/app/quiz/:quizId` interactive 6-type quiz interface with timestamp countdown/elapsed timer, multi-tab ownership notice & takeover, accessible 5-state Question Navigator palette, hint reveal, mark for review, immediate feedback checker, and submission summary modal |
| `QuizResultsPage` | `/app/practice/results/:attemptId` & `/app/results/:attemptId` detailed quiz performance report with score/accuracy/marks cards, provisional manual-review badge, breakdowns by Subject/Topic/Difficulty/Question Type, filterable question-by-question solution review, and `Retry Incorrect Questions` action |
| `PracticeHistoryPage` | `/app/practice/history` searchable, filterable, sortable, paginated history of completed, timed-out, in-progress, and abandoned attempts |
| `DashboardPracticeOverview` | Dashboard integration card summarizing completed quizzes, questions attempted, accuracy, weak-area focus, and active session resume |
| `PracticeAnalyticsSection` | Progress Analytics section reporting quiz attempts, accuracy, subject practice breakdown, and total quiz duration (explicitly separated from focused study-timer hours) |
| `SubjectWorkspacePracticeSection` | Subject Workspace card linking a student's subject (`mappedStudentSubjectKeys`) to global Question Bank published questions, subject accuracy, and 1-click Subject Practice |

### K. Mistake Notebook, Saved Questions & Smart Revision Centre (`src/features/revision/` — Prompt 17)
| Component | Responsibility |
|---|---|
| `RevisionHeaderNav` | Shared Revision Centre header with live due/overdue/mastered badges, sub-route navigation tabs (`Overview`, `Mistake Notebook`, `Saved Questions`, `Due Queue`, `Calendar`, `Weak Areas & Insights`), and Revision Preferences dialog |
| `RevisionCentrePage` | `/app/revision` overview command centre with 6 KPI cards (`Due Today`, `Overdue`, `Active Mistakes`, `Saved Questions`, `Mastered`, `Reviews Completed`), 1-click `Start Due Revision`, urgent due preview, weak topic spotlight, and recent mistakes |
| `MistakeNotebookPage` | `/app/revision/notebook` searchable, filterable (subject, topic, exam, difficulty, question type, revision status, mistake reason, repeated mistakes, has personal note), and sortable Mistake Notebook with inline mistake reason tags, personal note editor, snooze, mark mastered, reopen, and practice retry |
| `SavedQuestionsPage` | `/app/revision/saved` bookmarked questions library with search, subject/difficulty/tag filters, collection tag editor, personal notes, explicit `Add to Revision` action, and targeted practice launch |
| `DueRevisionPage` | `/app/revision/due` prioritized due & overdue revision queue (`overdue` -> `due_today` -> `upcoming`) with ordering modes, subject filter, interactive recall session launcher, and Practice Quiz Retry launcher |
| `RevisionRecallSessionView` | Interactive spaced-repetition recall flow supporting all 6 question types, optional interactive self-test before answer reveal, step-by-step explanation & personal note editing, 3 spaced-repetition outcomes (`Recalled Cleanly`, `Recalled with Effort`, `Forgot Again`), and end-of-session schedule advancement summary |
| `RevisionCalendarPage` | `/app/revision/calendar` Monthly and 7-day Weekly revision calendar displaying overdue, due-today, upcoming scheduled reviews, and completed review history with an interactive Day Inspector and 1-click revision launch |
| `RevisionInsightsPage` | `/app/revision/insights` weak-subject & weak-topic rankings, mistake reason distribution, spaced-repetition stage pipeline (`Stage 1..5 + Mastered`), and explicit ` Insufficient Practice Data` states when history is sparse |
| `RevisionQuestionDetailPage` | `/app/revision/question/:entryId` full question snapshot, student's latest vs. correct response, full solution steps, mistake reason & personal note editor, spaced-repetition stage timeline, review history log, and immediate self-review |
| `DashboardRevisionOverview` | Dashboard integration card summarizing due/overdue counts, active mistakes, weak topic alert, and 1-click `Start Revision` |
| `PlannerRevisionSection` | Study Planner integration card listing due/overdue revision & weak-topic recommendations with explicit student selection to schedule timetable revision blocks (`buildTimetableBlocksForRevisionSelection`) |
| `SubjectWorkspaceRevisionSection` | Subject Workspace card displaying subject-specific mistake count, due revisions, saved questions, weak topics, and 1-click subject revision launch |
| `ProgressRevisionAnalyticsSection` | Progress Analytics section reporting revision reviews completed, recall success rate, mastered mistakes, and stage pipeline (strictly separated from Focus Timer study hours and Practice Quiz attempt counts) |

### L. Gamification, Achievements, Avatar Studio & Student Personalization (`src/features/gamification/` — Prompt 18)
| Component | Responsibility |
|---|---|
| `GamificationHeaderNav` | Shared Gamification header banner displaying live Student Avatar, Level (`1–100`), Rank Tier (`Beginner`..`ZUSTUDY Grandmaster`), equipped Title, XP progress bar, Sync Progress button, and sub-navigation tabs (`Overview Hub`, `Achievements`, `Badges Showcase`, `Cosmetic Rewards`, `Avatar Studio`, `Study Spaces`, `Student Profile`) |
| `StudentAvatarRenderer` | Layered SVG avatar renderer supporting `baseStyle`, `skinTone`, `hairStyle`, `hairColor`, `outfitStyle`, `outfitColor`, `glasses`, `headwear`, `accessory`, `backgroundStyle`, and `frameId` with optional Honour Frame badge |
| `LevelUpCelebrationDialog` | Non-intrusive celebratory modal mounted in `AppLayout` (automatically suppressed during running focus timers) displaying level milestone, rank tier, newly unlocked cosmetics, and optional synthesized Web Audio chime |
| `AmbientSoundController` | Synthesized local Web Audio ambient sound controller (`soft_rain`, `library_hum`, `night_breeze`, `forest_calm`) with Play/Mute toggle and volume slider (off by default, never autoplaying) |
| `GamificationHubPage` | `/app/gamification` & `/app/achievements` overview with 6 KPI cards, Pinned Badges Showcase, 11-tier Rank Progression Ladder, Closest Next Milestones, and recent deterministic XP Transaction Ledger |
| `AchievementsCollectionPage` | `/app/gamification/achievements` browser for all 45 achievements across 10 categories with status filters, search, rarity badges, progress bars, and Achievement Detail Modal |
| `BadgesShowcasePage` | `/app/gamification/badges` Pinned Profile Showcase manager (`3..5` slots), Earned Badges grid with 1-click Pin/Unpin, and Locked Badges preview |
| `RewardsVaultPage` | `/app/gamification/rewards` cosmetic rewards browser across 6 reward types (`profile_title`, `avatar_frame`, `avatar_accessory`, `profile_theme`, `study_environment`, `showcase_expansion`) with 1-click `Equip Now` |
| `AvatarStudioPage` | `/app/gamification/avatar` interactive layered SVG Avatar Studio with live `2xl` preview, Save, Randomize Unlocked, Reset to Starter, and starter/progression item tabs |
| `StudyEnvironmentsPage` | `/app/gamification/environments` selector for 8 Virtual Study Environments (`4` starter + `4` progression) with atmospheric preview and `AmbientSoundController` |
| `StudentProfilePage` | `/app/profile` personalized student profile featuring active Profile Banner Theme, large SVG Avatar, equipped Title, Pinned Badges Showcase, Academic Identity editor, and progression stats |
| `SettingsPage` | `/app/settings` student settings for celebration popups, achievement notifications, celebration sound effects, dashboard gamification card, focus ambient sound bar, interface language (`en`/`hi`), and color theme |
| `DashboardGamificationWidget` | Dashboard integration card summarizing Student Avatar, Level, Rank, Total/Today XP, streak, pinned badges, and quick links to Avatar Studio and Rewards Hub |
| `ProgressGamificationAnalyticsSection` | Progress Analytics section reporting Total XP, Level/Rank, Achievement completion %, and XP breakdown by study activity category (strictly separated from study hours) |

## 4. Shared visual elements (build once, reuse everywhere)

| Element | Used by | Location |
|---|---|---|
| ProgressRing | Dashboard, timer, subjects, analytics | components/common |
| SubjectAvatar (icon in colour ring) | Subject cards, stories, timetable blocks, pickers | components/subjects |
| Card, StatTile, SectionHeading | All pages | components/common |
| EmptyState | Every list and report | components/common |
| ErrorState with retry | Every data-loading page | components/common |
| LoadingState / Skeleton | Every data-loading page | components/ui |
| ConfirmDialog | Delete subject, delete block, reset data | components/common |
| Toast | Save and error notices | components/ui |
| Sheet (bottom on mobile, side on desktop) | Block editor, more menu, filters | components/ui |

## 5. Interaction patterns

- Create and edit use dialogs (desktop) or bottom sheets (mobile). They never replace the page.
- Destructive actions always go through ConfirmDialog.
- Lists that can be empty always render EmptyState with a primary action.
- Filters apply to the rendered data set immediately and show "Showing N of M" text.
- Single Responsibility: the timetable day view edits blocks; the scheduler is a separate sheet; analytics is never embedded in editing screens.

## 6. Accessibility in components

- Every icon-only button has an accessible label.
- Dialogs use the Radix-based or native `<dialog>` pattern with focus trap and return focus.
- Status is never shown by colour alone: blocks show text status and an icon.
- Charts include a text summary and a table alternative toggle.

## 7. Dependency note

UI primitives are built in-house with Tailwind and lucide-react. A headless primitive library (Radix) is added only if a primitive (for example Tooltip or Select with complex keyboard behaviour) cannot be built reliably in-house. This keeps the dependency count low, as the Project Knowledge document requires.
