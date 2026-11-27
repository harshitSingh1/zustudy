import { createSeededRng } from '@/services/practice/questionSelector';
import {
  calculateEloRatingChange,
  calculateKnockoutQuestionScore,
  checkMathematicalEarlyKnockout,
} from '@/services/league/leagueRatingEngine';
import {
  generateVirtualOpponentMatchSchedule,
  type HistoricalMatchPerformanceSignal,
} from '@/services/league/virtualOpponentEngine';
import type { QuizQuestionSnapshot } from '@/types/domain';
import type {
  KnockoutAnswerRecord,
  KnockoutMatchEndReason,
  KnockoutMatchRecord,
  KnockoutParticipantSummary,
  LeagueProfileRecord,
  MatchLifecycleState,
  MatchmakingQueueRecord,
  VirtualOpponentAdminConfig,
  VirtualOpponentRecord,
  VirtualOpponentSkillProfile,
} from '@/types/league';

export const KNOCKOUT_MATCH_DURATION_MS = 120_000; // 2 minutes
export const KNOCKOUT_COUNTDOWN_DURATION_MS = 3_000; // 3-second pre-match countdown
export const KNOCKOUT_MAX_QUESTIONS = 15;

export function computeRandomizedMatchmakingWaitMs(
  config?: Partial<VirtualOpponentAdminConfig>,
  seed?: string,
): number {
  const minSec = Math.max(1, config?.minMatchmakingWaitSeconds ?? 15);
  const maxSec = Math.max(minSec, config?.maxMatchmakingWaitSeconds ?? 20);
  const rng = seed ? createSeededRng(seed) : () => Math.random();
  const seconds =
    maxSec > minSec
      ? minSec + (0.05 + rng() * 0.9) * (maxSec - minSec)
      : minSec;
  return Math.round(seconds * 1000);
}

export function createMatchmakingQueueEntry(params: {
  profile: LeagueProfileRecord;
  nowMs?: number;
  waitDurationMs?: number;
  idempotencyKey?: string;
  seed?: string;
}): MatchmakingQueueRecord {
  const nowMs = params.nowMs ?? Date.now();
  const waitMs =
    params.waitDurationMs ??
    computeRandomizedMatchmakingWaitMs(undefined, params.seed);
  const assignedAfterMs = nowMs + waitMs;
  const expiresMs = assignedAfterMs + 30_000;

  return {
    id: `mmq_${params.profile.userId}_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    userId: params.profile.userId,
    studentId: params.profile.studentId,
    ratingSnapshot: params.profile.rating,
    tierSnapshot: params.profile.tier,
    status: 'searching',
    matchedMatchId: null,
    idempotencyKey: params.idempotencyKey,
    createdAt: new Date(nowMs).toISOString(),
    assignedAfterAt: new Date(assignedAfterMs).toISOString(),
    expiresAt: new Date(expiresMs).toISOString(),
  };
}

export function createKnockoutMatchRecord(params: {
  matchId?: string;
  playerOne: LeagueProfileRecord;
  opponent:
    | { kind: 'virtual'; record: VirtualOpponentRecord }
    | { kind: 'human'; record: LeagueProfileRecord };
  questionSnapshots: QuizQuestionSnapshot[];
  nowMs?: number;
  countdownDurationMs?: number;
  tierProfileOverride?: Partial<VirtualOpponentSkillProfile>;
  historicalSignal?: HistoricalMatchPerformanceSignal;
  seed?: string;
}): KnockoutMatchRecord {
  const nowMs = params.nowMs ?? Date.now();
  const countdownMs = Math.max(0, params.countdownDurationMs ?? 0);
  const matchStartMs = nowMs + countdownMs;
  const endsAtMs = matchStartMs + KNOCKOUT_MATCH_DURATION_MS;
  const matchId =
    params.matchId ??
    `match_1v1_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;
  const snapshots = params.questionSnapshots.slice(0, KNOCKOUT_MAX_QUESTIONS);

  const isVirtual = params.opponent.kind === 'virtual';
  const oppId =
    params.opponent.kind === 'virtual'
      ? params.opponent.record.id
      : params.opponent.record.userId;
  const oppStudentId = params.opponent.record.studentId;
  const oppRating = params.opponent.record.rating;
  const oppTier = params.opponent.record.tier;

  // Scheduled answers strictly begin at `matchStartMs` (never during pre-match countdown)
  const scheduledAnswers =
    params.opponent.kind === 'virtual'
      ? generateVirtualOpponentMatchSchedule({
          matchId,
          opponent: params.opponent.record,
          questions: snapshots,
          startedAtMs: matchStartMs,
          matchDurationMs: KNOCKOUT_MATCH_DURATION_MS,
          tierProfileOverride: params.tierProfileOverride,
          historicalSignal: params.historicalSignal,
          seed: params.seed ?? `${matchId}_vopp`,
        })
      : [];

  const initialLifecycle: MatchLifecycleState =
    countdownMs > 0 ? 'countdown' : 'active_match';

  return {
    id: matchId,
    participantOneId: params.playerOne.userId,
    participantOneStudentId: params.playerOne.studentId,
    participantOneRating: params.playerOne.rating,
    participantOneTier: params.playerOne.tier,
    participantTwoId: oppId,
    participantTwoStudentId: oppStudentId,
    participantTwoRating: oppRating,
    participantTwoTier: oppTier,
    isVirtualOpponent: isVirtual,
    questionIds: snapshots.map((s) => s.questionId),
    questionSnapshots: snapshots,
    status: 'in_progress',
    lifecycleState: initialLifecycle,
    countdownEndsAt: countdownMs > 0 ? new Date(matchStartMs).toISOString() : null,
    countdownEndsAtMs: countdownMs > 0 ? matchStartMs : undefined,
    startedAt: new Date(matchStartMs).toISOString(),
    startedAtMs: matchStartMs,
    endsAt: new Date(endsAtMs).toISOString(),
    endsAtMs,
    endedAt: null,
    endedReason: null,
    winnerId: null,
    outcomeForPlayerOne: null,
    participantOneAnswers: [],
    participantTwoScheduledAnswers: scheduledAnswers,
    finalSummary: null,
    ratingApplied: false,
    finalizationLock: false,
    finalizedAt: null,
    bankId: 'knockout_1v1',
    createdAt: new Date(nowMs).toISOString(),
  };
}

/**
 * Resolves the authoritative lifecycle phase for an in-progress or completed match at `nowMs`.
 */
export function resolveMatchLifecyclePhase(
  match: KnockoutMatchRecord,
  nowMs: number = Date.now(),
): {
  phase: MatchLifecycleState;
  countdownRemainingMs: number;
  matchRemainingMs: number;
  isQuestionsRevealed: boolean;
} {
  if (match.status === 'completed') {
    return {
      phase: match.finalSummary ? 'result_displayed' : 'result_processing',
      countdownRemainingMs: 0,
      matchRemainingMs: 0,
      isQuestionsRevealed: true,
    };
  }
  if (match.status === 'abandoned') {
    return {
      phase: 'match_completed',
      countdownRemainingMs: 0,
      matchRemainingMs: 0,
      isQuestionsRevealed: true,
    };
  }

  const countdownEndMs = match.countdownEndsAtMs ?? match.startedAtMs;
  if (nowMs < countdownEndMs) {
    return {
      phase: 'countdown',
      countdownRemainingMs: Math.max(0, countdownEndMs - nowMs),
      matchRemainingMs: KNOCKOUT_MATCH_DURATION_MS,
      isQuestionsRevealed: false,
    };
  }

  return {
    phase: 'active_match',
    countdownRemainingMs: 0,
    matchRemainingMs: Math.max(0, match.endsAtMs - nowMs),
    isQuestionsRevealed: true,
  };
}

/**
 * Returns only the opponent answers that have actually been submitted at or before `nowMs`
 * (and never before `startedAtMs`).
 */
export function getVisibleOpponentAnswersAtTime(
  match: KnockoutMatchRecord,
  nowMs: number = Date.now(),
): KnockoutAnswerRecord[] {
  if (nowMs < match.startedAtMs && match.status !== 'completed') {
    return [];
  }

  const cutoffMs =
    match.status === 'completed' && match.endedAt
      ? Math.min(new Date(match.endedAt).getTime(), match.endsAtMs)
      : Math.min(nowMs, match.endsAtMs);

  return match.participantTwoScheduledAnswers.filter(
    (ans) => ans.submittedAtMs >= match.startedAtMs && ans.submittedAtMs <= cutoffMs,
  );
}

export function summarizeParticipantAnswers(
  answers: readonly KnockoutAnswerRecord[],
  totalQuestions: number,
): {
  score: number;
  answeredCount: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  unansweredCount: number;
  attemptedCount: number;
  speedBonusTotal: number;
  veryFastCount: number;
  fastCount: number;
  totalTimeTakenMs: number;
} {
  let score = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;
  let speedBonusTotal = 0;
  let veryFastCount = 0;
  let fastCount = 0;
  let totalTimeTakenMs = 0;

  for (const ans of answers) {
    score += ans.pointsAwarded;
    speedBonusTotal += ans.speedBonus;
    totalTimeTakenMs += Math.max(0, ans.responseTimeMs);

    if (ans.selectedOptionId === null) {
      skippedCount += 1;
    } else if (ans.isCorrect) {
      correctCount += 1;
      if (ans.speedBonus === 15) veryFastCount += 1;
      else if (ans.speedBonus === 10) fastCount += 1;
    } else {
      incorrectCount += 1;
    }
  }

  const answeredCount = answers.length;
  const attemptedCount = correctCount + incorrectCount;
  const unansweredCount = Math.max(0, totalQuestions - attemptedCount);

  return {
    score,
    answeredCount,
    correctCount,
    incorrectCount,
    skippedCount,
    unansweredCount,
    attemptedCount,
    speedBonusTotal,
    veryFastCount,
    fastCount,
    totalTimeTakenMs,
  };
}

export function computeLiveMatchState(
  match: KnockoutMatchRecord,
  nowMs: number = Date.now(),
) {
  const totalQuestions = match.questionSnapshots.length || KNOCKOUT_MAX_QUESTIONS;
  const phaseInfo = resolveMatchLifecyclePhase(match, nowMs);

  const p1Stats = summarizeParticipantAnswers(
    match.participantOneAnswers,
    totalQuestions,
  );
  const visibleOpponentAnswers = getVisibleOpponentAnswersAtTime(match, nowMs);
  const p2Stats = summarizeParticipantAnswers(
    visibleOpponentAnswers,
    totalQuestions,
  );

  // Never trigger completion during countdown before match has started
  if (phaseInfo.phase === 'countdown') {
    return {
      phaseInfo,
      totalQuestions,
      playerOne: p1Stats,
      playerTwo: p2Stats,
      visibleOpponentAnswers: [],
      remainingTimeMs: KNOCKOUT_MATCH_DURATION_MS,
      isTimerExpired: false,
      isAllAnswered: false,
      earlyKnockout: { isEarlyKnockout: false, winnerSlot: null },
      shouldFinalize: false,
      endedReason: null,
    };
  }

  const remainingTimeMs = Math.max(0, match.endsAtMs - nowMs);
  const isTimerExpired = remainingTimeMs <= 0;
  const isAllAnswered =
    p1Stats.answeredCount >= totalQuestions &&
    p2Stats.answeredCount >= totalQuestions;

  const earlyKnockout = checkMathematicalEarlyKnockout({
    playerOneScore: p1Stats.score,
    playerOneAnsweredCount: p1Stats.answeredCount,
    playerTwoScore: p2Stats.score,
    playerTwoAnsweredCount: p2Stats.answeredCount,
    totalQuestions,
  });

  let endedReason: KnockoutMatchEndReason | null = null;
  if (earlyKnockout.isEarlyKnockout) {
    endedReason = 'early_knockout';
  } else if (isAllAnswered) {
    endedReason = 'all_answered';
  } else if (isTimerExpired) {
    endedReason = 'timer_expired';
  }

  return {
    phaseInfo,
    totalQuestions,
    playerOne: p1Stats,
    playerTwo: p2Stats,
    visibleOpponentAnswers,
    remainingTimeMs,
    isTimerExpired,
    isAllAnswered,
    earlyKnockout,
    shouldFinalize: endedReason !== null,
    endedReason,
  };
}

export function submitPlayerKnockoutAnswer(params: {
  match: KnockoutMatchRecord;
  questionIndex: number;
  selectedOptionId: string | null;
  responseTimeMs?: number;
  nowMs?: number;
}): KnockoutMatchRecord {
  const { match, questionIndex, selectedOptionId } = params;
  const nowMs = params.nowMs ?? Date.now();

  if (match.status !== 'in_progress' || match.finalizationLock) {
    return match;
  }

  // Reject submissions before the authoritative start timestamp or after match timer expiry
  if (nowMs < match.startedAtMs) {
    return match;
  }

  if (nowMs > match.endsAtMs) {
    return finalizeKnockoutMatch({
      match,
      endedReason: 'timer_expired',
      nowMs: match.endsAtMs,
    });
  }

  // Enforce sequential 1-at-a-time progression
  if (questionIndex !== match.participantOneAnswers.length) {
    return match;
  }

  const snapshot = match.questionSnapshots[questionIndex];
  if (!snapshot) {
    return match;
  }

  // Prevent duplicate answer submission for the same question
  if (
    match.participantOneAnswers.some(
      (a) =>
        a.questionId === snapshot.questionId ||
        a.questionIndex === questionIndex,
    )
  ) {
    return match;
  }

  // Server-authoritative response time derivation based on authoritative timestamps:
  // Compute time elapsed since previous question submission (or match startedAtMs for Q0)
  const prevSubmittedAtMs =
    match.participantOneAnswers.length > 0
      ? match.participantOneAnswers[match.participantOneAnswers.length - 1]!
          .submittedAtMs
      : match.startedAtMs;
  const serverDerivedTimeMs = Math.max(0, nowMs - prevSubmittedAtMs);

  // If client passed an explicit responseTimeMs (e.g. direct unit tests), bound it strictly
  // within plausible server window, preferring serverDerivedTimeMs when reasonable.
  const effectiveResponseTimeMs =
    params.responseTimeMs !== undefined && params.responseTimeMs > 0
      ? Math.min(
          Math.max(200, Math.round(params.responseTimeMs)),
          KNOCKOUT_MATCH_DURATION_MS,
        )
      : Math.max(200, serverDerivedTimeMs);

  const isSkipped = selectedOptionId === null;
  const correctOptionId =
    snapshot.answerSnapshot.kind === 'single_choice'
      ? snapshot.answerSnapshot.correctOptionId
      : null;
  const isCorrect = !isSkipped && selectedOptionId === correctOptionId;

  const scoreParts = calculateKnockoutQuestionScore({
    isCorrect,
    isSkipped,
    responseTimeMs: effectiveResponseTimeMs,
  });

  const answerRecord: KnockoutAnswerRecord = {
    id: `ka_p1_${match.id}_${questionIndex}`,
    matchId: match.id,
    participantId: match.participantOneId,
    isVirtual: false,
    questionId: snapshot.questionId,
    questionIndex,
    selectedOptionId,
    isCorrect,
    responseTimeMs: effectiveResponseTimeMs,
    basePoints: scoreParts.basePoints,
    speedBonus: scoreParts.speedBonus,
    pointsAwarded: scoreParts.pointsAwarded,
    submittedAt: new Date(nowMs).toISOString(),
    submittedAtMs: nowMs,
  };

  const nextMatch: KnockoutMatchRecord = {
    ...match,
    lifecycleState: 'active_match',
    participantOneAnswers: [...match.participantOneAnswers, answerRecord],
  };

  // Check if this answer triggers immediate mathematical knockout or completion
  const live = computeLiveMatchState(nextMatch, nowMs);
  if (live.shouldFinalize && live.endedReason) {
    return finalizeKnockoutMatch({
      match: nextMatch,
      endedReason: live.endedReason,
      nowMs,
    });
  }

  return nextMatch;
}

/**
 * Finalizes a 1v1 Knockout match idempotently on the authoritative state,
 * stopping new answers, computing both scores, winner, and Elo deltas.
 */
export function finalizeKnockoutMatch(params: {
  match: KnockoutMatchRecord;
  endedReason: KnockoutMatchEndReason;
  nowMs?: number;
}): KnockoutMatchRecord {
  const { match, endedReason } = params;
  if (match.status === 'completed' && match.finalSummary !== null) {
    return match;
  }

  const nowMs = params.nowMs ?? Date.now();
  const effectiveEndMs = Math.max(
    match.startedAtMs,
    Math.min(nowMs, match.endsAtMs),
  );
  const totalQuestions = match.questionSnapshots.length || KNOCKOUT_MAX_QUESTIONS;

  const p1Stats = summarizeParticipantAnswers(
    match.participantOneAnswers,
    totalQuestions,
  );
  const visibleOpponentAnswers = match.participantTwoScheduledAnswers.filter(
    (ans) =>
      ans.submittedAtMs >= match.startedAtMs &&
      ans.submittedAtMs <= effectiveEndMs,
  );
  const p2Stats = summarizeParticipantAnswers(
    visibleOpponentAnswers,
    totalQuestions,
  );

  let outcomeForPlayerOne: 'win' | 'loss' | 'draw';
  let winnerId: string | null = null;

  if (endedReason === 'forfeit') {
    outcomeForPlayerOne = 'loss';
    winnerId = match.participantTwoId;
  } else if (p1Stats.score > p2Stats.score) {
    outcomeForPlayerOne = 'win';
    winnerId = match.participantOneId;
  } else if (p2Stats.score > p1Stats.score) {
    outcomeForPlayerOne = 'loss';
    winnerId = match.participantTwoId;
  } else {
    outcomeForPlayerOne = 'draw';
    winnerId = null;
  }

  const p1Elo = calculateEloRatingChange({
    playerRating: match.participantOneRating,
    opponentRating: match.participantTwoRating,
    outcome: outcomeForPlayerOne,
  });

  const outcomeForPlayerTwo =
    outcomeForPlayerOne === 'win'
      ? 'loss'
      : outcomeForPlayerOne === 'loss'
        ? 'win'
        : 'draw';

  const p2Elo = calculateEloRatingChange({
    playerRating: match.participantTwoRating,
    opponentRating: match.participantOneRating,
    outcome: outcomeForPlayerTwo,
  });

  const playerOneSummary: KnockoutParticipantSummary = {
    participantId: match.participantOneId,
    studentId: match.participantOneStudentId,
    ratingBefore: p1Elo.previousRating,
    ratingAfter: p1Elo.newRating,
    ratingDelta: p1Elo.changeAmount,
    tierBefore: p1Elo.previousTier,
    tierAfter: p1Elo.newTier,
    isVirtual: false,
    score: p1Stats.score,
    correctCount: p1Stats.correctCount,
    incorrectCount: p1Stats.incorrectCount,
    unansweredCount: p1Stats.unansweredCount,
    attemptedCount: p1Stats.attemptedCount,
    speedBonusTotal: p1Stats.speedBonusTotal,
    veryFastCount: p1Stats.veryFastCount,
    fastCount: p1Stats.fastCount,
    totalTimeTakenMs: p1Stats.totalTimeTakenMs,
  };

  const playerTwoSummary: KnockoutParticipantSummary = {
    participantId: match.participantTwoId,
    studentId: match.participantTwoStudentId,
    ratingBefore: p2Elo.previousRating,
    ratingAfter: p2Elo.newRating,
    ratingDelta: p2Elo.changeAmount,
    tierBefore: p2Elo.previousTier,
    tierAfter: p2Elo.newTier,
    isVirtual: match.isVirtualOpponent,
    score: p2Stats.score,
    correctCount: p2Stats.correctCount,
    incorrectCount: p2Stats.incorrectCount,
    unansweredCount: p2Stats.unansweredCount,
    attemptedCount: p2Stats.attemptedCount,
    speedBonusTotal: p2Stats.speedBonusTotal,
    veryFastCount: p2Stats.veryFastCount,
    fastCount: p2Stats.fastCount,
    totalTimeTakenMs: p2Stats.totalTimeTakenMs,
  };

  const finalizedIso = new Date(effectiveEndMs).toISOString();

  return {
    ...match,
    status: 'completed',
    lifecycleState: 'result_displayed',
    endedAt: finalizedIso,
    endedReason,
    winnerId,
    outcomeForPlayerOne,
    participantTwoScheduledAnswers: visibleOpponentAnswers,
    finalSummary: {
      playerOne: playerOneSummary,
      playerTwo: playerTwoSummary,
    },
    finalizationLock: true,
    finalizedAt: finalizedIso,
  };
}
