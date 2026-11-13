import { DEMO_USER_ID } from '@/lib/constants/app';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { AuthenticatedUserSummary } from '@/services/auth/authService';
import {
  mapRowToAcademicProfile,
  mapRowToGamificationProfile,
  mapRowToGoal,
  mapRowToPreference,
  mapRowToQuizAttempt,
  mapRowToStudySession,
  mapRowToSubject,
  mapRowToTimetableBlock,
  mapRowToXpTransaction,
} from '@/services/repositories/supabase/mappers';
import {
  gamificationAchievementsStore,
  gamificationLedgerStore,
  gamificationProfileStore,
  gamificationRewardsStore,
  goalsStore,
  onboardingProfileStore,
  preferenceStore,
  quizAttemptsStore,
  recordedSessionsStore,
  subjectsStore,
  timetableBlocksStore,
} from '@/services/repositories';
import type { Database } from '@/lib/supabase/database.types';
import type {
  StudentOnboardingProfile,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  XpTransactionRecord,
} from '@/types/domain';

type AcademicProfileRow = Database['public']['Tables']['academic_profiles']['Row'];
type StudySessionRow = Database['public']['Tables']['study_sessions']['Row'];
type StudyGoalRow = Database['public']['Tables']['study_goals']['Row'];
type UserPreferenceRow = Database['public']['Tables']['user_preferences']['Row'];
type UserSubjectRow = Database['public']['Tables']['user_subjects']['Row'];
type TimetableBlockRow = Database['public']['Tables']['timetable_blocks']['Row'];
type QuizAttemptRow = Database['public']['Tables']['quiz_attempts']['Row'];
type XpTransactionRow = Database['public']['Tables']['xp_transactions']['Row'];
type GamificationProfileRow = Database['public']['Tables']['gamification_profiles']['Row'];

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
  if (profile.examinations?.selectedExamIds?.length) return true;
  if (profile.subjects?.length) return true;
  if (
    profile.education?.educationStage &&
    profile.education.educationStage !== 'aspirant'
  ) {
    return true;
  }
  if (profile.goals?.dailyStudyMinutes || profile.goals?.weeklyStudyMinutes) {
    return true;
  }
  return Boolean(profile.personalMotivation?.trim());
}

function scoreAcademicProfileRichness(
  profile: StudentOnboardingProfile | null | undefined,
): number {
  if (!profile) return 0;
  let score = 0;
  if (profile.onboardingCompleted) score += 100;
  if (profile.examinations?.selectedExamIds?.length) score += 20;
  if (profile.subjects?.length) score += 10 + profile.subjects.length;
  if (profile.education?.institutionName?.trim()) score += 10;
  if (profile.education?.educationStage && profile.education.educationStage !== 'aspirant') {
    score += 10;
  }
  if (profile.goals?.dailyStudyMinutes) score += 10;
  if (profile.personalMotivation?.trim()) score += 5;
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

  let pulledAcademicProfile = false;

  try {
    const [
      academicRes,
      sessionsRes,
      goalsRes,
      prefsRes,
      subjectsRes,
      timetableRes,
      quizRes,
      xpRes,
      gamificationRes,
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
    ]);

    const remoteAcademic = academicRes.data as AcademicProfileRow | null;
    if (remoteAcademic) {
      const mappedRemote = mapRowToAcademicProfile(remoteAcademic);
      const localProfile = onboardingProfileStore.read();
      const localUpdated = localProfile?.updatedAt
        ? Date.parse(localProfile.updatedAt)
        : 0;
      const remoteUpdated = mappedRemote.updatedAt
        ? Date.parse(mappedRemote.updatedAt)
        : 0;

      const remoteMeaningful = isMeaningfulAcademicProfile(mappedRemote);
      const localMeaningful = isMeaningfulAcademicProfile(localProfile);
      const localRichness = scoreAcademicProfileRichness(localProfile);
      const remoteRichness = scoreAcademicProfileRichness(mappedRemote);

      const shouldAdoptRemote =
        !localProfile ||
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

    const remoteQuizRows = (quizRes.data ?? []) as QuizAttemptRow[];
    if (remoteQuizRows.length > 0) {
      const localQuizzes = quizAttemptsStore.read() ?? [];
      const mappedQuizzes = remoteQuizRows.map(mapRowToQuizAttempt);
      const mergedQuizzes = new Map(localQuizzes.map((q) => [q.id, q]));
      for (const rq of mappedQuizzes) {
        const existing = mergedQuizzes.get(rq.id);
        if (!existing) {
          mergedQuizzes.set(rq.id, rq);
        } else if (existing.status === 'in_progress' && rq.status !== 'in_progress') {
          mergedQuizzes.set(rq.id, rq);
        }
      }
      quizAttemptsStore.write(Array.from(mergedQuizzes.values()));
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
    if (remoteSubjects.length > 0) {
      const localSubjects = subjectsStore.read() ?? [];
      const mappedSubjects = remoteSubjects.map((row) => ({
        ...mapRowToSubject(row),
        userId: authUser.id,
      }));
      subjectsStore.write(mergeByUpdatedAtOrId(localSubjects, mappedSubjects));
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
            remoteP.equippedTitleId ||
            remoteP.showcaseAchievementIds?.length ||
            remoteP.favoriteSubjectIds?.length),
      );
      if (remoteHasPersonalization && remoteP) {
        const localGamProfile = gamificationProfileStore.read();
        const localTime = localGamProfile?.updatedAt ? Date.parse(localGamProfile.updatedAt) : 0;
        const remoteTime = mappedGam.updatedAt ? Date.parse(mappedGam.updatedAt) : 0;
        if (!localGamProfile || remoteTime >= localTime) {
          gamificationProfileStore.write({
            ...localGamProfile,
            ...remoteP,
            displayName: remoteP.displayName?.trim() || localGamProfile?.displayName || authUser.fullName,
            bioStatus: remoteP.bioStatus?.trim() || localGamProfile?.bioStatus || '',
            equippedTitleId: remoteP.equippedTitleId ?? localGamProfile?.equippedTitleId,
            favoriteSubjectIds:
              remoteP.favoriteSubjectIds?.length
                ? remoteP.favoriteSubjectIds
                : (localGamProfile?.favoriteSubjectIds ?? []),
            showcaseAchievementIds:
              remoteP.showcaseAchievementIds?.length
                ? remoteP.showcaseAchievementIds
                : (localGamProfile?.showcaseAchievementIds ?? []),
            userId: authUser.id,
          });
        }
      }
    }

    return { synced: true, pulledAcademicProfile };
  } catch {
    return { synced: false, pulledAcademicProfile: false };
  }
}
