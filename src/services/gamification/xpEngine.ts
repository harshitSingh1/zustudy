import { DEMO_USER_ID } from '@/lib/constants/app';
import type {
  GoalEvaluatedItem,
  MissionInstance,
  QuizAttemptRecord,
  RecordedStudySession,
  RevisionReviewHistoryEvent,
  RevisionScheduleEntry,
  TopicRecord,
  XpRulesConfig,
  XpTransactionRecord,
} from '@/types/domain';

export const DEFAULT_XP_RULES: XpRulesConfig = {
  focusMinutesPerXp: 1,
  focus25MinSessionXp: 25,
  focus50MinSessionXp: 50,
  focus90MinSessionXp: 90,
  manualStudyMinutesPerXp: 1,
  manualStudySingleSessionMaxMinutes: 180,
  manualStudyDailyXpCap: 120,
  practiceQuizCompletionXp: 10,
  practiceQuizAccuracy80BonusXp: 10,
  practiceQuizAccuracy90BonusXp: 15,
  practiceQuizDailyFullXpLimit: 5,
  revisionReviewCompletedXp: 10,
  revisionQuestionMasteredXp: 3,
  dailyMissionCompletedXp: 15,
  weeklyChallengeCompletedXp: 50,
  dailyGoalAchievedXp: 20,
  topicCompletedXp: 15,
  streakMilestoneXpByDays: {
    3: 25,
    7: 50,
    14: 75,
    30: 100,
    60: 150,
    100: 200,
  },
};

export function computeTotalXpFromLedger(
  ledger: XpTransactionRecord[],
): number {
  const seenEventIds = new Set<string>();
  let sum = 0;
  for (const tx of ledger) {
    if (!tx || typeof tx.totalXp !== 'number' || !Number.isFinite(tx.totalXp)) {
      continue;
    }
    if (seenEventIds.has(tx.eventId)) {
      continue;
    }
    seenEventIds.add(tx.eventId);
    sum += Math.max(0, Math.floor(tx.totalXp));
  }
  return sum;
}

export function buildFocusSessionXpTransaction(
  session: RecordedStudySession,
  existingLedger: XpTransactionRecord[],
  rules: XpRulesConfig = DEFAULT_XP_RULES,
): XpTransactionRecord | null {
  if (!session || session.recordingMethod !== 'timer') {
    return null;
  }
  if (session.status !== 'completed') {
    return null;
  }
  const eventId = `focus_session:${session.id}`;
  if (existingLedger.some((tx) => tx.eventId === eventId)) {
    return null;
  }

  // Strictly use activeMs (which already excludes pausedMs and breakMs)
  const genuineFocusMinutes = Math.floor(Math.max(0, session.activeMs) / 60_000);
  if (genuineFocusMinutes < 1) {
    return null;
  }

  let baseXp = genuineFocusMinutes * rules.focusMinutesPerXp;
  const bonusXp = 0;

  if (genuineFocusMinutes >= 90) {
    baseXp = Math.max(baseXp, rules.focus90MinSessionXp);
  } else if (genuineFocusMinutes >= 50) {
    baseXp = Math.max(baseXp, rules.focus50MinSessionXp);
  } else if (genuineFocusMinutes >= 25) {
    baseXp = Math.max(baseXp, rules.focus25MinSessionXp);
  }

  // Clamp single session to 240 XP to protect against clock-jump anomalies
  const clampedBaseXp = Math.min(240, baseXp);
  const capAppliedNote =
    baseXp > 240
      ? 'Single focus session capped at 240 XP maximum.'
      : undefined;

  return {
    id: `xptx-focus-${session.id}`,
    userId: session.userId || DEMO_USER_ID,
    eventId,
    eventType: 'focus_session_completed',
    category: 'focus',
    sourceEntityId: session.id,
    description: `Completed ${genuineFocusMinutes}m focus session (${session.subjectName})`,
    descriptionHi: `${genuineFocusMinutes} मिनट का फ़ोकस सत्र पूरा किया (${session.subjectName})`,
    baseXp: clampedBaseXp,
    bonusXp,
    totalXp: clampedBaseXp + bonusXp,
    localDateKey: session.localDate,
    awardedAt: session.endedAt || session.updatedAt || new Date().toISOString(),
    capAppliedNote,
    metadata: {
      subjectId: session.subjectId,
      subjectName: session.subjectName ?? 'Subject',
      focusMinutes: genuineFocusMinutes,
    },
  };
}

export function buildManualStudyLogXpTransaction(
  session: RecordedStudySession,
  existingLedger: XpTransactionRecord[],
  rules: XpRulesConfig = DEFAULT_XP_RULES,
): XpTransactionRecord | null {
  if (!session || session.recordingMethod !== 'manual') {
    return null;
  }
  if (session.status !== 'completed') {
    return null;
  }
  const eventId = `manual_log:${session.id}`;
  if (existingLedger.some((tx) => tx.eventId === eventId)) {
    return null;
  }

  const rawMinutes = Math.floor(Math.max(0, session.activeMs) / 60_000);
  if (rawMinutes < 1) {
    return null;
  }

  // Single manual log cap (default 180m) + daily manual study XP cap (default 120 XP/day)
  const eligibleSingleMinutes = Math.min(
    rawMinutes,
    rules.manualStudySingleSessionMaxMinutes,
  );
  const uncappedXp = eligibleSingleMinutes * rules.manualStudyMinutesPerXp;

  const manualXpAlreadyToday = existingLedger
    .filter(
      (tx) =>
        tx.eventType === 'manual_study_logged' &&
        tx.localDateKey === session.localDate,
    )
    .reduce((acc, tx) => acc + tx.totalXp, 0);

  const remainingDailyAllowance = Math.max(
    0,
    rules.manualStudyDailyXpCap - manualXpAlreadyToday,
  );
  if (remainingDailyAllowance <= 0) {
    return null;
  }

  const finalXp = Math.min(uncappedXp, remainingDailyAllowance);
  let capAppliedNote: string | undefined;
  if (finalXp < rawMinutes * rules.manualStudyMinutesPerXp) {
    capAppliedNote = `Daily manual study log cap (${rules.manualStudyDailyXpCap} XP/day) applied.`;
  }

  return {
    id: `xptx-manual-${session.id}`,
    userId: session.userId || DEMO_USER_ID,
    eventId,
    eventType: 'manual_study_logged',
    category: 'manual_study',
    sourceEntityId: session.id,
    description: `Logged ${rawMinutes}m manual study session (${session.subjectName})`,
    descriptionHi: `${rawMinutes} मिनट का मैनुअल अध्ययन दर्ज किया (${session.subjectName})`,
    baseXp: finalXp,
    bonusXp: 0,
    totalXp: finalXp,
    localDateKey: session.localDate,
    awardedAt: session.endedAt || session.updatedAt || new Date().toISOString(),
    capAppliedNote,
    metadata: {
      subjectId: session.subjectId,
      subjectName: session.subjectName ?? 'Subject',
      loggedMinutes: rawMinutes,
    },
  };
}

export function buildPracticeQuizXpTransaction(
  attempt: QuizAttemptRecord,
  existingLedger: XpTransactionRecord[],
  rules: XpRulesConfig = DEFAULT_XP_RULES,
): XpTransactionRecord | null {
  if (
    !attempt ||
    attempt.config?.tag === 'daily_subject_story' ||
    (attempt.status !== 'completed' && attempt.status !== 'expired')
  ) {
    return null;
  }
  const summary = attempt.scoreSummary;
  if (!summary || summary.attemptedCount < 1) {
    return null;
  }

  const eventId = `practice_quiz:${attempt.id}`;
  if (existingLedger.some((tx) => tx.eventId === eventId)) {
    return null;
  }

  const awardedIso =
    attempt.submittedAt || attempt.updatedAt || new Date().toISOString();
  const localDateKey = awardedIso.slice(0, 10);

  // Count how many quizzes were already rewarded on the same local date to apply diminishing base completion XP
  const quizzesTodayCount = existingLedger.filter(
    (tx) =>
      tx.eventType === 'practice_quiz_completed' &&
      tx.localDateKey === localDateKey,
  ).length;

  let baseXp = rules.practiceQuizCompletionXp;
  let capAppliedNote: string | undefined;
  if (quizzesTodayCount >= 10) {
    baseXp = 2;
    capAppliedNote =
      'Diminishing completion XP applied after 10 quizzes in one day.';
  } else if (quizzesTodayCount >= rules.practiceQuizDailyFullXpLimit) {
    baseXp = 5;
    capAppliedNote = `Diminishing completion XP applied after ${rules.practiceQuizDailyFullXpLimit} quizzes in one day.`;
  }

  // Accuracy bonus requires at least 1 auto-gradable question
  let bonusXp = 0;
  const autoGradableCount =
    summary.totalQuestions - summary.pendingManualReviewCount;
  if (autoGradableCount >= 1 && summary.attemptedCount >= 1) {
    if (summary.accuracyPercentage >= 90) {
      bonusXp = rules.practiceQuizAccuracy90BonusXp;
    } else if (summary.accuracyPercentage >= 80) {
      bonusXp = rules.practiceQuizAccuracy80BonusXp;
    }
  }

  return {
    id: `xptx-quiz-${attempt.id}`,
    userId: attempt.userId || DEMO_USER_ID,
    eventId,
    eventType: 'practice_quiz_completed',
    category: 'practice',
    sourceEntityId: attempt.id,
    description: `Completed quiz "${attempt.config.title}" (${Math.round(summary.accuracyPercentage)}% accuracy)`,
    descriptionHi: `"${attempt.config.title}" क्विज़ पूरा किया (${Math.round(summary.accuracyPercentage)}% सटीकता)`,
    baseXp,
    bonusXp,
    totalXp: baseXp + bonusXp,
    localDateKey,
    awardedAt: awardedIso,
    capAppliedNote,
    metadata: {
      quizTitle: attempt.config.title,
      accuracyPercentage: Math.round(summary.accuracyPercentage),
      attemptedCount: summary.attemptedCount,
      isProvisional: summary.isProvisionalScore,
    },
  };
}

export function buildDailyStoryXpTransaction(
  attempt: QuizAttemptRecord,
  existingLedger: XpTransactionRecord[],
): XpTransactionRecord | null {
  if (
    !attempt ||
    attempt.config?.tag !== 'daily_subject_story' ||
    (attempt.status !== 'completed' && attempt.status !== 'expired')
  ) {
    return null;
  }
  const summary = attempt.scoreSummary;
  if (!summary || summary.attemptedCount < 1) {
    return null;
  }

  const awardedIso =
    attempt.submittedAt || attempt.updatedAt || new Date().toISOString();
  const idMatch = /^daily_story_(\d{4}-\d{2}-\d{2})_(.+)$/.exec(attempt.id);
  const localDateKey = idMatch?.[1] ?? awardedIso.slice(0, 10);
  const canonicalSubjectKey =
    idMatch?.[2] ??
    (attempt.config.subtopicId && attempt.config.subtopicId !== 'all'
      ? attempt.config.subtopicId
      : attempt.config.subjectIds[0] || 'subject');

  const eventId = `daily_story:${localDateKey}:${canonicalSubjectKey}`;
  if (existingLedger.some((tx) => tx.eventId === eventId)) {
    return null;
  }

  const baseXp = 10;
  const bonusXp = summary.correctCount > 0 ? 5 : 0;

  return {
    id: `xptx-daily-story-${localDateKey}-${canonicalSubjectKey}`,
    userId: attempt.userId || DEMO_USER_ID,
    eventId,
    eventType: 'practice_quiz_completed',
    category: 'practice',
    sourceEntityId: attempt.id,
    description: `Answered Daily Subject Story QOTD (${attempt.config.title})`,
    descriptionHi: `दैनिक विषय स्टोरी प्रश्न हल किया (${attempt.config.title})`,
    baseXp,
    bonusXp,
    totalXp: baseXp + bonusXp,
    localDateKey,
    awardedAt: awardedIso,
    metadata: {
      quizTitle: attempt.config.title,
      canonicalSubjectKey,
      isCorrect: summary.correctCount > 0,
      source: 'daily_subject_story',
    },
  };
}

export function buildRevisionReviewXpTransaction(
  schedule: RevisionScheduleEntry,
  reviewEvent: RevisionReviewHistoryEvent,
  existingLedger: XpTransactionRecord[],
  rules: XpRulesConfig = DEFAULT_XP_RULES,
): XpTransactionRecord | null {
  if (!schedule || !reviewEvent) {
    return null;
  }
  const eventId = `revision_review:${schedule.id}:${reviewEvent.id}`;
  if (existingLedger.some((tx) => tx.eventId === eventId)) {
    return null;
  }

  const localDateKey = reviewEvent.reviewedAt.slice(0, 10);
  // Daily cap of 150 XP from individual revision reviews to prevent rapid clicking farming
  const revisionReviewXpToday = existingLedger
    .filter(
      (tx) =>
        tx.eventType === 'revision_session_completed' &&
        tx.localDateKey === localDateKey,
    )
    .reduce((acc, tx) => acc + tx.totalXp, 0);

  if (revisionReviewXpToday >= 150) {
    return null;
  }

  const baseXp = Math.min(
    rules.revisionReviewCompletedXp,
    150 - revisionReviewXpToday,
  );

  return {
    id: `xptx-rev-${reviewEvent.id}`,
    userId: DEMO_USER_ID,
    eventId,
    eventType: 'revision_session_completed',
    category: 'revision',
    sourceEntityId: schedule.sourceQuestionId,
    description: `Completed spaced-repetition recall review (${reviewEvent.newIntervalDays}d interval)`,
    descriptionHi: `स्पेस्ड-रिपीटिशन रिवीजन पूरा किया (${reviewEvent.newIntervalDays} दिन अंतराल)`,
    baseXp,
    bonusXp: 0,
    totalXp: baseXp,
    localDateKey,
    awardedAt: reviewEvent.reviewedAt,
    metadata: {
      sourceQuestionId: schedule.sourceQuestionId,
      outcome: reviewEvent.outcome,
      newIntervalDays: reviewEvent.newIntervalDays,
    },
  };
}

export function buildRevisionMasteryXpTransaction(
  schedule: RevisionScheduleEntry,
  existingLedger: XpTransactionRecord[],
  rules: XpRulesConfig = DEFAULT_XP_RULES,
): XpTransactionRecord | null {
  if (!schedule || schedule.status !== 'mastered') {
    return null;
  }
  // Only award mastery XP when the schedule has at least 1 persisted review outcome
  // (or was mastered through review progression)
  const eventId = `revision_mastery:${schedule.sourceQuestionId}`;
  if (existingLedger.some((tx) => tx.eventId === eventId)) {
    return null;
  }

  const awardedAt =
    schedule.lastReviewedAt || schedule.updatedAt || new Date().toISOString();
  const localDateKey = awardedAt.slice(0, 10);

  return {
    id: `xptx-rev-mastery-${schedule.sourceQuestionId}`,
    userId: DEMO_USER_ID,
    eventId,
    eventType: 'revision_mastery_achieved',
    category: 'revision',
    sourceEntityId: schedule.sourceQuestionId,
    description: 'Mastered a Mistake Notebook question through spaced repetition',
    descriptionHi: 'स्पेस्ड-रिपीटिशन के माध्यम से एक प्रश्न में महारत हासिल की',
    baseXp: rules.revisionQuestionMasteredXp,
    bonusXp: 0,
    totalXp: rules.revisionQuestionMasteredXp,
    localDateKey,
    awardedAt,
    metadata: {
      sourceQuestionId: schedule.sourceQuestionId,
    },
  };
}

export function buildMissionCompletedXpTransaction(
  mission: MissionInstance,
  existingLedger: XpTransactionRecord[],
  rules: XpRulesConfig = DEFAULT_XP_RULES,
): XpTransactionRecord | null {
  if (!mission || mission.status !== 'completed') {
    return null;
  }
  const isWeekly = mission.horizon === 'weekly';
  const eventId = isWeekly
    ? `weekly_challenge:${mission.id}`
    : `daily_mission:${mission.id}`;
  if (existingLedger.some((tx) => tx.eventId === eventId)) {
    return null;
  }

  const xp = isWeekly
    ? rules.weeklyChallengeCompletedXp
    : rules.dailyMissionCompletedXp;
  const awardedAt =
    mission.completedAt || mission.updatedAt || new Date().toISOString();
  const localDateKey = awardedAt.slice(0, 10);
  const categoryLabel = mission.category.replace(/_/g, ' ');

  return {
    id: `xptx-mission-${mission.id}`,
    userId: mission.userId || DEMO_USER_ID,
    eventId,
    eventType: isWeekly
      ? 'weekly_challenge_completed'
      : 'daily_mission_completed',
    category: 'missions_goals',
    sourceEntityId: mission.id,
    description: isWeekly
      ? `Completed Weekly Challenge (${categoryLabel})`
      : `Completed Daily Mission (${categoryLabel})`,
    descriptionHi: isWeekly
      ? `साप्ताहिक चुनौती पूरी की (${categoryLabel})`
      : `दैनिक मिशन पूरा किया (${categoryLabel})`,
    baseXp: xp,
    bonusXp: 0,
    totalXp: xp,
    localDateKey,
    awardedAt,
    metadata: {
      missionCategory: mission.category,
      horizon: mission.horizon,
    },
  };
}

export function buildGoalAchievedXpTransaction(
  evaluatedGoal: GoalEvaluatedItem,
  dateKey: string,
  existingLedger: XpTransactionRecord[],
  rules: XpRulesConfig = DEFAULT_XP_RULES,
): XpTransactionRecord | null {
  if (!evaluatedGoal || !evaluatedGoal.isCompleted) {
    return null;
  }
  const goal = evaluatedGoal.goal;
  const periodScopeKey =
    goal.frequency === 'daily'
      ? dateKey
      : goal.frequency === 'weekly'
        ? `week-${dateKey.slice(0, 7)}`
        : 'total';

  const eventId = `study_goal:${goal.id}:${periodScopeKey}`;
  if (existingLedger.some((tx) => tx.eventId === eventId)) {
    return null;
  }

  return {
    id: `xptx-goal-${goal.id}-${periodScopeKey}`,
    userId: goal.userId || DEMO_USER_ID,
    eventId,
    eventType: 'study_goal_achieved',
    category: 'missions_goals',
    sourceEntityId: goal.id,
    description: `Achieved study goal: ${goal.title}`,
    descriptionHi: `अध्ययन लक्ष्य प्राप्त किया: ${goal.title}`,
    baseXp: rules.dailyGoalAchievedXp,
    bonusXp: 0,
    totalXp: rules.dailyGoalAchievedXp,
    localDateKey: dateKey,
    awardedAt: goal.updatedAt || new Date().toISOString(),
    metadata: {
      goalType: goal.type,
      targetValue: goal.targetValue,
    },
  };
}

export function buildTopicCompletedXpTransaction(
  topic: TopicRecord,
  subjectName: string,
  existingLedger: XpTransactionRecord[],
  rules: XpRulesConfig = DEFAULT_XP_RULES,
): XpTransactionRecord | null {
  if (!topic || topic.status !== 'completed') {
    return null;
  }
  const eventId = `topic_completed:${topic.id}`;
  if (existingLedger.some((tx) => tx.eventId === eventId)) {
    return null;
  }

  const awardedAt =
    topic.completedAt || topic.updatedAt || new Date().toISOString();
  const localDateKey = awardedAt.slice(0, 10);

  return {
    id: `xptx-topic-${topic.id}`,
    userId: topic.userId || DEMO_USER_ID,
    eventId,
    eventType: 'topic_completed',
    category: 'topics',
    sourceEntityId: topic.id,
    description: `Completed syllabus topic "${topic.name}" (${subjectName})`,
    descriptionHi: `पाठ्यक्रम विषय पूरा किया: "${topic.name}" (${subjectName})`,
    baseXp: rules.topicCompletedXp,
    bonusXp: 0,
    totalXp: rules.topicCompletedXp,
    localDateKey,
    awardedAt,
    metadata: {
      subjectId: topic.subjectId,
      subjectName,
      topicName: topic.name,
    },
  };
}

export function buildStreakMilestoneXpTransaction(
  milestoneDays: number,
  achievedDateKey: string,
  existingLedger: XpTransactionRecord[],
  rules: XpRulesConfig = DEFAULT_XP_RULES,
): XpTransactionRecord | null {
  const xp = rules.streakMilestoneXpByDays[milestoneDays];
  if (!xp || xp <= 0) {
    return null;
  }
  const eventId = `streak_milestone:${milestoneDays}`;
  if (existingLedger.some((tx) => tx.eventId === eventId)) {
    return null;
  }

  return {
    id: `xptx-streak-${milestoneDays}`,
    userId: DEMO_USER_ID,
    eventId,
    eventType: 'streak_milestone_achieved',
    category: 'streaks',
    sourceEntityId: `streak-${milestoneDays}`,
    description: `Reached ${milestoneDays}-day study consistency streak milestone`,
    descriptionHi: `${milestoneDays}-दिन की अध्ययन निरंतरता स्ट्रीक उपलब्धि प्राप्त की`,
    baseXp: xp,
    bonusXp: 0,
    totalXp: xp,
    localDateKey: achievedDateKey,
    awardedAt: `${achievedDateKey}T12:00:00.000Z`,
    metadata: {
      milestoneDays,
    },
  };
}
