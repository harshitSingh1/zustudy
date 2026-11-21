import { DEMO_USER_ID } from '@/lib/constants/app';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { translateSupabaseError } from '@/lib/supabase/errors';
import {
  CORE_SUBJECT_TEMPLATES,
  CURATED_ADDITIONAL_SUBJECTS,
} from '@/features/onboarding/constants/onboardingCatalog';
import {
  ensureAuthenticatedProfile,
  type AuthenticatedUserSummary,
} from '@/services/auth/authService';
import { createDefaultPersonalizationProfile } from '@/services/gamification/rewardEngine';
import {
  dailySubjectStoriesStore,
  dailySubjectTargetsStore,
  gamificationAchievementsStore,
  gamificationLedgerStore,
  gamificationProfileStore,
  gamificationRewardsStore,
  goalsStore,
  missionInstancesStore,
  mistakeNotebookStore,
  onboardingProfileStore,
  preferenceStore,
  quizAttemptsStore,
  recordedSessionsStore,
  revisionSchedulesStore,
  savedQuestionsStore,
  studyActivityRecordsStore,
  subjectsStore,
  timetableBlocksStore,
} from '@/services/repositories';
import {
  mapAcademicProfileToRow,
  mapDailyStoryToRow,
  mapDailySubjectTargetToRow,
  mapGamificationProfileToRow,
  mapGoalToRow,
  mapMissionToRow,
  mapMistakeEntryToRow,
  mapPreferenceToRow,
  mapQuizAttemptToRow,
  mapRevisionScheduleToRow,
  mapSavedQuestionToRow,
  mapStudyActivityRecordToRow,
  mapStudySessionToRow,
  mapSubjectToRow,
  mapTimetableBlockToRow,
  mapXpTransactionToRow,
  type GamificationProfileBundle,
} from '@/services/repositories/supabase/mappers';
import {
  reconcileSubjectCollection,
  resolveCanonicalTargetSubject,
} from '@/services/subjects/subjectDeduplicator';
import { pullAndReconcileRemoteStudentData } from '@/services/sync/remotePullService';
import { syncEngine } from '@/services/sync/syncEngine';
import { useSyncStore } from '@/store/useSyncStore';
import type {
  DailySubjectStoryRecord,
  DailySubjectTarget,
  GoalRecord,
  MissionInstance,
  MistakeNotebookEntry,
  QuizAttemptRecord,
  RecordedStudySession,
  RevisionScheduleEntry,
  SavedQuestionEntry,
  StudentOnboardingProfile,
  StudentPersonalizationProfile,
  StudyActivityRecord,
  SubjectRecord,
  TimetableSessionBlock,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  UserPreference,
  XpTransactionRecord,
} from '@/types/domain';

export interface ReconciliationSummary {
  reconciled: boolean;
  userId: string;
  uploadedCounts: {
    academicProfile: number;
    preferences: number;
    subjects: number;
    timetableBlocks: number;
    studySessions: number;
    goals: number;
    missions: number;
    quizAttempts: number;
    mistakes: number;
    savedQuestions: number;
    revisionSchedules: number;
    xpTransactions: number;
    gamificationProfile: number;
    dailyStories?: number;
    dailySubjectTargets?: number;
    studyActivityRecords?: number;
  };
  errors: string[];
}

function isLegacyOrActiveOwner(
  recordUserId: string | null | undefined,
  authUserId: string,
): boolean {
  if (!recordUserId || !recordUserId.trim()) return true;
  const trimmed = recordUserId.trim();
  if (trimmed === authUserId) return true;
  if (
    trimmed === DEMO_USER_ID ||
    trimmed === 'demo-user' ||
    trimmed === 'local-student' ||
    trimmed === 'local-user'
  ) {
    return true;
  }
  return false;
}

function isMissingColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = String((error as { code?: string }).code ?? '').toUpperCase();
  const message = String((error as { message?: string }).message ?? '').toLowerCase();
  return (
    code === 'PGRST204' ||
    code === '42703' ||
    (message.includes('could not find the') && message.includes('column')) ||
    (message.includes('column') && message.includes('does not exist'))
  );
}

function stripExtendedAcademicColumns(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const base: Record<string, unknown> = { ...row };
  delete base.daily_available_min_minutes;
  delete base.daily_available_max_minutes;
  delete base.canonical_daily_goal_minutes;
  delete base.weekly_goal_minutes;
  return base;
}

function stripExtendedSubjectColumns(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const base: Record<string, unknown> = { ...row };
  delete base.target_source;
  return base;
}

function isMeaningfulProfile(
  profile: StudentOnboardingProfile | null | undefined,
): boolean {
  if (!profile) return false;
  if (profile.onboardingCompleted) return true;
  if (Array.isArray(profile.examinations) && profile.examinations.length > 0) {
    return true;
  }
  if (Array.isArray(profile.subjects) && profile.subjects.length > 0) {
    return true;
  }
  if (profile.education?.institutionName?.trim()) return true;
  if (
    profile.education?.educationStage &&
    profile.education.educationStage !== 'other'
  ) {
    return true;
  }
  if (profile.goals?.dailyStudyMinutes || profile.goals?.weeklyStudyMinutes) {
    return true;
  }
  return Boolean(profile.goals.personalMotivation?.trim());
}

function synthesizeSubjectForMissingReference(
  userId: string,
  subjectId: string,
  profile: StudentOnboardingProfile | null,
  sessions: RecordedStudySession[],
  blocks: TimetableSessionBlock[],
): SubjectRecord {
  const onboardingSubject = profile?.subjects?.find(
    (s) => s.id === subjectId || s.subjectKey === subjectId || s.name === subjectId,
  );
  const template = [...CORE_SUBJECT_TEMPLATES, ...CURATED_ADDITIONAL_SUBJECTS].find(
    (t) => t.id === subjectId || t.subjectKey === subjectId,
  );
  const sessionHint = sessions.find((s) => s.subjectId === subjectId);
  const blockHint = blocks.find((b) => b.subjectId === subjectId);
  const nowIso = new Date().toISOString();

  return {
    id: subjectId,
    userId,
    name:
      sessionHint?.subjectName?.trim() ||
      blockHint?.subjectName?.trim() ||
      onboardingSubject?.name?.trim() ||
      template?.name ||
      subjectId.replace(/^sub_/, '').replace(/[-_]+/g, ' ').trim() ||
      'Study Subject',
    subjectKey:
      template?.subjectKey ??
      subjectId.replace(/^sub_/, '').replace(/_/g, '-'),
    category: onboardingSubject?.category ?? 'competitive',
    colorKey: template?.colorKey ?? 'sky',
    iconKey: template?.iconKey ?? 'book-open',
    isCustom: Boolean(onboardingSubject?.isCustom),
    priority: onboardingSubject?.priority ?? 'medium',
    difficulty: onboardingSubject?.difficulty ?? 'medium',
    dailyTargetMinutes:
      onboardingSubject?.dailyTargetMinutes ??
      template?.dailyTargetMinutes ??
      45,
    examIds: Array.isArray(profile?.examinations)
      ? profile.examinations.map((e) => e.id)
      : [],
    isActive: true,
    displayOrder: 0,
    source: 'user',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Automatically, idempotently reconciles ALL historical local study records
 * (profile, subjects, timetable, focus sessions, quiz attempts, goals, missions,
 * mistakes, saved questions, revision schedules, XP transactions, and gamification
 * personalization/achievements/rewards) to Supabase for the authenticated user.
 *
 * - Normalizes legacy single-user local IDs (`demo-student`, `local-student`, empty)
 *   to `authUser.id` WITHOUT touching records belonging to distinct foreign UUIDs or
 *   seed fixtures (`usr-student-*`).
 * - Compares existing Supabase records before uploading so only missing or locally
 *   newer records are pushed.
 * - Strictly honors foreign-key dependencies (`profiles` -> `user_subjects` -> children).
 */
export async function reconcileLocalStudentDataToSupabase(
  authUser: AuthenticatedUserSummary,
): Promise<ReconciliationSummary> {
  const summary: ReconciliationSummary = {
    reconciled: false,
    userId: authUser.id,
    uploadedCounts: {
      academicProfile: 0,
      preferences: 0,
      subjects: 0,
      timetableBlocks: 0,
      studySessions: 0,
      goals: 0,
      missions: 0,
      quizAttempts: 0,
      mistakes: 0,
      savedQuestions: 0,
      revisionSchedules: 0,
      xpTransactions: 0,
      gamificationProfile: 0,
    },
    errors: [],
  };

  if (!isSupabaseConfigured()) {
    return summary;
  }

  const client = getSupabaseClient();
  if (
    !client ||
    typeof client.from !== 'function' ||
    !authUser.id ||
    authUser.id === DEMO_USER_ID ||
    authUser.id === 'demo-user'
  ) {
    return summary;
  }

  const userId = authUser.id.trim();

  // Fetch existing remote snapshots & IDs so we don't overwrite newer remote rows
  // and only push missing or locally-richer/newer rows.
  const [
    remoteAcademicRes,
    remotePrefsRes,
    remoteSubjectsRes,
    remoteTimetableRes,
    remoteSessionsRes,
    remoteGoalsRes,
    remoteMissionsRes,
    remoteQuizzesRes,
    remoteMistakesRes,
    remoteSavedRes,
    remoteSchedulesRes,
    remoteXpRes,
    remoteGamRes,
    remoteDailyStoriesRes,
    remoteDailyTargetsRes,
    remoteActivityRecordsRes,
  ] = await Promise.all([
    client
      .from('academic_profiles')
      .select('user_id, onboarding_completed, exam_goals, updated_at, payload')
      .eq('user_id', userId)
      .maybeSingle(),
    client
      .from('user_preferences')
      .select('user_id, updated_at')
      .eq('user_id', userId)
      .maybeSingle(),
    client
      .from('user_subjects')
      .select('id, name, code, is_archived, updated_at')
      .eq('user_id', userId),
    client
      .from('timetable_blocks')
      .select('id, updated_at')
      .eq('user_id', userId),
    client
      .from('study_sessions')
      .select('id, updated_at')
      .eq('user_id', userId),
    client
      .from('study_goals')
      .select('id, updated_at')
      .eq('user_id', userId),
    client
      .from('mission_instances')
      .select('id, updated_at')
      .eq('user_id', userId),
    client
      .from('quiz_attempts')
      .select('id, status, completed_at, payload')
      .eq('user_id', userId),
    client
      .from('mistake_notebook_entries')
      .select('id, question_id, updated_at')
      .eq('user_id', userId),
    client
      .from('saved_questions')
      .select('id, question_id, updated_at')
      .eq('user_id', userId),
    client
      .from('revision_schedules')
      .select('id, question_id, updated_at')
      .eq('user_id', userId),
    client
      .from('xp_transactions')
      .select('event_id')
      .eq('user_id', userId),
    client
      .from('gamification_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle(),
    Promise.resolve(
      client
        .from('daily_subject_stories')
        ?.select?.('id, updated_at')
        ?.eq?.('user_id', userId) ?? { data: [] },
    ).catch(() => ({ data: [] })),
    Promise.resolve(
      client
        .from('daily_subject_targets')
        ?.select?.('id, updated_at')
        ?.eq?.('user_id', userId) ?? { data: [] },
    ).catch(() => ({ data: [] })),
    Promise.resolve(
      client
        .from('study_activity_records')
        ?.select?.('id, idempotency_key, updated_at')
        ?.eq?.('user_id', userId) ?? { data: [] },
    ).catch(() => ({ data: [] })),
  ]);

  const recordStepError = (label: string, err: unknown) => {
    summary.errors.push(`${label}: ${translateSupabaseError(err).message}`);
  };

  // 1. Academic Profile
  const rawProfile = onboardingProfileStore.read();
  const localProfile =
    rawProfile && isLegacyOrActiveOwner(rawProfile.userId, userId)
      ? rawProfile
      : null;

  if (localProfile && isMeaningfulProfile(localProfile)) {
    const normalizedProfile: StudentOnboardingProfile = {
      ...localProfile,
      userId,
      fullName: localProfile.fullName?.trim() || authUser.fullName || 'Student',
      displayName:
        localProfile.displayName?.trim() || authUser.fullName || 'Student',
    };
    if (localProfile.userId !== userId) {
      onboardingProfileStore.write(normalizedProfile);
    }

    const remoteAcad = remoteAcademicRes.data as {
      onboarding_completed?: boolean;
      exam_goals?: unknown;
      updated_at?: string;
      payload?: unknown;
    } | null;

    const remoteTime = remoteAcad?.updated_at
      ? Date.parse(remoteAcad.updated_at)
      : 0;
    const localTime = normalizedProfile.updatedAt
      ? Date.parse(normalizedProfile.updatedAt)
      : Date.now();
    const remotePayload = (remoteAcad?.payload ?? {}) as Partial<StudentOnboardingProfile>;
    const remoteHasExams =
      (Array.isArray(remoteAcad?.exam_goals) && remoteAcad.exam_goals.length > 0) ||
      (Array.isArray(remotePayload.examinations) && remotePayload.examinations.length > 0);
    const remoteEmptyShell =
      !remoteAcad ||
      (!remoteAcad.onboarding_completed &&
        !remoteHasExams &&
        !remotePayload.education?.institutionName);

    if (remoteEmptyShell || localTime > remoteTime) {
      try {
        const displayNameToSync =
          normalizedProfile.displayName?.trim() ||
          normalizedProfile.fullName?.trim() ||
          authUser.fullName?.trim();
        if (displayNameToSync) {
          const { error: profErr } = await client
            .from('profiles')
            .upsert(
              {
                id: userId,
                display_name: displayNameToSync,
                updated_at: normalizedProfile.updatedAt || new Date().toISOString(),
              } as never,
              { onConflict: 'id' },
            );
          if (profErr) {
            console.warn('[reconciler] Failed syncing profiles.display_name:', profErr);
          }
        }

        const academicRow = mapAcademicProfileToRow(userId, normalizedProfile);
        let { error } = await client
          .from('academic_profiles')
          .upsert(academicRow as never, {
            onConflict: 'user_id',
          });
        if (error && isMissingColumnError(error)) {
          console.warn(
            '[reconciler] academic_profiles missing extended columns (apply 20261115000001 migration); retrying with core columns.',
            error,
          );
          ({ error } = await client
            .from('academic_profiles')
            .upsert(
              stripExtendedAcademicColumns(
                academicRow as unknown as Record<string, unknown>,
              ) as never,
              { onConflict: 'user_id' },
            ));
        }
        if (error) {
          recordStepError('academic_profiles', error);
        } else {
          summary.uploadedCounts.academicProfile += 1;
        }
      } catch (err) {
        recordStepError('academic_profiles', err);
      }
    }
  }

  // 2. Preferences
  const rawPref = preferenceStore.read();
  const localPref: UserPreference | null =
    rawPref && isLegacyOrActiveOwner(rawPref.userId, userId) ? rawPref : null;
  if (localPref) {
    const remotePref = remotePrefsRes.data as { updated_at?: string } | null;
    const remoteTime = remotePref?.updated_at
      ? Date.parse(remotePref.updated_at)
      : 0;
    const localTime = localPref.updatedAt
      ? Date.parse(localPref.updatedAt)
      : Date.now();
    if (!remotePref || localTime > remoteTime) {
      try {
        const normalizedPref = { ...localPref, userId };
        if (localPref.userId !== userId) {
          preferenceStore.write(normalizedPref);
        }
        const { error } = await client
          .from('user_preferences')
          .upsert(mapPreferenceToRow(userId, normalizedPref) as never, {
            onConflict: 'user_id',
          });
        if (error) recordStepError('user_preferences', error);
        else summary.uploadedCounts.preferences += 1;
      } catch (err) {
        recordStepError('user_preferences', err);
      }
    }
  }

  // 3. Collect Sessions, Timetable, & Subjects (reconciling canonical identities first)
  const rawSubjects = (subjectsStore.read() ?? []).filter((s) =>
    isLegacyOrActiveOwner(s.userId, userId),
  );
  const dedupedSubjectsResult = reconcileSubjectCollection(rawSubjects, userId, {
    preserveMissingActiveState: true,
  });
  const mergedSubjectIds = dedupedSubjectsResult.mergedSubjectIds;
  if (dedupedSubjectsResult.changed) {
    const foreignSubjects = (subjectsStore.read() ?? []).filter(
      (s) => !isLegacyOrActiveOwner(s.userId, userId),
    );
    subjectsStore.write([...foreignSubjects, ...dedupedSubjectsResult.subjects]);
  }

  const rawBlocks = (timetableBlocksStore.read() ?? [])
    .filter((b) => isLegacyOrActiveOwner((b as { userId?: string }).userId, userId))
    .map((b) => {
      const target = resolveCanonicalTargetSubject(
        b.subjectId,
        dedupedSubjectsResult.subjects,
        mergedSubjectIds,
      );
      return target && target.id !== b.subjectId
        ? { ...b, subjectId: target.id, subjectName: target.name }
        : b;
    });
  const rawSessions = (recordedSessionsStore.read() ?? [])
    .filter((s) => s.source === 'user' && isLegacyOrActiveOwner(s.userId, userId))
    .map((s) => {
      const target = resolveCanonicalTargetSubject(
        s.subjectId,
        dedupedSubjectsResult.subjects,
        mergedSubjectIds,
      );
      return target && target.id !== s.subjectId
        ? { ...s, subjectId: target.id, subjectName: target.name }
        : s;
    });

  const remoteSubjectMap = new Map<string, number>();
  const remoteDuplicatePairs: Array<{ oldId: string; targetId: string }> = [];
  for (const r of (remoteSubjectsRes.data ?? []) as Array<{
    id: string;
    name?: string | null;
    code?: string | null;
    updated_at?: string;
  }>) {
    remoteSubjectMap.set(r.id, r.updated_at ? Date.parse(r.updated_at) : 0);
    const canonicalMatch =
      resolveCanonicalTargetSubject(r.id, dedupedSubjectsResult.subjects, mergedSubjectIds) ??
      (r.name
        ? dedupedSubjectsResult.subjects.find(
            (s) => s.name.trim().toLowerCase() === r.name!.trim().toLowerCase(),
          )
        : undefined);
    if (canonicalMatch && canonicalMatch.id !== r.id) {
      remoteDuplicatePairs.push({ oldId: r.id, targetId: canonicalMatch.id });
    }
  }

  const subjectsById = new Map<string, SubjectRecord>();
  for (const s of dedupedSubjectsResult.subjects) {
    if (s.id && s.name?.trim()) {
      subjectsById.set(s.id, { ...s, userId });
    }
  }
  for (const s of rawSessions) {
    if (s.subjectId && !subjectsById.has(s.subjectId)) {
      const target = resolveCanonicalTargetSubject(
        s.subjectId,
        Array.from(subjectsById.values()),
        mergedSubjectIds,
      );
      if (!target) {
        subjectsById.set(
          s.subjectId,
          synthesizeSubjectForMissingReference(
            userId,
            s.subjectId,
            localProfile,
            rawSessions,
            rawBlocks,
          ),
        );
      }
    }
  }
  for (const b of rawBlocks) {
    if (b.subjectId && !subjectsById.has(b.subjectId)) {
      const target = resolveCanonicalTargetSubject(
        b.subjectId,
        Array.from(subjectsById.values()),
        mergedSubjectIds,
      );
      if (!target) {
        subjectsById.set(
          b.subjectId,
          synthesizeSubjectForMissingReference(
            userId,
            b.subjectId,
            localProfile,
            rawSessions,
            rawBlocks,
          ),
        );
      }
    }
  }

  const subjectsToUpload = Array.from(subjectsById.values()).filter((subj) => {
    const remoteTime = remoteSubjectMap.get(subj.id);
    if (remoteTime === undefined) return true;
    const localTime = subj.updatedAt ? Date.parse(subj.updatedAt) : 0;
    return localTime > remoteTime;
  });

  if (subjectsToUpload.length > 0) {
    try {
      const mappedSubjectRows = subjectsToUpload.map((s) =>
        mapSubjectToRow(userId, s),
      );
      let { error } = await client
        .from('user_subjects')
        .upsert(mappedSubjectRows as never, { onConflict: 'user_id,id' });
      if (error && isMissingColumnError(error)) {
        console.warn(
          '[reconciler] user_subjects missing target_source column (apply 20261115000001 migration); retrying with base columns.',
          error,
        );
        ({ error } = await client
          .from('user_subjects')
          .upsert(
            mappedSubjectRows.map((row) =>
              stripExtendedSubjectColumns(
                row as unknown as Record<string, unknown>,
              ),
            ) as never,
            { onConflict: 'user_id,id' },
          ));
      }
      if (error) recordStepError('user_subjects', error);
      else summary.uploadedCounts.subjects += subjectsToUpload.length;
    } catch (err) {
      recordStepError('user_subjects', err);
    }
  }

  // 4. Timetable Blocks
  const remoteBlockMap = new Map<string, number>();
  for (const r of (remoteTimetableRes.data ?? []) as Array<{
    id: string;
    updated_at?: string;
  }>) {
    remoteBlockMap.set(r.id, r.updated_at ? Date.parse(r.updated_at) : 0);
  }
  const blocksToUpload = rawBlocks.filter((b) => {
    if (!b.id || !b.subjectId || b.plannedMinutes <= 0) return false;
    const remoteTime = remoteBlockMap.get(b.id);
    if (remoteTime === undefined) return true;
    const localTime = b.updatedAt ? Date.parse(b.updatedAt) : 0;
    return localTime > remoteTime;
  });
  if (blocksToUpload.length > 0) {
    try {
      const { error } = await client
        .from('timetable_blocks')
        .upsert(
          blocksToUpload.map((b) => mapTimetableBlockToRow(userId, b)) as never,
          { onConflict: 'user_id,id' },
        );
      if (error) recordStepError('timetable_blocks', error);
      else summary.uploadedCounts.timetableBlocks += blocksToUpload.length;
    } catch (err) {
      recordStepError('timetable_blocks', err);
    }
  }

  // 5. Study Sessions (user-recorded)
  const remoteSessionMap = new Map<string, number>();
  for (const r of (remoteSessionsRes.data ?? []) as Array<{
    id: string;
    updated_at?: string;
  }>) {
    remoteSessionMap.set(r.id, r.updated_at ? Date.parse(r.updated_at) : 0);
  }
  const sessionsToUpload = rawSessions.filter((s) => {
    if (!s.id || !s.subjectId || s.activeMs <= 0) return false;
    const remoteTime = remoteSessionMap.get(s.id);
    if (remoteTime === undefined) return true;
    const localTime = s.updatedAt ? Date.parse(s.updatedAt) : 0;
    return localTime > remoteTime;
  });
  if (sessionsToUpload.length > 0) {
    try {
      const { error } = await client
        .from('study_sessions')
        .upsert(
          sessionsToUpload.map((s) => mapStudySessionToRow(userId, s)) as never,
          { onConflict: 'user_id,id' },
        );
      if (error) recordStepError('study_sessions', error);
      else summary.uploadedCounts.studySessions += sessionsToUpload.length;
    } catch (err) {
      recordStepError('study_sessions', err);
    }
  }

  // 6. Goals
  const rawGoals: GoalRecord[] = (goalsStore.read() ?? []).filter((g) =>
    isLegacyOrActiveOwner(g.userId, userId),
  );
  const remoteGoalMap = new Map<string, number>();
  for (const r of (remoteGoalsRes.data ?? []) as Array<{
    id: string;
    updated_at?: string;
  }>) {
    remoteGoalMap.set(r.id, r.updated_at ? Date.parse(r.updated_at) : 0);
  }
  const goalsToUpload = rawGoals.filter((g) => {
    if (!g.id || !g.title || g.targetValue <= 0) return false;
    const remoteTime = remoteGoalMap.get(g.id);
    if (remoteTime === undefined) return true;
    const localTime = g.updatedAt ? Date.parse(g.updatedAt) : 0;
    return localTime > remoteTime;
  });
  if (goalsToUpload.length > 0) {
    try {
      const { error } = await client
        .from('study_goals')
        .upsert(
          goalsToUpload.map((g) =>
            mapGoalToRow(userId, { ...g, userId }),
          ) as never,
          { onConflict: 'user_id,id' },
        );
      if (error) recordStepError('study_goals', error);
      else summary.uploadedCounts.goals += goalsToUpload.length;
    } catch (err) {
      recordStepError('study_goals', err);
    }
  }

  // 7. Missions
  const rawMissions: MissionInstance[] = (
    missionInstancesStore.read() ?? []
  ).filter((m) => isLegacyOrActiveOwner(m.userId, userId));
  const remoteMissionMap = new Map<string, number>();
  for (const r of (remoteMissionsRes.data ?? []) as Array<{
    id: string;
    updated_at?: string;
  }>) {
    remoteMissionMap.set(r.id, r.updated_at ? Date.parse(r.updated_at) : 0);
  }
  const missionsToUpload = rawMissions.filter((m) => {
    if (!m.id) return false;
    const remoteTime = remoteMissionMap.get(m.id);
    if (remoteTime === undefined) return true;
    const localTime = m.updatedAt ? Date.parse(m.updatedAt) : 0;
    return localTime > remoteTime;
  });
  if (missionsToUpload.length > 0) {
    try {
      const { error } = await client
        .from('mission_instances')
        .upsert(
          missionsToUpload.map((m) =>
            mapMissionToRow(userId, { ...m, userId }),
          ) as never,
          { onConflict: 'user_id,id' },
        );
      if (error) recordStepError('mission_instances', error);
      else summary.uploadedCounts.missions += missionsToUpload.length;
    } catch (err) {
      recordStepError('mission_instances', err);
    }
  }

  // 8. Quiz Attempts (also push finished updates when remote is still 'in_progress')
  const rawQuizzes: QuizAttemptRecord[] = (quizAttemptsStore.read() ?? []).filter(
    (q) =>
      isLegacyOrActiveOwner((q as { userId?: string }).userId, userId) &&
      Array.isArray(q.questionIds) &&
      q.questionIds.length > 0,
  );
  const remoteQuizMap = new Map<string, {
    status: string;
    completedAt: string | null;
    updatedAt: string | null;
  }>();
  for (const r of (remoteQuizzesRes.data ?? []) as Array<{
    id: string;
    status: string;
    completed_at: string | null;
    payload?: { updatedAt?: string } | null;
  }>) {
    remoteQuizMap.set(r.id, {
      status: r.status,
      completedAt: r.completed_at,
      updatedAt: r.payload?.updatedAt ?? null,
    });
  }
  const quizzesToUpload = rawQuizzes.filter((q) => {
    const remote = remoteQuizMap.get(q.id);
    if (!remote) return true;

    // Finalized server attempts are immutable historical records. Never
    // replace them with a stale local in-progress or paused copy.
    if (remote.status !== 'in_progress') return false;
    if (q.status !== 'in_progress' && q.status !== 'paused') return true;

    // Resume unfinished work across devices, including legacy local
    // progress that predates the sync queue, only when local is newer.
    const localTime = q.updatedAt ? Date.parse(q.updatedAt) : 0;
    const remoteTime = remote.updatedAt ? Date.parse(remote.updatedAt) : 0;
    return Number.isFinite(localTime) && localTime > remoteTime;
  });
  if (quizzesToUpload.length > 0) {
    try {
      const { error } = await client
        .from('quiz_attempts')
        .upsert(
          quizzesToUpload.map((q) => mapQuizAttemptToRow(userId, q)) as never,
          { onConflict: 'user_id,id' },
        );
      if (error) recordStepError('quiz_attempts', error);
      else summary.uploadedCounts.quizAttempts += quizzesToUpload.length;
    } catch (err) {
      recordStepError('quiz_attempts', err);
    }
  }

  // 9. Mistake Notebook Entries
  const rawMistakes: MistakeNotebookEntry[] = (
    mistakeNotebookStore.read() ?? []
  ).filter((m) =>
    isLegacyOrActiveOwner((m as { userId?: string }).userId, userId),
  );
  const remoteMistakeIds = new Set(
    ((remoteMistakesRes.data ?? []) as Array<{ id: string }>).map((r) => r.id),
  );
  const mistakesToUpload = rawMistakes.filter(
    (m) => Boolean(m.id && m.sourceQuestionId && !remoteMistakeIds.has(m.id)),
  );
  if (mistakesToUpload.length > 0) {
    try {
      const { error } = await client
        .from('mistake_notebook_entries')
        .upsert(
          mistakesToUpload.map((m) => mapMistakeEntryToRow(userId, m)) as never,
          { onConflict: 'user_id,question_id' },
        );
      if (error) recordStepError('mistake_notebook_entries', error);
      else summary.uploadedCounts.mistakes += mistakesToUpload.length;
    } catch (err) {
      recordStepError('mistake_notebook_entries', err);
    }
  }

  // 10. Saved Questions
  const rawSaved: SavedQuestionEntry[] = (savedQuestionsStore.read() ?? []).filter(
    (sq) => isLegacyOrActiveOwner((sq as { userId?: string }).userId, userId),
  );
  const remoteSavedIds = new Set(
    ((remoteSavedRes.data ?? []) as Array<{ id: string }>).map((r) => r.id),
  );
  const savedToUpload = rawSaved.filter(
    (sq) => Boolean(sq.id && sq.sourceQuestionId && !remoteSavedIds.has(sq.id)),
  );
  if (savedToUpload.length > 0) {
    try {
      const { error } = await client
        .from('saved_questions')
        .upsert(
          savedToUpload.map((sq) => mapSavedQuestionToRow(userId, sq)) as never,
          { onConflict: 'user_id,question_id' },
        );
      if (error) recordStepError('saved_questions', error);
      else summary.uploadedCounts.savedQuestions += savedToUpload.length;
    } catch (err) {
      recordStepError('saved_questions', err);
    }
  }

  // 11. Revision Schedules
  const rawSchedules: RevisionScheduleEntry[] = (
    revisionSchedulesStore.read() ?? []
  ).filter((rs) =>
    isLegacyOrActiveOwner((rs as { userId?: string }).userId, userId),
  );
  const remoteScheduleIds = new Set(
    ((remoteSchedulesRes.data ?? []) as Array<{ id: string }>).map((r) => r.id),
  );
  const schedulesToUpload = rawSchedules.filter(
    (rs) =>
      Boolean(
        rs.id &&
          rs.sourceQuestionId &&
          rs.dueDate &&
          !remoteScheduleIds.has(rs.id),
      ),
  );
  if (schedulesToUpload.length > 0) {
    try {
      const { error } = await client
        .from('revision_schedules')
        .upsert(
          schedulesToUpload.map((rs) =>
            mapRevisionScheduleToRow(userId, rs),
          ) as never,
          { onConflict: 'user_id,question_id' },
        );
      if (error) recordStepError('revision_schedules', error);
      else summary.uploadedCounts.revisionSchedules += schedulesToUpload.length;
    } catch (err) {
      recordStepError('revision_schedules', err);
    }
  }

  // 12. XP Transactions (deduplicated by event_id)
  const rawLedger: XpTransactionRecord[] = (
    gamificationLedgerStore.read() ?? []
  ).filter((tx) => isLegacyOrActiveOwner(tx.userId, userId) && tx.totalXp > 0);
  const remoteXpIds = new Set(
    ((remoteXpRes.data ?? []) as Array<{ event_id: string }>).map(
      (r) => r.event_id,
    ),
  );
  const dedupedLedger = Array.from(
    new Map(rawLedger.map((tx) => [tx.eventId, tx])).values(),
  ).filter((tx) => tx.eventId && !remoteXpIds.has(tx.eventId));

  if (dedupedLedger.length > 0) {
    try {
      const { error } = await client
        .from('xp_transactions')
        .upsert(
          dedupedLedger.map((tx) =>
            mapXpTransactionToRow(userId, { ...tx, userId }),
          ) as never,
          { onConflict: 'user_id,event_id', ignoreDuplicates: true },
        );
      if (error) recordStepError('xp_transactions', error);
      else summary.uploadedCounts.xpTransactions += dedupedLedger.length;
    } catch (err) {
      recordStepError('xp_transactions', err);
    }
  }

  // 13. Gamification Profile (Personalization, Equipped Title, Showcase Pins, Favorites, Achievements, Rewards)
  const localGamProfile = gamificationProfileStore.read();
  const localAch: UnlockedAchievementRecord[] = (
    gamificationAchievementsStore.read() ?? []
  ).filter((a) => isLegacyOrActiveOwner(a.userId, userId));
  const localRew: UnlockedRewardRecord[] = (
    gamificationRewardsStore.read() ?? []
  ).filter((r) => isLegacyOrActiveOwner(r.userId, userId));

  const remoteGamRow = remoteGamRes.data as {
    unlocked_achievements?: unknown;
    unlocked_rewards?: unknown;
    personalization?: unknown;
    updated_at?: string;
  } | null;
  const remoteAchCount = Array.isArray(remoteGamRow?.unlocked_achievements)
    ? remoteGamRow.unlocked_achievements.length
    : 0;
  const remoteRewCount = Array.isArray(remoteGamRow?.unlocked_rewards)
    ? remoteGamRow.unlocked_rewards.length
    : 0;
  const remoteP = (remoteGamRow?.personalization ??
    {}) as Partial<StudentPersonalizationProfile>;

  const hasLocalGamContent = Boolean(
    (localGamProfile &&
      isLegacyOrActiveOwner(localGamProfile.userId, userId)) ||
      localAch.length > 0 ||
      localRew.length > 0,
  );

  if (hasLocalGamContent) {
    const mergedAchMap = new Map<string, UnlockedAchievementRecord>();
    if (Array.isArray(remoteGamRow?.unlocked_achievements)) {
      for (const a of remoteGamRow.unlocked_achievements as UnlockedAchievementRecord[]) {
        if (a?.achievementId) {
          mergedAchMap.set(a.achievementId, { ...a, userId });
        }
      }
    }
    for (const a of localAch) {
      if (a?.achievementId) {
        mergedAchMap.set(a.achievementId, { ...a, userId });
      }
    }

    const mergedRewMap = new Map<string, UnlockedRewardRecord>();
    if (Array.isArray(remoteGamRow?.unlocked_rewards)) {
      for (const r of remoteGamRow.unlocked_rewards as UnlockedRewardRecord[]) {
        if (r?.rewardId) {
          mergedRewMap.set(r.rewardId, { ...r, userId });
        }
      }
    }
    for (const r of localRew) {
      if (r?.rewardId) {
        mergedRewMap.set(r.rewardId, { ...r, userId });
      }
    }

    const localGamTime = localGamProfile?.updatedAt
      ? Date.parse(localGamProfile.updatedAt)
      : 0;
    const remoteGamTime = remoteGamRow?.updated_at
      ? Date.parse(remoteGamRow.updated_at)
      : 0;

    const remoteHasPersonalization = Boolean(
      remoteGamRow &&
        (remoteP.avatar ||
          remoteP.avatarId ||
          remoteP.displayName?.trim() ||
          remoteP.bioStatus?.trim() ||
          remoteP.equippedTitleId ||
          remoteP.equippedEnvironmentId ||
          remoteP.showcaseAchievementIds?.length ||
          remoteP.favoriteSubjectIds?.length),
    );
    const localIsNewerThanRemote =
      Boolean(localGamProfile) &&
      Number.isFinite(localGamTime) &&
      localGamTime > 0 &&
      (!remoteHasPersonalization || localGamTime > remoteGamTime);

    const primaryPersonalization = localIsNewerThanRemote
      ? localGamProfile
      : remoteHasPersonalization
        ? remoteP
        : localGamProfile;
    const secondaryPersonalization = localIsNewerThanRemote
      ? remoteP
      : localGamProfile;

    const fallbackDisplayName =
      primaryPersonalization?.displayName?.trim() ||
      secondaryPersonalization?.displayName?.trim() ||
      localProfile?.displayName?.trim() ||
      authUser.fullName ||
      'Student';
    const defaultPersonalization = createDefaultPersonalizationProfile(fallbackDisplayName);
    const mergedPersonalization: StudentPersonalizationProfile = {
      ...defaultPersonalization,
      ...(secondaryPersonalization ?? {}),
      ...(primaryPersonalization ?? {}),
      userId,
      displayName: fallbackDisplayName,
      bioStatus:
        primaryPersonalization?.bioStatus?.trim() ||
        secondaryPersonalization?.bioStatus?.trim() ||
        '',
      avatarId:
        primaryPersonalization?.avatarId ??
        secondaryPersonalization?.avatarId ??
        'avatar_scholar',
      avatar:
        primaryPersonalization?.avatar ??
        secondaryPersonalization?.avatar ??
        defaultPersonalization.avatar,
      preferences:
        primaryPersonalization?.preferences ??
        secondaryPersonalization?.preferences ??
        defaultPersonalization.preferences,
      equippedEnvironmentId:
        primaryPersonalization?.equippedEnvironmentId ??
        secondaryPersonalization?.equippedEnvironmentId ??
        defaultPersonalization.equippedEnvironmentId,
      acknowledgedLevelUpLevel: Math.max(
        localGamProfile?.acknowledgedLevelUpLevel ?? 1,
        remoteP.acknowledgedLevelUpLevel ?? 1,
      ),
      equippedThemePackId:
        primaryPersonalization?.equippedThemePackId ??
        secondaryPersonalization?.equippedThemePackId,
      equippedTitleId:
        primaryPersonalization?.equippedTitleId ??
        secondaryPersonalization?.equippedTitleId ??
        defaultPersonalization.equippedTitleId,
      equippedProfileThemeId:
        primaryPersonalization?.equippedProfileThemeId ??
        secondaryPersonalization?.equippedProfileThemeId ??
        defaultPersonalization.equippedProfileThemeId,
      favoriteSubjectIds:
        primaryPersonalization?.favoriteSubjectIds?.length
          ? primaryPersonalization.favoriteSubjectIds
          : (secondaryPersonalization?.favoriteSubjectIds ?? []),
      showcaseAchievementIds:
        primaryPersonalization?.showcaseAchievementIds?.length
          ? primaryPersonalization.showcaseAchievementIds
          : (secondaryPersonalization?.showcaseAchievementIds ?? []),
      updatedAt: localIsNewerThanRemote
        ? (localGamProfile?.updatedAt || new Date().toISOString())
        : (remoteGamRow?.updated_at ||
            localGamProfile?.updatedAt ||
            new Date().toISOString()),
    };

    // Always persist the reconciled personalization locally so remote custom avatars immediately reflect in UI
    if (remoteHasPersonalization && !localIsNewerThanRemote) {
      gamificationProfileStore.write(mergedPersonalization);
    }

    const avatarChangedLocally =
      localIsNewerThanRemote &&
      JSON.stringify(localGamProfile?.avatar ?? null) !==
        JSON.stringify(remoteP.avatar ?? null);

    const remoteMissingData =
      (!remoteGamRow &&
        (localIsNewerThanRemote ||
          mergedAchMap.size > 0 ||
          mergedRewMap.size > 0)) ||
      mergedAchMap.size > remoteAchCount ||
      mergedRewMap.size > remoteRewCount ||
      (mergedPersonalization.showcaseAchievementIds.length > 0 &&
        !(remoteP.showcaseAchievementIds?.length)) ||
      (mergedPersonalization.favoriteSubjectIds.length > 0 &&
        !(remoteP.favoriteSubjectIds?.length)) ||
      (Boolean(mergedPersonalization.bioStatus) && !remoteP.bioStatus) ||
      (Boolean(mergedPersonalization.equippedTitleId) &&
        !remoteP.equippedTitleId) ||
      avatarChangedLocally ||
      localIsNewerThanRemote;

    if (remoteMissingData) {
      const bundle: GamificationProfileBundle = {
        personalization: mergedPersonalization,
        unlockedAchievements: Array.from(mergedAchMap.values()),
        unlockedRewards: Array.from(mergedRewMap.values()),
        updatedAt: mergedPersonalization.updatedAt,
      };
      try {
        const { error } = await client
          .from('gamification_profiles')
          .upsert(mapGamificationProfileToRow(userId, bundle) as never, {
            onConflict: 'user_id',
          });
        if (error) recordStepError('gamification_profiles', error);
        else summary.uploadedCounts.gamificationProfile += 1;
      } catch (err) {
        recordStepError('gamification_profiles', err);
      }
    }
  }

  // 14. Daily Subject Stories
  const rawDailyStories: DailySubjectStoryRecord[] = (
    dailySubjectStoriesStore.read() ?? []
  ).filter((s) => isLegacyOrActiveOwner(s.userId, userId));
  const remoteStoryMap = new Map<string, number>();
  for (const r of (remoteDailyStoriesRes.data ?? []) as Array<{
    id: string;
    updated_at?: string;
  }>) {
    remoteStoryMap.set(r.id, r.updated_at ? Date.parse(r.updated_at) : 0);
  }
  const storiesToUpload = rawDailyStories.filter((story) => {
    if (!story.id || !story.questionId) return false;
    const remoteTime = remoteStoryMap.get(story.id);
    if (remoteTime === undefined) return true;
    const localTime = story.updatedAt ? Date.parse(story.updatedAt) : 0;
    return localTime > remoteTime;
  });
  if (storiesToUpload.length > 0) {
    try {
      const { error } = await client
        .from('daily_subject_stories')
        .upsert(
          storiesToUpload.map((story) =>
            mapDailyStoryToRow(userId, { ...story, userId }),
          ) as never,
          { onConflict: 'user_id,date_key,canonical_subject_key' },
        );
      if (error) recordStepError('daily_subject_stories', error);
      else {
        summary.uploadedCounts.dailyStories =
          (summary.uploadedCounts.dailyStories ?? 0) + storiesToUpload.length;
      }
    } catch (err) {
      recordStepError('daily_subject_stories', err);
    }
  }

  // 14b. Daily Subject Targets
  const rawDailyTargets: DailySubjectTarget[] = (
    dailySubjectTargetsStore.read() ?? []
  ).filter((t) => isLegacyOrActiveOwner(t.userId, userId));
  const remoteTargetMap = new Map<string, number>();
  for (const r of (remoteDailyTargetsRes.data ?? []) as Array<{
    id: string;
    updated_at?: string;
  }>) {
    remoteTargetMap.set(r.id, r.updated_at ? Date.parse(r.updated_at) : 0);
  }
  const targetsToUpload = rawDailyTargets.filter((target) => {
    if (!target.id || !target.subjectId || !target.localDate) return false;
    const remoteTime = remoteTargetMap.get(target.id);
    if (remoteTime === undefined) return true;
    const localTime = target.updatedAt ? Date.parse(target.updatedAt) : 0;
    return localTime > remoteTime;
  });
  if (targetsToUpload.length > 0) {
    try {
      const { error } = await client
        .from('daily_subject_targets')
        .upsert(
          targetsToUpload.map((target) =>
            mapDailySubjectTargetToRow(userId, { ...target, userId }),
          ) as never,
          { onConflict: 'user_id,date_key,subject_id' },
        );
      if (error) recordStepError('daily_subject_targets', error);
      else {
        summary.uploadedCounts.dailySubjectTargets =
          (summary.uploadedCounts.dailySubjectTargets ?? 0) + targetsToUpload.length;
      }
    } catch (err) {
      recordStepError('daily_subject_targets', err);
    }
  }

  // 14c. Study Activity Records (deduplicated by idempotency_key)
  const rawActivityRecords: StudyActivityRecord[] = (
    studyActivityRecordsStore.read() ?? []
  ).filter((a) => isLegacyOrActiveOwner(a.userId, userId) && a.durationMs > 0);
  const remoteActivityKeyMap = new Map<string, number>();
  for (const r of (remoteActivityRecordsRes.data ?? []) as Array<{
    id: string;
    idempotency_key?: string;
    updated_at?: string;
  }>) {
    const key = r.idempotency_key || r.id;
    remoteActivityKeyMap.set(key, r.updated_at ? Date.parse(r.updated_at) : 0);
  }
  const activitiesToUpload = Array.from(
    new Map(rawActivityRecords.map((a) => [a.idempotencyKey || a.id, a])).values(),
  ).filter((act) => {
    const key = act.idempotencyKey || act.id;
    const remoteTime = remoteActivityKeyMap.get(key);
    if (remoteTime === undefined) return true;
    const localTime = act.updatedAt ? Date.parse(act.updatedAt) : 0;
    return localTime > remoteTime;
  });
  if (activitiesToUpload.length > 0) {
    try {
      const { error } = await client
        .from('study_activity_records')
        .upsert(
          activitiesToUpload.map((act) =>
            mapStudyActivityRecordToRow(userId, { ...act, userId }),
          ) as never,
          { onConflict: 'user_id,idempotency_key' },
        );
      if (error) recordStepError('study_activity_records', error);
      else {
        summary.uploadedCounts.studyActivityRecords =
          (summary.uploadedCounts.studyActivityRecords ?? 0) + activitiesToUpload.length;
      }
    } catch (err) {
      recordStepError('study_activity_records', err);
    }
  }

  // 15. Clean up retired/duplicate remote user_subjects rows after repointing child FKs
  for (const pair of remoteDuplicatePairs) {
    try {
      const childTables = [
        'user_subject_topics',
        'timetable_blocks',
        'study_sessions',
        'study_goals',
        'quiz_attempts',
        'mistake_notebook_entries',
        'saved_questions',
        'daily_subject_targets',
        'study_activity_records',
      ] as const;
      for (const tbl of childTables) {
        await Promise.resolve(
          client
            .from(tbl)
            ?.update?.({ subject_id: pair.targetId } as never)
            ?.eq?.('user_id', userId)
            ?.eq?.('subject_id', pair.oldId),
        ).catch(() => null);
      }
      await Promise.resolve(
        client
          .from('user_subjects')
          ?.delete?.()
          ?.eq?.('user_id', userId)
          ?.eq?.('id', pair.oldId),
      ).catch(() => null);
    } catch {
      // Non-fatal cleanup
    }
  }

  summary.reconciled = summary.errors.length === 0;
  return summary;
}

const inflightReconciliationByUser = new Map<string, Promise<ReconciliationSummary>>();
const completedReconciliationAtByUser = new Map<string, number>();
const RECONCILE_COOLDOWN_MS = 10_000;

/**
 * Serialized, deduplicated startup/on-demand reconciliation pipeline:
 * 1. Ensures `public.profiles` exists for the authenticated user
 * 2. Pulls remote records safely without clobbering richer local profiles
 * 3. Reconciles any missing/newer historical local records up to Supabase
 * 4. Flushes any queued outbox mutations
 */
export async function ensureUserRemoteReconciled(
  authUser: AuthenticatedUserSummary,
  options?: { force?: boolean },
): Promise<ReconciliationSummary | null> {
  if (
    !isSupabaseConfigured() ||
    !getSupabaseClient() ||
    !authUser?.id ||
    authUser.id === DEMO_USER_ID ||
    authUser.id === 'demo-user'
  ) {
    return null;
  }

  const userId = authUser.id.trim();
  const existingPromise = inflightReconciliationByUser.get(userId);
  if (existingPromise) {
    return existingPromise;
  }

  const lastCompleted = completedReconciliationAtByUser.get(userId) ?? 0;
  if (!options?.force && Date.now() - lastCompleted < RECONCILE_COOLDOWN_MS) {
    return null;
  }

  const runPromise = (async () => {
    try {
      await ensureAuthenticatedProfile(authUser);
      await pullAndReconcileRemoteStudentData(authUser);
      const result = await reconcileLocalStudentDataToSupabase(authUser);
      await syncEngine.processOutbox({ authenticatedUserId: userId });
      completedReconciliationAtByUser.set(userId, Date.now());
      return result;
    } finally {
      inflightReconciliationByUser.delete(userId);
    }
  })();

  inflightReconciliationByUser.set(userId, runPromise);
  return runPromise;
}

export function resetReconciliationTrackerForTesting(): void {
  inflightReconciliationByUser.clear();
  completedReconciliationAtByUser.clear();
}

export interface LocalRecoveryDiagnosticSnapshot {
  exportedAt: string;
  targetUserId: string;
  counts: {
    hasMeaningfulAcademicProfile: boolean;
    hasPreferences: boolean;
    subjectsOwnedOrLegacy: number;
    subjectsForeignUuid: number;
    timetableBlocksOwnedOrLegacy: number;
    studySessionsOwnedOrLegacy: number;
    goalsOwnedOrLegacy: number;
    missionsOwnedOrLegacy: number;
    quizAttemptsOwnedOrLegacy: number;
    mistakesOwnedOrLegacy: number;
    savedQuestionsOwnedOrLegacy: number;
    revisionSchedulesOwnedOrLegacy: number;
    xpTransactionsOwnedOrLegacy: number;
    xpTotalOwnedOrLegacy: number;
    achievementsOwnedOrLegacy: number;
    dailyStoriesOwnedOrLegacy: number;
    dailySubjectTargetsOwnedOrLegacy: number;
    studyActivityRecordsOwnedOrLegacy: number;
  };
  pendingSyncOutboxCount: number;
}

/**
 * Read-only diagnostic export of local browser study records for a single authenticated user UUID.
 * Strictly isolates foreign UUID records and never mutates or merges accounts.
 */
export function exportUnreconciledLocalDiagnostics(
  userId: string,
): LocalRecoveryDiagnosticSnapshot {
  const cleanUid = userId.trim();
  const profile = onboardingProfileStore.read();
  const pref = preferenceStore.read();
  const subjects = subjectsStore.read() ?? [];
  const blocks = timetableBlocksStore.read() ?? [];
  const sessions = recordedSessionsStore.read() ?? [];
  const goals = goalsStore.read() ?? [];
  const missions = missionInstancesStore.read() ?? [];
  const quizzes = quizAttemptsStore.read() ?? [];
  const mistakes = mistakeNotebookStore.read() ?? [];
  const saved = savedQuestionsStore.read() ?? [];
  const schedules = revisionSchedulesStore.read() ?? [];
  const xpTx = gamificationLedgerStore.read() ?? [];
  const achievements = gamificationAchievementsStore.read() ?? [];
  const stories = dailySubjectStoriesStore.read() ?? [];
  const targets = dailySubjectTargetsStore.read() ?? [];
  const activities = studyActivityRecordsStore.read() ?? [];

  const ownedSubjects = subjects.filter((s) => isLegacyOrActiveOwner(s.userId, cleanUid));
  const foreignSubjects = subjects.filter(
    (s) => Boolean(s.userId) && !isLegacyOrActiveOwner(s.userId, cleanUid),
  );
  const ownedXp = xpTx.filter(
    (tx) => isLegacyOrActiveOwner(tx.userId, cleanUid) && tx.totalXp > 0,
  );

  return {
    exportedAt: new Date().toISOString(),
    targetUserId: cleanUid,
    counts: {
      hasMeaningfulAcademicProfile: Boolean(
        profile &&
          isLegacyOrActiveOwner(profile.userId, cleanUid) &&
          isMeaningfulProfile(profile),
      ),
      hasPreferences: Boolean(pref && isLegacyOrActiveOwner(pref.userId, cleanUid)),
      subjectsOwnedOrLegacy: ownedSubjects.length,
      subjectsForeignUuid: foreignSubjects.length,
      timetableBlocksOwnedOrLegacy: blocks.filter((b) =>
        isLegacyOrActiveOwner((b as { userId?: string }).userId, cleanUid),
      ).length,
      studySessionsOwnedOrLegacy: sessions.filter(
        (s) => s.source === 'user' && isLegacyOrActiveOwner(s.userId, cleanUid),
      ).length,
      goalsOwnedOrLegacy: goals.filter((g) => isLegacyOrActiveOwner(g.userId, cleanUid))
        .length,
      missionsOwnedOrLegacy: missions.filter((m) =>
        isLegacyOrActiveOwner(m.userId, cleanUid),
      ).length,
      quizAttemptsOwnedOrLegacy: quizzes.filter((q) =>
        isLegacyOrActiveOwner((q as { userId?: string }).userId, cleanUid),
      ).length,
      mistakesOwnedOrLegacy: mistakes.filter((m) =>
        isLegacyOrActiveOwner((m as { userId?: string }).userId, cleanUid),
      ).length,
      savedQuestionsOwnedOrLegacy: saved.filter((sq) =>
        isLegacyOrActiveOwner((sq as { userId?: string }).userId, cleanUid),
      ).length,
      revisionSchedulesOwnedOrLegacy: schedules.filter((rs) =>
        isLegacyOrActiveOwner((rs as { userId?: string }).userId, cleanUid),
      ).length,
      xpTransactionsOwnedOrLegacy: ownedXp.length,
      xpTotalOwnedOrLegacy: ownedXp.reduce((acc, tx) => acc + (tx.totalXp || 0), 0),
      achievementsOwnedOrLegacy: achievements.filter((a) =>
        isLegacyOrActiveOwner(a.userId, cleanUid),
      ).length,
      dailyStoriesOwnedOrLegacy: stories.filter((s) =>
        isLegacyOrActiveOwner(s.userId, cleanUid),
      ).length,
      dailySubjectTargetsOwnedOrLegacy: targets.filter((t) =>
        isLegacyOrActiveOwner(t.userId, cleanUid),
      ).length,
      studyActivityRecordsOwnedOrLegacy: activities.filter(
        (a) => a.durationMs > 0 && isLegacyOrActiveOwner(a.userId, cleanUid),
      ).length,
    },
    pendingSyncOutboxCount: useSyncStore.getState().pendingCount,
  };
}
