import { DEMO_USER_ID } from '@/lib/constants/app';
import { getActiveStorageUserNamespace } from '@/services/storage/versionedStore';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { AuthenticatedUserSummary } from '@/services/auth/authService';
import {
  mapRowToAcademicProfile,
  mapRowToDailyStory,
  mapRowToDailySubjectTarget,
  mapRowToGamificationProfile,
  mapRowToGoal,
  mapRowToMistakeEntry,
  mapRowToMission,
  mapRowToPreference,
  mapRowToQuizAttempt,
  mapRowToRevisionSchedule,
  mapRowToSavedQuestion,
  mapRowToStudyActivityRecord,
  mapRowToStudySession,
  mapRowToSubject,
  mapRowToTimetableBlock,
  mapRowToTopic,
  mapRowToXpTransaction,
} from '@/services/repositories/supabase/mappers';
import {
  dailySubjectStoriesStore,
  dailySubjectTargetsStore,
  consistencyPreferencesStore,
  comebackStateStore,
  gamificationAchievementsStore,
  gamificationLedgerStore,
  gamificationProfileStore,
  gamificationRewardsStore,
  goalsStore,
  mistakeNotebookStore,
  missionInstancesStore,
  onboardingProfileStore,
  preferenceStore,
  quizAttemptsStore,
  recordedSessionsStore,
  revisionSchedulesStore,
  savedQuestionsStore,
  studyActivityRecordsStore,
  subjectsStore,
  timetableBlocksStore,
  topicsStore,
} from '@/services/repositories';
import { reconcileSubjectCollection } from '@/services/subjects/subjectDeduplicator';
import type { Database } from '@/lib/supabase/database.types';
import type {
  DailySubjectStoryRecord,
  DailySubjectTarget,
  QuizAttemptRecord,
  StudentOnboardingProfile,
  StudyActivityRecord,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  XpTransactionRecord,
} from '@/types/domain';

type AcademicProfileRow = Database['public']['Tables']['academic_profiles']['Row'];
type StudySessionRow = Database['public']['Tables']['study_sessions']['Row'];
type StudyGoalRow = Database['public']['Tables']['study_goals']['Row'];
type UserPreferenceRow = Database['public']['Tables']['user_preferences']['Row'];
type UserSubjectRow = Database['public']['Tables']['user_subjects']['Row'];
type UserSubjectTopicRow = Database['public']['Tables']['user_subject_topics']['Row'];
type TimetableBlockRow = Database['public']['Tables']['timetable_blocks']['Row'];
type QuizAttemptRow = Database['public']['Tables']['quiz_attempts']['Row'];
type MissionInstanceRow = Database['public']['Tables']['mission_instances']['Row'];
type XpTransactionRow = Database['public']['Tables']['xp_transactions']['Row'];
type GamificationProfileRow = Database['public']['Tables']['gamification_profiles']['Row'];
type MistakeNotebookRow = Database['public']['Tables']['mistake_notebook_entries']['Row'];
type SavedQuestionRow = Database['public']['Tables']['saved_questions']['Row'];
type RevisionScheduleRow = Database['public']['Tables']['revision_schedules']['Row'];
type DailySubjectStoryRow = Database['public']['Tables']['daily_subject_stories']['Row'];
type DailySubjectTargetRow = Database['public']['Tables']['daily_subject_targets']['Row'];
type StudyActivityRecordRow = Database['public']['Tables']['study_activity_records']['Row'];

/**
 * Merge quiz state across devices using the freshest progress snapshot,
 * without allowing an in-progress copy to erase a finalized result.
 * When two completed results exist, the later submitted result wins.
 */
export function mergeRemoteQuizAttempts(
  local: QuizAttemptRecord[],
  remote: QuizAttemptRecord[],
): QuizAttemptRecord[] {
  const merged = new Map(local.map((attempt) => [attempt.id, attempt]));
  const finalized = (status: QuizAttemptRecord['status']) =>
    status === 'completed' || status === 'expired' || status === 'abandoned';
  const timestamp = (value: string | null | undefined) => {
    const parsed = value ? Date.parse(value) : NaN;
    return Number.isFinite(parsed) ? parsed : 0;
  };

  for (const incoming of remote) {
    const existing = merged.get(incoming.id);
    if (!existing) {
      merged.set(incoming.id, incoming);
      continue;
    }
    const remoteFinal = finalized(incoming.status);
    const localFinal = finalized(existing.status);
    if (remoteFinal !== localFinal) {
      if (remoteFinal) merged.set(incoming.id, incoming);
      continue;
    }
    const remoteTime = Math.max(
      timestamp(incoming.updatedAt),
      timestamp(incoming.submittedAt),
    );
    const localTime = Math.max(
      timestamp(existing.updatedAt),
      timestamp(existing.submittedAt),
    );
    if (remoteTime > localTime) {
      merged.set(incoming.id, incoming);
    }
  }
  return Array.from(merged.values());
}

function mergeByUpdatedAtOrId<T extends { id: string; updatedAt?: string }>(
  localItems: T[],
  remoteItems: T[],
): T[] {
  const merged = new Map<string, T>();
  for (const item of localItems) {
    merged.set(item.id, item);
  }
  for (const remote of remoteItems) {
    const existing = merged.get(remote.id);
    if (!existing) {
      merged.set(remote.id, remote);
      continue;
    }
    const localTime = existing.updatedAt ? Date.parse(existing.updatedAt) : 0;
    const remoteTime = remote.updatedAt ? Date.parse(remote.updatedAt) : 0;
    if (remoteTime >= localTime) {
      merged.set(remote.id, remote);
    }
  }
  return Array.from(merged.values());
}

function isMeaningfulAcademicProfile(
  profile: StudentOnboardingProfile | null | undefined,
): boolean {
  if (!profile) return false;
  if (profile.onboardingCompleted) return true;
  if (profile.examinations?.length) return true;
  if (profile.subjects?.length) return true;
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

function scoreAcademicProfileRichness(
  profile: StudentOnboardingProfile | null | undefined,
): number {
  if (!profile) return 0;
  let score = 0;
  if (profile.onboardingCompleted) score += 100;
  if (profile.examinations?.length) score += 20;
  if (profile.subjects?.length) score += 10 + profile.subjects.length;
  if (profile.education?.institutionName?.trim()) score += 10;
  if (profile.education?.educationStage && profile.education.educationStage !== 'other') {
    score += 10;
  }
  if (profile.goals?.dailyStudyMinutes) score += 10;
  if (profile.goals.personalMotivation?.trim()) score += 5;
  return score;
}

/**
 * Pulls the authenticated user's canonical academic profile, sessions, goals,
 * subjects, timetable blocks, quiz attempts, XP ledger, and preferences from Supabase
 * into the active local stores, resolving conflicts deterministically while never letting
 * empty server-trigger shells overwrite richer local records.
 */
export async function pullAndReconcileRemoteStudentData(
  authUser: AuthenticatedUserSummary,
): Promise<{ synced: boolean; pulledAcademicProfile: boolean }> {
  if (!isSupabaseConfigured()) {
    return { synced: false, pulledAcademicProfile: false };
  }

  const client = getSupabaseClient();
  if (
    !client ||
    typeof client.from !== 'function' ||
    !authUser.id ||
    authUser.id === DEMO_USER_ID
  ) {
    return { synced: false, pulledAcademicProfile: false };
  }

  // Capture the user namespace BEFORE the remote request. An old account's
  // responses must never write into a newly signed-in student's local cache.
  const startingNamespace = getActiveStorageUserNamespace();
  if (startingNamespace && startingNamespace !== authUser.id) {
    return { synced: false, pulledAcademicProfile: false };
  }

  let pulledAcademicProfile = false;

  try {
    const [
      academicRes,
      sessionsRes,
      goalsRes,
      missionsRes,
      prefsRes,
      subjectsRes,
      timetableRes,
      quizRes,
      xpRes,
      gamificationRes,
      mistakesRes,
      savedQuestionsRes,
      revisionSchedulesRes,
      dailyStoriesRes,
      dailyTargetsRes,
      studyActivitiesRes,
      topicsRes,
      moduleSnapshotRes,
    ] = await Promise.all([
      client
        .from('academic_profiles')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle(),
      client
        .from('study_sessions')
        .select('*')
        .eq('user_id', authUser.id),
      client
        .from('study_goals')
        .select('*')
        .eq('user_id', authUser.id),
      client
        .from('mission_instances')
        .select('*')
        .eq('user_id', authUser.id),
      client
        .from('user_preferences')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle(),
      client
        .from('user_subjects')
        .select('*')
        .eq('user_id', authUser.id),
      client
        .from('timetable_blocks')
        .select('*')
        .eq('user_id', authUser.id),
      client
        .from('quiz_attempts')
        .select('*')
        .eq('user_id', authUser.id),
      client
        .from('xp_transactions')
        .select('*')
        .eq('user_id', authUser.id),
      client
        .from('gamification_profiles')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle(),
      Promise.resolve(
        client
          .from('mistake_notebook_entries')
          ?.select?.('*')
          ?.eq?.('user_id', authUser.id) ?? { data: [] },
      ).catch(() => ({ data: [] })),
      Promise.resolve(
        client
          .from('saved_questions')
          ?.select?.('*')
          ?.eq?.('user_id', authUser.id) ?? { data: [] },
      ).catch(() => ({ data: [] })),
      Promise.resolve(
        client
          .from('revision_schedules')
          ?.select?.('*')
          ?.eq?.('user_id', authUser.id) ?? { data: [] },
      ).catch(() => ({ data: [] })),
      Promise.resolve(
        client
          .from('daily_subject_stories')
          ?.select?.('*')
          ?.eq?.('user_id', authUser.id) ?? { data: [] },
      ).catch(() => ({ data: [] })),
      Promise.resolve(
        client
          .from('daily_subject_targets')
          ?.select?.('*')
          ?.eq?.('user_id', authUser.id) ?? { data: [] },
      ).catch(() => ({ data: [] })),
      Promise.resolve(
        client
          .from('study_activity_records')
          ?.select?.('*')
          ?.eq?.('user_id', authUser.id) ?? { data: [] },
      ).catch(() => ({ data: [] })),
      Promise.resolve(
        client
          .from('user_subject_topics')
          ?.select?.('*')
          ?.eq?.('user_id', authUser.id) ?? { data: [] },
      ).catch(() => ({ data: [] })),
      Promise.resolve(
        (client as unknown as {
          from: (name: string) => {
            select: (columns: string) => {
              eq: (column: string, value: string) => Promise<{
                data: Array<{ module_key: string; payload: unknown; client_updated_at: string }> | null;
                error: { message: string } | null;
              }>;
            };
          };
        }).from('user_module_snapshots')
          .select('module_key,payload,client_updated_at')
          .eq('user_id', authUser.id),
      ).catch(() => ({ data: null, error: null })),
    ]);

    // Authentication can change while the network is in flight. Reject
    // the entire obsolete response before writing any user-scoped stores.
    if (getActiveStorageUserNamespace() !== startingNamespace) {
      return { synced: false, pulledAcademicProfile: false };
    }

    // Settings with no older dedicated cloud table are restored by a
    // small user-owned RLS-backed snapshot table. Newer offline local changes
    // win; a fresh device adopts the server snapshot. Never import a
    // snapshot belonging to a different authenticated account.
    const moduleRows = (moduleSnapshotRes.data ?? []) as Array<{
      module_key: string;
      payload: unknown;
      client_updated_at: string;
    }>;
    const timestamp = (value: string | null | undefined) => {
      const parsed = value ? Date.parse(value) : NaN;
      return Number.isFinite(parsed) ? parsed : 0;
    };
    for (const row of moduleRows) {
      const snapshot = row.payload;
      if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) continue;
      const data = snapshot as Record<string, unknown>;
      if (data.userId && data.userId !== authUser.id) continue;
      if (row.module_key === 'consistency.preferences') {
        const local = consistencyPreferencesStore.read();
        if (!local || local.userId !== authUser.id ||
            timestamp(row.client_updated_at) >= timestamp(local.updatedAt)) {
          consistencyPreferencesStore.write({
            ...data,
            userId: authUser.id,
            updatedAt: row.client_updated_at,
          } as unknown as NonNullable<ReturnType<typeof consistencyPreferencesStore.read>>);
        }
      } else if (row.module_key === 'consistency.comeback') {
        const local = comebackStateStore.read();
        if (!local || local.userId !== authUser.id ||
            timestamp(row.client_updated_at) >= timestamp(local.updatedAt)) {
          comebackStateStore.write({
            ...data,
            userId: authUser.id,
            updatedAt: row.client_updated_at,
          } as unknown as NonNullable<ReturnType<typeof comebackStateStore.read>>);
        }
      }
    }

    const remoteAcademic = academicRes.data as AcademicProfileRow | null;
    if (remoteAcademic) {
      const mappedRemote = mapRowToAcademicProfile(remoteAcademic);
      const localProfile = onboardingProfileStore.read();
      const localBelongsToDifferentUser = Boolean(
        localProfile?.userId &&
          localProfile.userId !== authUser.id &&
          localProfile.userId !== DEMO_USER_ID,
      );
      const localUpdated = localProfile?.updatedAt
        ? Date.parse(localProfile.updatedAt)
        : 0;
      const remoteUpdated = mappedRemote.updatedAt
        ? Date.parse(mappedRemote.updatedAt)
        : 0;

      const remoteMeaningful = isMeaningfulAcademicProfile(mappedRemote);
      const localMeaningful =
        !localBelongsToDifferentUser && isMeaningfulAcademicProfile(localProfile);
      const localRichness = localBelongsToDifferentUser
        ? 0
        : scoreAcademicProfileRichness(localProfile);
      const remoteRichness = scoreAcademicProfileRichness(mappedRemote);

      const shouldAdoptRemote =
        !localProfile ||
        localBelongsToDifferentUser ||
        (!localMeaningful && remoteMeaningful) ||
        (remoteMeaningful && remoteUpdated >= localUpdated && remoteRichness >= localRichness * 0.8);

      if (shouldAdoptRemote) {
        const reconciledProfile: StudentOnboardingProfile = {
          ...mappedRemote,
          userId: authUser.id,
          fullName:
            mappedRemote.fullName?.trim() || authUser.fullName || 'Student',
          displayName:
            mappedRemote.displayName?.trim() ||
            authUser.fullName ||
            'Student',
        };
        onboardingProfileStore.write(reconciledProfile);
        pulledAcademicProfile = true;
      }
    }

    const remoteSessionsRows = (sessionsRes.data ?? []) as StudySessionRow[];
    if (remoteSessionsRows.length > 0) {
      const localSessions = recordedSessionsStore.read() ?? [];
      const mappedRemoteSessions = remoteSessionsRows.map((row) => ({
        ...mapRowToStudySession(row),
        userId: authUser.id,
      }));
      recordedSessionsStore.write(
        mergeByUpdatedAtOrId(localSessions, mappedRemoteSessions),
      );
    }

    const remoteGoalRows = (goalsRes.data ?? []) as StudyGoalRow[];
    if (remoteGoalRows.length > 0) {
      const localGoals = goalsStore.read() ?? [];
      const mappedGoals = remoteGoalRows.map((row) => ({
        ...mapRowToGoal(row),
        userId: authUser.id,
      }));
      goalsStore.write(mergeByUpdatedAtOrId(localGoals, mappedGoals));
    }

    // Missions must survive switching devices, including dismissed and
    // already-completed statuses. They were previously uploaded but not pulled.
    const remoteMissions = (missionsRes.data ?? []) as MissionInstanceRow[];
    if (remoteMissions.length > 0) {
      const localMissions = missionInstancesStore.read() ?? [];
      const mappedMissions = remoteMissions.map((row) => ({
        ...mapRowToMission(row),
        userId: authUser.id,
      }));
      missionInstancesStore.write(
        mergeByUpdatedAtOrId(localMissions, mappedMissions),
      );
    }

    const remoteQuizRows = (quizRes.data ?? []) as QuizAttemptRow[];
    if (remoteQuizRows.length > 0) {
      const localQuizzes = quizAttemptsStore.read() ?? [];
      const mappedQuizzes = remoteQuizRows.map(mapRowToQuizAttempt);
      quizAttemptsStore.write(mergeRemoteQuizAttempts(localQuizzes, mappedQuizzes));
    }

    const remotePref = prefsRes.data as UserPreferenceRow | null;
    if (remotePref) {
      const mappedPref = mapRowToPreference(remotePref);
      const localPref = preferenceStore.read();
      const localPrefTime = localPref?.updatedAt ? Date.parse(localPref.updatedAt) : 0;
      const remotePrefTime = mappedPref.updatedAt ? Date.parse(mappedPref.updatedAt) : 0;
      if (!localPref || remotePrefTime >= localPrefTime) {
        preferenceStore.write({ ...mappedPref, userId: authUser.id });
      }
    }

    const remoteSubjects = (subjectsRes.data ?? []) as UserSubjectRow[];
    let mergedSubjectIdMap: Record<string, string> = {};
    if (remoteSubjects.length > 0 || (subjectsStore.read()?.length ?? 0) > 0) {
      const localSubjects = subjectsStore.read() ?? [];
      const mappedSubjects = remoteSubjects.map((row) => ({
        ...mapRowToSubject(row),
        userId: authUser.id,
      }));
      const mergedSubjects =
        remoteSubjects.length > 0
          ? mergeByUpdatedAtOrId(localSubjects, mappedSubjects)
          : localSubjects;
      const dedupeResult = reconcileSubjectCollection(mergedSubjects, authUser.id, {
        preserveMissingActiveState: true,
      });
      mergedSubjectIdMap = dedupeResult.mergedSubjectIds;
      if (remoteSubjects.length > 0 || dedupeResult.changed) {
        subjectsStore.write(dedupeResult.subjects);
      }
    }

    const remoteTopics = (topicsRes.data ?? []) as UserSubjectTopicRow[];
    if (remoteTopics.length > 0) {
      const localTopics = topicsStore.read() ?? [];
      const mappedTopics = remoteTopics.map((row) => {
        const mapped = mapRowToTopic(row);
        return {
          ...mapped,
          subjectId: mergedSubjectIdMap[mapped.subjectId] ?? mapped.subjectId,
        };
      });
      topicsStore.write(mergeByUpdatedAtOrId(localTopics, mappedTopics));
    }

    const remoteTimetable = (timetableRes.data ?? []) as TimetableBlockRow[];
    if (remoteTimetable.length > 0) {
      const localBlocks = timetableBlocksStore.read() ?? [];
      const mappedBlocks = remoteTimetable.map((row) => ({
        ...mapRowToTimetableBlock(row),
        userId: authUser.id,
      }));
      timetableBlocksStore.write(mergeByUpdatedAtOrId(localBlocks, mappedBlocks));
    }

    const remoteMistakes = (mistakesRes.data ?? []) as MistakeNotebookRow[];
    if (remoteMistakes.length > 0) {
      const localMistakes = mistakeNotebookStore.read() ?? [];
      const mappedMistakes = remoteMistakes.map((row) => ({
        ...mapRowToMistakeEntry(row),
        userId: authUser.id,
      }));
      mistakeNotebookStore.write(mergeByUpdatedAtOrId(localMistakes, mappedMistakes));
    }

    const remoteSaved = (savedQuestionsRes.data ?? []) as SavedQuestionRow[];
    if (remoteSaved.length > 0) {
      const localSaved = savedQuestionsStore.read() ?? [];
      const mappedSaved = remoteSaved.map((row) => ({
        ...mapRowToSavedQuestion(row),
        userId: authUser.id,
      }));
      savedQuestionsStore.write(mergeByUpdatedAtOrId(localSaved, mappedSaved));
    }

    const remoteSchedules = (revisionSchedulesRes.data ?? []) as RevisionScheduleRow[];
    if (remoteSchedules.length > 0) {
      const localSchedules = revisionSchedulesStore.read() ?? [];
      const mappedSchedules = remoteSchedules.map((row) => ({
        ...mapRowToRevisionSchedule(row),
        userId: authUser.id,
      }));
      revisionSchedulesStore.write(
        mergeByUpdatedAtOrId(localSchedules, mappedSchedules),
      );
    }

    const remoteXp = (xpRes.data ?? []) as XpTransactionRow[];
    if (remoteXp.length > 0) {
      const localXp = gamificationLedgerStore.read() ?? [];
      const mergedXp = new Map<string, XpTransactionRecord>(
        localXp.map((tx) => [tx.eventId, tx]),
      );
      for (const row of remoteXp) {
        const mapped = mapRowToXpTransaction(row);
        if (!mergedXp.has(mapped.eventId)) {
          mergedXp.set(mapped.eventId, { ...mapped, userId: authUser.id });
        }
      }
      gamificationLedgerStore.write(Array.from(mergedXp.values()));
    }

    const remoteGamification = gamificationRes.data as GamificationProfileRow | null;
    if (remoteGamification) {
      const mappedGam = mapRowToGamificationProfile(remoteGamification);
      if (mappedGam.unlockedAchievements.length > 0) {
        const localAch = gamificationAchievementsStore.read() ?? [];
        const mergedAch = new Map<string, UnlockedAchievementRecord>(
          localAch.map((a) => [a.achievementId, a]),
        );
        for (const a of mappedGam.unlockedAchievements) {
          if (a.achievementId && !mergedAch.has(a.achievementId)) {
            mergedAch.set(a.achievementId, { ...a, userId: authUser.id });
          }
        }
        gamificationAchievementsStore.write(Array.from(mergedAch.values()));
      }
      if (mappedGam.unlockedRewards.length > 0) {
        const localRew = gamificationRewardsStore.read() ?? [];
        const mergedRew = new Map<string, UnlockedRewardRecord>(
          localRew.map((r) => [r.rewardId, r]),
        );
        for (const r of mappedGam.unlockedRewards) {
          if (r.rewardId && !mergedRew.has(r.rewardId)) {
            mergedRew.set(r.rewardId, { ...r, userId: authUser.id });
          }
        }
        gamificationRewardsStore.write(Array.from(mergedRew.values()));
      }
      const remoteP = mappedGam.personalization;
      const remoteHasPersonalization = Boolean(
        remoteP &&
          (remoteP.displayName?.trim() ||
            remoteP.bioStatus?.trim() ||
            remoteP.avatar ||
            remoteP.avatarId ||
            remoteP.equippedTitleId ||
            remoteP.equippedProfileThemeId ||
            remoteP.equippedThemePackId ||
            remoteP.equippedEnvironmentId ||
            remoteP.showcaseAchievementIds?.length ||
            remoteP.favoriteSubjectIds?.length),
      );
      if (remoteHasPersonalization && remoteP) {
        const localGamProfile = gamificationProfileStore.read();
        const localBelongsToDifferentUser = Boolean(
          localGamProfile?.userId &&
            localGamProfile.userId !== authUser.id &&
            localGamProfile.userId !== DEMO_USER_ID,
        );
        const localTime =
          !localBelongsToDifferentUser && localGamProfile?.updatedAt
            ? Date.parse(localGamProfile.updatedAt)
            : 0;
        const remoteTime = mappedGam.updatedAt
          ? Date.parse(mappedGam.updatedAt)
          : remoteP.updatedAt
            ? Date.parse(remoteP.updatedAt)
            : 0;
        const localIsUninitialized =
          !localGamProfile || localBelongsToDifferentUser || localTime === 0;
        if (localIsUninitialized || remoteTime >= localTime) {
          const baseLocal = localBelongsToDifferentUser ? undefined : localGamProfile;
          gamificationProfileStore.write({
            ...baseLocal,
            ...remoteP,
            avatar: remoteP.avatar ?? baseLocal?.avatar,
            avatarId: remoteP.avatarId ?? baseLocal?.avatarId,
            equippedProfileThemeId:
              remoteP.equippedProfileThemeId ?? baseLocal?.equippedProfileThemeId,
            equippedThemePackId:
              remoteP.equippedThemePackId ?? baseLocal?.equippedThemePackId,
            equippedEnvironmentId:
              remoteP.equippedEnvironmentId ?? baseLocal?.equippedEnvironmentId,
            displayName:
              remoteP.displayName?.trim() || baseLocal?.displayName || authUser.fullName,
            bioStatus: remoteP.bioStatus?.trim() || baseLocal?.bioStatus || '',
            equippedTitleId: remoteP.equippedTitleId ?? baseLocal?.equippedTitleId,
            favoriteSubjectIds:
              remoteP.favoriteSubjectIds?.length
                ? remoteP.favoriteSubjectIds
                : (baseLocal?.favoriteSubjectIds ?? []),
            showcaseAchievementIds:
              remoteP.showcaseAchievementIds?.length
                ? remoteP.showcaseAchievementIds
                : (baseLocal?.showcaseAchievementIds ?? []),
            updatedAt:
              remoteP.updatedAt ||
              mappedGam.updatedAt ||
              new Date().toISOString(),
            userId: authUser.id,
          });
        }
      }
    }

    const remoteDailyStories = (dailyStoriesRes.data ?? []) as DailySubjectStoryRow[];
    if (remoteDailyStories.length > 0) {
      const localStories = dailySubjectStoriesStore.read() ?? [];
      const mappedStories: DailySubjectStoryRecord[] = remoteDailyStories.map((row) => ({
        ...mapRowToDailyStory(row),
        userId: authUser.id,
      }));
      dailySubjectStoriesStore.write(
        mergeByUpdatedAtOrId(localStories, mappedStories).map((story) => ({
          ...story,
          subjectId: mergedSubjectIdMap[story.subjectId] ?? story.subjectId,
        })),
      );
    }

    const remoteDailyTargets = (dailyTargetsRes.data ?? []) as DailySubjectTargetRow[];
    if (remoteDailyTargets.length > 0) {
      const localTargets = dailySubjectTargetsStore.read() ?? [];
      const mappedTargets: DailySubjectTarget[] = remoteDailyTargets.map((row) => ({
        ...mapRowToDailySubjectTarget(row),
        userId: authUser.id,
      }));
      dailySubjectTargetsStore.write(
        mergeByUpdatedAtOrId(localTargets, mappedTargets).map((t) => ({
          ...t,
          subjectId: mergedSubjectIdMap[t.subjectId] ?? t.subjectId,
        })),
      );
    }

    const remoteActivities = (studyActivitiesRes.data ?? []) as StudyActivityRecordRow[];
    if (remoteActivities.length > 0) {
      const localActivities = studyActivityRecordsStore.read() ?? [];
      const mergedByIdempotency = new Map<string, StudyActivityRecord>();
      for (const act of localActivities) {
        mergedByIdempotency.set(act.idempotencyKey || act.id, act);
      }
      for (const row of remoteActivities) {
        const mapped: StudyActivityRecord = {
          ...mapRowToStudyActivityRecord(row),
          userId: authUser.id,
        };
        const key = mapped.idempotencyKey || mapped.id;
        const existing = mergedByIdempotency.get(key);
        if (!existing || Date.parse(mapped.updatedAt) >= Date.parse(existing.updatedAt)) {
          mergedByIdempotency.set(key, {
            ...mapped,
            subjectId: mapped.subjectId
              ? (mergedSubjectIdMap[mapped.subjectId] ?? mapped.subjectId)
              : undefined,
          });
        }
      }
      studyActivityRecordsStore.write(Array.from(mergedByIdempotency.values()));
    }

    // Repoint any dependent local records referencing retired duplicate subject IDs
    if (Object.keys(mergedSubjectIdMap).length > 0) {
      const currentSessions = recordedSessionsStore.read() ?? [];
      let sessDirty = false;
      const nextSessions = currentSessions.map((s) => {
        const mappedId = mergedSubjectIdMap[s.subjectId];
        if (!mappedId) return s;
        sessDirty = true;
        return { ...s, subjectId: mappedId };
      });
      if (sessDirty) recordedSessionsStore.write(nextSessions);

      const currentBlocks = timetableBlocksStore.read() ?? [];
      let blkDirty = false;
      const nextBlocks = currentBlocks.map((b) => {
        const mappedId = mergedSubjectIdMap[b.subjectId];
        if (!mappedId) return b;
        blkDirty = true;
        return { ...b, subjectId: mappedId };
      });
      if (blkDirty) timetableBlocksStore.write(nextBlocks);

      const currentGoals = goalsStore.read() ?? [];
      let goalDirty = false;
      const nextGoals = currentGoals.map((g) => {
        if (!g.subjectId || !mergedSubjectIdMap[g.subjectId]) return g;
        goalDirty = true;
        return { ...g, subjectId: mergedSubjectIdMap[g.subjectId] };
      });
      if (goalDirty) goalsStore.write(nextGoals);

      const currentQuizzes = quizAttemptsStore.read() ?? [];
      let quizDirty = false;
      const nextQuizzes = currentQuizzes.map((q) => {
        const origIds = q.config?.subjectIds ?? [];
        const remapped = Array.from(
          new Set(origIds.map((id) => mergedSubjectIdMap[id] ?? id)),
        );
        if (
          remapped.length === origIds.length &&
          remapped.every((id, idx) => id === origIds[idx])
        ) {
          return q;
        }
        quizDirty = true;
        return { ...q, config: { ...q.config, subjectIds: remapped } };
      });
      if (quizDirty) quizAttemptsStore.write(nextQuizzes);

      const currentGamProfile = gamificationProfileStore.read();
      if (currentGamProfile?.favoriteSubjectIds?.length) {
        const remappedFavs = Array.from(
          new Set(
            currentGamProfile.favoriteSubjectIds.map(
              (id) => mergedSubjectIdMap[id] ?? id,
            ),
          ),
        );
        if (
          remappedFavs.length !== currentGamProfile.favoriteSubjectIds.length ||
          remappedFavs.some(
            (id, idx) => id !== currentGamProfile.favoriteSubjectIds[idx],
          )
        ) {
          gamificationProfileStore.write({
            ...currentGamProfile,
            favoriteSubjectIds: remappedFavs,
          });
        }
      }

      const currentTargets = dailySubjectTargetsStore.read() ?? [];
      let tgtDirty = false;
      const nextTargets = currentTargets.map((t) => {
        const mappedId = mergedSubjectIdMap[t.subjectId];
        if (!mappedId) return t;
        tgtDirty = true;
        return { ...t, subjectId: mappedId };
      });
      if (tgtDirty) dailySubjectTargetsStore.write(nextTargets);

      const currentActivities = studyActivityRecordsStore.read() ?? [];
      let actDirty = false;
      const nextActivities = currentActivities.map((a) => {
        if (!a.subjectId || !mergedSubjectIdMap[a.subjectId]) return a;
        actDirty = true;
        return { ...a, subjectId: mergedSubjectIdMap[a.subjectId] };
      });
      if (actDirty) studyActivityRecordsStore.write(nextActivities);
    }

    return { synced: true, pulledAcademicProfile };
  } catch {
    return { synced: false, pulledAcademicProfile: false };
  }
}
