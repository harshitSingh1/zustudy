import { hasUsableAnswer } from '@/services/league/knockoutReview';
import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  computeLiveMatchState,
  computeRandomizedMatchmakingWaitMs,
  createKnockoutMatchRecord,
  createMatchmakingQueueEntry,
  finalizeKnockoutMatch,
  KNOCKOUT_COUNTDOWN_DURATION_MS,
  resolveMatchLifecyclePhase,
  submitPlayerKnockoutAnswer,
} from '@/services/league/knockoutMatchEngine';
import { loadSpeedMathsQuestionsForKnockout } from '@/services/league/leagueQuestionPool';
import {
  getLeagueTierProgress,
  getLeagueTierName,
  INITIAL_LEAGUE_RATING,
  INITIAL_LEAGUE_TIER,
} from '@/services/league/leagueRatingEngine';
import {
  generateLeagueUuid,
  isLeagueUuid,
  leagueRepository,
} from '@/services/league/leagueRepository';
import { getSupabaseClient } from '@/lib/supabase/client';
import { beginSecureLeagueAttempt, fetchRankedLeagueQuestions, submitRankedLeague, isSecureLeagueAvailable } from '@/services/league/leagueExamSecurity';
import {
  selectCalibratedVirtualOpponent,
  TIER_SKILL_PROFILES,
  type HistoricalMatchPerformanceSignal,
} from '@/services/league/virtualOpponentEngine';
import {
  buildLeagueSeasonLeaderboard,
  createDefaultLeagueSeason,
  saveLeagueParticipationResponse,
  startOrResumeLeagueParticipation,
  submitLeagueParticipation,
} from '@/services/league/zustudyLeagueEngine';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { commerceRepository } from '@/services/commerce/commerceRepository';
import type {
  KnockoutMatchEndReason,
  KnockoutMatchRecord,
  LeagueModeTab,
  LeagueProfileRecord,
  LeagueSeasonAvailability,
  LeagueTierName,
  LeagueTierProgress,
  MatchLifecycleState,
  MatchmakingQueueRecord,
  VirtualOpponentAdminConfig,
  VirtualOpponentRecord,
  VirtualOpponentSkillProfile,
  ZustudyLeagueLeaderboardEntry,
  ZustudyLeagueParticipationRecord,
  ZustudyLeagueSeasonRecord,
  ZustudyLeagueStatus,
  ZustudyLeagueType,
} from '@/types/league';

function resolveCurrentUserIdentity(): {
  userId: string;
  displayName: string | null;
} {
  const authUser = useAuthStore.getState().user;
  const onboardingName =
    useOnboardingStore.getState().savedCompletedProfile?.fullName ??
    useOnboardingStore.getState().profile?.fullName ??
    null;

  return {
    userId: authUser?.id || DEMO_USER_ID,
    displayName: authUser?.fullName || onboardingName || 'Student',
  };
}

function serverPracticeOpponent(row: Record<string, unknown>, player: LeagueProfileRecord): VirtualOpponentRecord {
  const id = String(row.virtual_opponent_id ?? '');
  const studentId = String(row.participant_two_student_id ?? '');
  if (!id || !studentId) throw new Error('Server practice opponent identity missing');
  // Live state supplies the authoritative rating and answers immediately after
  // construction. Never select a different local identity for a server match.
  const rating = player.rating;
  const tier = getLeagueTierName(rating);
  return { id, studentId, displayIdentity: studentId, rating, tier, skillProfile: {...TIER_SKILL_PROFILES[tier]}, isActive: true, createdAt: String(row.created_at ?? new Date().toISOString()) };
}

function buildHistoricalSignal(
  recentMatches: readonly KnockoutMatchRecord[],
): HistoricalMatchPerformanceSignal | undefined {
  const completed = recentMatches
    .filter((m) => m.status === 'completed' && m.finalSummary?.playerOne)
    .slice(0, 8);
  if (completed.length === 0) return undefined;

  let totalAttempted = 0;
  let totalCorrect = 0;
  for (const m of completed) {
    const p1 = m.finalSummary!.playerOne;
    totalAttempted += p1.attemptedCount;
    totalCorrect += p1.correctCount;
  }

  return {
    matchesPlayed: completed.length,
    recentAverageAttempted: totalAttempted / completed.length,
    recentAverageAccuracy:
      totalAttempted > 0 ? totalCorrect / totalAttempted : 0.55,
  };
}

const DEFAULT_PROFILE: LeagueProfileRecord = {
  userId: DEMO_USER_ID,
  studentId: 'student400',
  rating: INITIAL_LEAGUE_RATING,
  tier: INITIAL_LEAGUE_TIER,
  wins: 0,
  losses: 0,
  draws: 0,
  createdAt: '2026-01-15T08:00:00.000Z',
  updatedAt: '2026-01-15T08:00:00.000Z',
};

const DEFAULT_AVAILABILITY: LeagueSeasonAvailability = {
  weeklyAvailable: true,
  biweeklyAvailable: true,
  adminWarnings: [],
};

// Module-level single-flight locks preventing race conditions from rapid clicks or overlapping 250ms ticks
let startMatchmakingPromise: Promise<MatchmakingQueueRecord> | null = null;
let pollTickInFlight = false;
let answerSubmitInFlight = false;
let finalizeInFlightPromise: Promise<KnockoutMatchRecord | null> | null = null;
let playAgainInFlight = false;
let remoteMatchPollInFlight = false;
let lastRemoteMatchPollAt = 0;
function isServerMatch(match: KnockoutMatchRecord): boolean {
  return Boolean(getSupabaseClient()) && isLeagueUuid(match.id) && isLeagueUuid(match.participantOneId);
}


interface LeagueStoreState {
  isHydrated: boolean;
  isLoading: boolean;
  isRefreshingLeaderboard: boolean;
  error: string | null;
  syncError: string | null;

  modeTab: LeagueModeTab;
  profile: LeagueProfileRecord;
  leaderboardProfiles: LeagueProfileRecord[];
  tierProgress: LeagueTierProgress;
  recentMatches: KnockoutMatchRecord[];

  // Server-authoritative 10-state 1v1 Knockout lifecycle
  matchLifecycleState: MatchLifecycleState;
  matchmakingPhase: 'idle' | 'searching_real' | 'expanding_pool' | 'matched_real' | 'matched_bot';
  matchmakingElapsedSeconds: number;
  isStartingMatchmaking: boolean;
  isSubmittingAnswer: boolean;
  isProcessingResult: boolean;
  activeQueueEntry: MatchmakingQueueRecord | null;
  activeMatch: KnockoutMatchRecord | null;
  completedMatchForResult: KnockoutMatchRecord | null;

  // ZUSTUDY League state
  seasons: ZustudyLeagueSeasonRecord[];
  seasonAvailability: LeagueSeasonAvailability;
  participations: ZustudyLeagueParticipationRecord[];
  activeLeagueParticipation: ZustudyLeagueParticipationRecord | null;
  activeLeagueSeason: ZustudyLeagueSeasonRecord | null;
  selectedLeaderboardSeasonId: string | null;

  // Admin state
  virtualOpponents: VirtualOpponentRecord[];
  virtualConfig: VirtualOpponentAdminConfig;

  setModeTab: (tab: LeagueModeTab) => void;
  hydrateLeagueHub: (overrideIdentity?: {
    userId?: string;
    displayName?: string | null;
  }) => Promise<LeagueProfileRecord>;
  refreshSharedLeaderboards: () => Promise<void>;

  // 1v1 Matchmaking & Match actions
  startMatchmaking: (options?: {
    waitDurationMs?: number;
    nowMs?: number;
    idempotencyKey?: string;
    forceFresh?: boolean;
  }) => Promise<MatchmakingQueueRecord>;
  cancelMatchmaking: () => Promise<void>;
  pollMatchmakingTick: (
    nowMs?: number,
    options?: { countdownDurationMs?: number },
  ) => Promise<KnockoutMatchRecord | null>;
  submitKnockoutAnswer: (params: {
    questionIndex: number;
    selectedOptionId: string | null;
    responseTimeMs?: number;
    nowMs?: number;
  }) => Promise<KnockoutMatchRecord | null>;
  tickActiveMatch: (nowMs?: number) => Promise<KnockoutMatchRecord | null>;
  forfeitActiveMatch: (nowMs?: number) => Promise<KnockoutMatchRecord | null>;
  playAgain: (options?: {
    waitDurationMs?: number;
    nowMs?: number;
  }) => Promise<MatchmakingQueueRecord | null>;
  dismissMatchResult: () => void;

  // ZUSTUDY League actions
  refreshSeasonsAndRotation: (nowMs?: number) => Promise<void>;
  startOrResumeSeasonAttempt: (
    seasonId: string,
    nowMs?: number,
  ) => Promise<ZustudyLeagueParticipationRecord>;
  saveSeasonQuestionResponse: (params: {
    questionId: string;
    selectedOptionId: string | null;
    markedForReview?: boolean;
    elapsedDeltaMs?: number;
    currentQuestionIndex?: number;
  }) => Promise<ZustudyLeagueParticipationRecord | null>;
  navigateSeasonQuestion: (
    nextIndex: number,
  ) => Promise<ZustudyLeagueParticipationRecord | null>;
  submitSeasonAttempt: (
    seasonId?: string,
    nowMs?: number,
  ) => Promise<ZustudyLeagueParticipationRecord | null>;
  closeActiveLeagueExam: () => void;
  setSelectedLeaderboardSeasonId: (seasonId: string | null) => void;
  getSeasonLeaderboard: (seasonId: string) => {
    entries: ZustudyLeagueLeaderboardEntry[];
    currentUserEntry: ZustudyLeagueLeaderboardEntry | null;
  };

  // Admin actions
  adminCreateSeason: (params: {
    type: ZustudyLeagueType;
    seasonNumber: number;
    title: string;
    startAt: string;
    endAt: string;
    questionIds?: string[];
    adminId: string;
    adminEmail: string;
  }) => Promise<ZustudyLeagueSeasonRecord>;
  adminUpdateSeason: (params: {
    seasonId: string;
    patch: Partial<
      Pick<
        ZustudyLeagueSeasonRecord,
        'title' | 'startAt' | 'endAt' | 'status'
      >
    >;
    adminId: string;
    adminEmail: string;
    reason?: string;
  }) => Promise<ZustudyLeagueSeasonRecord>;
  adminRegenerateSeasonQuestions: (params: {
    seasonId: string;
    adminId: string;
    adminEmail: string;
  }) => Promise<ZustudyLeagueSeasonRecord>;
  adminArchiveSeason: (params: {
    seasonId: string;
    adminId: string;
    adminEmail: string;
  }) => Promise<ZustudyLeagueSeasonRecord>;
  adminUpdateVirtualConfig: (
    patch: Partial<VirtualOpponentAdminConfig>,
    adminMeta: { adminId: string; adminEmail: string },
  ) => Promise<VirtualOpponentAdminConfig>;
  adminUpdateTierSkillProfile: (
    tier: LeagueTierName,
    patch: Partial<VirtualOpponentSkillProfile>,
    adminMeta: { adminId: string; adminEmail: string },
  ) => Promise<VirtualOpponentAdminConfig>;
  adminToggleVirtualOpponent: (
    opponentId: string,
    isActive: boolean,
    adminMeta: { adminId: string; adminEmail: string },
  ) => Promise<void>;
  resetStoreForTests: () => Promise<void>;
}

async function finalizeAndConfirmMatch(params: {
  match: KnockoutMatchRecord;
  endedReason: KnockoutMatchEndReason;
  nowMs: number;
  set: (partial: Partial<LeagueStoreState>) => void;
}): Promise<KnockoutMatchRecord | null> {
  if (finalizeInFlightPromise) {
    return finalizeInFlightPromise;
  }

  finalizeInFlightPromise = (async () => {
    const { match, endedReason, nowMs, set } = params;
    try {
      set({
        isProcessingResult: true,
        matchLifecycleState: 'result_processing',
      });

      if (isServerMatch(match)) {
        await leagueRepository.finishRemoteKnockoutMatch(match.id, endedReason === 'forfeit');
        const remote = await leagueRepository.syncRemoteKnockoutMatch(match);
        const refreshedProfile = await leagueRepository.ensureLeagueProfile({ userId: match.participantOneId });
        set({
          profile: refreshedProfile,
          tierProgress: getLeagueTierProgress(refreshedProfile.rating),
          activeMatch: remote.status === 'in_progress' ? remote : null,
          completedMatchForResult: remote.status === 'completed' ? remote : null,
          activeQueueEntry: null,
          isProcessingResult: false,
          isSubmittingAnswer: false,
          matchLifecycleState: remote.status === 'in_progress'
            ? 'active_match' : remote.status === 'completed' ? 'result_displayed' : 'idle',
          error: remote.status === 'abandoned' ? 'Match ended without a verified rating result.' : null,
        });
        return remote;
      }

      const latestStored =
        (await leagueRepository.getKnockoutMatchById(match.id)) ?? match;

      const finalized = finalizeKnockoutMatch({
        match: latestStored,
        endedReason,
        nowMs,
      });

      const applied =
        await leagueRepository.applyCompletedMatchRatingOnce(finalized);
      const syncResult = await leagueRepository.syncLeagueFromSupabase(
        applied.profile.userId,
      );
      const allMatches = await leagueRepository.getAllKnockoutMatches();
      const allProfiles =
        syncResult.leaderboardProfiles.length > 0
          ? syncResult.leaderboardProfiles
          : await leagueRepository.getAllProfiles();

      set({
        profile: applied.profile,
        leaderboardProfiles: allProfiles,
        syncError:
          syncResult.errors.length > 0 ? syncResult.errors.join('; ') : null,
        tierProgress: getLeagueTierProgress(applied.profile.rating),
        recentMatches: allMatches.filter(
          (m) => m.participantOneId === applied.profile.userId,
        ),
        activeQueueEntry: null,
        activeMatch: null,
        completedMatchForResult: applied.match,
        isProcessingResult: false,
        isSubmittingAnswer: false,
        matchLifecycleState: 'result_displayed',
      });

      return applied.match;
    } catch (err) {
      set({
        isProcessingResult: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to process match result.',
      });
      return null;
    } finally {
      finalizeInFlightPromise = null;
    }
  })();

  return finalizeInFlightPromise;
}

export const useLeagueStore = create<LeagueStoreState>((set, get) => ({
  isHydrated: false,
  isLoading: false,
  isRefreshingLeaderboard: false,
  error: null,
  syncError: null,

  modeTab: 'knockout',
  profile: DEFAULT_PROFILE,
  leaderboardProfiles: [],
  tierProgress: getLeagueTierProgress(DEFAULT_PROFILE.rating),
  recentMatches: [],

  matchLifecycleState: 'idle',
  matchmakingPhase: 'idle',
  matchmakingElapsedSeconds: 0,
  isStartingMatchmaking: false,
  isSubmittingAnswer: false,
  isProcessingResult: false,
  activeQueueEntry: null,
  activeMatch: null,
  completedMatchForResult: null,

  seasons: [],
  seasonAvailability: DEFAULT_AVAILABILITY,
  participations: [],
  activeLeagueParticipation: null,
  activeLeagueSeason: null,
  selectedLeaderboardSeasonId: null,

  virtualOpponents: [],
  virtualConfig: {
    enabled: true,
    minMatchmakingWaitSeconds: 15,
    maxMatchmakingWaitSeconds: 20,
    ratingSpreadTolerance: 150,
    countdownSeconds: 3,
    tierProfiles: { ...TIER_SKILL_PROFILES },
    updatedAt: '2026-11-14T08:00:00.000Z',
  },

  setModeTab: (tab) => {
    set({ modeTab: tab, error: null });
  },

  refreshSharedLeaderboards: async () => {
    const resolved = resolveCurrentUserIdentity();
    const userId = get().profile.userId || resolved.userId;
    if (!userId) return;
    set({ isRefreshingLeaderboard: true });
    try {
      const syncResult = await leagueRepository.syncLeagueFromSupabase(userId);
      const [seasons, seasonAvailability, participations, allProfiles] =
        await Promise.all([
          leagueRepository.getAllSeasons(),
          leagueRepository.getSeasonAvailability(),
          leagueRepository.getAllParticipations(),
          leagueRepository.getAllProfiles(),
        ]);
      const latestSelf =
        allProfiles.find((p) => p.userId === userId) ?? get().profile;
      set({
        profile: latestSelf,
        tierProgress: getLeagueTierProgress(latestSelf.rating),
        leaderboardProfiles:
          syncResult.leaderboardProfiles.length > 0
            ? syncResult.leaderboardProfiles
            : allProfiles,
        seasons,
        seasonAvailability,
        participations,
        syncError:
          syncResult.errors.length > 0 ? syncResult.errors.join('; ') : null,
        isRefreshingLeaderboard: false,
      });
    } catch (err) {
      set({
        isRefreshingLeaderboard: false,
        syncError:
          err instanceof Error
            ? err.message
            : 'Unable to refresh shared league leaderboard.',
      });
    }
  },

  hydrateLeagueHub: async (overrideIdentity) => {
    set({ isLoading: true, error: null });
    try {
      const resolved = resolveCurrentUserIdentity();
      const userId = overrideIdentity?.userId ?? resolved.userId;
      const displayName =
        overrideIdentity?.displayName !== undefined
          ? overrideIdentity.displayName
          : resolved.displayName;

      const syncResult = await leagueRepository.syncLeagueFromSupabase(userId);

      const [
        profile,
        virtualOpponents,
        virtualConfig,
        activeQueueEntry,
        activeMatch,
        allMatches,
        seasons,
        seasonAvailability,
        participations,
        allProfiles,
      ] = await Promise.all([
        leagueRepository.ensureLeagueProfile({ userId, displayName }),
        leagueRepository.getVirtualOpponents(),
        leagueRepository.getVirtualOpponentConfig(),
        leagueRepository.getActiveQueueEntryForUser(userId),
        leagueRepository.getActiveKnockoutMatchForUser(userId),
        leagueRepository.getAllKnockoutMatches(),
        leagueRepository.getAllSeasons(),
        leagueRepository.getSeasonAvailability(),
        leagueRepository.getAllParticipations(),
        leagueRepository.getAllProfiles(),
      ]);

      // Rebuild recent completed-match results from canonical server answers
      // rather than displaying empty or stale local history after refresh.
      const userMatches = await Promise.all(
        allMatches.filter((m) => m.participantOneId === userId && !m.isFriendly).map(async (m) => {
          if (!isServerMatch(m) || m.status !== 'completed') return m;
          const ready = m.finalSummary && m.questionSnapshots.length === m.questionIds.length && m.questionSnapshots.length > 0 && m.questionSnapshots.every(q=>hasUsableAnswer(q) && (!q.questionId.startsWith('kv2_') || Boolean(q.explanation)));
          if (ready) return m;
          try {
            return await leagueRepository.syncRemoteKnockoutMatch(m);
          } catch (err) {
            console.warn('[league] Unable to load match history from server:', err);
            return m;
          }
        }),
      );

      let currentActiveMatch = activeMatch;
      if (currentActiveMatch && isServerMatch(currentActiveMatch)) {
        try {
          currentActiveMatch = await leagueRepository.syncRemoteKnockoutMatch(currentActiveMatch);
        } catch (err) {
          set({ syncError: err instanceof Error ? err.message : 'Server match hydration failed' });
          currentActiveMatch = null;
        }
      }
      let latestProfile = profile;
      let completedMatchForResult = get().completedMatchForResult;
      let nextLifecycleState: MatchLifecycleState = 'idle';

      // Refresh recovery: resume active match or finalize if already expired
      if (currentActiveMatch && isServerMatch(currentActiveMatch)) {
        if (currentActiveMatch.status === 'completed') {
          latestProfile = await leagueRepository.ensureLeagueProfile({ userId });
          completedMatchForResult = currentActiveMatch;
          currentActiveMatch = null;
          nextLifecycleState = 'result_displayed';
        } else if (currentActiveMatch.status === 'abandoned') {
          currentActiveMatch = null;
          nextLifecycleState = 'idle';
        } else {
          nextLifecycleState = resolveMatchLifecyclePhase(currentActiveMatch, Date.now()).phase;
        }
      } else if (currentActiveMatch) {
        const nowMs = Date.now();
        const live = computeLiveMatchState(currentActiveMatch, nowMs);
        if (live.shouldFinalize && live.endedReason) {
          const finalized = finalizeKnockoutMatch({
            match: currentActiveMatch,
            endedReason: live.endedReason,
            nowMs,
          });
          const applied =
            await leagueRepository.applyCompletedMatchRatingOnce(finalized);
          latestProfile = applied.profile;
          currentActiveMatch = null;
          completedMatchForResult = applied.match;
          nextLifecycleState = 'result_displayed';
        } else {
          const phaseInfo = resolveMatchLifecyclePhase(currentActiveMatch, nowMs);
          nextLifecycleState = phaseInfo.phase;
          currentActiveMatch = {
            ...currentActiveMatch,
            lifecycleState: phaseInfo.phase,
          };
        }
      } else if (completedMatchForResult) {
        nextLifecycleState = 'result_displayed';
      } else if (activeQueueEntry && activeQueueEntry.status === 'searching') {
        nextLifecycleState = 'matchmaking';
      }

      if (resolveCurrentUserIdentity().userId !== userId) return latestProfile;
      const defaultWeeklySeason =
        seasons.find((s) => s.type === 'weekly' && s.status === 'active') ??
        seasons[0] ??
        null;

      const standingsProfiles =
        syncResult.leaderboardProfiles.length > 0
          ? syncResult.leaderboardProfiles
          : allProfiles;

      set({
        isHydrated: true,
        isLoading: false,
        syncError:
          syncResult.errors.length > 0 ? syncResult.errors.join('; ') : null,
        profile: latestProfile,
        leaderboardProfiles: standingsProfiles,
        tierProgress: getLeagueTierProgress(latestProfile.rating),
        recentMatches: userMatches,
        activeQueueEntry: currentActiveMatch ? null : activeQueueEntry,
        activeMatch: currentActiveMatch,
        completedMatchForResult,
        matchLifecycleState: nextLifecycleState,
        seasons,
        seasonAvailability,
        participations,
        selectedLeaderboardSeasonId:
          get().selectedLeaderboardSeasonId ?? defaultWeeklySeason?.id ?? null,
        virtualOpponents,
        virtualConfig,
      });

      return latestProfile;
    } catch (err) {
      set({
        isLoading: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to load ZUSTUDY League.',
      });
      return get().profile;
    }
  },

  startMatchmaking: async (options) => {
    if (startMatchmakingPromise) {
      return startMatchmakingPromise;
    }

    startMatchmakingPromise = (async () => {
      set({
        error: null,
        isStartingMatchmaking: true,
        isProcessingResult: false,
        completedMatchForResult: null,
      });

      try {
        const nowMs = options?.nowMs ?? Date.now();
        const resolved = resolveCurrentUserIdentity();
        const profile = await leagueRepository.ensureLeagueProfile({
          userId: get().profile.userId || resolved.userId,
          displayName: resolved.displayName,
        });

        if (options?.forceFresh) {
          await leagueRepository.cancelMatchmakingForUser(profile.userId);
          await leagueRepository.abandonStaleActiveMatchesForUser(profile.userId);
        } else {
          // Check if user already has a genuinely active match in progress (refresh recovery)
          const existingMatch =
            await leagueRepository.getActiveKnockoutMatchForUser(profile.userId);
          if (existingMatch) {
            const live = computeLiveMatchState(existingMatch, nowMs);
            if (!live.shouldFinalize) {
              const phaseInfo = resolveMatchLifecyclePhase(existingMatch, nowMs);
              set({
                activeMatch: {
                  ...existingMatch,
                  lifecycleState: phaseInfo.phase,
                },
                activeQueueEntry: null,
                matchLifecycleState: phaseInfo.phase,
                isStartingMatchmaking: false,
              });
              return {
                id: `mmq_resumed_${existingMatch.id}`,
                userId: profile.userId,
                studentId: profile.studentId,
                ratingSnapshot: profile.rating,
                tierSnapshot: profile.tier,
                status: 'matched' as const,
                matchedMatchId: existingMatch.id,
                createdAt: existingMatch.createdAt,
                assignedAfterAt: existingMatch.startedAt,
                expiresAt: existingMatch.endsAt,
              };
            }
            // Expired orphaned match - abandon it instead of serving a 0-score ghost match!
            await leagueRepository.abandonStaleActiveMatchesForUser(
              profile.userId,
            );
          }

          // Reuse existing live searching entry if still active
          const existingQueue =
            await leagueRepository.getActiveQueueEntryForUser(
              profile.userId,
              nowMs,
            );
          if (existingQueue) {
            set({
              activeQueueEntry: existingQueue,
              profile,
              matchLifecycleState: 'matchmaking',
              isStartingMatchmaking: false,
            });
            return existingQueue;
          }
        }

        const vConfig = await leagueRepository.getVirtualOpponentConfig();
        const idempotencyKey =
          options?.idempotencyKey ??
          `idem_${profile.userId}_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;

        // Server-authoritative matchmaking for authenticated UUID accounts when Supabase is active
        const useRemoteServerMatchmaking =
          Boolean(getSupabaseClient()) &&
          isLeagueUuid(profile.userId) &&
          options?.waitDurationMs === undefined;

        if (useRemoteServerMatchmaking) {
          const questionSnapshots = await loadSpeedMathsQuestionsForKnockout({
            count: 15,
            seed: `remote_enqueue_${profile.userId}_${nowMs}`,
          });
          const remoteRes = await leagueRepository.enqueueRemoteMatchmaking({
            idempotencyKey,
            questionIds: questionSnapshots.map((q) => q.questionId),
          });

          if (remoteRes.supported && !remoteRes.error) {
            if (remoteRes.status === 'matched' && remoteRes.match) {
              const rawMatch = remoteRes.match;
              const matchId = String(rawMatch.id ?? remoteRes.matchId ?? generateLeagueUuid());
              const isBot = remoteRes.matchType === 'bot' || Boolean(rawMatch.is_virtual_opponent);
              const p1Id = String(rawMatch.participant_one_id ?? profile.userId);
              const p2Id = rawMatch.participant_two_id ? String(rawMatch.participant_two_id) : null;
              const opponentUserId = p1Id === profile.userId ? p2Id : p1Id;

              const countdownDurationMs =
                vConfig.countdownSeconds !== undefined
                  ? vConfig.countdownSeconds * 1000
                  : KNOCKOUT_COUNTDOWN_DURATION_MS;

              let match: KnockoutMatchRecord;
              if (!isBot && opponentUserId) {
                const oppProfile =
                  (await leagueRepository.resolveRemoteOpponentProfile(opponentUserId)) ?? {
                    userId: opponentUserId,
                    studentId: `student_${opponentUserId.slice(0, 6)}`,
                    rating: profile.rating,
                    tier: profile.tier,
                    wins: 0,
                    losses: 0,
                    draws: 0,
                    createdAt: new Date(nowMs).toISOString(),
                    updatedAt: new Date(nowMs).toISOString(),
                  };
                match = createKnockoutMatchRecord({
                  matchId,
                  playerOne: profile,
                  opponent: { kind: 'human', record: oppProfile },
                  questionSnapshots,
                  nowMs,
                  countdownDurationMs,
                });
              } else {
                const selectedVirtual = serverPracticeOpponent(rawMatch, profile);
                match = createKnockoutMatchRecord({
                  matchId,
                  playerOne: profile,
                  opponent: { kind: 'virtual', record: selectedVirtual },
                  questionSnapshots,
                  nowMs,
                  countdownDurationMs,
                  tierProfileOverride: vConfig.tierProfiles?.[selectedVirtual.tier],
                  historicalSignal: buildHistoricalSignal(get().recentMatches),
                  seed: `${matchId}_vschedule`,
                });
              }

              // Never show locally generated questions for a server-owned match.
              // The exact question list must be loaded from the server.
              match = await leagueRepository.syncRemoteKnockoutMatch({ ...match, questionSnapshots: [] });
              await leagueRepository.saveKnockoutMatch(match);
              set({
                profile,
                tierProgress: getLeagueTierProgress(profile.rating),
                activeQueueEntry: null,
                activeMatch: match,
                completedMatchForResult: null,
                matchLifecycleState: match.lifecycleState ?? 'countdown',
                matchmakingPhase: isBot ? 'matched_bot' : 'matched_real',
                matchmakingElapsedSeconds: remoteRes.elapsedSeconds ?? 0,
                isStartingMatchmaking: false,
              });
              return {
                id: remoteRes.queueId ?? `mmq_${match.id}`,
                userId: profile.userId,
                studentId: profile.studentId,
                ratingSnapshot: profile.rating,
                tierSnapshot: profile.tier,
                status: 'matched',
                matchedMatchId: match.id,
                createdAt: new Date(nowMs).toISOString(),
                assignedAfterAt: new Date(nowMs).toISOString(),
                expiresAt: match.endsAt,
              };
            }

            if (remoteRes.status === 'searching' && remoteRes.queueId) {
              const createdAtIso = remoteRes.createdAt ?? new Date(nowMs).toISOString();
              const createdMs = Date.parse(createdAtIso) || nowMs;
              const serverQueueEntry: MatchmakingQueueRecord = {
                id: remoteRes.queueId,
                userId: profile.userId,
                studentId: profile.studentId,
                ratingSnapshot: profile.rating,
                tierSnapshot: profile.tier,
                status: 'searching',
                matchedMatchId: null,
                idempotencyKey,
                createdAt: createdAtIso,
                assignedAfterAt: new Date(createdMs + 15_000).toISOString(),
                expiresAt: remoteRes.expiresAt ?? new Date(createdMs + 25_000).toISOString(),
              };
              await leagueRepository.saveMatchmakingQueueEntry(serverQueueEntry);
              set({
                profile,
                tierProgress: getLeagueTierProgress(profile.rating),
                activeQueueEntry: serverQueueEntry,
                activeMatch: null,
                completedMatchForResult: null,
                matchLifecycleState: 'matchmaking',
                matchmakingPhase: 'searching_real',
                matchmakingElapsedSeconds: remoteRes.elapsedSeconds ?? 0,
                isStartingMatchmaking: false,
              });
              return serverQueueEntry;
            }
          }
          // Authenticated users must never fall back to a browser-only queue:
          // that creates ghost matches invisible to the opponent/server.
          throw new Error(remoteRes.error ?? 'Server matchmaking returned an invalid response.');
        }

        // Local/demo/offline fallback (connect to bot after 15s and before 20s in random time unless test explicitly overrides waitDurationMs)
        const waitMs =
          options?.waitDurationMs ??
          Math.max(
            15_001,
            Math.min(
              19_999,
              computeRandomizedMatchmakingWaitMs(
                vConfig,
                `${profile.userId}-${nowMs}`,
              ),
            ),
          );

        const queueEntry = createMatchmakingQueueEntry({
          profile,
          nowMs,
          waitDurationMs: waitMs,
          idempotencyKey,
          seed: `${profile.userId}-${nowMs}`,
        });

        const savedEntry =
          await leagueRepository.saveMatchmakingQueueEntry(queueEntry);

        set({
          profile,
          tierProgress: getLeagueTierProgress(profile.rating),
          activeQueueEntry: savedEntry,
          activeMatch: null,
          completedMatchForResult: null,
          matchLifecycleState: 'matchmaking',
          matchmakingPhase: 'searching_real',
          matchmakingElapsedSeconds: 0,
          isStartingMatchmaking: false,
        });

        return savedEntry;
      } catch (err) {
        set({
          isStartingMatchmaking: false,
          matchLifecycleState: 'idle',
          matchmakingPhase: 'idle',
          matchmakingElapsedSeconds: 0,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to start matchmaking.',
        });
        throw err;
      } finally {
        startMatchmakingPromise = null;
      }
    })();

    return startMatchmakingPromise;
  },

  cancelMatchmaking: async () => {
    const { profile, activeQueueEntry } = get();
    await leagueRepository.cancelMatchmakingForUser(
      profile.userId,
      activeQueueEntry?.id,
    );
    set({
      activeQueueEntry: null,
      matchLifecycleState: 'idle',
      matchmakingPhase: 'idle',
      matchmakingElapsedSeconds: 0,
      isStartingMatchmaking: false,
    });
  },

  pollMatchmakingTick: async (nowMs = Date.now(), options) => {
    if (pollTickInFlight) {
      return null;
    }
    const { activeQueueEntry, activeMatch, profile } = get();
    if (activeMatch || !activeQueueEntry || activeQueueEntry.status !== 'searching') {
      return null;
    }

    pollTickInFlight = true;
    try {
      const vConfig = await leagueRepository.getVirtualOpponentConfig();
      const countdownDurationMs =
        options?.countdownDurationMs ??
        (vConfig.countdownSeconds !== undefined
          ? vConfig.countdownSeconds * 1000
          : KNOCKOUT_COUNTDOWN_DURATION_MS);

      // Server-authoritative polling for authenticated UUID users when Supabase is active
      if (Boolean(getSupabaseClient()) && isLeagueUuid(profile.userId) && isLeagueUuid(activeQueueEntry.id)) {
        const remotePoll = await leagueRepository.pollRemoteMatchmaking({
          queueId: activeQueueEntry.id,
        });

        if (remotePoll.supported && !remotePoll.error) {
          const elapsed = remotePoll.elapsedSeconds ?? 0;
          if (remotePoll.status === 'searching') {
            set({
              matchmakingElapsedSeconds: elapsed,
              matchmakingPhase: elapsed >= 15 ? 'expanding_pool' : 'searching_real',
            });
            return null;
          }

          if (remotePoll.status === 'cancelled' || remotePoll.status === 'expired') {
            set({
              activeQueueEntry: null,
              matchLifecycleState: 'idle',
              matchmakingPhase: 'idle',
              matchmakingElapsedSeconds: 0,
            });
            return null;
          }

          if (remotePoll.status === 'matched' && remotePoll.match) {
            const rawMatch = remotePoll.match;
            const matchId = String(rawMatch.id ?? remotePoll.matchId ?? generateLeagueUuid());
            const isBot =
              remotePoll.matchType === 'bot' || Boolean(rawMatch.is_virtual_opponent);
            const p1Id = String(rawMatch.participant_one_id ?? profile.userId);
            const p2Id = rawMatch.participant_two_id ? String(rawMatch.participant_two_id) : null;
            const opponentUserId = p1Id === profile.userId ? p2Id : p1Id;

            const questionSnapshots = await loadSpeedMathsQuestionsForKnockout({
              count: 15,
              seed: `match_${matchId}`,
            });

            let match: KnockoutMatchRecord;
            if (!isBot && opponentUserId) {
              const oppProfile =
                (await leagueRepository.resolveRemoteOpponentProfile(opponentUserId)) ?? {
                  userId: opponentUserId,
                  studentId: `student_${opponentUserId.slice(0, 6)}`,
                  rating: profile.rating,
                  tier: profile.tier,
                  wins: 0,
                  losses: 0,
                  draws: 0,
                  createdAt: new Date(nowMs).toISOString(),
                  updatedAt: new Date(nowMs).toISOString(),
                };
              match = createKnockoutMatchRecord({
                matchId,
                playerOne: profile,
                opponent: { kind: 'human', record: oppProfile },
                questionSnapshots,
                nowMs,
                countdownDurationMs,
              });
            } else {
              const selectedVirtual = serverPracticeOpponent(rawMatch, profile);
                match = createKnockoutMatchRecord({
                matchId,
                playerOne: profile,
                opponent: { kind: 'virtual', record: selectedVirtual },
                questionSnapshots,
                nowMs,
                countdownDurationMs,
                tierProfileOverride: vConfig.tierProfiles?.[selectedVirtual.tier],
                historicalSignal: buildHistoricalSignal(get().recentMatches),
                seed: `${matchId}_${activeQueueEntry.id}_vschedule`,
              });
            }

            await leagueRepository.saveMatchmakingQueueEntry({
              ...activeQueueEntry,
              status: 'matched',
              matchedMatchId: match.id,
            });
            // The match server chooses the actual question IDs; local fallback
            // questions must not be displayed as though they were selected.
            match = await leagueRepository.syncRemoteKnockoutMatch({ ...match, questionSnapshots: [] });
            await leagueRepository.saveKnockoutMatch(match);

            set({
              activeQueueEntry: null,
              activeMatch: match,
              completedMatchForResult: null,
              matchLifecycleState: match.lifecycleState ?? 'countdown',
              matchmakingPhase: isBot ? 'matched_bot' : 'matched_real',
              matchmakingElapsedSeconds: elapsed,
            });
            return match;
          }
          throw new Error(remotePoll.error ?? 'Server matchmaking poll returned an invalid response.');
        }
        throw new Error(remotePoll.error ?? 'Server matchmaking is not available for this account.');
      }

      const allQueue = await leagueRepository.getMatchmakingQueue();
      const ratingTolerance = Math.max(60, vConfig.ratingSpreadTolerance || 150);
      const otherHumanEntry = allQueue.find(
        (q) =>
          q.userId !== profile.userId &&
          q.status === 'searching' &&
          new Date(q.expiresAt).getTime() > nowMs &&
          Math.abs(q.ratingSnapshot - profile.rating) <= ratingTolerance,
      );

      const assignedAfterMs = new Date(
        activeQueueEntry.assignedAfterAt,
      ).getTime();

      const localElapsedSec = Math.max(
        0,
        (nowMs - new Date(activeQueueEntry.createdAt).getTime()) / 1000,
      );
      set({
        matchmakingElapsedSeconds: localElapsedSec,
        matchmakingPhase: localElapsedSec >= 15 ? 'expanding_pool' : 'searching_real',
      });

      if (!otherHumanEntry && nowMs < assignedAfterMs) {
        return null;
      }

      // Check queue was not cancelled while awaiting
      const latestQueue = await leagueRepository.getActiveQueueEntryForUser(
        profile.userId,
        nowMs,
      );
      if (!latestQueue || latestQueue.id !== activeQueueEntry.id) {
        return null;
      }

      const matchId = generateLeagueUuid();

      // Load 15 Speed Maths questions exclusively from independent knockout_1v1 bank
      const questionSnapshots = await loadSpeedMathsQuestionsForKnockout({
        count: 15,
        seed: `match_${matchId}_${activeQueueEntry.id}`,
      });

      let match: KnockoutMatchRecord;

      if (otherHumanEntry) {
        const allProfiles = await leagueRepository.getAllProfiles();
        const humanOppProfile = allProfiles.find(
          (p) => p.userId === otherHumanEntry.userId,
        ) ?? {
          userId: otherHumanEntry.userId,
          studentId: otherHumanEntry.studentId,
          rating: otherHumanEntry.ratingSnapshot,
          tier: otherHumanEntry.tierSnapshot,
          wins: 0,
          losses: 0,
          draws: 0,
          createdAt: otherHumanEntry.createdAt,
          updatedAt: otherHumanEntry.createdAt,
        };

        match = createKnockoutMatchRecord({
          matchId,
          playerOne: profile,
          opponent: { kind: 'human', record: humanOppProfile },
          questionSnapshots,
          nowMs,
          countdownDurationMs,
        });

        await leagueRepository.saveMatchmakingQueueEntry({
          ...otherHumanEntry,
          status: 'matched',
          matchedMatchId: match.id,
        });
      } else {
        const pool = await leagueRepository.getVirtualOpponents();
        const recentOpponentIds = new Set(
          get()
            .recentMatches.slice(0, 3)
            .map((m) => m.participantTwoId),
        );
        const selectedVirtual = selectCalibratedVirtualOpponent({
          playerRating: profile.rating,
          playerTier: profile.tier,
          pool,
          ratingSpreadTolerance: vConfig.ratingSpreadTolerance,
          excludeOpponentIds: recentOpponentIds,
          seed: `${activeQueueEntry.id}_${nowMs}`,
        });

        const tierProfileOverride = vConfig.tierProfiles?.[selectedVirtual.tier];
        const historicalSignal = buildHistoricalSignal(get().recentMatches);

        match = createKnockoutMatchRecord({
          matchId,
          playerOne: profile,
          opponent: { kind: 'virtual', record: selectedVirtual },
          questionSnapshots,
          nowMs,
          countdownDurationMs,
          tierProfileOverride,
          historicalSignal,
          seed: `${matchId}_${activeQueueEntry.id}_vschedule`,
        });
      }

      const updatedQueue: MatchmakingQueueRecord = {
        ...activeQueueEntry,
        status: 'matched',
        matchedMatchId: match.id,
      };

      await leagueRepository.saveMatchmakingQueueEntry(updatedQueue);
      await leagueRepository.saveKnockoutMatch(match);

      set({
        activeQueueEntry: null,
        activeMatch: match,
        completedMatchForResult: null,
        matchLifecycleState: match.lifecycleState ?? 'countdown',
      });

      return match;
    } finally {
      pollTickInFlight = false;
    }
  },

  submitKnockoutAnswer: async ({
    questionIndex,
    selectedOptionId,
    responseTimeMs,
    nowMs = Date.now(),
  }) => {
    if (answerSubmitInFlight || finalizeInFlightPromise) {
      return null;
    }
    const currentMatch = get().activeMatch;
    if (!currentMatch || currentMatch.status !== 'in_progress') {
      return null;
    }
    if (nowMs < currentMatch.startedAtMs) {
      return null;
    }

    answerSubmitInFlight = true;
    let serverAcceptedAnswer = false;
    set({ isSubmittingAnswer: true, error: null });

    try {
      if (isServerMatch(currentMatch)) {
        await leagueRepository.submitRemoteKnockoutAnswer(currentMatch.id, questionIndex, selectedOptionId);
        serverAcceptedAnswer = true;
        // Atomically finalize only if both players finished; otherwise returns in_progress.
        await leagueRepository.finishRemoteKnockoutMatch(currentMatch.id, false);
        const updatedServerMatch = await leagueRepository.syncRemoteKnockoutMatch(currentMatch);
        if (updatedServerMatch.status !== 'in_progress') {
          return await finalizeAndConfirmMatch({
            match: updatedServerMatch, endedReason: updatedServerMatch.endedReason ?? 'all_answered',
            nowMs, set,
          });
        }
        set({
          activeMatch: updatedServerMatch,
          isSubmittingAnswer: false,
          matchLifecycleState: 'active_match',
        });
        return updatedServerMatch;
      }

      const updated = submitPlayerKnockoutAnswer({
        match: currentMatch,
        questionIndex,
        selectedOptionId,
        responseTimeMs,
        nowMs,
      });

      if (updated === currentMatch) {
        set({ isSubmittingAnswer: false });
        return currentMatch;
      }

      await leagueRepository.saveKnockoutMatch(updated);

      if (updated.status === 'completed') {
        return await finalizeAndConfirmMatch({
          match: updated,
          endedReason: updated.endedReason ?? 'all_answered',
          nowMs,
          set,
        });
      }

      set({
        activeMatch: updated,
        isSubmittingAnswer: false,
        matchLifecycleState: 'active_match',
      });
      return updated;
    } catch (err) {
      const details = err instanceof Error ? err.message : 'Unknown server error';
      set({ error: serverAcceptedAnswer
        ? 'Answer was accepted by the server, but refreshing the match failed: ' + details
        : 'Answer was NOT confirmed by the server: ' + details });
      return null;
    } finally {
      answerSubmitInFlight = false;
      set({ isSubmittingAnswer: false });
    }
  },

  tickActiveMatch: async (nowMs = Date.now()) => {
    if (finalizeInFlightPromise) {
      return null;
    }
    const currentMatch = get().activeMatch;
    if (!currentMatch || currentMatch.status !== 'in_progress') {
      return null;
    }

    if (isServerMatch(currentMatch)) {
      // Do not let a background poll overwrite an answer submission in flight.
      if (answerSubmitInFlight || remoteMatchPollInFlight || nowMs - lastRemoteMatchPollAt < 1000) return currentMatch;
      remoteMatchPollInFlight = true;
      lastRemoteMatchPollAt = nowMs;
      try {
        const remote = await leagueRepository.syncRemoteKnockoutMatch(currentMatch);
        const latest = get().activeMatch;
        if (answerSubmitInFlight || latest?.id !== currentMatch.id ||
            (latest.participantOneAnswers.length > remote.participantOneAnswers.length)) {
          return latest;
        }
        if (remote.status === 'in_progress') {
          set({ activeMatch: remote, matchLifecycleState: resolveMatchLifecyclePhase(remote, nowMs).phase });
          return remote;
        }
        const refreshedProfile = await leagueRepository.ensureLeagueProfile({ userId: remote.participantOneId });
        set({
          profile: refreshedProfile,
          tierProgress: getLeagueTierProgress(refreshedProfile.rating),
          activeMatch: null,
          activeQueueEntry: null,
          completedMatchForResult: remote.status === 'completed' ? remote : null,
          matchLifecycleState: remote.status === 'completed' ? 'result_displayed' : 'idle',
          error: remote.status === 'abandoned' ? 'Match expired without a verified result.' : null,
        });
        return remote;
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Unable to synchronize live match' });
        return null;
      } finally {
        remoteMatchPollInFlight = false;
      }
    }

    const phaseInfo = resolveMatchLifecyclePhase(currentMatch, nowMs);
    if (
      currentMatch.lifecycleState !== phaseInfo.phase &&
      phaseInfo.phase === 'active_match'
    ) {
      const transitioned: KnockoutMatchRecord = {
        ...currentMatch,
        lifecycleState: 'active_match',
      };
      await leagueRepository.saveKnockoutMatch(transitioned);
      set({
        activeMatch: transitioned,
        matchLifecycleState: 'active_match',
      });
      return transitioned;
    }

    if (phaseInfo.phase === 'countdown') {
      return currentMatch;
    }

    const live = computeLiveMatchState(currentMatch, nowMs);
    if (!live.shouldFinalize || !live.endedReason) {
      return currentMatch;
    }

    return await finalizeAndConfirmMatch({
      match: currentMatch,
      endedReason: live.endedReason,
      nowMs,
      set,
    });
  },

  forfeitActiveMatch: async (nowMs = Date.now()) => {
    const currentMatch = get().activeMatch;
    if (!currentMatch || currentMatch.status !== 'in_progress') {
      return null;
    }
    if (isServerMatch(currentMatch)) {
      return await finalizeAndConfirmMatch({
        match: currentMatch,
        endedReason: 'forfeit',
        nowMs,
        set,
      });
    }
    return await finalizeAndConfirmMatch({
      match: currentMatch,
      endedReason: 'forfeit',
      nowMs,
      set,
    });
  },

  playAgain: async (options) => {
    if (playAgainInFlight || get().isStartingMatchmaking || finalizeInFlightPromise) {
      return null;
    }
    playAgainInFlight = true;
    try {
      const { profile } = get();
      // Reset all prior match state cleanly before starting a fresh match
      set({
        activeMatch: null,
        activeQueueEntry: null,
        completedMatchForResult: null,
        isProcessingResult: false,
        isSubmittingAnswer: false,
        error: null,
        matchLifecycleState: 'ready_for_another',
      });

      await leagueRepository.cancelMatchmakingForUser(profile.userId);
      await leagueRepository.abandonStaleActiveMatchesForUser(profile.userId);

      const nowMs = options?.nowMs ?? Date.now();
      return await get().startMatchmaking({
        waitDurationMs: options?.waitDurationMs,
        nowMs,
        forceFresh: true,
        idempotencyKey: `playagain_${profile.userId}_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
      });
    } finally {
      playAgainInFlight = false;
    }
  },

  dismissMatchResult: () => {
    set({
      completedMatchForResult: null,
      activeMatch: null,
      activeQueueEntry: null,
      isProcessingResult: false,
      matchLifecycleState: 'idle',
    });
  },

  refreshSeasonsAndRotation: async (nowMs = Date.now()) => {
    const [seasons, seasonAvailability] = await Promise.all([
      leagueRepository.ensureActiveLeagueSeasons(nowMs),
      leagueRepository.getSeasonAvailability(nowMs),
    ]);
    set({ seasons, seasonAvailability });
  },

  startOrResumeSeasonAttempt: async (seasonId, nowMs = Date.now()) => {
    set({ error: null });
    const seasons = await leagueRepository.ensureActiveLeagueSeasons(nowMs);
    let season = seasons.find((s) => s.id === seasonId);
    if (!season) {
      throw new Error('Selected ZUSTUDY League season was not found.');
    }

    if (season.status !== 'active') {
      throw new Error(
        `This ${season.type} league season is currently ${season.status}.`,
      );
    }

    const profile = await leagueRepository.ensureLeagueProfile({
      userId: get().profile.userId,
    });
    const existingParticipations =
      await leagueRepository.getAllParticipations();

    const secure = isSecureLeagueAvailable(profile.userId) && import.meta.env.MODE !== 'test';
    if (!secure && season.questionSnapshots.length !== 40) throw new Error('This season does not have 40 available questions.');
    // Lock the single-use server exam before exposing the first question.
    const secureSession = isSecureLeagueAvailable(profile.userId) && import.meta.env.MODE !== 'test'
      ? await beginSecureLeagueAttempt(seasonId)
      : null;

    if (secureSession) season = { ...season, questionSnapshots: await fetchRankedLeagueQuestions(seasonId) };
    const { participation, seasonUpdated } = startOrResumeLeagueParticipation({
      season,
      profile,
      existingParticipations: secureSession ? [] : existingParticipations,
      nowMs,
    });

    if (participation.attemptStatus === 'submitted') {
      throw new Error(
        'You have already submitted your single valid attempt for this season.',
      );
    }

    if (!secureSession) await leagueRepository.saveSeason(seasonUpdated);
    const secureParticipation = secureSession
      ? { ...participation, id:secureSession.participationId, responses:secureSession.responses, startedAt: secureSession.startedAt }
      : participation;
    if (!secureSession) await leagueRepository.saveParticipation(secureParticipation);

    const [updatedSeasons, updatedParticipations, seasonAvailability] =
      await Promise.all([
        leagueRepository.getAllSeasons(),
        leagueRepository.getAllParticipations(),
        leagueRepository.getSeasonAvailability(nowMs),
      ]);

    set({
      seasons: updatedSeasons,
      seasonAvailability,
      participations: updatedParticipations,
      activeLeagueSeason: seasonUpdated,
      activeLeagueParticipation: secureParticipation,
      selectedLeaderboardSeasonId: seasonUpdated.id,
    });

    return secureParticipation;
  },

  saveSeasonQuestionResponse: async ({
    questionId,
    selectedOptionId,
    markedForReview,
    elapsedDeltaMs = 0,
    currentQuestionIndex,
  }) => {
    const active = get().activeLeagueParticipation;
    if (!active || active.attemptStatus === 'submitted') return null;

    const updated = saveLeagueParticipationResponse({
      participation: active,
      questionId,
      selectedOptionId,
      markedForReview,
      elapsedDeltaMs,
      currentQuestionIndex,
    });

    await leagueRepository.saveParticipation(updated);
    const participations = await leagueRepository.getAllParticipations();
    set({
      activeLeagueParticipation: updated,
      participations,
    });
    return updated;
  },

  navigateSeasonQuestion: async (nextIndex) => {
    const active = get().activeLeagueParticipation;
    const season = get().activeLeagueSeason;
    if (!active || !season) return null;

    const total = season.questionSnapshots.length || 40;
    const clamped = Math.max(0, Math.min(total - 1, nextIndex));
    const updated: ZustudyLeagueParticipationRecord = {
      ...active,
      currentQuestionIndex: clamped,
    };
    await leagueRepository.saveParticipation(updated);
    const participations = await leagueRepository.getAllParticipations();
    set({
      activeLeagueParticipation: updated,
      participations,
    });
    return updated;
  },

  submitSeasonAttempt: async (seasonId, nowMs = Date.now()) => {
    const targetSeasonId = seasonId ?? get().activeLeagueSeason?.id;
    if (!targetSeasonId) return null;

    const seasons = await leagueRepository.getAllSeasons();
    const season = seasons.find((s) => s.id === targetSeasonId);
    if (!season) return null;

    const participations = await leagueRepository.getAllParticipations();
    const userId = get().profile.userId;
    const currentPart =
      get().activeLeagueParticipation?.seasonId === targetSeasonId
        ? get().activeLeagueParticipation
        : participations.find(
            (p) => p.seasonId === targetSeasonId && p.userId === userId,
          );

    if (!currentPart) return null;

    if (isSecureLeagueAvailable(userId) && import.meta.env.MODE !== 'test') {
      await submitRankedLeague(targetSeasonId,currentPart.id);
      await get().refreshSharedLeaderboards();
      const result = get().participations.find(p=>p.seasonId===targetSeasonId && p.userId===userId && p.attemptStatus==='submitted');
      if (!result) throw new Error('Result not yet confirmed. Reconnect and refresh.');
      set({activeLeagueParticipation:null,activeLeagueSeason:null,selectedLeaderboardSeasonId:targetSeasonId});
      await commerceRepository.awardLeagueSubmissionCoins({userId,seasonId:targetSeasonId,leagueType:season.type}).catch(()=>undefined);
      return result;
    }
    const submitted = submitLeagueParticipation({
      participation: currentPart,
      season,
      nowMs,
    });

    const savedSubmitted = await leagueRepository.saveParticipation(submitted);

    // Award valid League submission (+10) and one-time global first League participation (+50)
    await commerceRepository.awardLeagueSubmissionCoins({
      userId,
      seasonId: savedSubmitted.seasonId,
      leagueType: season.type,
    });

    // Immediately pull shared leaderboard entries from Supabase so all accounts' activity appears
    const syncResult = await leagueRepository.syncLeagueFromSupabase(userId);
    const [nextSeasons, nextParticipations] = await Promise.all([
      leagueRepository.getAllSeasons(),
      leagueRepository.getAllParticipations(),
    ]);

    set({
      seasons: nextSeasons,
      participations: nextParticipations,
      leaderboardProfiles:
        syncResult.leaderboardProfiles.length > 0
          ? syncResult.leaderboardProfiles
          : get().leaderboardProfiles,
      syncError:
        syncResult.errors.length > 0 ? syncResult.errors.join('; ') : null,
      activeLeagueParticipation: null,
      activeLeagueSeason: null,
      selectedLeaderboardSeasonId: savedSubmitted.seasonId,
    });

    return savedSubmitted;
  },

  closeActiveLeagueExam: () => {
    set({
      activeLeagueParticipation: null,
      activeLeagueSeason: null,
    });
  },

  setSelectedLeaderboardSeasonId: (seasonId) => {
    set({ selectedLeaderboardSeasonId: seasonId });
  },

  getSeasonLeaderboard: (seasonId) => {
    const { participations, profile } = get();
    return buildLeagueSeasonLeaderboard({
      seasonId,
      participations,
      currentUserId: profile.userId,
    });
  },

  adminCreateSeason: async (params) => {
    const season = await createDefaultLeagueSeason({
      type: params.type,
      seasonNumber: params.seasonNumber,
      title: params.title,
      startAt: params.startAt,
      endAt: params.endAt,
      questionIds: params.questionIds,
      createdBy: params.adminId,
    });
    await leagueRepository.saveSeason(season, {
      adminId: params.adminId,
      adminEmail: params.adminEmail,
      reason: `Created ${params.type} season #${params.seasonNumber}`,
    });
    // Freeze season Z-Coin reward snapshot immediately so later admin edits never mutate active seasons
    commerceRepository.freezeSeasonRewardSnapshot(season.id, season.type);
    const [seasons, seasonAvailability] = await Promise.all([
      leagueRepository.getAllSeasons(),
      leagueRepository.getSeasonAvailability(),
    ]);
    set({ seasons, seasonAvailability });
    return season;
  },

  adminUpdateSeason: async ({
    seasonId,
    patch,
    adminId,
    adminEmail,
    reason,
  }) => {
    const seasons = await leagueRepository.getAllSeasons();
    const existing = seasons.find((s) => s.id === seasonId);
    if (!existing) {
      throw new Error('Season not found.');
    }

    const updated: ZustudyLeagueSeasonRecord = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await leagueRepository.saveSeason(updated, {
      adminId,
      adminEmail,
      reason: reason ?? `Updated season ${seasonId}`,
    });
    const [refreshed, seasonAvailability] = await Promise.all([
      leagueRepository.getAllSeasons(),
      leagueRepository.getSeasonAvailability(),
    ]);
    set({ seasons: refreshed, seasonAvailability });
    return updated;
  },

  adminRegenerateSeasonQuestions: async ({
    seasonId,
    adminId,
    adminEmail,
  }) => {
    const seasons = await leagueRepository.getAllSeasons();
    const existing = seasons.find((s) => s.id === seasonId);
    if (!existing) {
      throw new Error('Season not found.');
    }
    if (existing.isLocked) {
      throw new Error(
        'Cannot regenerate question set for a locked season after participation has started.',
      );
    }

    const regenerated = await createDefaultLeagueSeason({
      type: existing.type,
      seasonNumber: existing.seasonNumber,
      title: existing.title,
      startAt: existing.startAt,
      endAt: existing.endAt,
      createdBy: adminId,
      nowMs: Date.now(),
    });

    const updated: ZustudyLeagueSeasonRecord = {
      ...existing,
      questionIds: regenerated.questionIds,
      questionSnapshots: regenerated.questionSnapshots,
      difficultyDistribution: regenerated.difficultyDistribution,
      updatedAt: new Date().toISOString(),
    };

    await leagueRepository.saveSeason(updated, {
      adminId,
      adminEmail,
      reason: `Regenerated 40-question set for unlocked season ${seasonId}`,
    });
    const refreshed = await leagueRepository.getAllSeasons();
    set({ seasons: refreshed });
    return updated;
  },

  adminArchiveSeason: async ({ seasonId, adminId, adminEmail }) => {
    return get().adminUpdateSeason({
      seasonId,
      patch: { status: 'archived' as ZustudyLeagueStatus },
      adminId,
      adminEmail,
      reason: `Archived completed season ${seasonId}`,
    });
  },

  adminUpdateVirtualConfig: async (patch, adminMeta) => {
    const updated = await leagueRepository.saveVirtualOpponentConfig(
      patch,
      adminMeta,
    );
    set({ virtualConfig: updated });
    return updated;
  },

  adminUpdateTierSkillProfile: async (tier, patch, adminMeta) => {
    const updated = await leagueRepository.updateTierSkillProfile(
      tier,
      patch,
      adminMeta,
    );
    const virtualOpponents = await leagueRepository.getVirtualOpponents();
    set({ virtualConfig: updated, virtualOpponents });
    return updated;
  },

  adminToggleVirtualOpponent: async (opponentId, isActive, adminMeta) => {
    const nextPool = await leagueRepository.toggleVirtualOpponentActive(
      opponentId,
      isActive,
      adminMeta,
    );
    set({ virtualOpponents: nextPool });
  },

  resetStoreForTests: async () => {
    startMatchmakingPromise = null;
    pollTickInFlight = false;
    answerSubmitInFlight = false;
    finalizeInFlightPromise = null;
    playAgainInFlight = false;
    await leagueRepository.clearAllForTests();
    set({
      isHydrated: false,
      isLoading: false,
      error: null,
      modeTab: 'knockout',
      profile: DEFAULT_PROFILE,
      tierProgress: getLeagueTierProgress(DEFAULT_PROFILE.rating),
      recentMatches: [],
      matchLifecycleState: 'idle',
      isStartingMatchmaking: false,
      isSubmittingAnswer: false,
      isProcessingResult: false,
      activeQueueEntry: null,
      activeMatch: null,
      completedMatchForResult: null,
      seasons: [],
      seasonAvailability: DEFAULT_AVAILABILITY,
      participations: [],
      activeLeagueParticipation: null,
      activeLeagueSeason: null,
      selectedLeaderboardSeasonId: null,
      virtualOpponents: [],
    });
  },
}));
