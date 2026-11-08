# ZUSTUDY Data Model

All entities are TypeScript interfaces in `src/types/`. Ownership is recorded with `userId` on every personal record so the same contracts work for local demo data and for Supabase Row Level Security later.

Conventions:
- IDs: string UUIDs (generated with `crypto.randomUUID()`). Never sequential integers.
- Timestamps: ISO 8601 UTC strings (`createdAt`, `updatedAt`, `startedAt`). Calendar days are local dates (`YYYY-MM-DD`) in the student's timezone, because "today" is a user-facing concept.
- Durations: integer milliseconds for measured time (`*Ms`), integer minutes for planned time (`*Minutes`).
- Every table includes `createdAt`, `updatedAt`, `userId`, and `source` where data origin matters (`'demo' | 'user'`).
- Soft delete via `archivedAt` for subjects and exams (history must keep its meaning). Hard delete only for drafts, timetable blocks and user-requested account data removal.
- Enums are string-literal union types, not TypeScript `enum`.

## 1. Entity catalogue

### 1.1 UserProfile
Purpose: the student's identity and study identity.
| Field | Type | Req | Notes |
|---|---|---|---|
| id | string | yes | Equals the auth user id once Supabase is used |
| userId | string | yes | Same as id (kept for uniform ownership checks) |
| displayName | string | yes | 1-40 chars |
| email | string | no | Demo: empty; Phase 6: from auth |
| avatarKey | string | no | Key from a fixed avatar catalogue (no uploads in MVP) |
| interfaceLanguage | 'en' \| 'hi' | yes | Default 'en' |
| timezone | string | yes | IANA name, default from browser |
| educationStage | 'school' \| 'college' \| 'graduate' \| 'working' \| 'other' | no | Onboarding |
| collegeCourse | string | no | Free text |
| onboardingStatus | 'not_started' \| 'in_progress' \| 'completed' | yes | Drives routing |
| onboardedAt | string | no | |
| dailyStudyMinutesGoal | number | yes | Default 240 |

Relationships: owns Exam, StudentGoal, Subject, Timetable, StudySession, QuestionAttempt, RevisionTask, UserAchievement, UserPreference, Notification.

### 1.2 Exam
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | |
| name | string | yes | e.g. "SSC CGL 2027" |
| category | 'ssc' \| 'banking' \| 'railways' \| 'state_psc' \| 'police' \| 'defence' \| 'college_semester' \| 'other' | yes | |
| targetDate | string (YYYY-MM-DD) | no | Drives urgency |
| priority | 1 \| 2 \| 3 | yes | 1 = highest |
| archivedAt | string | no | |

Relationships: many-to-many with Subject through `examSubjects: string[]` on Exam (kept simple; no join table in MVP).

### 1.3 StudentGoal
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | |
| kind | 'daily_minutes' \| 'weekly_minutes' \| 'subject_minutes' \| 'questions_per_day' | yes | |
| subjectId | string | no | Required when kind is subject-specific |
| targetValue | number | yes | Minutes or question count |

### 1.4 Subject
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | |
| name | string | yes | 1-60 chars |
| category | 'competitive' \| 'college' \| 'personal' | yes | |
| iconKey | string | yes | Key from the subject icon catalogue |
| colorKey | string | yes | Key from the subject colour palette (sky, mint, amber, pink, violet, rose) |
| dailyTargetMinutes | number | yes | Default 60 |
| weeklyTargetMinutes | number | no | Default dailyTarget x 6 |
| displayOrder | number | yes | |
| isActive | boolean | yes | Inactive hides from scheduler and pickers |
| archivedAt | string | no | |

### 1.5 Topic
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId, subjectId | string | yes | |
| name | string | yes | |
| difficulty | 'easy' \| 'medium' \| 'hard' | yes | |
| completionStatus | 'not_started' \| 'in_progress' \| 'completed' | yes | Set manually or from session completion |
| lastRevisedAt | string | no | |
| revisionStatus | 'none' \| 'due' \| 'done' | yes | Derived by revision service |

### 1.6 Timetable
A container for a student's plan. MVP uses one active timetable per user; the id leaves room for weekly templates later.
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | |
| name | string | yes | Default "My Plan" |
| isActive | boolean | yes | |
| workingWindow | { startTime: 'HH:mm'; endTime: 'HH:mm' } | yes | Preferred study hours |
| breakRules | { studyMinutesBeforeBreak: number; breakMinutes: number } | yes | Default 50 / 10 |

### 1.7 TimetableSessionBlock & Recurrence Engine (`src/types/timetable.ts`)
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | Master block ID |
| date | string (`YYYY-MM-DD`) | yes | Local calendar date (anchor start date for recurring series) |
| title | string | no | Session title; defaults to `subjectName` if omitted |
| subjectId, subjectName, iconKey, colorKey | string | yes | Linked ZUSTUDY subject metadata |
| topicId, topicTitle | string | no | Optional syllabus topic linked from `TopicRecord` |
| startTime, endTime | `'HH:mm'` (24h) | yes | Local wall-clock times; `endTime > startTime` |
| plannedMinutes | number | yes | Derived duration in integer minutes |
| breakMinutes | number | no | Optional break duration after session |
| priority | `'low'` \| `'medium'` \| `'high'` | no | Session priority |
| sessionType | `'study'` \| `'revision'` \| `'practice'` \| `'mock_test'` \| `'college_work'` \| `'other'` | no | Session activity type |
| status | `'planned'` \| `'in_progress'` \| `'completed'` \| `'missed'` \| `'skipped'` | yes | Never auto-completed solely because scheduled end time passed |
| recurrence | `RecurrenceRule` | no | `{ frequency: 'none' \| 'daily' \| 'weekdays' \| 'weekly' \| 'custom_weekdays' \| 'monthly', interval, daysOfWeek?, endType?, untilDate?, maxOccurrences? }` |
| excludedDates | `string[]` (`YYYY-MM-DD`) | no | Single-occurrence deletions/exclusions from a recurring series |
| overrides | `Record<string, TimetableOccurrenceOverride>` | no | Single-occurrence edits (time, date move, title, status) keyed by `originalDate` |
| source | `'demo'` \| `'user'` | yes | |
| createdAt, updatedAt | string (ISO) | yes | |

Recurrence & Conflict Rules:
- Recurring sessions are stored as a single master `TimetableSessionBlock` and expanded deterministically for any visible range via `expandBlocksForDateRange` (`${masterId}__occ__${originalDate}`).
- Monthly recurrences anchored on month-end dates (e.g. 31st or Feb 29) clamp to the last valid day of shorter months (`Math.min(anchorDay, getDaysInMonth(targetMonth))`).
- Editing or deleting a recurring occurrence supports three scopes: `'single'` (this occurrence only via `overrides` or `excludedDates`), `'future'` (truncates original series before occurrence date and splits a new series forward), and `'all'` (updates/deletes the master series).

### 1.9 StudySession
The authoritative record of study time.
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | |
| subjectId | string | yes | |
| topicId | string | no | |
| timetableBlockId | string | no | |
| recordingMethod | 'timer' \| 'manual' | yes | Never blended silently |
| status | 'running' \| 'paused' \| 'on_break' \| 'completed' \| 'interrupted' \| 'discarded' | yes | |
| startedAt | string (ISO) | yes | Wall-clock start |
| endedAt | string (ISO) | no | Set on end |
| localDate | string (YYYY-MM-DD) | yes | Date the session counts toward |
| activeMs | number | yes | Measured study time, excludes pauses and breaks |
| pausedMs | number | yes | Accumulated paused time |
| breakMs | number | yes | Accumulated break time |
| plannedMs | number | no | Copied from block when linked |
| notes | string | no | |
| topicCompleted | boolean | no | Set on end |
| sessionSource | 'focus_page' \| 'dashboard' \| 'subject_workspace' \| 'timetable_block' \| 'manual_entry' | yes | |
| recoveredAt | string | no | Set if recovered after refresh or crash |
| sessionVersion | number | yes | Schema version for migrations |

Manual sessions (`recordingMethod: 'manual'`) have `startedAt` and `endedAt` entered by the student, `activeMs` computed from them, and `status: 'completed'`. They show a "manual" badge everywhere.

### 1.10 SessionEvent
Purpose: an append-only log that makes timer recovery and audit possible.
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId, sessionId | string | yes | |
| type | 'started' \| 'paused' \| 'resumed' \| 'break_started' \| 'break_ended' \| 'ended' \| 'heartbeat' \| 'recovered' \| 'discarded' | yes | |
| at | string (ISO) | yes | |
| tabId | string | no | Which browser tab recorded the event |

Heartbeat events are stored only as the last one in local storage, not in IndexedDB (see TECHNICAL_ARCHITECTURE section 6).

### 1.11 PracticeQuestion
| Field | Type | Req | Notes |
|---|---|---|---|
| id | string | yes | |
| userId | string | no | Null for global bank; set for user-authored questions |
| subjectId, topicId | string | yes | |
| source | 'demo' \| 'curated' \| 'user' | yes | Demo questions are labelled everywhere |
| language | 'en' \| 'hi' | yes | Language of the question text |
| difficulty | 'easy' \| 'medium' \| 'hard' | yes | |
| questionText | string | yes | |
| options | [string, string, string, string] | yes | Four options (MVP) |
| correctIndex | 0 \| 1 \| 2 \| 3 | yes | |
| explanation | string | no | |
| attribution | string | no | Required for curated content from a named source |
| isActive | boolean | yes | |

Correct answers never appear in the client before submission in Phase 6. In the local phase the client holds them; this is documented and acceptable for demo data only.

### 1.12 QuestionAttempt
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | |
| quizAttemptId | string | yes | Groups attempts into a quiz |
| questionId | string | yes | |
| selectedIndex | 0 \| 1 \| 2 \| 3 \| null | yes | Null = skipped |
| isCorrect | boolean | yes | Computed at submission |
| timeTakenMs | number | yes | |
| answeredAt | string | yes | |

### 1.13 QuizAttempt (grouping entity, needed for results)
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | |
| subjectId, topicId | string | no | |
| questionCount | number | yes | |
| correctCount, wrongCount, skippedCount | number | yes | |
| startedAt, submittedAt | string | yes | |
| totalTimeMs | number | yes | |
| status | 'in_progress' \| 'submitted' \| 'abandoned' | yes | |

### 1.14 SavedQuestion (bookmark and mistake notebook)
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId, questionId | string | yes | |
| reason | 'bookmark' \| 'mistake' | yes | Mistakes created automatically on wrong answer |
| savedAt | string | yes | |
| note | string | no | |

### 1.15 RevisionTask
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | |
| subjectId | string | yes | |
| topicId | string | no | |
| questionId | string | no | When created from a mistake |
| dueDate | string | yes | |
| intervalIndex | number | yes | Index into [1, 3, 7, 14, 30] days |
| previousRevisedAt | string | no | |
| status | 'due' \| 'done' \| 'skipped' | yes | Skipped is not a penalty |

### 1.16 Achievement (catalogue, static)
| Field | Type | Req | Notes |
|---|---|---|---|
| id | string | yes | Stable key, e.g. first_session |
| nameKey, descriptionKey | string | yes | Translation keys |
| iconKey | string | yes | |
| criteria | discriminated union (e.g. { kind: 'sessions_total', count: 10 }) | yes | Evaluated by gamification service |
| xpReward | number | yes | |

### 1.17 UserAchievement
| Field | Type | Req |
|---|---|---|
| id, userId, achievementId | string | yes |
| unlockedAt | string | yes |

### 1.18 StudyGroup, GroupMember (Phase 5, schema only in planning)
| StudyGroup | id, name, ownerUserId, inviteCode, createdAt |
| GroupMember | id, groupId, userId, role ('owner' \| 'member'), joinedAt, sharingLevel ('none' \| 'streak_only' \| 'minutes') |

Group members share only what they opt into. Leaderboards, if built, are opt-in per group.

### 1.19 Notification
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | |
| kind | 'reminder' \| 'achievement' \| 'revision_due' \| 'system' \| 'welcome_back' | yes | |
| titleKey, bodyKey | string | yes | Translation keys; params stored separately |
| params | Record<string, string \| number> | no | |
| createdAt, readAt | string | yes / no | |

### 1.20 UserPreference
| Field | Type | Req | Notes |
|---|---|---|---|
| userId | string | yes | |
| interfaceLanguage | 'en' \| 'hi' | yes | Mirrored from profile for fast boot |
| practiceLanguage | 'en' \| 'hi' | yes | Independent of interface language |
| theme | 'light' \| 'dark' | yes | Default `'light'` for new users; persisted via `preferenceRepository` |
| reducedMotion | 'system' \| 'on' \| 'off' | yes | |
| sidebarCollapsed | boolean | yes | |

### 1.20b SubjectRecord & TopicRecord (ZUSTUDY Prompt 09)
Purpose: persistent subject and syllabus topic records managed via `SubjectRepository` (`src/types/subjects.ts`) and synchronized with onboarding subjects.
- `SubjectRecord`: `id`, `userId`, `subjectKey`, `name`, `description`, `category` (`'competitive' | 'college' | 'school' | 'personal' | 'custom'`), `iconKey`, `colorKey`, `priority`, `difficulty`, `dailyTargetMinutes`, `examIds`, `targetCompletionDate`, `isActive`, `isCustom`, `displayOrder`, `source`, `createdAt`, `updatedAt`.
- `TopicRecord`: `id`, `userId`, `subjectId`, `name`, `description`, `notes`, `status` (`'not_started' | 'in_progress' | 'completed' | 'needs_revision'`), `priority`, `difficulty`, `estimatedMinutes`, `targetCompletionDate`, `completedAt`, `order`, `source`, `createdAt`, `updatedAt`.
- `SubjectWithMetrics`: combines `SubjectRecord`, `TopicRecord[]`, `TopicProgressSummary`, and separated `plannedMinutesToday`, `timerMinutesToday`, `manualMinutesToday`, `actualMinutesToday`, `totalTimerMinutes`, `totalManualMinutes`, `totalActualMinutes`, `dailyCompletionPercentage`, `storyProgressPercentage`, and `recentSessions`.

### 1.21 StudentOnboardingProfile & OnboardingDraftRecord (ZUSTUDY Prompt 07)
Purpose: captures the comprehensive 8-step ZUSTUDY onboarding profile and draft state (`src/types/onboarding.ts`).
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | Scoped to active student session |
| source | 'demo' \| 'user' | yes | User-created profiles carry `'user'` |
| fullName, displayName | string | yes | 2–80 chars and 2–40 chars |
| avatarKey | string | yes | Key from `AVATAR_OPTIONS` (`initials`, `scholar`, `rocket`, etc.) |
| preferredLanguage | 'en' \| 'hi' \| 'hinglish' | yes | Syncs `interfaceLanguage` (`en` or `hi`) |
| timezone | string | yes | IANA timezone string, default from browser |
| exploringExaminations | boolean | yes | True when student is exploring options |
| examinations | ExamSelection[] | yes | Target exams with optional `targetYear`, `expectedMonth`, `preparationStage` |
| education | StudentEducationDetails | yes | `type` (`college` \| `school` \| `aspirant` \| `independent`) + conditional fields |
| subjects | StudentSubject[] | yes | Selected & custom subjects with priority, difficulty, colorKey, dailyTargetMinutes |
| availability | StudentAvailabilityDetails | yes | `wakeUpTime`, `sleepTime`, `preferredPeriods`, `dailyAvailableMinutes`, `availableDays`, `fixedCommitments` |
| preferences | StudentPreferencesDetails | yes | `sessionDurationMinutes`, `breakDurationMinutes`, `learningStyles`, `studyEnvironment` |
| goals | StudentGoalsDetails | yes | `dailyStudyMinutes`, `weeklyStudyMinutes`, `primaryGoal`, `challenges` |
| onboardingCompleted | boolean | yes | Marks completion of the 8-step wizard |
| onboardingCompletedAt | string (ISO) | no | Set on completion |
| createdAt, updatedAt | string (ISO) | yes | |

### 1.22 Intelligent Study Planner & Recovery Entities (ZUSTUDY Prompt 11)
Purpose: deterministic study schedule generation, schedule optimization, and missed-session recovery (`src/types/planner.ts`, `src/types/timetable.ts`).
- `TimetableSessionBlock` Planner & Recovery Metadata:
  - `generationSource`: `'manual' | 'generated' | 'optimized' | 'recovered'`
  - `generationBatchId?: string`: batches proposed sessions generated together
  - `explanation?: string` & `reasonKeys?: string[]`: transparent, human-readable scheduling rationale
  - `isLocked?: boolean`: protects a session from being replaced or moved by the planner/optimizer
  - `recoveredFromSessionId?: string` & `recoveredFromDate?: string`: links a newly scheduled recovery block back to the original overdue block
  - `recoveryResolvedBySessionId?: string` & `recoveryDismissed?: boolean`: recorded on the original historical missed block so it is preserved for history while preventing duplicate recovery suggestions
- `PlannerPreferencesRecord`: persisted at `zustudy.v1.planner.preferences`, storing default `horizon`, `dailyTargetMinutes`, `preferredPeriods`, `sessionDurationMinutes`, `breakDurationMinutes`, `includeRevisionSessions`, `includeNeedsRevisionTopics`, `revisionFrequency`, `maxSubjectsPerDay`, `minGapBetweenCommitmentsMinutes`, `maxConsecutiveStudyMinutes`, `autoRefreshPreviouslyGenerated`, `protectManualSessions`, and `excludedSubjectIds`.
- `ProposedSchedulePlan` & `ProposedPlanSession`: transient preview state holding `proposedSessions`, `keptExistingSessions`, `replacedGeneratedSessions`, `subjectAllocations`, `priorityScores`, and `warnings` before explicit user confirmation.
- `ScheduleOptimizationPreview`: holds `issuesDetected`, `proposedChanges` (with before/after slot comparison and `accepted` toggle), and `preservedCounts`.
- `MissedSessionCandidate` & `MissedSessionRecoveryProposal`: models overdue uncompleted sessions and conflict-free recovery strategies (`next_available`, `preferred_period`, `tomorrow`, `next_week`, `selected_date`, `split_sessions`).

### 1.23 Focus Mode, Precision Study Timer & Session History Entities (ZUSTUDY Prompt 12)
Purpose: timestamp-based active focus timer state, Pomodoro/countdown preferences, and recorded study session logs (`src/types/focus.ts`, `src/types/dashboard.ts`).
- `ActiveFocusTimerRecord`: persisted at `zustudy.v1.focus.active`, storing `id`, `userId`, `ownerTabId`, `status` (`'idle' | 'running' | 'paused' | 'break_running' | 'break_paused' | 'completed' | 'interrupted'`), `mode` (`'stopwatch' | 'countdown' | 'pomodoro'`), `subjectId`, `subjectName`, `subjectColorKey`, `subjectIconKey`, `topicId`, `topicTitle`, `timetableSessionId`, `sessionTitle`, `sessionType`, `plannedMinutes`, `targetFocusMs`, `targetBreakMs`, `currentBreakKind` (`'short' | 'long'`), `completedFocusCycles`, `startedAt`, `startedAtMs`, `lastTransitionAtMs`, `lastHeartbeatAtMs`, `currentSegmentStartedAtMs`, `pausedAtMs`, `accumulatedFocusMs`, `accumulatedPauseMs`, `accumulatedBreakMs`, `currentBreakElapsedMs`, `pauseCount`, `notes`, `hasClockAnomaly`, and `anomalyReason`.
- `FocusTimerPreferences`: persisted at `zustudy.v1.focus.preferences`, storing `defaultMode`, `defaultCountdownMinutes`, `pomodoro` (`focusDurationMinutes`, `shortBreakMinutes`, `longBreakMinutes`, `sessionsBeforeLongBreak`, `autoStartBreaks`, `autoStartFocus`), `soundEnabled`, `browserNotificationsEnabled`, and `distractionFreeDefault`.
- `RecordedStudySession`: persisted at `zustudy.v1.study.sessions` (shared across Dashboard, Subjects, Timetable, and Focus History) with `id`, `userId`, `localDate`, `subjectId`, `subjectName`, `topicId`, `topicTitle`, `timetableBlockId`, `sessionTitle`, `sessionType`, `timerMode`, `plannedMinutes`, `recordingMethod` (`'timer' | 'manual'`), `status` (`'completed' | 'interrupted'`), `activeMs`, `focusedSeconds`, `totalElapsedMs`, `pausedMs`, `breakMs`, `pauseCount`, `completedPomodoroCycles`, `notes`, `startedAt`, `endedAt`, `createdAt`, `updatedAt`, and `source`.

### 1.24 Progress Analytics & Productivity Entities (ZUSTUDY Prompt 13)
Purpose: deterministic derived view models and aggregation structures computed from `RecordedStudySession`, `TimetableSessionBlock`, `SubjectRecord`, `TopicRecord`, and `StudentOnboardingProfile` without duplicating stored collections (`src/types/progress.ts`).
- `ResolvedDateRange`: resolves presets (`today`, `yesterday`, `last_7_days`, `last_30_days`, `this_week`, `last_week`, `this_month`, `last_month`, `custom`) into `[startDate, endDate]`, `elapsedCalendarDays`, and `[previousStartDate, previousEndDate]`.
- `NormalizedStudySlice`: deduplicated user study session slices split proportionally across local midnight boundaries (`splitSessionAcrossLocalMidnight`) with `activeMs` strictly excluding `pausedMs` and `breakMs`.
- `PeriodKpiSummary`, `PlannedVsActualSummary`, `SubjectAnalyticsItem`, `DailyReportData`, `WeeklyReportData`, `MonthlyReportData`, `GoalProgressSummary`, `ProductivityInsight`, and `ProgressAnalyticsSnapshot`.

### 1.25 Goals, Daily Missions, Streaks & Consistency Entities (ZUSTUDY Prompt 14)
Purpose: persistent study goals with audit version history, deterministic daily/weekly missions, rest-day and threshold preferences, and 3-day Comeback Mode (`src/types/consistency.ts`).
- `GoalRecord` & `GoalHistoryEntry`: persisted at `zustudy.v1.consistency.goals`, supporting 5 goal types (`daily_study_time`, `weekly_study_time`, `subject_study_time`, `study_sessions`, `topic_completion`), frequencies (`daily`, `weekly`, `total`), statuses (`active`, `paused`, `archived`, `completed`), optional `timerOnly` flag, and immutable `GoalHistoryEntry[]` audit log.
- `MissionInstance`: persisted at `zustudy.v1.consistency.missions`, storing daily (`periodKey = YYYY-MM-DD`) and weekly (`periodKey = weekStartDate` Monday) missions across 11 categories with real study progress and lifecycle statuses (`available`, `in_progress`, `completed`, `expired`, `dismissed`).
- `ConsistencyPreferences`: persisted at `zustudy.v1.consistency.preferences`, storing `thresholdMode` (`'unconfigured' | 'custom_minutes' | 'daily_goal'`), `customThresholdMinutes` (default suggested `25`), `preferredStudyDays` (`1..7`), `restDays` (`1..7`), `comebackTriggerMissedDays`, `dismissedRecommendationIds`, and `notifiedEventKeys`.
- `ComebackModeState`: persisted at `zustudy.v1.consistency.comeback`, tracking optional 3-eligible-day reduced daily targets (`comebackDailyTargetMinutes`, `normalDailyTargetSnapshotMinutes`, `eligibleDatesInWindow`) without altering historical study records or normal goals.
- `StreakAndConsistencySummary` & `ConsistencyCalendarDay`: authoritative derived streak, rest-day continuity, milestone (`3, 7, 14, 30, 60, 100`), and monthly calendar day status models (`qualifying`, `partial_activity`, `rest_day`, `comeback_day`, `today_pending`, `missed_eligible`, `future`, `unavailable`).

### 1.26 Question Bank, Global Taxonomy & Import Pipeline Entities (ZUSTUDY Prompt 15)
Purpose: global curriculum taxonomy, 6-type normalized question bank records, version history, and CSV/JSON import/export pipeline (`src/types/questionTaxonomy.ts`, `src/types/question.ts`, `src/types/questionImport.ts`).
- `QuestionTaxonomySubject`: persisted at `zustudy.v1.questionBank.taxonomy.subjects`. Global subject record (`id`, `slug`, `name`, `nameHi`, `category`, `colorKey`, `iconKey`, `mappedStudentSubjectKeys`, `displayOrder`, `isActive`, `isArchived`) independent of private student `SubjectRecord` IDs.
- `QuestionTaxonomyTopic`: persisted at `zustudy.v1.questionBank.taxonomy.topics`. Supports top-level topics (`parentTopicId: null`) and subtopics (`parentTopicId: <topicId>`) under a global `subjectId`.
- `QuestionTaxonomyExam`: persisted at `zustudy.v1.questionBank.taxonomy.exams`. Competitive or academic exam tags (`ssc_cgl`, `ibps_po`, `jee_main`, `neet_ug`, `upsc_cse`, `cuet_ug`, `general_academic`, etc.) with `linkedSubjectIds`.
- `QuestionRecord`: persisted at `zustudy.v1.questionBank.questions`. Supports 6 question types:
  - `single_choice`: 2–6 options with stable IDs (`opt_a`..`opt_f`) and exactly 1 `correctOptionIds` entry.
  - `multiple_select`: 3–6 options with stable IDs and at least 2 `correctOptionIds` entries.
  - `true_false`: 2 normalized options (`opt_true`, `opt_false`) and 1 `correctOptionIds` entry.
  - `numerical`: `correctNumericAnswer` (finite number), optional `numericTolerance >= 0`, optional `numericUnit`.
  - `fill_blank`: `acceptedAnswers` (`string[]`, min 1 non-empty trimmed entry) and `caseSensitive` boolean.
  - `short_answer`: `expectedAnswerGuide` (rubric/model points) and `requiresManualReview` boolean.
  - Common metadata: `subjectId`, `topicId`, `subtopicId`, `examIds`, `difficulty` (`easy | medium | hard`), `cognitiveLevel` (`recall | comprehension | application | analysis | problem_solving`), `language` (`en | hi | bilingual`), `questionText`, `passageText`, `codeSnippet`, `imageUrl`, `imageAlt`, `explanation`, `hint`, `solutionSteps`, `commonMistakeNote`, `estimatedTimeSeconds` (`10..1800`), `marks` (`> 0`), `negativeMarks` (`>= 0`), `tags`, `sourceType` (`original | official_public_paper | open_educational | user_contributed | imported | sample`), `sourceReference`, `examYear`, `licenseNote`, `isPYQ`, `isSample`, `status` (`draft | pending_review | approved | published | rejected | archived`), `reviewNotes`, `rejectionReason`, `version`, `history` (`QuestionVersionEntry[]`), and `normalizedFingerprint`.
- `QuestionImportBatchRecord`: persisted at `zustudy.v1.questionBank.importBatches`, recording `format` (`csv | json`), `fileName`, `mode` (`skip_duplicates | update_existing | import_as_draft | import_validated_only`), and row counts (`totalRows`, `validRows`, `importedCount`, `updatedCount`, `skippedCount`, `failedCount`).

### 1.27 Practice Arena, Quiz Attempt & Historical Question Snapshot Entities (ZUSTUDY Prompt 16)
Purpose: configurable student practice sessions, immutable question snapshots, timestamp-based quiz timer state, per-question responses/evaluations, and score summaries (`src/types/practice.ts`).
- `PracticeSessionConfig`: session setup parameters (`mode`: `quick_practice | subject_practice | topic_practice | exam_practice | timed_quiz | mixed_practice | weak_area_practice | retry_incorrect`, `title`, `subjectIds`, `topicIds`, `subtopicIds`, `examCategoryIds`, `difficulties`, `questionTypes`, `languageFilter`, `questionCount`, `timerMode`: `untimed | total_timer | per_question`, `totalTimeLimitSeconds`, `perQuestionTimeLimitSeconds`, `pausePolicy`: `allowed | disabled`, `negativeMarkingEnabled`, `feedbackMode`: `immediate | review_at_end`, `shuffleQuestions`, `shuffleOptions`, `showHints`, `excludePreviouslyAttempted`).
- `QuizQuestionSnapshot`: immutable snapshot captured at attempt creation (`questionId`, `version`, `subjectId`, `subjectName`, `subjectColorKey`, `topicId`, `topicName`, `subtopicId`, `subtopicName`, `examCategoryIds`, `examCategoryNames`, `type`, `difficulty`, `language`, `statement`, `supportingPassage`, `codeSnippet`, `latexExpression`, `mediaUrl`, `mediaAlt`, `options`, `answer`, `explanation`, `solutionSteps`, `hint`, `commonMistakeWarning`, `marks`, `negativeMarks`, `estimatedSeconds`, `isSampleData`). Ensures later edits or archiving in the Question Bank never alter historical quiz results.
- `QuizQuestionAttemptRecord`: per-question student interaction (`questionId`, `response`: `StudentQuestionResponse | null`, `timeSpentSeconds`, `markedForReview`, `hintUsed`, `isLocked`, `evaluation`: `QuestionEvaluationResult | null`, `updatedAt`).
- `QuizScoreSummary`: finalized attempt metrics (`totalQuestions`, `attemptedCount`, `unansweredCount`, `correctCount`, `incorrectCount`, `pendingManualReviewCount`, `autoGradableQuestions`, `maxPossibleMarks`, `positiveMarksEarned`, `negativeMarksDeducted`, `netMarks`, `accuracyPercentage`, `scorePercentage`, `totalTimeSpentSeconds`, `averageTimePerQuestionSeconds`, `isProvisional`).
- `QuizAttemptRecord`: persisted at `zustudy.v1.practice.attempts` via `QuizAttemptRepository`. Stores `id`, `config`, `status` (`in_progress | paused | completed | timed_out | abandoned`), `questions` (`QuizQuestionSnapshot[]`), `responses`, `currentQuestionIndex`, `timer` (`startedAtMs`, `accumulatedPausedMs`, `pausedAtMs`, `lastUpdatedAtMs`, `totalTimeLimitSeconds`, `perQuestionTimeLimitSeconds`, `pausePolicy`, `isPaused`, `questionStartedAtMs`), `ownerTabId`, `scoreSummary`, `completionReason`, `retrySourceAttemptId`, `startedAt`, `completedAt`, and `updatedAt`.

### 1.28 Mistake Notebook, Saved Questions & Spaced-Repetition Entities (ZUSTUDY Prompt 17)
Purpose: automatic and manual mistake capture from quiz snapshots, saved question bookmarks, spaced-repetition schedules (`[1, 3, 7, 14, 30]` days), and weak-area/revision analytics (`src/types/revision.ts`).
- `MistakeNotebookEntry`: persisted at `zustudy.v1.revision.notebook` via `RevisionRepository`. Stores `id`, `userId`, `questionId`, `subjectId`, `studentSubjectId`, `subjectName`, `subjectColorKey`, `topicId`, `topicName`, `subtopicId`, `subtopicName`, `examCategoryIds`, `examCategoryNames`, `questionType`, `difficulty`, `language`, `questionSnapshot` (`QuizQuestionSnapshot`), `captureSource` (`'auto_incorrect_attempt' | 'manual_result_add' | 'manual_saved_promote'`), `mistakeReason` (`MistakeReasonTag | null`: `'concept_gap' | 'formula_forgotten' | 'calculation_error' | 'misread_question' | 'time_pressure' | 'guessed' | 'silly_mistake' | 'needs_memorization'`), `personalNote`, `customTags`, `occurrenceCount`, `sourceAttemptIds` (deduplicated `string[]`), `latestAttemptId`, `latestSubmittedResponse`, `latestSubmittedSummary`, `latestCorrectSummary`, `firstCapturedAt`, `lastIncorrectAt`, `lastReviewedAt`, `revisionScheduleId`, `isArchived`, `createdAt`, `updatedAt`, and `source`.
- `SavedQuestionEntry`: persisted at `zustudy.v1.revision.saved`. Stores `id`, `userId`, `questionId`, `subjectId`, `studentSubjectId`, `subjectName`, `subjectColorKey`, `topicId`, `topicName`, `subtopicId`, `subtopicName`, `examCategoryIds`, `examCategoryNames`, `questionType`, `difficulty`, `language`, `questionSnapshot` (`QuizQuestionSnapshot`), `savedFrom` (`'quiz_session' | 'quiz_results' | 'practice_discovery' | 'revision_centre'`), `sourceAttemptId`, `personalNote`, `collectionTags`, `revisionScheduleId` (null unless student explicitly clicks **Add to Revision**), `savedAt`, `updatedAt`, and `source`.
- `RevisionScheduleEntry`: persisted at `zustudy.v1.revision.schedules`. Stores `id`, `userId`, `questionId`, `notebookEntryId`, `savedEntryId`, `sourceType` (`'mistake_notebook' | 'saved_question'`), `subjectId`, `studentSubjectId`, `subjectName`, `subjectColorKey`, `topicId`, `topicName`, `difficulty`, `questionType`, `stageIndex` (`0..4` indexing `intervalDays`), `intervalDays` (`[1, 3, 7, 14, 30]`), `dueDateKey` (`YYYY-MM-DD`), `status` (`'due_today' | 'overdue' | 'upcoming' | 'completed_stage' | 'mastered' | 'snoozed'`), `consecutiveSuccessfulRecalls`, `totalReviewCount`, `successfulReviewCount`, `failedReviewCount`, `lastReviewedAt`, `lastReviewDateKey`, `lastOutcome` (`'recalled_cleanly' | 'recalled_with_effort' | 'forgot_again' | null`), `masteredAt`, `snoozedUntilDateKey`, `reviewHistory` (`RevisionReviewHistoryEvent[]`), `createdAt`, `updatedAt`, and `source`.
- `RevisionPreferences`: persisted at `zustudy.v1.revision.preferences`. Stores `autoCaptureIncorrectQuestions` (default `true`), `defaultDailyRevisionGoalCount` (default `10`), `intervalDays` (`[1, 3, 7, 14, 30]`), `includeSavedQuestionsInPlannerSuggestions`, and `defaultSessionOrder` (`'overdue_first' | 'weakest_topic_first' | 'repeated_mistakes_first' | 'subject_grouped'`).

### 1.29 Gamification, Achievements & Student Personalization Entities (ZUSTUDY Prompt 18)
Purpose: deterministic idempotent XP ledger, 100-level progression & 11 rank tiers, 45-achievement collection across 10 categories, cosmetic rewards, layered SVG avatar configuration, 8 virtual study environments, and personalized student profile (`src/types/gamification.ts`).
- `XpTransactionRecord`: persisted at `zustudy.v1.gamification.ledger` via `GamificationRepository`. Stores `id`, `eventId` (unique idempotency key e.g. `xp:focus:<sessionId>`, `xp:quiz:<attemptId>`, `xp:revision:<eventId>`, `xp:mission:<missionId>`, `xp:goal:<goalId>:<periodKey>`, `xp:topic:<topicId>`, `xp:streak:<milestone>`, `xp:achievement:<achievementId>`), `sourceCategory` (`'focus_timer' | 'manual_study_log' | 'practice_quiz' | 'revision_review' | 'goals_missions' | 'streaks_achievements'`), `sourceEntityId`, `xpAmount`, `description`, `localDate` (`YYYY-MM-DD`), and `awardedAt`.
- `UnlockedAchievementRecord`: persisted at `zustudy.v1.gamification.achievements`. Stores `achievementId`, `unlockedAt`, `unlockedLocalDate`, `xpAwarded`, and `notified`.
- `UnlockedRewardRecord`: persisted at `zustudy.v1.gamification.rewards`. Stores `rewardId`, `unlockedAt`, `unlockSource`, and `notified`.
- `StudentPersonalizationProfile`: persisted at `zustudy.v1.gamification.profile`. Stores `userId`, `displayName`, `motto`, `examTarget`, `classGrade`, `preferredLanguage` (`'en' | 'hi'`), `favoriteSubjectId`, `equippedTitleId`, `pinnedBadgeIds`, `maxPinnedBadges` (`3` expandable to `5`), `activeEnvironmentId`, `profileThemeId`, `avatar` (`StudentAvatarConfig`), `preferences` (`GamificationUserPreferences`), `lastAcknowledgedLevel`, and `updatedAt`.

## 2. Relationship summary

```
UserProfile 1--* Exam
UserProfile 1--* Subject 1--* Topic
Subject 1--* TimetableBlock *--1 Timetable
TimetableBlock 0..1--* StudySession
Subject 1--* StudySession 0..1--* Topic
StudySession 1--* SessionEvent
Subject 1--* PracticeQuestion
QuizAttempt 1--* QuestionAttempt *--1 PracticeQuestion
PracticeQuestion 1--* SavedQuestion
QuestionAttempt (wrong) -> SavedQuestion(mistake) -> RevisionTask
UserProfile 1--* UserAchievement *--1 Achievement
```

## 3. Study-time metrics (never merged)

| Metric | Source | Included in | Displayed as |
|---|---|---|---|
| Planned study time | TimetableBlock.plannedMinutes where blockType is study-like | Planned charts, schedule load | "Planned" |
| Timer study time | StudySession.activeMs where recordingMethod = 'timer' and status = completed | Actual study totals | "Timed study" |
| Manual study time | StudySession.activeMs where recordingMethod = 'manual' | Actual study totals with badge | "Logged by you" |
| Practice time | Sum of QuizAttempt.totalTimeMs | Practice reports only | "Practice time" |
| Practice activity | QuestionAttempt count | Practice reports, accuracy | "Questions answered" |

Rules:
- "Actual study time" = timer + manual. The UI always shows the split on demand.
- Practice time is never counted as study time unless the student logs it manually.
- Paused and break time never count toward activeMs.
- Planned time is never shown as achieved.
- A session is counted under `localDate` of its start, even if it runs past midnight; crossing midnight splits the session on save so each day is accurate.

## 4. Consistency rules

1. A session's activeMs equals (endedAt - startedAt) - pausedMs - breakMs, computed in one pure function, never edited by hand.
2. A block's status becomes 'done' only when a linked session (or manual entry) reaches at least 80% of plannedMinutes. Otherwise 'partial'. Ending a session early never marks a block done.
3. Deleting a subject archives it, keeps its sessions and attempts, and hides it from pickers and the scheduler.
4. Deleting a timetable block does not delete its sessions; sessions keep the subject and lose only the block link.
5. Demo data rows carry `source: 'demo'` and are never exported as the student's real records.
6. Every write that changes time totals or XP goes through a service function, so derived views refresh from one place.

## 5. Validation

- Zod schemas live in `src/lib/validation/` and are the single source for form rules and repository input checks.
- Times are validated as `HH:mm` with start < end and same-day.
- Subject names are unique per user (case-insensitive) among active subjects.
- Question options must be exactly four non-empty strings; correctIndex must be in range.

## 6. Schema versioning

Each persisted collection has a `schemaVersion` in its storage metadata. Migrations are pure functions `(oldRecord) => newRecord` run on load, and failures are reported to the user with a "reset this data" option rather than silent data loss.
