import { loadBalancedLeagueQuestionSet } from '@/services/league/leagueQuestionPool';
import type {
  LeagueProfileRecord,
  ZustudyLeagueLeaderboardEntry,
  ZustudyLeagueParticipationRecord,
  ZustudyLeagueResponseItem,
  ZustudyLeagueSeasonRecord,
  ZustudyLeagueStatus,
  ZustudyLeagueType,
} from '@/types/league';

export const LEAGUE_EXAM_QUESTION_COUNT = 40;
export const LEAGUE_MARKS_PER_CORRECT = 2.5; // 40 * 2.5 = 100 max score
export const LEAGUE_NEGATIVE_MARKS_PER_WRONG = 0.5;
export const LEAGUE_MAX_SCORE =
  LEAGUE_EXAM_QUESTION_COUNT * LEAGUE_MARKS_PER_CORRECT; // 100
export const CENTRAL_LEAGUE_TIMEZONE = 'Asia/Kolkata';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const EPOCH_ANCHOR_MS = Date.UTC(2026, 0, 5, 0, 0, 0, 0);

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeCurrentSeasonWindow(
  type: ZustudyLeagueType,
  nowMs: number = Date.now(),
): {
  seasonNumber: number;
  startAtMs: number;
  endAtMs: number;
  startAt: string;
  endAt: string;
} {
  const durationDays = type === 'weekly' ? 7 : 14;
  const cycleMs = durationDays * MS_PER_DAY;
  const elapsedSinceAnchor = Math.max(0, nowMs - EPOCH_ANCHOR_MS);
  const cycleIndex = Math.floor(elapsedSinceAnchor / cycleMs);
  const seasonNumber = cycleIndex + 1;
  const startAtMs = EPOCH_ANCHOR_MS + cycleIndex * cycleMs;
  const endAtMs = startAtMs + cycleMs;

  return {
    seasonNumber,
    startAtMs,
    endAtMs,
    startAt: new Date(startAtMs).toISOString(),
    endAt: new Date(endAtMs).toISOString(),
  };
}

export function resolveSeasonStatusByTime(
  season: Pick<ZustudyLeagueSeasonRecord, 'status' | 'startAt' | 'endAt'>,
  nowMs: number = Date.now(),
): ZustudyLeagueStatus {
  if (season.status === 'archived') {
    return 'archived';
  }
  const startMs = new Date(season.startAt).getTime();
  const endMs = new Date(season.endAt).getTime();

  if (nowMs < startMs) return 'upcoming';
  if (nowMs >= endMs) return 'completed';
  return 'active';
}

export async function createDefaultLeagueSeason(params: {
  type: ZustudyLeagueType;
  seasonNumber?: number;
  startAt?: string;
  endAt?: string;
  title?: string;
  createdBy?: string;
  questionIds?: readonly string[];
  excludeQuestionIds?: ReadonlySet<string>;
  scheduledBatchId?: string | null;
  nowMs?: number;
}): Promise<ZustudyLeagueSeasonRecord> {
  const nowMs = params.nowMs ?? Date.now();
  const window = computeCurrentSeasonWindow(params.type, nowMs);
  const seasonNumber = params.seasonNumber ?? window.seasonNumber;
  const startAt = params.startAt ?? window.startAt;
  const endAt = params.endAt ?? window.endAt;
  const bankId: 'weekly_league' | 'biweekly_league' =
    params.type === 'weekly' ? 'weekly_league' : 'biweekly_league';
  const id = `league_${params.type}_s${seasonNumber}`;
  const defaultTitle =
    params.type === 'weekly'
      ? `Weekly League - Season ${seasonNumber}`
      : `Biweekly League - Season ${seasonNumber}`;

  const { snapshots, difficultyDistribution } =
    await loadBalancedLeagueQuestionSet({
      bankId,
      questionIds: params.questionIds,
      excludeQuestionIds: params.excludeQuestionIds,
      count: LEAGUE_EXAM_QUESTION_COUNT,
      seed: `zustudy-season-seed-${id}`,
    });

  const status = resolveSeasonStatusByTime(
    { status: 'active', startAt, endAt },
    nowMs,
  );
  const nowIso = new Date(nowMs).toISOString();

  return {
    id,
    type: params.type,
    seasonNumber,
    title: params.title?.trim() || defaultTitle,
    startAt,
    endAt,
    timezone: CENTRAL_LEAGUE_TIMEZONE,
    status,
    bankId,
    scheduledBatchId: params.scheduledBatchId ?? null,
    publishedAt: status === 'active' ? nowIso : null,
    archivedAt: null,
    questionIds: snapshots.map((s) => s.questionId),
    questionSnapshots: snapshots,
    difficultyDistribution,
    isLocked: false,
    createdBy: params.createdBy ?? 'system',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Starts or resumes the single permitted participation for a student in a League season.
 * Locks the season question set permanently once the first student starts.
 */
export function startOrResumeLeagueParticipation(params: {
  season: ZustudyLeagueSeasonRecord;
  profile: LeagueProfileRecord;
  existingParticipations: readonly ZustudyLeagueParticipationRecord[];
  nowMs?: number;
}): {
  participation: ZustudyLeagueParticipationRecord;
  seasonUpdated: ZustudyLeagueSeasonRecord;
  isNew: boolean;
} {
  const { season, profile, existingParticipations } = params;
  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (season.questionSnapshots.length !== LEAGUE_EXAM_QUESTION_COUNT) {
    throw new Error(
      `Season ${season.title} does not have a valid ${LEAGUE_EXAM_QUESTION_COUNT}-question set.`,
    );
  }

  const existing = existingParticipations.find(
    (p) => p.seasonId === season.id && p.userId === profile.userId,
  );

  const lockedSeason: ZustudyLeagueSeasonRecord = season.isLocked
    ? season
    : { ...season, isLocked: true, updatedAt: nowIso };

  if (existing) {
    return {
      participation: existing,
      seasonUpdated: lockedSeason,
      isNew: false,
    };
  }

  const totalQuestions =
    season.questionSnapshots.length || LEAGUE_EXAM_QUESTION_COUNT;

  const participation: ZustudyLeagueParticipationRecord = {
    id: `lpart_${season.id}_${profile.userId}`,
    seasonId: season.id,
    seasonType: season.type,
    seasonNumber: season.seasonNumber,
    seasonTitle: season.title,
    userId: profile.userId,
    studentId: profile.studentId,
    leagueTier: profile.tier,
    attemptStatus: 'in_progress',
    score: 0,
    maxScore: totalQuestions * LEAGUE_MARKS_PER_CORRECT,
    correctCount: 0,
    incorrectCount: 0,
    unansweredCount: totalQuestions,
    completionTimeMs: 0,
    currentQuestionIndex: 0,
    responses: {},
    startedAt: nowIso,
    submittedAt: null,
  };

  return {
    participation,
    seasonUpdated: lockedSeason,
    isNew: true,
  };
}

export function saveLeagueParticipationResponse(params: {
  participation: ZustudyLeagueParticipationRecord;
  questionId: string;
  selectedOptionId: string | null;
  markedForReview?: boolean;
  elapsedDeltaMs?: number;
  currentQuestionIndex?: number;
}): ZustudyLeagueParticipationRecord {
  const { participation, questionId, selectedOptionId } = params;
  if (participation.attemptStatus === 'submitted') {
    return participation;
  }

  const prevItem: ZustudyLeagueResponseItem = participation.responses[
    questionId
  ] ?? {
    questionId,
    selectedOptionId: null,
    markedForReview: false,
    timeSpentMs: 0,
  };

  const nextItem: ZustudyLeagueResponseItem = {
    questionId,
    selectedOptionId,
    markedForReview:
      params.markedForReview !== undefined
        ? params.markedForReview
        : prevItem.markedForReview,
    timeSpentMs:
      prevItem.timeSpentMs + Math.max(0, Math.round(params.elapsedDeltaMs ?? 0)),
  };

  return {
    ...participation,
    currentQuestionIndex:
      params.currentQuestionIndex !== undefined
        ? params.currentQuestionIndex
        : participation.currentQuestionIndex,
    responses: {
      ...participation.responses,
      [questionId]: nextItem,
    },
  };
}

/**
 * Evaluates and finalizes a student's single League attempt for a season.
 * Rejects late submissions after season end timestamp.
 */
export function submitLeagueParticipation(params: {
  participation: ZustudyLeagueParticipationRecord;
  season: ZustudyLeagueSeasonRecord;
  nowMs?: number;
}): ZustudyLeagueParticipationRecord {
  const { participation, season } = params;
  if (participation.attemptStatus === 'submitted') {
    return participation;
  }

  const nowMs = params.nowMs ?? Date.now();
  const seasonEndMs = new Date(season.endAt).getTime();
  const clampedSubmitMs = Math.min(nowMs, seasonEndMs);
  const submittedAt = new Date(clampedSubmitMs).toISOString();
  const startedMs = new Date(participation.startedAt).getTime();
  const wallElapsedMs = Math.max(1000, clampedSubmitMs - startedMs);

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let sumQuestionTimeMs = 0;

  for (const snap of season.questionSnapshots) {
    const resp = participation.responses[snap.questionId];
    sumQuestionTimeMs += Math.max(0, resp?.timeSpentMs ?? 0);

    if (!resp || !resp.selectedOptionId) {
      unansweredCount += 1;
      continue;
    }

    const correctOptId =
      snap.answerSnapshot.kind === 'single_choice'
        ? snap.answerSnapshot.correctOptionId
        : null;

    if (resp.selectedOptionId === correctOptId) {
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }
  }

  const rawScore =
    correctCount * LEAGUE_MARKS_PER_CORRECT -
    incorrectCount * LEAGUE_NEGATIVE_MARKS_PER_WRONG;
  const score = roundTwo(Math.max(0, rawScore));
  const completionTimeMs =
    sumQuestionTimeMs > 0 ? sumQuestionTimeMs : wallElapsedMs;

  return {
    ...participation,
    attemptStatus: 'submitted',
    score,
    maxScore: season.questionSnapshots.length * LEAGUE_MARKS_PER_CORRECT,
    correctCount,
    incorrectCount,
    unansweredCount,
    completionTimeMs,
    submittedAt,
  };
}

/**
 * Builds the authoritative ranked leaderboard for a League season.
 * Tie-breaking rule:
 * 1. Highest score first (`b.score - a.score`)
 * 2. Earliest server-recorded submission timestamp (`timeA - timeB`)
 * 3. Shorter completion time (`a.completionTimeMs - b.completionTimeMs`)
 */
export function buildLeagueSeasonLeaderboard(params: {
  seasonId: string;
  participations: readonly ZustudyLeagueParticipationRecord[];
  currentUserId?: string;
}): {
  entries: ZustudyLeagueLeaderboardEntry[];
  currentUserEntry: ZustudyLeagueLeaderboardEntry | null;
} {
  const submitted = params.participations.filter(
    (p) =>
      p.seasonId === params.seasonId &&
      p.attemptStatus === 'submitted' &&
      Boolean(p.submittedAt),
  );

  const sorted = [...submitted].sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    const timeA = new Date(a.submittedAt!).getTime();
    const timeB = new Date(b.submittedAt!).getTime();
    if (timeA !== timeB) {
      return timeA - timeB;
    }
    return a.completionTimeMs - b.completionTimeMs;
  });

  const entries: ZustudyLeagueLeaderboardEntry[] = sorted.map((p, idx) => ({
    rank: idx + 1,
    participationId: p.id,
    seasonId: p.seasonId,
    userId: p.userId,
    studentId: p.studentId,
    leagueTier: p.leagueTier,
    score: p.score,
    correctCount: p.correctCount,
    incorrectCount: p.incorrectCount,
    unansweredCount: p.unansweredCount,
    completionTimeMs: p.completionTimeMs,
    submittedAt: p.submittedAt!,
    isCurrentUser: Boolean(
      params.currentUserId && p.userId === params.currentUserId,
    ),
  }));

  const currentUserEntry =
    entries.find((e) => e.isCurrentUser) ?? null;

  return {
    entries,
    currentUserEntry,
  };
}
