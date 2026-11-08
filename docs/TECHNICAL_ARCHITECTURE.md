# ZUSTUDY Technical Architecture

## 1. Stack and dependency plan

### 1.1 Current state (audited in Prompt 01)

| Item | Current | Target | Action (Prompt 02 unless noted) |
|---|---|---|---|
| react, react-dom | 18.3.1 | 19.x | Upgrade |
| @types/react, @types/react-dom | 18.3 | 19.x | Upgrade |
| @vitejs/plugin-react | 5.x | 5.x | Keep (supports React 19) |
| vite | 7.x | 7.x | Keep. Requires Node 20.19+ or 22.12+ |
| tailwindcss | 3.4 | 4.x with `@tailwindcss/vite` | Upgrade (Prompt 02). Tokens live in CSS `@theme` in `src/styles/globals.css`; no `tailwind.config.js` or `postcss.config.js` |
| typescript | 5.5 | 5.x | Keep |
| eslint + typescript-eslint + react-hooks + react-refresh | present | present | Keep |
| lucide-react | 0.446 | latest compatible | Keep. Peer range already allows React 19 |
| @supabase/supabase-js | 2.57 | 2.x | Keep installed but unused until Phase 6 |
| react-router-dom | missing | 7.x | Add |
| zustand | missing | 5.x | Add |
| react-hook-form, zod, @hookform/resolvers | missing | latest stable | Add |
| recharts | missing | 2.x or 3.x (verify React 19 peer at install) | Add in Phase 3 |
| date-fns | missing | 4.x | Add |
| framer-motion | missing | 14.x (installed 14.9.0, React 19 compatible) | Added in Prompt 02; used for shell and dialogs only |
| vitest | missing | latest | Add dev-only in Prompt 02 for pure-logic tests |

No other libraries are added. In particular no i18n library, no component library and no calendar library: each is replaced by a small internal module (see section 10 and section 2.4).

### 1.2 React 19 migration checklist (for Prompt 02)

- Replace `@types/react` JSX global references with `React.JSX` where used.
- `useRef` requires an initial argument in types; pass `null` explicitly.
- Remove any `propTypes` or `defaultProps` on function components (none exist in the starter).
- `ReactDOM.render` is already replaced by `createRoot` in `main.tsx`; keep it.
- StrictMode double-invokes effects in development. Every effect that starts a timer, a subscription or a storage write must clean up and be idempotent.
- Verify `index.html` `<title>` and meta tags are replaced during Prompt 02 (currently the Vite default and a Bolt default image).
- Run `npm run typecheck`, `npm run lint`, `npm run build` after the upgrade. The Vite version and lucide-react version stay untouched unless a build error requires a change.

### 1.3 Version policy

- Pin with caret ranges; commit `package-lock.json`.
- No dependency is added unless a note in this document or in the roadmap names the reason.

## 2. Frontend layering

```
Pages (features/*/Page.tsx)              thin composition
   |  uses
Feature hooks (features/*/use*.ts)       read stores, call services, expose view models
   |  uses                 |  uses
Components (components/*) Stores (store/*)  Zustand, hold loaded entities + UI-independent runtime state
                              |  calls
                         Services (services/*)   pure logic (scheduler, timer, analytics, gamification)
                              |  persists through
                         Repositories (services/repositories/* contracts)
                              |  implemented by
                         Local (services/local/*)  or  Supabase (services/supabase/*, Phase 6)
```

Rules:
- Components never import from `services/local`, `services/supabase`, `localStorage` or `indexedDB`.
- Pure services never import React, stores or repositories. They receive plain data and return plain data.
- Stores call repositories, not each other. Cross-store updates are coordinated by a service (section 7).
- Repository implementations are selected in one place: `src/services/repositories/index.ts`, which exports a `repositories` object. Switching to Supabase changes only that file.

## 3. Repository contracts

### 3.1 Conventions

- All methods are async and return `Promise<T>`.
- Failures throw `RepositoryError` with a `code`: `'not_found' | 'validation' | 'conflict' | 'storage' | 'unauthorized' | 'unknown'`.
- Inputs are validated with Zod before writing. Outputs are trusted (they came from our own storage or Supabase with RLS).
- Every personal method takes `userId` explicitly. Local implementations filter by it; Supabase implementations rely on RLS and also filter by it.
- Writes are upserts by `id`. This makes retries and duplicate submissions harmless.
- Lists return arrays sorted by a documented key; no UI sorting is needed for correctness.

### 3.2 Interfaces (signatures)

```ts
interface UserProfileRepository {
  get(userId: string): Promise<UserProfile | null>;
  upsert(profile: UserProfile): Promise<UserProfile>;
}

interface PreferenceRepository {
  get(userId: string): Promise<UserPreference | null>;
  save(pref: UserPreference): Promise<UserPreference>;
}

interface SubjectRepository {
  list(userId: string, options?: { includeArchived?: boolean }): Promise<Subject[]>;
  get(userId: string, subjectId: string): Promise<Subject | null>;
  upsert(subject: Subject): Promise<Subject>;
  archive(userId: string, subjectId: string, at: string): Promise<void>;
  listTopics(userId: string, subjectId: string): Promise<Topic[]>;
  upsertTopic(topic: Topic): Promise<Topic>;
  deleteTopic(userId: string, topicId: string): Promise<void>;
}

interface ExamRepository {
  list(userId: string): Promise<Exam[]>;
  upsert(exam: Exam): Promise<Exam>;
  archive(userId: string, examId: string, at: string): Promise<void>;
}

interface TimetableRepository {
  getMasterBlocks(userId?: string): Promise<TimetableSessionBlock[]>;
  saveMasterBlocks(blocks: TimetableSessionBlock[], userId?: string): Promise<TimetableSessionBlock[]>;
  getOccurrencesForRange(startDateKey: string, endDateKey: string, userId?: string): Promise<ExpandedTimetableOccurrence[]>;
  getOccurrencesForSubject(subjectId: string, startDateKey: string, endDateKey: string, userId?: string): Promise<ExpandedTimetableOccurrence[]>;
  createSession(input: TimetableSessionUpsertInput, userId?: string): Promise<TimetableSessionBlock>;
  updateSessionOccurrence(target: ExpandedTimetableOccurrence, changes: Partial<TimetableSessionBlock>, scope: RecurrenceModificationScope, userId?: string): Promise<TimetableSessionBlock[]>;
  deleteSessionOccurrence(target: ExpandedTimetableOccurrence, scope: RecurrenceModificationScope, userId?: string): Promise<TimetableSessionBlock[]>;
  duplicateSessionOccurrence(target: ExpandedTimetableOccurrence, targetDate?: string, userId?: string): Promise<TimetableSessionBlock>;
  updateOccurrenceStatus(target: ExpandedTimetableOccurrence, status: TimetableSessionStatus, userId?: string): Promise<TimetableSessionBlock[]>;
  computePeriodSummary(occurrences: ExpandedTimetableOccurrence[], startDate: string, endDate: string): TimetablePeriodSummary;
}

interface StudySessionRepository {
  listSessions(userId: string, range: { from: string; to: string }): Promise<StudySession[]>;
  listBySubject(userId: string, subjectId: string): Promise<StudySession[]>;
  upsertSession(session: StudySession): Promise<StudySession>;    // idempotent by id
  appendEvent(event: SessionEvent): Promise<void>;
  listEvents(userId: string, sessionId: string): Promise<SessionEvent[]>;
  deleteSession(userId: string, sessionId: string): Promise<void>;
}

interface PracticeQuestionRepository {
  listBySubject(subjectId: string, filter: { topicId?: string; difficulty?: Difficulty; language?: Language }): Promise<PracticeQuestion[]>;
  getMany(ids: string[]): Promise<PracticeQuestion[]>;
  upsert(question: PracticeQuestion): Promise<PracticeQuestion>;  // user-authored only
}

interface QuestionAttemptRepository {
  saveQuizAttempt(quiz: QuizAttempt, answers: QuestionAttempt[]): Promise<void>; // atomic
  listQuizAttempts(userId: string, limit: number): Promise<QuizAttempt[]>;
  getQuizAttempt(userId: string, attemptId: string): Promise<{ quiz: QuizAttempt; answers: QuestionAttempt[] } | null>;
  listSaved(userId: string, reason?: SavedReason): Promise<SavedQuestion[]>;
  upsertSaved(item: SavedQuestion): Promise<void>;
  deleteSaved(userId: string, savedId: string): Promise<void>;
}

interface RevisionRepository {
  listDue(userId: string, onOrBefore: string): Promise<RevisionTask[]>;
  listAll(userId: string): Promise<RevisionTask[]>;
  upsert(task: RevisionTask): Promise<RevisionTask>;
}

interface AchievementRepository {
  listCatalog(): Promise<Achievement[]>;                 // static, bundled, no user scope
  listUnlocked(userId: string): Promise<UserAchievement[]>;
  unlock(record: UserAchievement): Promise<boolean>;     // returns false when already unlocked
}
```

Notes on the contracts:
- `saveQuizAttempt` is atomic: quiz summary, answers and generated mistake and revision records succeed or fail together.
- `unlock` is idempotent so repeated checks cannot double-award XP.
- `StudySessionRepository.upsertSession` is the only path that writes study time. Manual entries use the same method.
- Notification and Group repositories are added in Phase 4 and Phase 5 respectively; they are not part of the Phase 1 contracts.

### 3.3 Implementations

| Contract | Local (Phase 1 and 2) | Supabase (Phase 6) |
|---|---|---|
| UserProfile, Preference | localStorage (small JSON, schema-versioned) | `profiles`, `user_preferences` |
| Subject, Topic, Exam | IndexedDB stores | Tables with RLS on `user_id` |
| Timetable, Block, Exception | IndexedDB stores | Tables with RLS |
| StudySession, SessionEvent | IndexedDB stores | Tables with RLS; events append-only |
| PracticeQuestion | Versioned demo seed loaded into IndexedDB once | `practice_questions` (read-only for students) |
| QuestionAttempt, QuizAttempt, Saved | IndexedDB stores | Tables with RLS; attempts inserted via RPC for atomicity |
| Revision | IndexedDB store | Table with RLS |
| Achievement catalogue | Bundled TypeScript constant | Table, read-only |
| UserAchievement | IndexedDB store | Table with RLS, unlock via RPC |

Both implementations are tested against one shared contract test suite (section 11), so behaviour stays identical.

### 3.4 Local storage internals

- A single internal module `services/local/idbStore.ts` wraps the native IndexedDB API with a small typed interface: `get`, `put`, `delete`, `getAll`, `getAllByIndex`, `transaction`. No dependency is added.
- Database name: `zustudy`. One object store per entity. Indexes on `userId` and on the date/subject fields used by queries.
- Schema version lives in the database version number. Upgrades are written as ordered steps.
- `localStorage` keys are prefixed `zustudy.v1.` and hold only small values.
- Demo data uses a separate namespace: records have `source: 'demo'`, and the demo seed is re-imported only when the user explicitly resets demo data (Settings). It never overwrites user records because IDs are generated fresh and `source` is checked.

## 4. State stores

Stores are Zustand stores in `src/store/`. Each store holds loaded entity collections and loading/error status. Stores do not persist by themselves; persistence is in repositories.

| Store | Holds | Persistence | Phase |
|---|---|---|---|
| useAuthStore | Session `{ userId, mode: 'demo' \| 'supabase' }` or null; signIn, signOut | localStorage (demo session only) | 1 |
| useProfileStore | UserProfile, Exams | Repository | 1 |
| useSubjectStore | Subjects, topics (by subject), status | Repository | 1 |
| useTimetableStore | Active timetable, blocks and exceptions for the visible date range, status | Repository | 1 |
| useStudySessionStore | Sessions for the visible range, plus the live timer runtime (section 6) | Sessions via repository; live timer via timer persistence adapter | 1 |
| usePreferenceStore | UserPreference (language, practice language, motion, sidebar) | localStorage first for instant boot, mirrored to repository | 1 |
| usePracticeStore | Current quiz runtime (answers, current index, timer) | In-progress quiz persisted as QuizAttempt with status in_progress | 2 |
| useGamificationStore | Snapshot: XP, level, streak, unlocked ids | Derived; recomputed, not authoritative | 3 |

Not created as stores:
- Analytics: computed on demand by pure functions over sessions and attempts, memoised in the feature hook.
- Dashboard: derived view model in a hook.
- Revision due list: a query in the revision hook, not a store.
- Theme and layout: CSS variables and preference values only.

Store rules:
- No store holds a copy of a derived total (for example "today's minutes"). Totals are selectors.
- Selectors use a stable key so components re-render only when their slice changes.
- Stores expose `status: 'idle' | 'loading' | 'ready' | 'error'` and `error` so pages can render loading, empty and error states.
- Stores for user data are reset on sign-out and when the user changes.

## 5. Local persistence and demo data

- Demo mode is the only mode in Phases 1 and 2. A visible "Demo" badge appears in the profile menu and settings.
- On first launch, the app creates a demo student with sample subjects, a sample timetable for the current week, a few sample sessions and seed questions. Every seeded record has `source: 'demo'`.
- Analytics and dashboards show a "Sample data" label when a user's data is demo-only.
- Real user records are created only from user actions. Demo records can be removed in one step ("Clear sample data") without touching user records. The clear action filters by `source === 'demo'`.
- Future migration to Supabase: export user records (`source: 'user'`) as JSON, import them through the Supabase repositories, and leave demo data behind. Demo records are never uploaded.
- Storage quota errors surface as a `storage` RepositoryError with a plain message and a link to Settings for data export.

## 6. Study timer architecture

### 6.1 Principles

1. Time is derived from timestamps. A `setInterval` only refreshes the display; it is never the source of truth.
2. The timer's logic is a pure reducer, independent of React, the DOM and storage, so it runs the same on the dashboard, the focus page and the active-session bar.
3. The live state is persisted on every transition and a heartbeat every 5 seconds, so refresh and crash do not lose the session.

### 6.2 State model

```ts
type TimerStatus = 'idle' | 'running' | 'paused' | 'on_break' | 'interrupted' | 'recoverable';

interface ActiveSessionRecord {
  schemaVersion: 1;
  sessionId: string;
  userId: string;
  subjectId: string;
  topicId?: string;
  timetableBlockId?: string;
  mode: 'stopwatch' | 'countdown';
  countdownMs?: number;
  startedAt: string;             // wall-clock start
  status: 'running' | 'paused' | 'on_break';
  accumulatedActiveMs: number;   // finished active segments
  accumulatedPausedMs: number;
  accumulatedBreakMs: number;
  segmentStartedAt: string;      // start of the current segment
  lastHeartbeatAt: string;
  ownerTabId: string;
  sessionSource: StudySession['sessionSource'];
}
```

Segments are `active`, `paused` or `break`. Only the current segment depends on `now`:

```
elapsedActive(now) = accumulatedActiveMs + (status === 'running' ? now - segmentStartedAt : 0)
elapsedPaused(now) = accumulatedPausedMs + (status === 'paused'  ? now - segmentStartedAt : 0)
elapsedBreak(now)  = accumulatedBreakMs  + (status === 'on_break' ? now - segmentStartedAt : 0)
```

Transitions are pure functions `(record, action, now) => record`:
- `start(subject, mode)`: create record, status running.
- `pause(now)`: add running segment to accumulatedActiveMs, status paused, segmentStartedAt now.
- `resume(now)`: add paused segment to accumulatedPausedMs, status running.
- `startBreak(now)`: add running segment to active, status on_break.
- `endBreak(now)`: add break segment to accumulatedBreakMs, status running.
- `end(now, notes, topicCompleted)`: finalise into a StudySession with `activeMs = accumulatedActiveMs + current running segment`, and `pausedMs`, `breakMs`. Completed.
- `heartbeat(now)`: update `lastHeartbeatAt` only.

This matches the Project Knowledge fields (startedAt, pausedAt, accumulatedPausedMilliseconds, endedAt, completedDurationMilliseconds, sessionStatus) while keeping breaks separate from pauses.

### 6.3 Lifecycle and UI states

| State | Meaning | Visible UI |
|---|---|---|
| idle | No active record | Start study with subject picker |
| running | Active segment | Timer ticking, pause, break, end |
| paused | User paused | Frozen timer, resume, end |
| on_break | Break segment | Break timer, end break, end session |
| recoverable | Record found, owner tab gone | Recovery banner: Continue, End at last activity, Discard |
| interrupted | Recovery was ended by the student or a gap was decided | Session summary with "interrupted" note; recorded with status interrupted |
| completed | Session ended and saved | Summary dialog, then idle |

`completed` is transient: it exists only for the moment the summary dialog is shown and the write succeeds.

### 6.4 Operations

- **Starting**: refuse if any active record exists (any owner). Creation is guarded by `navigator.locks.request('zustudy-timer', ...)` when available; otherwise a check-then-write with a storage-event confirmation. Duplicate sessions are prevented by the single active-record key.
- **Pausing and resuming**: transitions update the record immediately and persist before the UI reflects the change.
- **Ending**: builds the StudySession, calls `StudySessionRepository.upsertSession`, and only after success clears the active record. If the write fails, the record stays and the user sees a retry message. No time is lost and no duplicate is created because the write is idempotent by `sessionId`.
- **Browser refresh**: on load, the record is read. If a record exists and its owner tab is not alive (no heartbeat for more than 15 seconds), state becomes `recoverable`. The timer is never auto-resumed silently.
- **Recovery options**:
  - Continue: the gap between `lastHeartbeatAt` and now is recorded as paused time, not study time. Timer resumes.
  - End at last activity: session ends at `lastHeartbeatAt`. Time after that is not counted.
  - Discard: removes the record and writes nothing (with confirmation).
- **Browser tab suspension and device sleep**: on `visibilitychange` and `focus`, the timer recomputes from timestamps. If the wall-clock gap since the last heartbeat is longer than 2 minutes while status is running, the summary offers "Count the time away as paused" (default) or "Keep it as study". The default never inflates study time.
- **Accidental navigation**: the active-session bar stays in the shell. Leaving the focus page never stops the timer. A `beforeunload` prompt appears only when the timer is running or paused.
- **Multiple tabs**:
  - Each tab has a `tabId`. The tab that started the session is the owner and writes heartbeats.
  - Other tabs read the record, display "Running in another tab", and offer "Take over here". Taking over moves ownership; the previous tab switches to read-only and shows a notice.
  - A BroadcastChannel named `zustudy-timer` announces ownership changes; the `storage` event is the fallback.
  - Only the owner can end, pause or break. Non-owners can view.
- **Offline**: the timer and its persistence are fully local, so connectivity does not affect it. Sync to Supabase (Phase 6) uses an outbox of pending sessions keyed by `sessionId`.
- **Duplicate prevention**: one active record per browser profile, and `upsertSession` is idempotent by `sessionId`. Retrying a save never creates a second session.
- **Timezone and midnight**: the session's `localDate` is set at start. Sessions crossing midnight are split at save into one session per local date, each with correct durations.

### 6.5 Architecture of the timer (`src/services/focus/` & `src/store/useFocusStore.ts` — Prompt 12)

```
src/services/focus/timerEngine.ts                     pure timestamp-based snapshot calculator, state machine transitions, Pomodoro cycle progression, clock anomaly detection, and recovery reconstruction
src/services/focus/tabCoordinator.ts                  multi-tab coordination via BroadcastChannel('zustudy.v1.focus.channel') and storage events
src/services/repositories/local/localFocusSessionRepository.ts  persists ActiveFocusTimerRecord, FocusTimerPreferences, and idempotent RecordedStudySession records
src/store/useFocusStore.ts                            Zustand store managing activeTimer, recovery banner, completion summary, preferences, and session history
```

### 6.6 Timer-to-app synchronisation

On a successful session save, edit, or deletion, `useFocusStore` writes through `focusSessionRepository` (which shares `recordedSessionsStore` and `timetableBlocksStore` with `dashboardRepository`, `subjectRepository`, and `timetableRepository`), broadcasts across tabs via `focusTabCoordinator`, and refreshes `useDashboardStore`, `useSubjectStore`, `useTimetableStore`, and `usePlannerStore` so all views stay immediately synchronized.

## 7. Cross-store synchronisation

Updates that touch more than one store go through a coordinator service (`services/coordinator/`), not through component code.

Example: session ends.
1. Timer machine produces a finished StudySession.
2. Coordinator calls `StudySessionRepository.upsertSession`.
3. If the block is linked, the coordinator recalculates the block status (done, partial) and calls `TimetableRepository.upsertBlock`.
4. If the topic was marked complete, it calls `SubjectRepository.upsertTopic`.
5. The coordinator updates `useStudySessionStore` (session list) and `useTimetableStore` (block) with the returned records.
6. Derived views (dashboard totals, subject progress, analytics, XP) recompute from the stores through selectors. Nothing stores a second copy of totals.
7. Gamification (Phase 3) evaluates achievement criteria after step 5 and calls `AchievementRepository.unlock`, which is idempotent.

Other coordinated flows:
- Practice submit: save QuizAttempt and answers atomically, create mistake SavedQuestions and RevisionTasks, update gamification.
- Subject archive: archive subject, hide its blocks from future scheduling, keep historical sessions.
- Build plan: scheduler output saved through `upsertBlocks` in one call.

Consistency rule: a coordinator function either completes all steps or reports which step failed, and the UI shows a retry for the failed step only. Each step is idempotent so the retry is safe.

### 7.1 Gamification & Personalization Engine Pipeline (`src/services/gamification/` & `src/store/useGamificationStore.ts` — Prompt 18)

```
src/services/gamification/xpEngine.ts                   pure deterministic XP calculation from Focus Sessions, Manual Study Logs (capped at 180m/log & 120 XP/day), Practice Quizzes (with diminishing returns & accuracy bonuses), Revision Reviews (capped at 150 XP/day), Mastered Questions, Missions, Goals, Topics, and Streaks
src/services/gamification/levelEngine.ts                Level 1–100 progression curve (getCumulativeXpForLevel) and 11 Rank Tiers (Beginner through ZUSTUDY Grandmaster)
src/services/gamification/achievementEngine.ts          45 deterministic achievements across 10 categories evaluated from real repository records
src/services/gamification/rewardEngine.ts               22 cosmetic rewards, 8 virtual study environments, layered SVG avatar item unlock rules, and equipment sanitization
src/services/gamification/gamificationEventProcessor.ts idempotent 2-pass synchronization pipeline (synchronizeAndProcessGamificationState) writing XpTransactionRecord ledger, UnlockedAchievementRecord[], UnlockedRewardRecord[], and StudentPersonalizationProfile via GamificationRepository
```

## 8. Smart timetable engine (deterministic, rule-based)

The engine is a pure function in `services/scheduler/`:

```ts
buildPlan(input: SchedulerInput): SchedulerResult
```

### 8.1 Inputs

- `dateRange`: the days to plan (default: next 7 days).
- `workingWindow` and `breakRules` from Timetable.
- `dailyStudyMinutesGoal` from UserProfile.
- Subjects (active, study categories), each with `dailyTargetMinutes`, `weeklyTargetMinutes`, `displayOrder`.
- Exams with `targetDate` and `priority`, and their subject lists.
- Existing blocks in the range (their time is fixed and never moved by a new plan unless the student asks).
- TimetableExceptions (unavailable, reduced hours, exam day).
- Recent StudySession totals per subject (timer and manual) for the last 7 days.
- Weakness scores per subject (Phase 2+; 0 until practice data exists).
- Due RevisionTasks (Phase 2+).

### 8.2 Algorithm

1. **Available time per day**: `workingWindow` minus fixed blocks, minus exceptions. Result is a list of free intervals. Reduced-hours days cap at `maxStudyMinutes`.
2. **Daily capacity**: `min(dailyStudyMinutesGoal, sum of free time, 480)`. Breaks are counted inside the capacity, not added on top.
3. **Revision reservation (Phase 2+)**: reserve up to 30 minutes per day for due revision tasks, placed first in the day.
4. **Subject demand**: for each subject, `weeklyRemaining = weeklyTarget - (timed + manual minutes this week) - (planned minutes this week)`. Negative values are clamped to 0.
5. **Priority weight**: `priorityWeight = 1 + examUrgency + examPriorityBoost`, where `examUrgency = max(0, (90 - daysToExam) / 90)` and `examPriorityBoost` is 0.5 for priority 1, 0.25 for priority 2, 0 for priority 3 (highest across the subject's exams).
6. **Weakness weight (Phase 2+)**: `1 + weakness`, weakness in [0, 1] from accuracy below 70%.
7. **Selection score**: `score = weeklyRemaining x priorityWeight x weaknessWeight`. Subjects with score 0 are not scheduled.
8. **Rotation**: a subject already used in the previous block gets its score halved. This spreads subjects across the day and prevents long single-subject runs.
9. **Block sizing**: each block is `min(50, remaining daily minutes for the subject, free interval length)`, minimum 20 minutes. Blocks shorter than 20 minutes are not created.
10. **Breaks**: after `studyMinutesBeforeBreak` (default 50) of study in a continuous run, a break block of `breakMinutes` (default 10) is inserted when the free interval allows.
11. **Tie-break**: equal scores are resolved by `displayOrder`, then by subject id. The same inputs always give the same plan.
12. **Output**: `SchedulerResult` contains proposed TimetableBlocks (status `planned`), a per-subject summary, and warnings (for example "Daily capacity reached on Tuesday", "Subject X has no weekly target").

### 8.3 Preview and acceptance

- The engine never writes. The UI shows the proposal in a preview list with per-subject totals.
- The student accepts, edits or discards. Acceptance writes all blocks through `upsertBlocks`.
- Accepting replaces only planned blocks in the chosen range that the student did not edit. Done, partial, in-progress and manually edited blocks are never replaced.

### 8.4 Smart rescheduling for missed sessions

Trigger: a study block's end time passes with no linked session and the student has not marked it done (checked on dashboard load and when the timetable opens).

1. The block is set to `missed`.
2. `rescheduleMissed(today)` collects missed blocks from the last 3 days that have not been rescheduled.
3. Each missed block is placed in the next free slot on the following 7 days, subject to limits:
   - At most 2 moved blocks per day.
   - At most 60 extra planned minutes per day beyond the daily goal.
   - Never on an exception day that is `unavailable`.
   - Never overlapping existing blocks.
4. Moved blocks are created as new blocks with `rescheduledFromBlockId` set. The original stays as `rescheduled` for history.
5. Blocks older than 7 days are not moved automatically. The dashboard offers "Drop or keep?" so the student decides.
6. If no slot fits within limits, the block is marked `needs decision` in the rescheduling panel with a plain explanation.

The limits prevent unrealistic workloads, which is the main reason students abandon plans.

### 8.5 Implemented Deterministic Planner Modules (`src/services/planner/` — Prompt 11)

- `availabilityCalculator.ts`: Calculates daily and date-range conflict-free study windows from `wakeUpTime`, `sleepTime` (including overnight schedules), `availableDays`, `preferredPeriods`, `fixedCommitments`, and protected existing sessions (`manual`, `completed`, `isLocked`, `isRecurring`).
- `subjectPriorityScorer.ts`: Computes explainable priority scores using `DEFAULT_PRIORITY_WEIGHTS` (primary vs. secondary exam membership, subject priority, incomplete topics, `needs_revision` topics, difficulty, target deficit, exam proximity, and recent distribution).
- `topicAllocator.ts`: Allocates incomplete and `needs_revision` topics in priority/syllabus order (never selecting `completed` topics or inventing fake topics) and computes `SubjectWorkspacePlannerInsight`.
- `scheduleGenerator.ts`: Generates `ProposedSchedulePlan` previews across `today`, `tomorrow`, `next_7_days`, or `custom` ranges with break placement, consecutive study caps, and per-session explanations.
- `scheduleOptimizer.ts`: Generates `ScheduleOptimizationPreview` before/after comparisons while enforcing strict safeguards on manual, completed, recurring, and locked sessions.
- `missedSessionRecovery.ts`: Detects past uncompleted planned sessions (`computeMissedSessionRecoveryOverview`) and generates single or bulk conflict-free recovery proposals (`generateMissedSessionRecoveryProposal`, `generateBulkMissedSessionRecoveryProposals`) while preserving historical blocks and linking via `recoveredFromSessionId` / `recoveryResolvedBySessionId`.
- `localPlannerRepository.ts` & `usePlannerStore.ts`: Persists `PlannerPreferencesRecord` and coordinates atomic preview application with `timetableRepository` and `dashboardRepository`.

### 8.6 Progress Analytics & Productivity Engine (`src/services/analytics/` & `src/store/useProgressStore.ts` — Prompt 13)

- `dateRangeUtils.ts`: Resolves reporting period presets (`today`, `yesterday`, `last_7_days`, `last_30_days`, `this_week` [Mon–Sun], `last_week`, `this_month`, `last_month`, `custom`), validates `YYYY-MM-DD` dates (including leap years and month/year boundaries), computes `elapsedCalendarDays`, and computes safe period-over-period comparisons (`computePeriodComparison`) without 0-base percentage distortion.
- `studyTimeAggregator.ts`: Deduplicates `RecordedStudySession[]`, filters out non-user/corrupted/future records, excludes `pausedMs` and `breakMs` from focused study time, splits midnight-spanning timer sessions proportionally across local calendar days (`splitSessionAcrossLocalMidnight`), and computes weekday (`1..7`), time-of-day (`early_morning`, `morning`, `afternoon`, `evening`, `night`), heatmap intensity (`0..4`), and real study streak metrics.
- `plannedActualCalculator.ts`: Expands recurring and single timetable blocks (`expandBlocksForDateRange`), links study slices by `timetableBlockId` or same-day subject attribution without double-counting, and computes planned vs. actual metrics while never counting unlogged `'completed'` timetable blocks as actual study time.
- `subjectAnalytics.ts`: Computes subject-wise time, adherence, consistency, recent trends, and syllabus topic completion while preserving historical study time for archived/deleted subjects (`isArchivedOrDeleted: true`).
- `productivityInsights.ts`: Rule-based deterministic insight generator producing calm, actionable observations with deep links to `/app/focus`, `/app/planner`, `/app/timetable`, and `/app/subjects/:subjectId`.
- `analyticsEngine.ts` & `useProgressStore.ts`: Orchestrates `computeProgressAnalyticsSnapshot`, `computeDailyReportData`, `computeWeeklyReportData`, and `computeMonthlyReportData`, automatically refreshed when sessions are saved, edited, or deleted in `useFocusStore`.

### 8.7 Authoritative Streak, Consistency, Goal & Mission Engines (`src/services/consistency/` & `src/store/useConsistencyStore.ts` — Prompt 14)

- `streakEngine.ts`: Single authoritative streak and consistency calculator (`computeAuthoritativeStreakAndConsistency`) shared across Dashboard, Progress Analytics, Goals Centre, Missions, and Consistency Calendar. Supports `unconfigured`, `custom_minutes`, and `daily_goal` threshold modes, bridges streaks across configured Rest Days without penalty, excludes rest days from eligible-day denominators, and evaluates `[3, 7, 14, 30, 60, 100]` day milestones.
- `comebackEngine.ts`: Manages optional 3-eligible-day Comeback Mode (`buildActivatedComebackState`, `evaluateComebackModeProgress`), temporarily reducing daily study targets (e.g. 50% of normal goal) without mutating historical study sessions or overwriting normal goals.
- `consistencyCalculator.ts`: Builds monthly `ConsistencyCalendarDay[]` grids (`buildConsistencyCalendarMonth`), classifying dates prior to `earliestTrackedDateKey` as `'unavailable'` so pre-history dates are never shown as missed days.
- `goalProgressEngine.ts`: Seeds initial onboarding goals, evaluates all 5 goal types (`evaluateAllGoals`), and generates data-driven recommendations (`computeGoalRecommendations`) when at least 2 active study days exist in the last 7 days.
- `missionEngine.ts`: Deterministically generates `2–4` Daily Missions (`generateDailyMissionsForDate`) and `3–4` Weekly Challenges (`generateWeeklyMissionsForWeek`) and recomputes live progress (`recomputeMissionsProgress`) strictly from real recorded study slices and topic completion records.
- `localGoalRepository.ts`, `localMissionRepository.ts`, `localConsistencyRepository.ts`, & `useConsistencyStore.ts`: Persist goals, missions, consistency preferences, comeback state, and deduplicated motivational notifications.

### 8.8 Question Bank, Import Pipeline & Student-Safe Practice Retrieval Engine (`src/services/questionBank/` & `src/store/useQuestionBankStore.ts` — Prompt 15)

- `questionNormalizer.ts`: Normalizes whitespace, deduplicates tags, generates stable option IDs (`opt_a`, `opt_b`, ...), preserves correct option bindings across option reordering, and computes deterministic question fingerprints (`computeQuestionFingerprint`).
- `questionValidation.ts`: Enforces draft vs. strict publication validation across all 6 question types (`single_choice`, `multiple_select`, `true_false`, `numerical`, `fill_blank`, `short_answer`), verifying taxonomy existence, archived-taxonomy restrictions, option uniqueness, and explanation requirements before a question can enter `approved` or `published`.
- `duplicateDetector.ts`: Detects exact normalized fingerprint matches, exact stem matches within the same subject, and high token-Jaccard similarity (`>= 0.78`) across existing repository questions and within the same import file.
- `importParser.ts` & `importProcessor.ts`: RFC-4180 compliant CSV parser (handling quoted fields, commas, escaped quotes, and multiline strings) and JSON parser (supporting single object, array, and v1 export envelope `zustudy.question-bank.export.v1`). Builds a non-destructive `ImportPreviewResult` with before/after field diffs (`computeFieldDiffs`) and executes atomic batch imports via `questionRepository.replaceAllQuestions` with automatic rollback on failure.
- `exportService.ts`: Exports selected or filtered questions into round-trip compatible CSV or `zustudy.question-bank.export.v1` JSON with taxonomy lookup tables.
- `questionSearch.ts`: Provides admin search/filtering/sorting/pagination (`searchAndFilterQuestions`), real repository analytics (`computeQuestionBankAnalytics`), and the student-safe Practice Arena query (`getPublishedQuestionsForPractice`) which strictly filters to valid `published` questions in active, non-archived taxonomy and optionally resolves student subject keys via `mappedStudentSubjectKeys`.

### 8.9 Practice Arena, Question Selector & Interactive Quiz Engine (`src/services/practice/` & `src/store/usePracticeStore.ts` — Prompt 16)

- `questionSelector.ts`: Consumes `getPublishedQuestionsForPractice` to retrieve only valid `published` questions in active, non-archived taxonomy; deduplicates source questions; performs balanced mixed-difficulty and mixed-subject selection; supports excluding previously attempted questions with graceful fallback warnings; deterministically shuffles questions and options while preserving stable option IDs (`a`..`f`); builds immutable `QuizQuestionSnapshot[]`; and computes `WeakAreaTopicRecommendation[]` when sufficient attempt history exists.
- `answerEvaluator.ts` & `scoringEngine.ts`: Evaluates all 6 question types (`single_choice`, `multiple_select` exact match, `true_false`, `numerical` with tolerance and non-finite input guards, `fill_blank` with case-sensitive/insensitive alternatives, and `short_answer` flagged as `pending_manual_review`), applies configurable positive/negative marking, computes separate Accuracy % and Score %, and marks summaries containing `short_answer` responses as `isProvisional: true`.
- `quizTimerEngine.ts`: Timestamp-based countdown and elapsed time engine (`computeQuizTimerState`) that stays accurate across background tabs, sleep, and page reloads, enforces pause policies (`allowed` vs `disabled` for exam simulations), clamps backward system clock anomalies, and coordinates multi-tab session ownership via `quizTabCoordinator` (`BroadcastChannel('zustudy.v1.practice.channel')` + `storage` events).
- `quizAttemptEngine.ts`, `quizResultBuilder.ts`, `localQuizAttemptRepository.ts`, & `usePracticeStore.ts`: Manage attempt creation, per-question response persistence, immediate feedback locking, hint reveal, mark-for-review, idempotent submission (`manual_submit` / `timer_expired`), `createRetryIncorrectQuizAttempt`, detailed result breakdowns, and strictly separated practice analytics.

### 8.10 Mistake Notebook, Saved Questions & Spaced-Repetition Engine (`src/services/revision/` & `src/store/useRevisionStore.ts` — Prompt 17)

- `spacedRepetitionEngine.ts`: Deterministic 5-stage spaced-repetition state machine (`DEFAULT_REVISION_INTERVAL_DAYS = [1, 3, 7, 14, 30]`).
  - `computeInitialRevisionSchedule`: Schedules newly captured mistakes or explicitly enrolled saved questions at Stage 1 (`+1` day from local capture date).
  - `evaluateSpacedRepetitionReview`: Advances `recalled_cleanly` to the next stage (or `mastered` after Stage 5), repeats the current stage interval on `recalled_with_effort`, and resets to Stage 1 (`+1` day) on `forgot_again`, appending an immutable `RevisionReviewHistoryEvent`.
  - `resetScheduleOnRepeatedMistake`, `reopenMasteredSchedule`, `snoozeRevisionSchedule`, & `markScheduleMasteredManually`: Handle repeated incorrect quiz attempts, manual reopening, 1/2/3/7-day snoozing, and manual mastery.
- `mistakeCaptureEngine.ts`:
  - `captureMistakesFromFinalizedAttempt`: Inspects finalized `QuizAttemptRecord` items, capturing only genuinely incorrect responses (`isCorrect === false && evaluationStatus !== 'pending_manual_review' && evaluationStatus !== 'unanswered'`). Deduplicates by `questionId`: if an entry already exists, increments `occurrenceCount` only when `attempt.id` is not already in `sourceAttemptIds`, updates `latestSubmittedResponse`, and resets the linked `RevisionScheduleEntry` to Stage 1 without mutating any historical `QuizAttemptRecord`.
  - `manuallyAddQuestionToMistakeNotebook` & `toggleSavedQuestionBookmark`: Allow manual mistake capture (including `short_answer` or `unanswered` questions) and independent bookmarking in `SavedQuestionEntry` without auto-enrolling bookmarks into spaced repetition unless requested.
- `revisionQueueAndCalendarEngine.ts`: Enriches notebook items with live schedule status (`enrichNotebookItems`), builds prioritized due queues (`buildDueRevisionQueue`), filters/sorts notebook items across 11 criteria (`filterAndSortNotebookItems`), and constructs Monthly (`buildRevisionCalendarMonth`) and Weekly (`buildRevisionCalendarWeek`) revision calendar grids.
- `revisionInsightsEngine.ts`: Computes weak subjects (`RevisionWeakSubjectItem[]`), weak topics (`RevisionWeakTopicItem[]`), mistake reason distributions, separated revision analytics (`computeRevisionAnalyticsSummary`), and explicit Study Planner suggestions (`computePlannerRevisionSuggestions`, `buildTimetableBlocksForRevisionSelection`).

## 9. Supabase migration strategy (Phase 6)

1. Create tables mirroring the data model (section DATA_MODEL). Every personal table has `user_id uuid references auth.users` and RLS enabled with four per-verb policies scoped to `auth.uid()`.
2. Implement `services/supabase/*Repository.ts` against the same interfaces.
3. Add the Supabase auth adapter behind `useAuthStore`; keep the demo session as a non-production mode.
4. Add an outbox in IndexedDB for sessions, attempts and blocks written offline; flush on reconnect with idempotent upserts.
5. Move atomic flows (quiz save, achievement unlock) to database functions with ownership checks.
6. Provide a one-time, user-initiated import of local `source: 'user'` records. Demo records are never uploaded.
7. Verify with the Supabase advisors before release, and ensure no secret is in frontend code (only the anon key).

No component changes are required for steps 2 to 4 if section 2 rules were followed.

## 10. Localization architecture

### 10.1 Mechanism

- Custom typed translator in `src/i18n/index.ts`. No external i18n library, to keep dependencies minimal.
- Source of truth: `src/i18n/locales/en/*.ts`, split by area (common, nav, dashboard, timetable, subjects, focus, practice, analytics, achievements, onboarding, settings, errors, help).
- `src/i18n/locales/hi/*.ts` mirrors the same keys. Its type is `Record<TranslationKey, string>`, so a missing Hindi key is a TypeScript error.
- `TranslationKey` is derived from the English files, so `t('dashbord')` fails to compile.
- Parameters use `{name}` placeholders with a typed params object for the interpolation function.
- Plurals use explicit keys (`_one`, `_other`) selected by the translator; no plural library.
- Dates and numbers use date-fns with the `hi` locale where available, and Intl for numbers. Digits remain Western by default.

### 10.2 Language preferences

- Interface language: `UserPreference.interfaceLanguage`. Stored in localStorage at boot so the first paint is in the right language, then mirrored to the repository. Changing it does not touch any user data.
- Practice language: `UserPreference.practiceLanguage`, independent of interface language. Questions carry their own `language` field. If a question is not available in the chosen language, the UI says so and offers the other language. No machine translation of educational content.
- Hinglish: treated as a content style. Hindi UI strings are written in Devanagari with common English study terms kept in English where that is how students read them (for example "Quiz", "Timetable").

### 10.3 Fonts for Hindi

Manrope and Inter do not cover Devanagari. The stylesheet declares a fallback chain: `Manrope, Inter, "Noto Sans Devanagari", system-ui, sans-serif`. Noto Sans Devanagari loads only when the interface language is Hindi (`font-display: swap`) to protect low-end devices.

### 10.4 Areas that require keys

Navigation, every button, form labels and validation messages, empty states, errors, toasts, notifications, tooltips, onboarding, timer labels, practice interface, achievements and help content.

## 11. Error, loading and reliability strategy

- **Repository errors**: mapped to a message key per `code` in one place (`lib/errors.ts`). Components never show raw error text.
- **Route errors**: each route is wrapped by an error boundary with a retry button and a link to the dashboard.
- **Loading**: stores set `status: 'loading'` and pages render skeletons matching the final layout.
- **Storage failure**: shown as a persistent banner with the export option. The timer keeps working from localStorage.
- **Validation**: Zod schemas used by React Hook Form via `@hookform/resolvers`; the same schema validates before repository writes.

## 12. Testing strategy

- **Unit tests (Vitest, pure functions)**: timer machine (all transitions, sleep gap, recovery options, midnight split), scheduler (capacity, rotation, breaks, missed-rescheduling limits, determinism), analytics aggregation, gamification rules, time-string validation.
- **Repository contract tests**: one shared suite run against the local implementation now and the Supabase implementation later.
- **Type and build checks**: `npm run typecheck`, `npm run lint`, `npm run build` must pass before each prompt is complete.
- **Manual verification checklist**: per route, at 375px, 768px and 1280px widths; keyboard-only pass; reduced-motion pass; Hindi pass.
- **Not in MVP**: end-to-end browser automation. Added when there is a stable flow to protect.

Vitest is the only new test dependency and is added in Prompt 02 so the timer and scheduler are verified before the UI depends on them.
