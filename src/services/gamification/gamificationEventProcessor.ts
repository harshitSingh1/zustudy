import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  normalizeAndSplitSessions,
  sumSlicesMinutes,
} from '@/services/analytics/studyTimeAggregator';
import {
  evaluateAchievementsFromSources,
  type AchievementSourceContext,
} from '@/services/gamification/achievementEngine';
import {
  computeLevelProgressionSnapshot,
  computePendingLevelUpCelebration,
} from '@/services/gamification/levelEngine';
import {
  evaluateUnlockedRewards,
  REWARD_CATALOGUE,
} from '@/services/gamification/rewardEngine';
import {
  buildDailyStoryXpTransaction,
  buildFocusSessionXpTransaction,
  buildGoalAchievedXpTransaction,
  buildManualStudyLogXpTransaction,
  buildMissionCompletedXpTransaction,
  buildPracticeQuizXpTransaction,
  buildRevisionMasteryXpTransaction,
  buildRevisionReviewXpTransaction,
  buildStreakMilestoneXpTransaction,
  buildTopicCompletedXpTransaction,
  computeTotalXpFromLedger,
  DEFAULT_XP_RULES,
} from '@/services/gamification/xpEngine';
import { countMasteredCanonicalTopics } from '@/services/subjects/topicProgressCalculator';
import type {
  ComebackModeState,
  EvaluatedAchievementItem,
  EvaluatedRewardItem,
  GamificationAnalyticsSummary,
  GoalEvaluatedItem,
  GoalRecord,
  LevelProgressionSnapshot,
  LevelUpCelebrationPayload,
  MissionInstance,
  MistakeNotebookEntry,
  QuizAttemptRecord,
  RecordedStudySession,
  RewardItemDefinition,
  RevisionScheduleEntry,
  StreakAndConsistencySummary,
  StudentPersonalizationProfile,
  SubjectRecord,
  TimetableSessionBlock,
  TopicRecord,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  XpActivityCategory,
  XpRulesConfig,
  XpTransactionRecord,
} from '@/types/domain';

export interface GamificationSyncInput {
  sessions: RecordedStudySession[];
  quizAttempts: QuizAttemptRecord[];
  notebookEntries: MistakeNotebookEntry[];
  revisionSchedules: RevisionScheduleEntry[];
  timetableBlocks: TimetableSessionBlock[];
  goals: GoalRecord[];
  evaluatedGoals: GoalEvaluatedItem[];
  missions: MissionInstance[];
  subjects: SubjectRecord[];
  topics: TopicRecord[];
  streakSummary: StreakAndConsistencySummary | null;
  comebackState: ComebackModeState | null;
  existingLedger: XpTransactionRecord[];
  existingUnlockedAchievements: UnlockedAchievementRecord[];
  existingUnlockedRewards: UnlockedRewardRecord[];
  profile: StudentPersonalizationProfile;
  todayDateKey: string;
  nowIso?: string;
  rules?: XpRulesConfig;
}

export interface GamificationSyncResult {
  ledger: XpTransactionRecord[];
  unlockedAchievements: UnlockedAchievementRecord[];
  evaluatedAchievements: EvaluatedAchievementItem[];
  unlockedRewards: UnlockedRewardRecord[];
  evaluatedRewards: EvaluatedRewardItem[];
  levelSnapshot: LevelProgressionSnapshot;
  newlyAddedTransactions: XpTransactionRecord[];
  newlyUnlockedAchievements: EvaluatedAchievementItem[];
  newlyUnlockedRewards: RewardItemDefinition[];
  pendingLevelUpCelebration: LevelUpCelebrationPayload | null;
  analyticsSummary: GamificationAnalyticsSummary;
}

export function synchronizeAndProcessGamificationState(
  input: GamificationSyncInput,
): GamificationSyncResult {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const rules = input.rules ?? DEFAULT_XP_RULES;

  // Deduplicate existing ledger by eventId
  const ledger: XpTransactionRecord[] = [];
  const seenEventIds = new Set<string>();
  for (const tx of input.existingLedger) {
    if (!tx || !tx.eventId || seenEventIds.has(tx.eventId)) continue;
    seenEventIds.add(tx.eventId);
    ledger.push(tx);
  }

  const newlyAddedTransactions: XpTransactionRecord[] = [];
  const appendTx = (tx: XpTransactionRecord | null) => {
    if (!tx || seenEventIds.has(tx.eventId)) return;
    seenEventIds.add(tx.eventId);
    ledger.push(tx);
    newlyAddedTransactions.push(tx);
  };

  // 1. Sort sessions chronologically so daily caps apply deterministically
  const sortedSessions = [...input.sessions].sort((a, b) =>
    (a.startedAt || a.createdAt || '').localeCompare(
      b.startedAt || b.createdAt || '',
    ),
  );
  for (const session of sortedSessions) {
    if (session.recordingMethod === 'timer') {
      appendTx(buildFocusSessionXpTransaction(session, ledger, rules));
    } else if (session.recordingMethod === 'manual') {
      appendTx(buildManualStudyLogXpTransaction(session, ledger, rules));
    }
  }

  // 2. Process finalized quiz attempts chronologically
  const sortedQuizzes = [...input.quizAttempts].sort((a, b) =>
    (a.submittedAt || a.updatedAt).localeCompare(b.submittedAt || b.updatedAt),
  );
  for (const attempt of sortedQuizzes) {
    if (attempt.config?.tag === 'daily_subject_story') {
      appendTx(buildDailyStoryXpTransaction(attempt, ledger));
    } else {
      appendTx(buildPracticeQuizXpTransaction(attempt, ledger, rules));
    }
  }

  // 3. Process persisted revision review events and mastery milestones
  for (const schedule of input.revisionSchedules) {
    for (const reviewEvt of schedule.reviewHistory ?? []) {
      appendTx(
        buildRevisionReviewXpTransaction(schedule, reviewEvt, ledger, rules),
      );
    }
    if (schedule.status === 'mastered') {
      appendTx(buildRevisionMasteryXpTransaction(schedule, ledger, rules));
    }
  }

  // 4. Process completed missions & weekly challenges
  for (const mission of input.missions) {
    appendTx(buildMissionCompletedXpTransaction(mission, ledger, rules));
  }

  // 5. Process achieved goals
  for (const evaluatedGoal of input.evaluatedGoals) {
    appendTx(
      buildGoalAchievedXpTransaction(
        evaluatedGoal,
        input.todayDateKey,
        ledger,
        rules,
      ),
    );
  }

  // 6. Process completed syllabus topics
  const subjectNameById = new Map(
    input.subjects.map((s) => [s.id, s.name]),
  );
  for (const topic of input.topics) {
    if (topic.status === 'completed') {
      const subjName = subjectNameById.get(topic.subjectId) ?? 'Subject';
      appendTx(
        buildTopicCompletedXpTransaction(topic, subjName, ledger, rules),
      );
    }
  }

  // 7. Process authoritative streak milestones (3, 7, 14, 30, 60, 100)
  const bestStreak = Math.max(
    input.streakSummary?.currentStreakDays ?? 0,
    input.streakSummary?.longestStreakDays ?? 0,
  );
  for (const milestoneDays of [3, 7, 14, 30, 60, 100]) {
    if (bestStreak >= milestoneDays) {
      appendTx(
        buildStreakMilestoneXpTransaction(
          milestoneDays,
          input.todayDateKey,
          ledger,
          rules,
        ),
      );
    }
  }

  // 8. Evaluate achievements in up to 2 passes (so XP/level achievements unlocked by achievement XP also resolve)
  const unlockedAchievementsMap = new Map<string, UnlockedAchievementRecord>();
  for (const item of input.existingUnlockedAchievements) {
    if (item && item.achievementId) {
      const existing = unlockedAchievementsMap.get(item.achievementId);
      if (
        !existing ||
        (item.unlockedAt &&
          existing.unlockedAt &&
          item.unlockedAt < existing.unlockedAt)
      ) {
        unlockedAchievementsMap.set(item.achievementId, item);
      }
    }
  }

  const newlyUnlockedAchievements: EvaluatedAchievementItem[] = [];
  let evaluatedAchievements: EvaluatedAchievementItem[] = [];

  for (let pass = 0; pass < 2; pass++) {
    const currentTotalXp = computeTotalXpFromLedger(ledger);
    const currentLevelSnap = computeLevelProgressionSnapshot(currentTotalXp);

    const ctx: AchievementSourceContext = {
      sessions: input.sessions,
      quizAttempts: input.quizAttempts,
      notebookEntries: input.notebookEntries,
      revisionSchedules: input.revisionSchedules,
      timetableBlocks: input.timetableBlocks,
      goals: input.goals,
      evaluatedGoals: input.evaluatedGoals,
      missions: input.missions,
      subjects: input.subjects,
      topics: input.topics,
      streakSummary: input.streakSummary,
      comebackState: input.comebackState,
      totalXp: currentTotalXp,
      currentLevel: currentLevelSnap.currentLevel,
      existingUnlocked: Array.from(unlockedAchievementsMap.values()),
    };

    evaluatedAchievements = evaluateAchievementsFromSources(ctx);

    let unlockedAnyInPass = false;
    for (const item of evaluatedAchievements) {
      if (
        item.isUnlocked &&
        !unlockedAchievementsMap.has(item.definition.id)
      ) {
        unlockedAnyInPass = true;
        const unlockRecord: UnlockedAchievementRecord = {
          achievementId: item.definition.id,
          userId: DEMO_USER_ID,
          unlockedAt: nowIso,
          xpAwarded: item.definition.xpReward,
        };
        unlockedAchievementsMap.set(item.definition.id, unlockRecord);
        newlyUnlockedAchievements.push({
          ...item,
          unlockedAt: nowIso,
        });

        const achEventId = `achievement_unlock:${item.definition.id}`;
        appendTx({
          id: `xptx-ach-${item.definition.id}`,
          userId: DEMO_USER_ID,
          eventId: achEventId,
          eventType: 'achievement_unlocked',
          category: 'achievements',
          sourceEntityId: item.definition.id,
          description: `Unlocked achievement: ${item.definition.name}`,
          descriptionHi: `उपलब्धि अनलॉक की: ${item.definition.nameHi}`,
          baseXp: item.definition.xpReward,
          bonusXp: 0,
          totalXp: item.definition.xpReward,
          localDateKey: input.todayDateKey,
          awardedAt: nowIso,
          metadata: {
            achievementId: item.definition.id,
            rarity: item.definition.rarity,
          },
        });
      }
    }

    if (!unlockedAnyInPass) {
      break;
    }
  }

  // Final XP & Level calculation
  const finalTotalXp = computeTotalXpFromLedger(ledger);
  const levelSnapshot = computeLevelProgressionSnapshot(finalTotalXp);
  const unlockedAchievements = Array.from(unlockedAchievementsMap.values());

  // Re-evaluate achievements one final time so unlockedAt timestamps are populated on every item
  evaluatedAchievements = evaluateAchievementsFromSources({
    sessions: input.sessions,
    quizAttempts: input.quizAttempts,
    notebookEntries: input.notebookEntries,
    revisionSchedules: input.revisionSchedules,
    timetableBlocks: input.timetableBlocks,
    goals: input.goals,
    evaluatedGoals: input.evaluatedGoals,
    missions: input.missions,
    subjects: input.subjects,
    topics: input.topics,
    streakSummary: input.streakSummary,
    comebackState: input.comebackState,
    totalXp: finalTotalXp,
    currentLevel: levelSnapshot.currentLevel,
    existingUnlocked: unlockedAchievements,
  });

  // 9. Evaluate rewards & persist newly unlocked rewards
  const unlockedRewardsMap = new Map<string, UnlockedRewardRecord>();
  for (const r of input.existingUnlockedRewards) {
    if (r && r.rewardId) {
      unlockedRewardsMap.set(r.rewardId, r);
    }
  }

  const initialEvaluatedRewards = evaluateUnlockedRewards({
    totalXp: finalTotalXp,
    currentLevel: levelSnapshot.currentLevel,
    unlockedAchievements,
    existingUnlockedRewards: Array.from(unlockedRewardsMap.values()),
    profile: input.profile,
  });

  const newlyUnlockedRewards: RewardItemDefinition[] = [];
  for (const rItem of initialEvaluatedRewards) {
    if (
      rItem.isUnlocked &&
      rItem.definition.unlockRule.kind !== 'pro' &&
      !unlockedRewardsMap.has(rItem.definition.id)
    ) {
      unlockedRewardsMap.set(rItem.definition.id, {
        rewardId: rItem.definition.id,
        userId: DEMO_USER_ID,
        unlockedAt: nowIso,
        unlockReason: rItem.definition.unlockRequirementLabel,
      });
      if (rItem.definition.unlockRule.kind !== 'starter') {
        newlyUnlockedRewards.push(rItem.definition);
      }
    }
  }

  const unlockedRewards = Array.from(unlockedRewardsMap.values());
  const evaluatedRewards = evaluateUnlockedRewards({
    totalXp: finalTotalXp,
    currentLevel: levelSnapshot.currentLevel,
    unlockedAchievements,
    existingUnlockedRewards: unlockedRewards,
    profile: input.profile,
  });

  // 10. Pending level-up celebration (only if level > acknowledgedLevelUpLevel)
  const pendingLevelUpCelebration = computePendingLevelUpCelebration({
    totalXp: finalTotalXp,
    acknowledgedLevelUpLevel: input.profile.acknowledgedLevelUpLevel,
    newlyUnlockedRewards,
  });

  // 11. Compute Gamification Analytics Summary
  const xpByCategory: Record<XpActivityCategory, number> = {
    focus: 0,
    manual_study: 0,
    practice: 0,
    revision: 0,
    missions_goals: 0,
    streaks: 0,
    topics: 0,
    achievements: 0,
  };

  const dailyXpMap = new Map<
    string,
    { xpEarned: number; transactionCount: number }
  >();

  for (const tx of ledger) {
    xpByCategory[tx.category] = (xpByCategory[tx.category] ?? 0) + tx.totalXp;
    const prev = dailyXpMap.get(tx.localDateKey) ?? {
      xpEarned: 0,
      transactionCount: 0,
    };
    dailyXpMap.set(tx.localDateKey, {
      xpEarned: prev.xpEarned + tx.totalXp,
      transactionCount: prev.transactionCount + 1,
    });
  }

  const dailyXpSeries = Array.from(dailyXpMap.entries())
    .map(([dateKey, stats]) => ({
      dateKey,
      xpEarned: stats.xpEarned,
      transactionCount: stats.transactionCount,
    }))
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  const validSlices = normalizeAndSplitSessions(
    input.sessions,
    input.todayDateKey,
  );
  const totalStudyMinutes = sumSlicesMinutes(validSlices).totalActualMinutes;
  const totalStudyHours = Number((totalStudyMinutes / 60).toFixed(1));

  const completedQuizzesTotal = input.quizAttempts.filter(
    (a) =>
      (a.status === 'completed' || a.status === 'expired') &&
      (a.scoreSummary?.attemptedCount ?? 0) >= 1,
  ).length;

  const uniqueQuestionsSet = new Set<string>();
  for (const attempt of input.quizAttempts) {
    if (attempt.status !== 'completed' && attempt.status !== 'expired') {
      continue;
    }
    for (const [qId, state] of Object.entries(attempt.itemStates ?? {})) {
      if (state.evaluation?.isAttempted || state.response !== null) {
        uniqueQuestionsSet.add(qId);
      }
    }
  }

  const masteredRevisionQuestionsTotal = input.revisionSchedules.filter(
    (s) => s.status === 'mastered',
  ).length;
  const masteredTopicsCount = countMasteredCanonicalTopics(
    input.quizAttempts,
    input.topics,
  );

  const unlockedAchievementsCount = evaluatedAchievements.filter(
    (a) => a.isUnlocked,
  ).length;
  const totalAchievementsCount = evaluatedAchievements.length;

  const unlockedRewardsCount = evaluatedRewards.filter(
    (r) => r.isUnlocked,
  ).length;

  const currentStreakDays = input.streakSummary?.currentStreakDays ?? 0;
  const longestStreakDays = input.streakSummary?.longestStreakDays ?? 0;

  const analyticsSummary: GamificationAnalyticsSummary = {
    totalXp: finalTotalXp,
    currentLevel: levelSnapshot.currentLevel,
    rankName: levelSnapshot.rank.name,
    rankNameHi: levelSnapshot.rank.nameHi,
    xpByCategory,
    dailyXpSeries,
    unlockedAchievementsCount,
    totalAchievementsCount,
    achievementCompletionPercentage:
      totalAchievementsCount > 0
        ? Math.round((unlockedAchievementsCount / totalAchievementsCount) * 100)
        : 0,
    unlockedRewardsCount,
    totalRewardsCount: REWARD_CATALOGUE.length,
    focusHoursTotal: totalStudyHours,
    totalFocusHours: totalStudyHours,
    totalStudyMinutes,
    currentStreakDays,
    longestStreakDays,
    completedQuizzesTotal,
    completedQuizzesCount: completedQuizzesTotal,
    uniqueQuestionsAttemptedTotal: uniqueQuestionsSet.size,
    masteredRevisionQuestionsTotal,
    masteredQuestionsCount: masteredRevisionQuestionsTotal,
    masteredTopicsCount,
  };

  // Sort ledger newest-first for UI display
  const sortedLedger = [...ledger].sort((a, b) =>
    b.awardedAt.localeCompare(a.awardedAt),
  );

  return {
    ledger: sortedLedger,
    unlockedAchievements,
    evaluatedAchievements,
    unlockedRewards,
    evaluatedRewards,
    levelSnapshot,
    newlyAddedTransactions,
    newlyUnlockedAchievements,
    newlyUnlockedRewards,
    pendingLevelUpCelebration,
    analyticsSummary,
  };
}
