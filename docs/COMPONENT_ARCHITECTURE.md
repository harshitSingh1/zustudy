# Studyverse Component Architecture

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

### C. Subject management
| Component | Responsibility |
|---|---|
| SubjectCard | Icon, name, category label, progress, daily target; used on list and in pickers |
| SubjectGrid | Responsive grid with category filter |
| SubjectDialog | Create or edit subject (name, category, icon, color, daily target, weekly target, active) |
| IconPicker | Choose from the subject icon catalog (Lucide icons) |
| ColorPicker | Choose from the subject colour palette tokens |
| SubjectHeader | Subject name, category, edit action, start study action |
| TopicList | Topics with done and revision status; reorder via keyboard buttons |
| TopicDialog | Create or edit topic (name, difficulty) |
| SubjectStatsPanel | Study time, sessions, last studied, topic completion |

### D. Timetable
| Component | Responsibility |
|---|---|
| DateStrip | Horizontal day selector on mobile |
| DayTimeline | Hour-based timeline with blocks positioned by time |
| WeekGrid | Seven columns of compact blocks |
| MonthCalendar | Month grid with load indicator per day |
| TimetableBlock | Single block: subject colour, time, status, planned duration |
| BreakBlock | Non-study block (break, rest, meal) |
| BlockSheet | Add or edit block form (in a bottom sheet on mobile, dialog on desktop) |
| ScheduleConflictBanner | Explains overlaps and overload with a fix action |
| BuildPlanPanel | Settings for the scheduler (hours, break length, subject priorities) and preview before applying |
| DragHandleLayer | Drag-to-move logic wrapper (pointer and keyboard) for timeline blocks |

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

### G. Analytics (Phase 3)
| Component | Responsibility |
|---|---|
| RangeTabs | Daily, weekly, monthly switch |
| KpiCard | Single metric with label, value and comparison |
| PlannedVsActualChart | Recharts bar chart; uses planned and actual series separately |
| SubjectDistributionChart | Donut or bar by subject |
| ConsistencyHeatmap | Calendar heatmap built with CSS grid (no chart library) |
| AccuracyTrendChart | Line chart of accuracy over time |
| ChartCard | Shared card wrapper with title, empty state and responsive container |

### H. Gamification (Phase 3)
| Component | Responsibility |
|---|---|
| XpBar | Level progress |
| LevelBadge | Level number with icon |
| StreakBadge | Current streak with forgiving label |
| AchievementCard | Locked and unlocked states, criteria text, unlock date |
| MissionItem | Daily mission with progress |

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
