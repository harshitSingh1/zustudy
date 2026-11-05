# Studyverse Data Model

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

### 1.7 TimetableBlock
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId, timetableId | string | yes | |
| date | string (YYYY-MM-DD) | yes | |
| startTime, endTime | 'HH:mm' | yes | Same-day only in MVP |
| blockType | 'study' \| 'revision' \| 'practice' \| 'college' \| 'break' \| 'other' | yes | |
| subjectId | string | no | Required for study, revision, practice, college |
| topicId | string | no | Optional |
| plannedMinutes | number | yes | Derived from start/end at creation; stored for clarity |
| status | 'planned' \| 'in_progress' \| 'done' \| 'partial' \| 'missed' \| 'rescheduled' \| 'cancelled' | yes | |
| notes | string | no | Max 500 chars |
| rescheduledFromBlockId | string | no | Links rescheduled blocks |
| sourceBlockId | string | no | Keeps history when a block is moved |

Constraint: no two active study blocks overlap on the same date (enforced by validation and conflict detection, not by a database constraint in the local phase).

### 1.8 TimetableException
Purpose: one-off changes to recurring intent (holiday, exam day, college day off).
| Field | Type | Req | Notes |
|---|---|---|---|
| id, userId | string | yes | |
| date | string | yes | |
| kind | 'unavailable' \| 'reduced_hours' \| 'exam_day' | yes | |
| maxStudyMinutes | number | no | For reduced_hours |
| label | string | no | |

The scheduler reads exceptions when generating plans. Exceptions do not create blocks.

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
| reducedMotion | 'system' \| 'on' \| 'off' | yes | |
| sidebarCollapsed | boolean | yes | |
| theme | 'midnight' | yes | Only one theme in MVP |
| notificationsEnabled | boolean | yes | Default false until Phase 4 |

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
