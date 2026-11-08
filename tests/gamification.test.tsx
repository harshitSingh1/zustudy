import { beforeEach, describe, expect, it } from 'vitest';
import {
  ACHIEVEMENT_CATALOGUE,
  evaluateAchievementsFromSources,
  type AchievementSourceContext,
} from '@/services/gamification/achievementEngine';
import { synchronizeAndProcessGamificationState } from '@/services/gamification/gamificationEventProcessor';
import {
  ALL_RANK_TIERS,
  computeLevelFromTotalXp,
  computeLevelProgressionSnapshot,
  getCumulativeXpForLevel,
  getRankForLevel,
  MAX_GAMIFICATION_LEVEL,
} from '@/services/gamification/levelEngine';
import {
  createDefaultPersonalizationProfile,
  evaluateUnlockedRewards,
  isAvatarItemUnlocked,
  isEnvironmentUnlocked,
  REWARD_CATALOGUE,
  sanitizePersonalizationEquipment,
  VIRTUAL_STUDY_ENVIRONMENTS,
} from '@/services/gamification/rewardEngine';
import {
  buildFocusSessionXpTransaction,
  buildManualStudyLogXpTransaction,
  buildPracticeQuizXpTransaction,
  computeTotalXpFromLedger,
} from '@/services/gamification/xpEngine';
import { gamificationRepository } from '@/services/repositories';
import { useGamificationStore } from '@/store/useGamificationStore';
import type {
  QuizAttemptRecord,
  RecordedStudySession,
  XpTransactionRecord,
} from '@/types/domain';

function makeFocusSession(
  overrides: Partial<RecordedStudySession> = {},
): RecordedStudySession {
  return {
    id: 'sess-1',
    userId: 'demo-user-001',
    localDate: '2026-05-10',
    subjectId: 'subj-math',
    subjectName: 'Mathematics',
    topicId: 'top-calc',
    topicTitle: 'Calculus',
    timerMode: 'pomodoro',
    plannedMinutes: 25,
    recordingMethod: 'timer',
    status: 'completed',
    activeMs: 25 * 60_000,
    pausedMs: 0,
    breakMs: 0,
    pauseCount: 0,
    completedPomodoroCycles: 1,
    notes: '',
    startedAt: '2026-05-10T09:00:00.000Z',
    endedAt: '2026-05-10T09:25:00.000Z',
    createdAt: '2026-05-10T09:25:00.000Z',
    updatedAt: '2026-05-10T09:25:00.000Z',
    source: 'user',
    ...overrides,
  };
}

function makeQuizAttempt(
  overrides: Partial<QuizAttemptRecord> = {},
): QuizAttemptRecord {
  const makeItemState = (qId: string, optionId: string) => ({
    questionId: qId,
    visited: true,
    markedForReview: false,
    hintRevealed: false,
    immediateChecked: false,
    response: { kind: 'single_choice' as const, selectedOptionId: optionId },
    evaluation: {
      questionId: qId,
      status: 'correct' as const,
      isAttempted: true,
      isCorrect: true,
      requiresManualReview: false,
      maxMarks: 1,
      negativeMarks: 0,
      marksAwarded: 1,
      negativeMarksDeducted: 0,
      netMarks: 1,
    },
    timeSpentMs: 90_000,
  });

  return {
    id: 'quiz-1',
    userId: 'demo-user-001',
    config: {
      mode: 'timed_quiz',
      title: 'Calculus Sprint',
      subjectIds: ['subj-math'],
      topicId: 'top-calc',
      difficulty: 'mixed',
      questionTypes: [],
      language: 'en',
      requestedQuestionCount: 5,
      timingMode: 'timed',
      durationMinutes: 10,
      pausePolicy: 'allowed',
      feedbackMode: 'review_at_end',
      shuffleQuestions: false,
      shuffleOptions: false,
      excludeAttemptedQuestions: false,
    },
    status: 'completed',
    currentQuestionIndex: 4,
    questionIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
    questionSnapshots: [],
    itemStates: {
      q1: makeItemState('q1', 'a'),
      q2: makeItemState('q2', 'b'),
      q3: makeItemState('q3', 'c'),
      q4: makeItemState('q4', 'd'),
      q5: makeItemState('q5', 'a'),
    },
    timer: {
      timingMode: 'timed',
      pausePolicy: 'allowed',
      configuredDurationMs: 600_000,
      startedAtMs: 1_000_000,
      lastTransitionAtMs: 1_480_000,
      lastHeartbeatAtMs: 1_480_000,
      pausedAtMs: null,
      accumulatedPausedMs: 0,
      accumulatedElapsedMs: 480_000,
      submittedAtMs: 1_480_000,
      expiredByTimer: false,
      ownerTabId: 'tab-1',
      hasClockAnomaly: false,
    },
    scoreSummary: {
      totalQuestions: 5,
      attemptedCount: 5,
      correctCount: 5,
      incorrectCount: 0,
      unansweredCount: 0,
      pendingManualReviewCount: 0,
      markedForReviewCount: 0,
      totalPossibleMarks: 5,
      autoGradablePossibleMarks: 5,
      marksEarned: 5,
      negativeMarksDeducted: 0,
      netScore: 5,
      scorePercentage: 100,
      accuracyPercentage: 100,
      isProvisionalScore: false,
      totalTimeTakenMs: 480_000,
      averageTimePerAttemptedMs: 96_000,
    },
    selectionWarnings: [],
    startedAt: '2026-05-10T10:00:00.000Z',
    submittedAt: '2026-05-10T10:08:00.000Z',
    createdAt: '2026-05-10T10:00:00.000Z',
    updatedAt: '2026-05-10T10:08:00.000Z',
    ...overrides,
  };
}

function makeEmptyAchievementContext(
  overrides: Partial<AchievementSourceContext> = {},
): AchievementSourceContext {
  return {
    sessions: [],
    quizAttempts: [],
    notebookEntries: [],
    revisionSchedules: [],
    timetableBlocks: [],
    goals: [],
    evaluatedGoals: [],
    missions: [],
    subjects: [],
    topics: [],
    streakSummary: null,
    comebackState: null,
    totalXp: 0,
    currentLevel: 1,
    existingUnlocked: [],
    ...overrides,
  };
}

describe('ZUSTUDY Prompt 18 — Gamification, Achievements & Student Personalization', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await gamificationRepository.clearAll();
  });

  describe('1. XP Calculation & Anti-Gaming Rules (xpEngine)', () => {
    it('awards 1 XP per genuine focused minute and excludes paused/break time', () => {
      const session = makeFocusSession({
        activeMs: 25 * 60_000,
        pausedMs: 40 * 60_000,
        breakMs: 15 * 60_000,
      });
      const tx = buildFocusSessionXpTransaction(session, []);
      expect(tx).not.toBeNull();
      expect(tx?.totalXp).toBe(25);
      expect(tx?.eventId).toBe('focus_session:sess-1');
    });

    it('rejects interrupted or sub-1-minute focus sessions from earning XP', () => {
      const interrupted = makeFocusSession({ status: 'interrupted' });
      const tiny = makeFocusSession({ id: 'sess-tiny', activeMs: 30_000 });
      expect(buildFocusSessionXpTransaction(interrupted, [])).toBeNull();
      expect(buildFocusSessionXpTransaction(tiny, [])).toBeNull();
    });

    it('prevents duplicate XP awards when the same session eventId already exists in ledger', () => {
      const session = makeFocusSession();
      const firstTx = buildFocusSessionXpTransaction(session, []);
      expect(firstTx).not.toBeNull();
      const secondTx = buildFocusSessionXpTransaction(session, [firstTx!]);
      expect(secondTx).toBeNull();
    });

    it('enforces the daily 120 XP cap on manual study logs', () => {
      const log1 = makeFocusSession({
        id: 'man-1',
        recordingMethod: 'manual',
        activeMs: 90 * 60_000,
      });
      const log2 = makeFocusSession({
        id: 'man-2',
        recordingMethod: 'manual',
        activeMs: 90 * 60_000,
      });
      const log3 = makeFocusSession({
        id: 'man-3',
        recordingMethod: 'manual',
        activeMs: 60 * 60_000,
      });

      const tx1 = buildManualStudyLogXpTransaction(log1, []);
      expect(tx1?.totalXp).toBe(90);

      const tx2 = buildManualStudyLogXpTransaction(log2, [tx1!]);
      expect(tx2?.totalXp).toBe(30); // Capped at 120 daily total
      expect(tx2?.capAppliedNote).toContain('120 XP/day');

      const tx3 = buildManualStudyLogXpTransaction(log3, [tx1!, tx2!]);
      expect(tx3).toBeNull();
    });

    it('awards quiz completion XP + accuracy bonus and blocks zero-attempt quizzes', () => {
      const highAccuracyAttempt = makeQuizAttempt();
      const tx = buildPracticeQuizXpTransaction(highAccuracyAttempt, []);
      expect(tx).not.toBeNull();
      // 10 base + 15 for >=90% accuracy
      expect(tx?.baseXp).toBe(10);
      expect(tx?.bonusXp).toBe(15);
      expect(tx?.totalXp).toBe(25);

      const zeroAttempt = makeQuizAttempt({
        id: 'quiz-zero',
        scoreSummary: {
          ...highAccuracyAttempt.scoreSummary!,
          attemptedCount: 0,
        },
      });
      expect(buildPracticeQuizXpTransaction(zeroAttempt, [])).toBeNull();
    });

    it('deduplicates ledger eventIds when computing total XP', () => {
      const session = makeFocusSession();
      const tx = buildFocusSessionXpTransaction(session, [])!;
      const duplicatedLedger: XpTransactionRecord[] = [tx, { ...tx, id: 'dup' }];
      expect(computeTotalXpFromLedger(duplicatedLedger)).toBe(25);
    });
  });

  describe('2. Level Progression & Rank System (levelEngine)', () => {
    it('starts at Level 1 with 0 XP and requires 100 XP for Level 2', () => {
      expect(getCumulativeXpForLevel(1)).toBe(0);
      expect(getCumulativeXpForLevel(2)).toBe(100);

      const snap0 = computeLevelProgressionSnapshot(0);
      expect(snap0.currentLevel).toBe(1);
      expect(snap0.xpIntoCurrentLevel).toBe(0);
      expect(snap0.xpNeededForNextLevel).toBe(100);
      expect(snap0.rank.name).toBe('Beginner');

      const snap100 = computeLevelProgressionSnapshot(100);
      expect(snap100.currentLevel).toBe(2);
      expect(snap100.xpIntoCurrentLevel).toBe(0);
    });

    it('increases level monotonically from Level 1 to Level 100 across all 11 ranks', () => {
      expect(ALL_RANK_TIERS.length).toBe(11);
      let prevXp = -1;
      for (let lvl = 1; lvl <= MAX_GAMIFICATION_LEVEL; lvl++) {
        const req = getCumulativeXpForLevel(lvl);
        expect(req).toBeGreaterThan(prevXp);
        expect(computeLevelFromTotalXp(req)).toBe(lvl);
        prevXp = req;
      }

      const maxXp = getCumulativeXpForLevel(100);
      const snapMax = computeLevelProgressionSnapshot(maxXp + 5000);
      expect(snapMax.currentLevel).toBe(100);
      expect(snapMax.isMaxLevel).toBe(true);
      expect(getRankForLevel(100).name).toBe('ZUSTUDY Grandmaster');
    });
  });

  describe('3. Achievement Catalogue & Evaluation Engine (achievementEngine)', () => {
    it('defines 45 achievements across all 10 required categories', () => {
      expect(ACHIEVEMENT_CATALOGUE.length).toBe(45);
      const categories = new Set(ACHIEVEMENT_CATALOGUE.map((a) => a.category));
      expect(categories.size).toBe(10);
    });

    it('unlocks First Step and Marathon Scholar from a completed 90-minute focus session', () => {
      const session = makeFocusSession({ activeMs: 90 * 60_000 });
      const evaluated = evaluateAchievementsFromSources(
        makeEmptyAchievementContext({ sessions: [session] }),
      );

      const firstStep = evaluated.find(
        (a) => a.definition.id === 'ach_first_step',
      );
      const marathon90 = evaluated.find(
        (a) => a.definition.id === 'ach_marathon_scholar',
      );
      const focus100h = evaluated.find(
        (a) => a.definition.id === 'ach_focus_champion',
      );

      expect(firstStep?.isUnlocked).toBe(true);
      expect(marathon90?.isUnlocked).toBe(true);
      expect(focus100h?.isUnlocked).toBe(false);
    });

    it('computes accurate partial progress for multi-hour and question milestones', () => {
      // 150 minutes towards 300-minute (5-hour) Focus Starter
      const sessions = [
        makeFocusSession({ id: 's1', activeMs: 90 * 60_000 }),
        makeFocusSession({ id: 's2', activeMs: 60 * 60_000 }),
      ];
      const evaluated = evaluateAchievementsFromSources(
        makeEmptyAchievementContext({ sessions }),
      );
      const starter5h = evaluated.find(
        (a) => a.definition.id === 'ach_focus_starter',
      );
      expect(starter5h?.isUnlocked).toBe(false);
      expect(starter5h?.currentValue).toBe(150);
      expect(starter5h?.targetValue).toBe(300);
      expect(starter5h?.progressPercentage).toBe(50);
    });
  });

  describe('4. Unlockable Rewards, Avatar Studio & Study Environments (rewardEngine)', () => {
    it('provides 4 starter study environments unlocked by default and 4 progression-locked environments', () => {
      expect(VIRTUAL_STUDY_ENVIRONMENTS.length).toBe(8);
      expect(REWARD_CATALOGUE.length).toBeGreaterThanOrEqual(20);

      const profile = createDefaultPersonalizationProfile();
      const evaluatedRewards = evaluateUnlockedRewards({
        totalXp: 0,
        currentLevel: 1,
        unlockedAchievements: [],
        existingUnlockedRewards: [],
        profile,
      });

      expect(isEnvironmentUnlocked('cozy_study_desk', evaluatedRewards)).toBe(
        true,
      );
      expect(isEnvironmentUnlocked('modern_library', evaluatedRewards)).toBe(
        true,
      );
      expect(isEnvironmentUnlocked('rainy_window', evaluatedRewards)).toBe(
        true,
      );
      expect(isEnvironmentUnlocked('minimal_workspace', evaluatedRewards)).toBe(
        true,
      );

      // Progression-gated environments are locked at Level 1 with 0 achievements
      expect(isEnvironmentUnlocked('nature_study', evaluatedRewards)).toBe(
        false,
      );
      expect(isEnvironmentUnlocked('night_sky', evaluatedRewards)).toBe(false);
    });

    it('prevents equipping locked avatar frames or accessories and sanitizes invalid equipment', () => {
      const profile = createDefaultPersonalizationProfile();
      const evaluatedRewards = evaluateUnlockedRewards({
        totalXp: 0,
        currentLevel: 1,
        unlockedAchievements: [],
        existingUnlockedRewards: [],
        profile,
      });

      expect(
        isAvatarItemUnlocked('frame_grandmaster_halo', evaluatedRewards),
      ).toBe(false);
      expect(isAvatarItemUnlocked('fountain_pen', evaluatedRewards)).toBe(
        false,
      );
      expect(
        isAvatarItemUnlocked('frame_starter_ring', evaluatedRewards),
      ).toBe(true);

      const tamperedProfile = {
        ...profile,
        equippedEnvironmentId: 'cyber_study_room' as const,
        avatar: {
          ...profile.avatar,
          frameId: 'frame_grandmaster_halo' as const,
          accessory: 'grandmaster_crest' as const,
        },
      };

      const sanitized = sanitizePersonalizationEquipment(
        tamperedProfile,
        evaluatedRewards,
      );
      expect(sanitized.equippedEnvironmentId).toBe('cozy_study_desk');
      expect(sanitized.avatar.frameId).toBe('frame_starter_ring');
      expect(sanitized.avatar.accessory).toBe('none');
    });
  });

  describe('5. Idempotent Event Processor & Store Persistence', () => {
    it('synchronizes gamification state idempotently without duplicating XP across repeated calls', () => {
      const session = makeFocusSession({ activeMs: 30 * 60_000 });
      const quiz = makeQuizAttempt();
      const profile = createDefaultPersonalizationProfile();

      const firstRun = synchronizeAndProcessGamificationState({
        sessions: [session],
        quizAttempts: [quiz],
        notebookEntries: [],
        revisionSchedules: [],
        timetableBlocks: [],
        goals: [],
        evaluatedGoals: [],
        missions: [],
        subjects: [],
        topics: [],
        streakSummary: null,
        comebackState: null,
        existingLedger: [],
        existingUnlockedAchievements: [],
        existingUnlockedRewards: [],
        profile,
        todayDateKey: '2026-05-10',
      });

      expect(firstRun.newlyAddedTransactions.length).toBeGreaterThan(0);
      const totalXpAfterFirstRun = firstRun.levelSnapshot.totalXp;
      expect(totalXpAfterFirstRun).toBeGreaterThan(50);

      // Second run with the persisted ledger & achievements should add 0 duplicate transactions
      const secondRun = synchronizeAndProcessGamificationState({
        sessions: [session],
        quizAttempts: [quiz],
        notebookEntries: [],
        revisionSchedules: [],
        timetableBlocks: [],
        goals: [],
        evaluatedGoals: [],
        missions: [],
        subjects: [],
        topics: [],
        streakSummary: null,
        comebackState: null,
        existingLedger: firstRun.ledger,
        existingUnlockedAchievements: firstRun.unlockedAchievements,
        existingUnlockedRewards: firstRun.unlockedRewards,
        profile,
        todayDateKey: '2026-05-10',
      });

      expect(secondRun.newlyAddedTransactions.length).toBe(0);
      expect(secondRun.newlyUnlockedAchievements.length).toBe(0);
      expect(secondRun.levelSnapshot.totalXp).toBe(totalXpAfterFirstRun);
    });

    it('persists avatar, profile identity, and preferences via useGamificationStore', async () => {
      const store = useGamificationStore.getState();
      await store.hydrateAndSync({ referenceDateKey: '2026-05-10' });

      await store.updatePersonalizationProfile({
        displayName: 'Aarav Verma',
        bioStatus: 'Focused on JEE Advanced Mathematics & Physics',
        academicFocus: 'JEE Advanced',
      });

      const avatarRes = await store.saveAvatarCustomization({
        ...useGamificationStore.getState().profile.avatar,
        hairStyle: 'curly_crown',
        outfitStyle: 'academic_blazer',
        glasses: 'round_frames',
      });
      expect(avatarRes.ok).toBe(true);

      // Attempting to equip a locked frame should fail cleanly
      const lockedRes = await store.saveAvatarCustomization({
        ...useGamificationStore.getState().profile.avatar,
        frameId: 'frame_grandmaster_halo',
      });
      expect(lockedRes.ok).toBe(false);

      const storedProfile =
        await gamificationRepository.getPersonalizationProfile();
      expect(storedProfile.displayName).toBe('Aarav Verma');
      expect(storedProfile.avatar.hairStyle).toBe('curly_crown');
      expect(storedProfile.avatar.outfitStyle).toBe('academic_blazer');
    });
  });
});
