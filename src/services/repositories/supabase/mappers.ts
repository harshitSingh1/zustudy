import type { Database, Json } from '@/lib/supabase/database.types';
import type {
  GoalRecord,
  MissionInstance,
  MistakeNotebookEntry,
  QuestionRecord,
  QuizAttemptRecord,
  RecordedStudySession,
  RevisionScheduleEntry,
  SavedQuestionEntry,
  StudentOnboardingProfile,
  StudentPersonalizationProfile,
  SubjectRecord,
  TaxonomyExamRecord,
  TaxonomySubjectRecord,
  TaxonomyTopicRecord,
  TimetableSessionBlock,
  TopicRecord,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  UserPreference,
  XpTransactionRecord,
  DailySubjectStoryRecord,
  DailySubjectTarget,
  StudyActivityRecord,
} from '@/types/domain';

type Tables = Database['public']['Tables'];

export function mapPreferenceToRow(
  userId: string,
  pref: UserPreference,
): Tables['user_preferences']['Insert'] {
  return {
    user_id: userId,
    interface_language: pref.interfaceLanguage,
    practice_language: pref.practiceLanguage,
    theme: pref.theme,
    reduced_motion: pref.reducedMotion,
    sidebar_collapsed: pref.sidebarCollapsed,
    data_saver: Boolean(pref.dataSaver),
    updated_at: pref.updatedAt,
  };
}

export function mapRowToPreference(
  row: Tables['user_preferences']['Row'],
): UserPreference {
  return {
    userId: row.user_id,
    interfaceLanguage: row.interface_language as UserPreference['interfaceLanguage'],
    practiceLanguage: row.practice_language as UserPreference['practiceLanguage'],
    theme: row.theme as UserPreference['theme'],
    reducedMotion: row.reduced_motion as UserPreference['reducedMotion'],
    sidebarCollapsed: row.sidebar_collapsed,
    dataSaver: row.data_saver,
    updatedAt: row.updated_at,
  };
}

export function mapAcademicProfileToRow(
  userId: string,
  profile: StudentOnboardingProfile,
): Tables['academic_profiles']['Insert'] {
  const dailyGoal = Math.max(
    15,
    Math.round(
      Number(
        profile.goals?.dailyStudyMinutes ||
          profile.availability?.dailyAvailableMinutes ||
          210,
      ),
    ),
  );
  const availMin =
    profile.availability?.dailyAvailableMinMinutes ??
    profile.availability?.dailyAvailableMinutes ??
    dailyGoal;
  const availMax =
    profile.availability?.dailyAvailableMaxMinutes ??
    profile.availability?.dailyAvailableMinutes ??
    dailyGoal;
  const weeklyGoal = Math.max(
    dailyGoal,
    Math.round(
      Number(
        profile.goals?.weeklyStudyMinutes ||
          dailyGoal * (profile.availability?.availableDays?.length || 6),
      ),
    ),
  );
  return {
    user_id: userId,
    onboarding_completed: profile.onboardingCompleted,
    completed_at: profile.onboardingCompletedAt ?? null,
    education_stage: profile.education.educationStage ?? profile.education.type,
    exam_goals: profile.examinations as unknown as Json,
    subjects: profile.subjects as unknown as Json,
    availability: profile.availability as unknown as Json,
    fixed_commitments: profile.availability.fixedCommitments as unknown as Json,
    preferences: profile.preferences as unknown as Json,
    personal_motivation: profile.goals.customGoalNote ?? null,
    daily_available_min_minutes: availMin,
    daily_available_max_minutes: availMax,
    canonical_daily_goal_minutes: dailyGoal,
    weekly_goal_minutes: weeklyGoal,
    payload: profile as unknown as Json,
    updated_at: profile.updatedAt,
  };
}

export function mapRowToAcademicProfile(
  row: Tables['academic_profiles']['Row'],
): StudentOnboardingProfile {
  const payload = (row.payload ?? {}) as unknown as StudentOnboardingProfile;
  const stage = (row.education_stage ||
    payload.education?.educationStage) as StudentOnboardingProfile['education']['educationStage'];
  const canonicalDaily =
    row.canonical_daily_goal_minutes ??
    payload.goals?.dailyStudyMinutes ??
    payload.availability?.dailyAvailableMinutes ??
    210;
  const availMin =
    row.daily_available_min_minutes ??
    payload.availability?.dailyAvailableMinMinutes ??
    canonicalDaily;
  const availMax =
    row.daily_available_max_minutes ??
    payload.availability?.dailyAvailableMaxMinutes ??
    canonicalDaily;
  const weeklyGoal =
    row.weekly_goal_minutes ??
    payload.goals?.weeklyStudyMinutes ??
    canonicalDaily * (payload.availability?.availableDays?.length || 6);

  return {
    ...payload,
    userId: row.user_id,
    onboardingCompleted: row.onboarding_completed,
    onboardingCompletedAt:
      row.completed_at ?? payload.onboardingCompletedAt,
    availability: {
      ...(payload.availability ?? {
        preferredPeriods: ['morning', 'evening'],
        dailyAvailableMinutes: canonicalDaily,
        availableDays: [1, 2, 3, 4, 5, 6],
        fixedCommitments: [],
      }),
      dailyAvailableMinutes:
        payload.availability?.dailyAvailableMinutes ?? canonicalDaily,
      dailyAvailableMinMinutes: availMin,
      dailyAvailableMaxMinutes: availMax,
    },
    goals: {
      ...(payload.goals ?? {
        dailyStudyMinutes: canonicalDaily,
        weeklyStudyMinutes: weeklyGoal,
        primaryGoal: 'crack_exam',
        challenges: [],
      }),
      dailyStudyMinutes: canonicalDaily,
      weeklyStudyMinutes: weeklyGoal,
    },
    education: {
      ...(payload.education ?? {
        type: 'aspirant',
        attendsCoaching: false,
        coachingSchedule: [],
      }),
      educationStage: payload.education?.educationStage ?? stage,
    },
    updatedAt: row.updated_at,
  };
}

function toSqlSubjectDifficulty(
  difficulty: SubjectRecord['difficulty'] | string | undefined,
): 'easy' | 'moderate' | 'hard' {
  if (difficulty === 'easy' || difficulty === 'hard') return difficulty;
  return 'moderate';
}

function fromSqlSubjectDifficulty(
  difficulty: string | undefined,
): SubjectRecord['difficulty'] {
  if (difficulty === 'easy' || difficulty === 'hard') return difficulty;
  return 'medium';
}

function toSqlSubjectPriority(
  priority: SubjectRecord['priority'] | string | undefined,
): 'low' | 'medium' | 'high' | 'critical' {
  if (
    priority === 'low' ||
    priority === 'medium' ||
    priority === 'high' ||
    priority === 'critical'
  ) {
    return priority;
  }
  return 'medium';
}

export function mapSubjectToRow(
  userId: string,
  subject: SubjectRecord,
): Tables['user_subjects']['Insert'] {
  const safeName = subject.name?.trim() || subject.subjectKey?.trim() || 'Subject';
  const safeDailyTarget = Math.max(0, Math.round(Number(subject.dailyTargetMinutes ?? 0)));
  return {
    id: subject.id,
    user_id: userId,
    name: safeName,
    code: subject.subjectKey ?? null,
    color_key: subject.colorKey || 'cyan',
    exam_tag: subject.examIds?.[0] ?? null,
    priority: toSqlSubjectPriority(subject.priority),
    difficulty: toSqlSubjectDifficulty(subject.difficulty),
    daily_target_minutes: safeDailyTarget,
    weekly_target_minutes: safeDailyTarget * 7,
    target_source: subject.targetSource ?? 'provisional',
    is_archived: !subject.isActive,
    sort_order: subject.displayOrder ?? 0,
    payload: {
      ...subject,
      userId,
      name: safeName,
      dailyTargetMinutes: safeDailyTarget,
      targetSource: subject.targetSource ?? 'provisional',
    } as unknown as Json,
    created_at: subject.createdAt,
    updated_at: subject.updatedAt,
  };
}

export function mapRowToSubject(
  row: Tables['user_subjects']['Row'],
): SubjectRecord {
  const payload = (row.payload ?? {}) as unknown as Partial<SubjectRecord>;
  const rawTargetSource = row.target_source ?? payload.targetSource;
  const targetSource: SubjectRecord['targetSource'] =
    rawTargetSource === 'planner' || rawTargetSource === 'manual_override'
      ? rawTargetSource
      : 'provisional';
  return {
    ...payload,
    id: row.id,
    userId: row.user_id,
    name: row.name,
    subjectKey: payload.subjectKey ?? row.code ?? row.id,
    category: payload.category ?? 'competitive',
    colorKey: row.color_key as SubjectRecord['colorKey'],
    iconKey: payload?.iconKey ?? 'book-open',
    isCustom: Boolean(payload?.isCustom),
    priority: row.priority as SubjectRecord['priority'],
    difficulty: payload?.difficulty ?? fromSqlSubjectDifficulty(row.difficulty),
    dailyTargetMinutes: row.daily_target_minutes,
    targetSource,
    examIds: payload.examIds ?? (row.exam_tag ? [row.exam_tag] : []),
    syllabusWeightage: payload.syllabusWeightage ?? 'medium',
    targetTopicCount: payload.targetTopicCount ?? 0,
    completedTopicCount: payload.completedTopicCount ?? 0,
    isActive: !row.is_archived,
    displayOrder: row.sort_order,
    source: payload.source ?? 'user',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapTopicToRow(
  userId: string,
  topic: TopicRecord,
): Tables['user_subject_topics']['Insert'] {
  return {
    id: topic.id,
    user_id: userId,
    subject_id: topic.subjectId,
    name: topic.name,
    status: topic.status,
    estimated_minutes: topic.estimatedMinutes,
    sort_order: topic.order ?? 0,
    payload: topic as unknown as Json,
    created_at: topic.createdAt,
    updated_at: topic.updatedAt,
  };
}

export function mapRowToTopic(
  row: Tables['user_subject_topics']['Row'],
): TopicRecord {
  const payload = row.payload as unknown as TopicRecord;
  return {
    ...payload,
    id: row.id,
    subjectId: row.subject_id,
    name: row.name,
    status: row.status as TopicRecord['status'],
    estimatedMinutes: row.estimated_minutes,
    order: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapTimetableBlockToRow(
  userId: string,
  block: TimetableSessionBlock,
): Tables['timetable_blocks']['Insert'] {
  const safeDuration = Math.max(5, Math.round(Number(block.plannedMinutes || 30)));
  const sqlStatus =
    block.status === 'skipped' ? 'cancelled' : block.status || 'planned';
  return {
    id: block.id,
    user_id: userId,
    subject_id: block.subjectId,
    topic_id: block.topicId ?? null,
    title: block.title?.trim() || block.subjectName?.trim() || 'Study Session',
    date_key: block.date,
    start_time: block.startTime,
    end_time: block.endTime,
    duration_minutes: safeDuration,
    status: sqlStatus,
    is_locked: Boolean(block.isLocked),
    plan_batch_id: block.generationBatchId ?? null,
    manual_completion_credit_minutes: Math.max(
      0,
      Math.round(Number(block.manualCompletionCreditMinutes ?? 0)),
    ),
    completed_at: block.completedAt ?? null,
    recurrence_rule: (block.recurrence as unknown as Json) ?? null,
    exclusions: (block.excludedDates as unknown as Json) ?? [],
    overrides: (block.overrides as unknown as Json) ?? {},
    payload: {
      ...block,
      userId,
    } as unknown as Json,
    updated_at: block.updatedAt || new Date().toISOString(),
  };
}

export function mapRowToTimetableBlock(
  row: Tables['timetable_blocks']['Row'],
): TimetableSessionBlock {
  const payload = (row.payload ?? {}) as unknown as Partial<TimetableSessionBlock>;
  const rawStatus = payload.status ?? row.status;
  const normalizedStatus: TimetableSessionBlock['status'] =
    rawStatus === 'planned' ||
    rawStatus === 'in_progress' ||
    rawStatus === 'completed' ||
    rawStatus === 'missed' ||
    rawStatus === 'skipped'
      ? rawStatus
      : rawStatus === 'cancelled'
        ? 'skipped'
        : 'planned';

  const rawRecurrence =
    payload.recurrence ??
    (row.recurrence_rule &&
    typeof row.recurrence_rule === 'object' &&
    !Array.isArray(row.recurrence_rule)
      ? (row.recurrence_rule as unknown as TimetableSessionBlock['recurrence'])
      : undefined);

  const rawExcludedDates = Array.isArray(payload.excludedDates)
    ? payload.excludedDates
    : Array.isArray(row.exclusions)
      ? (row.exclusions as unknown as string[])
      : undefined;

  const rawOverrides =
    payload.overrides &&
    typeof payload.overrides === 'object' &&
    !Array.isArray(payload.overrides)
      ? payload.overrides
      : row.overrides &&
          typeof row.overrides === 'object' &&
          !Array.isArray(row.overrides)
        ? (row.overrides as unknown as TimetableSessionBlock['overrides'])
        : undefined;

  const nowIso = new Date().toISOString();
  const updatedAt = payload.updatedAt ?? row.updated_at ?? nowIso;
  const createdAt = payload.createdAt ?? row.created_at ?? updatedAt;

  return {
    ...(payload as TimetableSessionBlock),
    id: row.id,
    userId: row.user_id || payload.userId || 'demo-student',
    subjectId: row.subject_id || payload.subjectId || 'sub_quant',
    subjectName:
      payload.subjectName?.trim() ||
      row.title?.trim() ||
      'Study Session',
    iconKey: payload.iconKey?.trim() || 'book-open',
    colorKey: payload.colorKey ?? 'sky',
    topicId: row.topic_id ?? payload.topicId ?? undefined,
    title: row.title || payload.title || payload.subjectName || 'Study Session',
    date: row.date_key,
    startTime: (row.start_time || payload.startTime || '09:00').slice(0, 5),
    endTime: (row.end_time || payload.endTime || '10:00').slice(0, 5),
    plannedMinutes: Math.max(5, Number(row.duration_minutes || payload.plannedMinutes || 60)),
    status: normalizedStatus,
    recurrence: rawRecurrence ?? undefined,
    excludedDates: rawExcludedDates,
    overrides: rawOverrides,
    generationBatchId: payload.generationBatchId ?? row.plan_batch_id ?? undefined,
    manualCompletionCreditMinutes:
      payload.manualCompletionCreditMinutes ??
      (Number(row.manual_completion_credit_minutes ?? 0) || undefined),
    completedAt: payload.completedAt ?? row.completed_at ?? undefined,
    isLocked: Boolean(row.is_locked ?? payload.isLocked),
    source: payload.source === 'demo' ? 'demo' : 'user',
    createdAt,
    updatedAt,
  };
}

export function mapStudySessionToRow(
  userId: string,
  session: RecordedStudySession,
): Tables['study_sessions']['Insert'] {
  const safeActiveMs = Math.max(0, Math.round(Number(session.activeMs || 0)));
  const safePausedMs =
    typeof session.pausedMs === 'number' && Number.isFinite(session.pausedMs)
      ? Math.max(0, Math.round(session.pausedMs))
      : null;
  const sqlSource: 'timer' | 'manual' =
    session.recordingMethod === 'manual' ? 'manual' : 'timer';
  const resolvedDuration = Math.max(1, Math.round(safeActiveMs / 60000));
  const resolvedEndedAt =
    session.endedAt || session.startedAt || new Date().toISOString();
  const resolvedStartedAt = session.startedAt || resolvedEndedAt;

  return {
    id: session.id,
    user_id: userId,
    subject_id: session.subjectId,
    topic_id: session.topicId ?? null,
    timetable_block_id: session.timetableBlockId ?? null,
    source: sqlSource,
    mode: session.timerMode ?? null,
    date_key: session.localDate,
    started_at: resolvedStartedAt,
    ended_at: resolvedEndedAt,
    duration_minutes: resolvedDuration,
    active_ms: safeActiveMs,
    paused_ms: safePausedMs,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    notes: session.notes ?? null,
    payload: {
      ...session,
      userId,
      recordingMethod: session.recordingMethod ?? sqlSource,
      source: session.source ?? 'user',
    } as unknown as Json,
    updated_at: session.updatedAt ?? resolvedEndedAt,
  };
}

export function mapRowToStudySession(
  row: Tables['study_sessions']['Row'],
): RecordedStudySession {
  const payload = (row.payload ?? {}) as unknown as Partial<RecordedStudySession>;
  const domainSource: RecordedStudySession['source'] =
    payload.source === 'demo' ? 'demo' : 'user';
  const recordingMethod: RecordedStudySession['recordingMethod'] =
    payload.recordingMethod ?? (row.source === 'manual' ? 'manual' : 'timer');
  return {
    ...(payload as RecordedStudySession),
    id: row.id,
    userId: row.user_id,
    subjectId: row.subject_id,
    topicId: row.topic_id ?? undefined,
    timetableBlockId: row.timetable_block_id ?? undefined,
    source: domainSource,
    recordingMethod,
    localDate: row.date_key,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    activeMs: row.active_ms ?? row.duration_minutes * 60000,
    pausedMs: row.paused_ms ?? payload.pausedMs ?? 0,
    notes: row.notes ?? undefined,
    updatedAt: payload.updatedAt ?? row.updated_at,
  };
}

export function mapGoalToRow(
  userId: string,
  goal: GoalRecord,
): Tables['study_goals']['Insert'] {
  return {
    id: goal.id,
    user_id: userId,
    type: goal.type,
    title: goal.title,
    frequency: goal.frequency,
    target_value: goal.targetValue,
    status: goal.status,
    subject_id: goal.subjectId ?? null,
    start_date: goal.startDate,
    end_date: goal.endDate ?? null,
    payload: goal as unknown as Json,
    created_at: goal.createdAt,
    updated_at: goal.updatedAt,
  };
}

export function mapRowToGoal(
  row: Tables['study_goals']['Row'],
): GoalRecord {
  const payload = row.payload as unknown as GoalRecord;
  return {
    ...payload,
    id: row.id,
    userId: row.user_id,
    type: row.type as GoalRecord['type'],
    title: row.title,
    frequency: row.frequency as GoalRecord['frequency'],
    targetValue: Number(row.target_value),
    status: row.status as GoalRecord['status'],
    subjectId: row.subject_id ?? undefined,
    startDate: row.start_date,
    endDate: row.end_date ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMissionToRow(
  userId: string,
  mission: MissionInstance,
): Tables['mission_instances']['Insert'] {
  return {
    id: mission.id,
    user_id: userId,
    horizon: mission.horizon,
    period_key: mission.periodKey,
    status: mission.status,
    payload: mission as unknown as Json,
    created_at: mission.createdAt,
    updated_at: mission.updatedAt,
  };
}

export function mapRowToMission(
  row: Tables['mission_instances']['Row'],
): MissionInstance {
  const payload = row.payload as unknown as MissionInstance;
  return {
    ...payload,
    id: row.id,
    userId: row.user_id,
    horizon: row.horizon as MissionInstance['horizon'],
    periodKey: row.period_key,
    status: row.status as MissionInstance['status'],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toSqlQuizStatus(
  status: QuizAttemptRecord['status'] | string | undefined,
): 'in_progress' | 'completed' | 'abandoned' {
  if (status === 'in_progress') return 'in_progress';
  if (status === 'abandoned') return 'abandoned';
  return 'completed';
}

export function mapQuizAttemptToRow(
  userId: string,
  attempt: QuizAttemptRecord,
): Tables['quiz_attempts']['Insert'] {
  const totalQuestions = Math.max(
    1,
    Array.isArray(attempt.questionIds) && attempt.questionIds.length > 0
      ? attempt.questionIds.length
      : attempt.questionSnapshots?.length || 1,
  );
  const rawAccuracy = Number(attempt.scoreSummary?.accuracyPercentage ?? 0);
  const clampedAccuracy = Math.max(
    0,
    Math.min(100, Number.isFinite(rawAccuracy) ? rawAccuracy : 0),
  );
  const elapsedSeconds = Math.max(
    0,
    Math.round((attempt.scoreSummary?.totalTimeTakenMs ?? 0) / 1000),
  );

  return {
    id: attempt.id,
    user_id: userId,
    mode: attempt.config.mode,
    status: toSqlQuizStatus(attempt.status),
    subject_id: attempt.config.subjectIds[0] ?? null,
    topic_id: attempt.config.topicId ?? null,
    exam_id: attempt.config.examId ?? null,
    started_at: attempt.startedAt,
    completed_at: attempt.submittedAt ?? null,
    elapsed_seconds: elapsedSeconds,
    total_questions: totalQuestions,
    score_obtained: attempt.scoreSummary?.netScore ?? 0,
    max_score: attempt.scoreSummary?.totalPossibleMarks ?? 0,
    accuracy_percent: clampedAccuracy,
    question_snapshots: attempt.questionSnapshots as unknown as Json,
    answers: attempt.itemStates as unknown as Json,
    result_summary: (attempt.scoreSummary as unknown as Json) ?? null,
    payload: {
      ...attempt,
      userId,
    } as unknown as Json,
    created_at: attempt.startedAt,
  };
}

export function mapRowToQuizAttempt(
  row: Tables['quiz_attempts']['Row'],
): QuizAttemptRecord {
  const payload = (row.payload ?? {}) as unknown as Partial<QuizAttemptRecord>;
  return {
    ...(payload as QuizAttemptRecord),
    id: row.id,
    status: (payload.status ?? row.status) as QuizAttemptRecord['status'],
    startedAt: row.started_at,
    submittedAt: row.completed_at ?? null,
    questionSnapshots:
      payload.questionSnapshots ??
      (Array.isArray(row.question_snapshots)
        ? (row.question_snapshots as unknown as QuizAttemptRecord['questionSnapshots'])
        : []),
    itemStates:
      payload.itemStates ??
      ((row.answers as unknown as QuizAttemptRecord['itemStates']) ?? {}),
    scoreSummary:
      payload.scoreSummary ??
      ((row.result_summary as unknown as QuizAttemptRecord['scoreSummary']) ??
        null),
  };
}

export function mapMistakeEntryToRow(
  userId: string,
  entry: MistakeNotebookEntry,
): Tables['mistake_notebook_entries']['Insert'] {
  return {
    id: entry.id,
    user_id: userId,
    question_id: entry.sourceQuestionId,
    subject_id: entry.globalSubjectId,
    topic_id: entry.topicId,
    status: entry.archivedAt ? 'archived' : 'active',
    mistake_count: entry.mistakeCount,
    personal_notes: entry.personalNote || null,
    question_snapshot: entry.questionSnapshot as unknown as Json,
    payload: entry as unknown as Json,
    created_at: entry.firstMistakenAt,
    updated_at: entry.updatedAt,
  };
}

export function mapRowToMistakeEntry(
  row: Tables['mistake_notebook_entries']['Row'],
): MistakeNotebookEntry {
  const payload = row.payload as unknown as MistakeNotebookEntry;
  return {
    ...payload,
    id: row.id,
    sourceQuestionId: row.question_id,
    globalSubjectId: row.subject_id,
    topicId: row.topic_id,
    mistakeCount: row.mistake_count,
    personalNote: row.personal_notes ?? '',
    updatedAt: row.updated_at,
  };
}

export function mapSavedQuestionToRow(
  userId: string,
  saved: SavedQuestionEntry,
): Tables['saved_questions']['Insert'] {
  return {
    id: saved.id,
    user_id: userId,
    question_id: saved.sourceQuestionId,
    subject_id: saved.globalSubjectId,
    topic_id: saved.topicId,
    personal_notes: saved.personalNote || null,
    in_spaced_repetition: Boolean(saved.linkedScheduleId),
    question_snapshot: saved.questionSnapshot as unknown as Json,
    payload: saved as unknown as Json,
    saved_at: saved.savedAt,
    updated_at: saved.updatedAt,
  };
}

export function mapRowToSavedQuestion(
  row: Tables['saved_questions']['Row'],
): SavedQuestionEntry {
  const payload = row.payload as unknown as SavedQuestionEntry;
  return {
    ...payload,
    id: row.id,
    sourceQuestionId: row.question_id,
    globalSubjectId: row.subject_id,
    topicId: row.topic_id,
    personalNote: row.personal_notes ?? '',
    savedAt: row.saved_at,
    updatedAt: row.updated_at,
  };
}

export function mapRevisionScheduleToRow(
  userId: string,
  schedule: RevisionScheduleEntry,
): Tables['revision_schedules']['Insert'] {
  const payloadOrigin = (schedule as { sourceType?: string }).sourceType;
  const sqlSourceType: 'mistake' | 'saved' =
    payloadOrigin === 'saved' ? 'saved' : 'mistake';
  return {
    id: schedule.id,
    user_id: userId,
    question_id: schedule.sourceQuestionId,
    source_type: sqlSourceType,
    stage: Math.max(0, Math.round(Number(schedule.currentIntervalIndex || 0))),
    interval_days: Math.max(0, Math.round(Number(schedule.intervalDays || 1))),
    due_date_key: schedule.dueDate,
    mastery_state: schedule.status,
    review_history: (schedule.reviewHistory ?? []) as unknown as Json,
    payload: schedule as unknown as Json,
    created_at: schedule.createdAt,
    updated_at: schedule.updatedAt,
  };
}

export function mapRowToRevisionSchedule(
  row: Tables['revision_schedules']['Row'],
): RevisionScheduleEntry {
  const payload = row.payload as unknown as RevisionScheduleEntry;
  return {
    ...payload,
    id: row.id,
    sourceQuestionId: row.question_id,
    currentIntervalIndex: row.stage,
    intervalDays: row.interval_days,
    dueDate: row.due_date_key,
    status: row.mastery_state as RevisionScheduleEntry['status'],
    updatedAt: row.updated_at,
  };
}

export function mapXpTransactionToRow(
  userId: string,
  tx: XpTransactionRecord,
): Tables['xp_transactions']['Insert'] {
  return {
    event_id: tx.eventId,
    user_id: userId,
    category: tx.category,
    xp_delta: tx.totalXp,
    reason: tx.description,
    date_key: tx.localDateKey,
    occurred_at: tx.awardedAt,
    payload: tx as unknown as Json,
  };
}

export function mapRowToXpTransaction(
  row: Tables['xp_transactions']['Row'],
): XpTransactionRecord {
  const payload = row.payload as unknown as XpTransactionRecord;
  return {
    ...payload,
    eventId: row.event_id,
    userId: row.user_id,
    category: row.category as XpTransactionRecord['category'],
    totalXp: row.xp_delta,
    description: row.reason,
    localDateKey: row.date_key,
    awardedAt: row.occurred_at,
  };
}

export interface GamificationProfileBundle {
  personalization: StudentPersonalizationProfile;
  unlockedAchievements: UnlockedAchievementRecord[];
  unlockedRewards: UnlockedRewardRecord[];
  updatedAt?: string;
}

export function mapGamificationProfileToRow(
  userId: string,
  bundle: GamificationProfileBundle,
): Tables['gamification_profiles']['Insert'] {
  return {
    user_id: userId,
    unlocked_achievements: bundle.unlockedAchievements as unknown as Json,
    unlocked_rewards: bundle.unlockedRewards as unknown as Json,
    personalization: bundle.personalization as unknown as Json,
    updated_at:
      bundle.updatedAt ||
      bundle.personalization?.updatedAt ||
      new Date().toISOString(),
  };
}

export function mapRowToGamificationProfile(
  row: Tables['gamification_profiles']['Row'],
): GamificationProfileBundle {
  const personalization = (row.personalization ??
    {}) as unknown as StudentPersonalizationProfile;
  const unlockedAchievements = Array.isArray(row.unlocked_achievements)
    ? (row.unlocked_achievements as unknown as UnlockedAchievementRecord[])
    : [];
  const unlockedRewards = Array.isArray(row.unlocked_rewards)
    ? (row.unlocked_rewards as unknown as UnlockedRewardRecord[])
    : [];
  return {
    personalization: {
      ...personalization,
      userId: row.user_id,
    },
    unlockedAchievements: unlockedAchievements.map((a) => ({
      ...a,
      userId: row.user_id,
    })),
    unlockedRewards: unlockedRewards.map((r) => ({
      ...r,
      userId: row.user_id,
    })),
    updatedAt: row.updated_at,
  };
}

export function mapQuestionToRow(
  question: QuestionRecord,
  version = 1,
): Tables['questions']['Insert'] {
  return {
    id: question.id,
    type: question.type,
    status: question.status,
    difficulty: question.difficulty,
    subject_id: question.subjectId,
    topic_id: question.topicId,
    subtopic: question.subtopicId ?? null,
    exam_ids: question.examCategoryIds,
    language_mode: question.statementHi?.trim() && question.explanationHi?.trim() && question.options.every((o) => o.textHi?.trim())
      ? 'bilingual' : question.language === 'hi' ? 'hi' : 'en',
    marks: question.marks,
    negative_marks: question.negativeMarks,
    tags: question.tags,
    is_sample: Boolean(question.source?.isSampleData),
    version,
    payload: question as unknown as Json,
    published_at: question.review?.publishedAt ?? null,
    created_at: question.createdAt,
    updated_at: question.updatedAt,
  };
}

export function mapRowToQuestion(
  row: Tables['questions']['Row'],
): QuestionRecord {
  const payload = row.payload as unknown as QuestionRecord;
  return {
    ...payload,
    id: row.id,
    type: row.type as QuestionRecord['type'],
    status: row.status as QuestionRecord['status'],
    difficulty: row.difficulty as QuestionRecord['difficulty'],
    subjectId: row.subject_id,
    topicId: row.topic_id,
    subtopicId: row.subtopic ?? null,
    examCategoryIds: row.exam_ids,
    language: row.language_mode === 'hi' ? 'hi' : 'en',
    marks: Number(row.marks),
    negativeMarks: Number(row.negative_marks),
    tags: row.language_mode === 'bilingual' ? [...new Set([...row.tags, 'bilingual'])] : row.tags,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapTaxonomyExamToRow(
  exam: TaxonomyExamRecord,
): Tables['taxonomy_exams']['Insert'] {
  return {
    id: exam.id,
    code: exam.slug,
    name_en: exam.name,
    name_hi: exam.nameHi ?? exam.name,
    is_active: exam.isActive,
    is_archived: exam.isArchived,
    sort_order: exam.displayOrder,
    payload: exam as unknown as Json,
    updated_at: exam.updatedAt,
  };
}

export function mapRowToTaxonomyExam(
  row: Tables['taxonomy_exams']['Row'],
): TaxonomyExamRecord {
  const payload = row.payload as unknown as TaxonomyExamRecord;
  return {
    ...payload,
    id: row.id,
    slug: row.code,
    name: row.name_en,
    nameHi: row.name_hi,
    isActive: row.is_active,
    isArchived: row.is_archived,
    displayOrder: row.sort_order,
    updatedAt: row.updated_at,
  };
}

export function mapTaxonomySubjectToRow(
  subject: TaxonomySubjectRecord,
): Tables['taxonomy_subjects']['Insert'] {
  return {
    id: subject.id,
    code: subject.slug,
    name_en: subject.name,
    name_hi: subject.nameHi ?? subject.name,
    is_active: subject.isActive,
    is_archived: subject.isArchived,
    sort_order: subject.displayOrder,
    payload: subject as unknown as Json,
    updated_at: subject.updatedAt,
  };
}

export function mapRowToTaxonomySubject(
  row: Tables['taxonomy_subjects']['Row'],
): TaxonomySubjectRecord {
  const payload = row.payload as unknown as TaxonomySubjectRecord;
  return {
    ...payload,
    id: row.id,
    slug: row.code,
    name: row.name_en,
    nameHi: row.name_hi,
    isActive: row.is_active,
    isArchived: row.is_archived,
    displayOrder: row.sort_order,
    updatedAt: row.updated_at,
  };
}

export function mapTaxonomyTopicToRow(
  topic: TaxonomyTopicRecord,
): Tables['taxonomy_topics']['Insert'] {
  return {
    id: topic.id,
    subject_id: topic.subjectId,
    code: topic.slug,
    name_en: topic.name,
    name_hi: topic.nameHi ?? topic.name,
    is_active: topic.isActive,
    is_archived: topic.isArchived,
    sort_order: topic.displayOrder,
    payload: topic as unknown as Json,
    updated_at: topic.updatedAt,
  };
}

export function mapRowToTaxonomyTopic(
  row: Tables['taxonomy_topics']['Row'],
): TaxonomyTopicRecord {
  const payload = row.payload as unknown as TaxonomyTopicRecord;
  return {
    ...payload,
    id: row.id,
    subjectId: row.subject_id,
    slug: row.code,
    name: row.name_en,
    nameHi: row.name_hi,
    isActive: row.is_active,
    isArchived: row.is_archived,
    displayOrder: row.sort_order,
    updatedAt: row.updated_at,
  };
}

export function mapDailyStoryToRow(
  userId: string,
  story: DailySubjectStoryRecord,
): Tables['daily_subject_stories']['Insert'] {
  return {
    id: story.id,
    user_id: userId,
    date_key: story.dateKey,
    subject_id: story.subjectId,
    canonical_subject_key: story.canonicalSubjectKey,
    question_id: story.questionId,
    topic_id: story.topicId,
    topic_code: story.topicCode,
    selected_option_id: story.selectedOptionId ?? null,
    correct_option_id: story.correctOptionId ?? null,
    is_correct: story.isCorrect ?? null,
    xp_awarded: Math.max(0, Math.round(Number(story.xpAwarded ?? 0))),
    assigned_at: story.assignedAt,
    answered_at: story.answeredAt ?? null,
    quiz_attempt_id: story.quizAttemptId ?? null,
    payload: {
      ...story,
      userId,
    } as unknown as Json,
    updated_at: story.updatedAt,
  };
}

export function mapRowToDailyStory(
  row: Tables['daily_subject_stories']['Row'],
): DailySubjectStoryRecord {
  const payload = (row.payload ?? {}) as unknown as Partial<DailySubjectStoryRecord>;
  return {
    id: row.id || payload.id || `${row.date_key}__${row.canonical_subject_key}`,
    userId: row.user_id,
    dateKey: row.date_key,
    subjectId: row.subject_id,
    canonicalSubjectKey: row.canonical_subject_key,
    questionId: row.question_id,
    topicId: row.topic_id,
    topicCode: row.topic_code,
    selectedOptionId: row.selected_option_id ?? null,
    correctOptionId: row.correct_option_id ?? null,
    isCorrect: row.is_correct ?? null,
    xpAwarded: Number(row.xp_awarded ?? 0),
    assignedAt: row.assigned_at,
    answeredAt: row.answered_at ?? null,
    quizAttemptId: row.quiz_attempt_id ?? null,
    updatedAt: row.updated_at,
  };
}

export function mapDailySubjectTargetToRow(
  userId: string,
  target: DailySubjectTarget,
): Tables['daily_subject_targets']['Insert'] {
  return {
    id: target.id,
    user_id: userId,
    date_key: target.localDate,
    subject_id: target.subjectId,
    target_minutes: Math.max(0, Math.round(Number(target.targetMinutes ?? 0))),
    target_source: target.targetSource,
    plan_batch_id: target.planBatchId ?? null,
    payload: {
      ...target,
      userId,
    } as unknown as Json,
    created_at: target.createdAt,
    updated_at: target.updatedAt,
  };
}

export function mapRowToDailySubjectTarget(
  row: Tables['daily_subject_targets']['Row'],
): DailySubjectTarget {
  const payload = (row.payload ?? {}) as unknown as Partial<DailySubjectTarget>;
  const rawSource = row.target_source ?? payload.targetSource;
  const targetSource: DailySubjectTarget['targetSource'] =
    rawSource === 'planner' || rawSource === 'manual_override'
      ? rawSource
      : 'provisional';
  return {
    id: row.id,
    userId: row.user_id,
    localDate: row.date_key,
    subjectId: row.subject_id,
    targetMinutes: Math.max(0, Number(row.target_minutes ?? 0)),
    targetSource,
    planBatchId: row.plan_batch_id ?? payload.planBatchId ?? undefined,
    source: payload.source === 'demo' ? 'demo' : 'user',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapStudyActivityRecordToRow(
  userId: string,
  record: StudyActivityRecord,
): Tables['study_activity_records']['Insert'] {
  return {
    id: record.id,
    user_id: userId,
    subject_id: record.subjectId ?? null,
    topic_id: record.topicId ?? null,
    timetable_block_id: record.timetableBlockId ?? null,
    source_type: record.sourceType,
    date_key: record.localDate,
    started_at: record.startedAt,
    ended_at: record.endedAt,
    duration_ms: Math.max(0, Math.round(Number(record.durationMs ?? 0))),
    active_seconds: Math.max(0, Math.round(Number(record.activeSeconds ?? 0))),
    idempotency_key: record.idempotencyKey,
    tab_id: record.tabId ?? null,
    payload: {
      ...record,
      userId,
    } as unknown as Json,
    created_at: record.createdAt,
    updated_at: record.updatedAt,
  };
}

export function mapRowToStudyActivityRecord(
  row: Tables['study_activity_records']['Row'],
): StudyActivityRecord {
  const payload = (row.payload ?? {}) as unknown as Partial<StudyActivityRecord>;
  return {
    id: row.id,
    userId: row.user_id,
    subjectId: row.subject_id ?? payload.subjectId ?? undefined,
    topicId: row.topic_id ?? payload.topicId ?? undefined,
    timetableBlockId: row.timetable_block_id ?? payload.timetableBlockId ?? undefined,
    sourceType: row.source_type as StudyActivityRecord['sourceType'],
    localDate: row.date_key,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    durationMs: Math.max(0, Number(row.duration_ms ?? 0)),
    activeSeconds: Math.max(0, Number(row.active_seconds ?? 0)),
    idempotencyKey: row.idempotency_key,
    tabId: row.tab_id ?? payload.tabId ?? undefined,
    metadata: payload.metadata,
    source: payload.source === 'demo' ? 'demo' : 'user',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

