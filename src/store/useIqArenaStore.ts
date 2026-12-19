import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { formatLocalDateKey } from '@/services/analytics/dateRangeUtils';
import {
  ALL_MAIN_SPEED_MATH_TOPIC_IDS,
  resolveInternalTopicsFromMainTopics,
  SPEED_MATH_TOPICS,
} from '@/services/iq-arena/engine/topicRegistry';
import {
  gamificationRepository,
  iqArenaRepository,
} from '@/services/repositories';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { canLaunchSpeedMathEndlessSurvival } from '@/services/membership/membershipGates';
import { resolveEffectiveStudentUserId } from '@/services/student/localUserOwnership';
import { syncEngine } from '@/services/sync/syncEngine';
import type { XpTransactionRecord } from '@/types/domain';
import type {
  IqArenaGameKey,
  IqArenaModeKey,
  IqArenaPersonalBestRecord,
  PersonalBestCandidateInput,
  PersonalBestUpsertResult,
  SpeedMathAnswerFormat,
  SpeedMathMainTopicId,
  SpeedMathMode,
  SpeedMathTopicGroupKey,
  SpeedMathTopicId,
} from '@/types/iqArena';

export type ActiveIqArenaActivity = 'hub' | 'memory_math' | IqArenaGameKey;

interface IqArenaStoreState {
  status: 'idle' | 'loading' | 'ready';
  activeActivity: ActiveIqArenaActivity;
  personalBests: IqArenaPersonalBestRecord[];

  // Speed Math Sprint configuration state (all 10 main topics selected by default)
  selectedSpeedMathMode: SpeedMathMode;
  selectedAnswerFormat: SpeedMathAnswerFormat;
  selectedMainTopics: SpeedMathMainTopicId[];
  selectedTopics: SpeedMathTopicId[];
  soundEnabled: boolean;

  hydratePersonalBests: () => Promise<void>;
  setActiveActivity: (activity: ActiveIqArenaActivity) => void;
  setSelectedSpeedMathMode: (mode: SpeedMathMode) => void;
  setSelectedAnswerFormat: (format: SpeedMathAnswerFormat) => void;
  toggleMainTopic: (mainTopicId: SpeedMathMainTopicId) => void;
  resetMainTopics: () => void;
  toggleTopic: (topicId: SpeedMathTopicId) => void;
  selectTopicGroup: (groupKey: SpeedMathTopicGroupKey) => void;
  selectAllTopics: () => void;
  clearTopics: () => void;
  setSoundEnabled: (enabled: boolean) => void;

  getBestForGameMode: (
    gameKey: IqArenaGameKey,
    modeKey: IqArenaModeKey,
    configurationKey?: string,
  ) => IqArenaPersonalBestRecord | null;

  recordCompletedRun: (
    candidate: PersonalBestCandidateInput,
  ) => Promise<PersonalBestUpsertResult>;
}

function resolveCurrentUserId(): string {
  const authUser = useAuthStore.getState().user;
  return authUser?.id || DEMO_USER_ID;
}

export const useIqArenaStore = create<IqArenaStoreState>()((set, get) => ({
  status: 'idle',
  activeActivity: 'hub',
  personalBests: [],

  selectedSpeedMathMode: 'time_attack',
  selectedAnswerFormat: 'mcq',
  selectedMainTopics: [...ALL_MAIN_SPEED_MATH_TOPIC_IDS],
  selectedTopics: resolveInternalTopicsFromMainTopics(
    ALL_MAIN_SPEED_MATH_TOPIC_IDS,
  ),
  soundEnabled: true,

  async hydratePersonalBests() {
    if (get().status === 'loading') return;
    set({ status: 'loading' });
    try {
      const userId = resolveCurrentUserId();
      const records = await iqArenaRepository.getPersonalBests(userId);
      set({
        personalBests: records,
        status: 'ready',
      });
    } catch {
      set({ status: 'ready' });
    }
  },

  setActiveActivity(activity) {
    if (
      activity === 'speed_math' &&
      get().selectedSpeedMathMode === 'endless_survival' &&
      !canLaunchSpeedMathEndlessSurvival(
        useMembershipStore.getState().getEffectiveTier(),
      )
    ) {
      useMembershipStore.getState().openProFeatureDialog('endless_survival');
      return;
    }
    set({ activeActivity: activity });
  },

  setSelectedSpeedMathMode(mode) {
    if (
      mode === 'endless_survival' &&
      !canLaunchSpeedMathEndlessSurvival(
        useMembershipStore.getState().getEffectiveTier(),
      )
    ) {
      useMembershipStore.getState().openProFeatureDialog('endless_survival');
      return;
    }
    set({ selectedSpeedMathMode: mode });
  },

  setSelectedAnswerFormat(format) {
    set({ selectedAnswerFormat: format });
  },

  toggleMainTopic(mainTopicId) {
    const current = get().selectedMainTopics;
    const exists = current.includes(mainTopicId);
    const nextMain = exists
      ? current.filter((id) => id !== mainTopicId)
      : [...current, mainTopicId];

    set({
      selectedMainTopics: nextMain,
      selectedTopics: resolveInternalTopicsFromMainTopics(nextMain),
    });
  },

  resetMainTopics() {
    const allMain = [...ALL_MAIN_SPEED_MATH_TOPIC_IDS];
    set({
      selectedMainTopics: allMain,
      selectedTopics: resolveInternalTopicsFromMainTopics(allMain),
    });
  },

  toggleTopic(topicId) {
    const current = get().selectedTopics;
    const exists = current.includes(topicId);
    if (exists) {
      set({
        selectedTopics: current.filter((id) => id !== topicId),
      });
    } else {
      set({
        selectedTopics: [...current, topicId],
      });
    }
  },

  selectTopicGroup(groupKey) {
    const groupTopicIds = SPEED_MATH_TOPICS.filter(
      (t) => t.groupKey === groupKey,
    ).map((t) => t.id);
    const current = new Set(get().selectedTopics);
    const allInGroupSelected = groupTopicIds.every((id) => current.has(id));

    if (allInGroupSelected) {
      const next = get().selectedTopics.filter(
        (id) => !groupTopicIds.includes(id),
      );
      set({ selectedTopics: next });
    } else {
      for (const id of groupTopicIds) {
        current.add(id);
      }
      set({ selectedTopics: Array.from(current) });
    }
  },

  selectAllTopics() {
    const allMain = [...ALL_MAIN_SPEED_MATH_TOPIC_IDS];
    set({
      selectedMainTopics: allMain,
      selectedTopics: SPEED_MATH_TOPICS.map((t) => t.id),
    });
  },

  clearTopics() {
    set({
      selectedMainTopics: [],
      selectedTopics: [],
    });
  },

  setSoundEnabled(enabled) {
    set({ soundEnabled: enabled });
  },

  getBestForGameMode(gameKey, modeKey, configurationKey) {
    const records = get().personalBests.filter(
      (r) => r.gameKey === gameKey && r.modeKey === modeKey,
    );
    if (records.length === 0) return null;

    if (configurationKey) {
      const exact = records.find(
        (r) => r.configurationKey === configurationKey,
      );
      if (exact) return exact;
    }

    const overall = records.find((r) => r.configurationKey === 'overall');
    if (overall) return overall;

    return records.reduce((best, curr) => {
      if (gameKey === 'speed_math' && modeKey === 'endless_survival') {
        return curr.bestStreak > best.bestStreak ? curr : best;
      }
      if (
        gameKey === 'word_hunt' ||
        gameKey === 'grid_recall' ||
        gameKey === 'sequence_rush'
      ) {
        if ((curr.bestLevel ?? 0) !== (best.bestLevel ?? 0)) {
          return (curr.bestLevel ?? 0) > (best.bestLevel ?? 0) ? curr : best;
        }
        return curr.bestScore > best.bestScore ? curr : best;
      }
      if (gameKey === 'pattern_forge') {
        return curr.bestStreak > best.bestStreak ? curr : best;
      }
      return curr.bestScore > best.bestScore ? curr : best;
    }, records[0]);
  },

  async recordCompletedRun(candidate) {
    const userId = resolveCurrentUserId();
    const result = await iqArenaRepository.evaluateAndUpsertPersonalBest(
      candidate,
      userId,
    );

    const updatedBests = await iqArenaRepository.getPersonalBests(userId);
    set({ personalBests: updatedBests });

    // Award bounded XP for valid completed runs & personal bests
    if (result.xpAwarded > 0) {
      try {
        const effectiveUserId = resolveEffectiveStudentUserId();
        const todayKey = formatLocalDateKey(new Date());
        const existingLedger = await gamificationRepository.getLedger(
          effectiveUserId,
        );
        const todayArenaXp = existingLedger
          .filter(
            (tx) =>
              tx.localDateKey === todayKey &&
              tx.sourceEntityId.startsWith('iq_arena_'),
          )
          .reduce((sum, tx) => sum + tx.totalXp, 0);

        const remainingCap = Math.max(0, 120 - todayArenaXp);
        const grantedXp = Math.min(result.xpAwarded, remainingCap);

        if (grantedXp > 0) {
          const nowIso = new Date().toISOString();
          const eventId = `iq_arena_${candidate.gameKey}_${candidate.modeKey}_${Date.now()}`;
          const newTx: XpTransactionRecord = {
            id: `xp_${eventId}`,
            userId: effectiveUserId,
            eventId,
            eventType: result.isNewBest
              ? 'practice_milestone_achieved'
              : 'practice_quiz_completed',
            category: 'practice',
            sourceEntityId: `iq_arena_${candidate.gameKey}`,
            description: result.isNewBest
              ? `IQ Arena New Personal Best (${candidate.gameKey.replace(/_/g, ' ')})`
              : `IQ Arena Challenge Completed (${candidate.gameKey.replace(/_/g, ' ')})`,
            descriptionHi: result.isNewBest
              ? `आईक्यू एरीना नया सर्वश्रेष्ठ रिकॉर्ड`
              : `आईक्यू एरीना अभ्यास पूर्ण`,
            baseXp: grantedXp,
            bonusXp: 0,
            totalXp: grantedXp,
            localDateKey: todayKey,
            awardedAt: nowIso,
          };
          await gamificationRepository.saveLedger(
            [...existingLedger, newTx],
            effectiveUserId,
          );
          if (effectiveUserId !== DEMO_USER_ID) {
            await syncEngine.trackMutation(
              'xp_transaction',
              newTx.eventId,
              'CREATE',
              newTx as unknown as Record<string, unknown>,
            );
          }
          void useGamificationStore.getState().hydrateAndSync();
        }
      } catch {
        // Non-fatal XP sync
      }
    }

    return result;
  },
}));
