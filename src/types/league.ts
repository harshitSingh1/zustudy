import type { Id, IsoDateTime } from '@/types/common';
import type { QuestionDifficulty, QuizQuestionSnapshot } from '@/types/domain';

type IsoDateString = IsoDateTime;
type QuestionAttemptSnapshot = QuizQuestionSnapshot;

export type LeagueModeTab = 'knockout' | 'zustudy_league';

export type LeagueTierName =
  | 'Beginner'
  | 'Novice'
  | 'Learner'
  | 'Intermediate'
  | 'Advanced'
  | 'Skilled'
  | 'Expert'
  | 'Professional'
  | 'Master'
  | 'Elite';

export interface LeagueTierDefinition {
  tier: LeagueTierName;
  minRating: number;
  maxRating: number | null; // null for Elite (2100+)
  colorHex: string;
  accentGradient: string;
  badgeTextClass: string;
}

export interface LeagueTierProgress {
  currentTier: LeagueTierDefinition;
  nextTier: LeagueTierDefinition | null;
  rating: number;
  pointsIntoTier: number;
  pointsNeededForNextTier: number;
  progressPercentage: number;
}

export interface LeagueProfileRecord {
  userId: Id;
  studentId: string; // Permanent, globally unique ID (e.g. "harshitsingh145")
  rating: number; // Starts at 400
  tier: LeagueTierName; // Starts at 'Learner'
  wins: number;
  losses: number;
  draws: number;
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export interface VirtualOpponentSkillProfile {
  baseAccuracy: number; // e.g., 0.36 to 0.93 depending on tier
  easyAccuracyBonus: number;
  hardAccuracyPenalty: number;
  minResponseTimeMs: number;
  maxResponseTimeMs: number;
  skipProbability: number;
  stallProbability?: number; // Natural hesitation / tough calculation stall
  historyAdaptationWeight?: number; // Subtle adaptation based on recent match history
}

export interface VirtualOpponentRecord {
  id: Id;
  studentId: string; // e.g. "aaravmehta72"
  displayIdentity: string; // Internal/admin reference e.g. "Aarav Mehta 72"
  rating: number;
  tier: LeagueTierName;
  skillProfile: VirtualOpponentSkillProfile;
  isActive: boolean;
  createdAt: IsoDateString;
}

export type MatchmakingQueueStatus =
  | 'searching'
  | 'matched'
  | 'cancelled'
  | 'expired';

export interface MatchmakingQueueRecord {
  id: Id;
  userId: Id;
  studentId: string;
  ratingSnapshot: number;
  tierSnapshot: LeagueTierName;
  status: MatchmakingQueueStatus;
  matchedMatchId: Id | null;
  idempotencyKey?: string;
  createdAt: IsoDateString;
  assignedAfterAt: IsoDateString; // 15-20s randomized server window
  expiresAt: IsoDateString;
}

export type KnockoutMatchStatus = 'in_progress' | 'completed' | 'abandoned';

export type MatchLifecycleState =
  | 'idle'
  | 'matchmaking'
  | 'opponent_found'
  | 'match_ready'
  | 'countdown'
  | 'active_match'
  | 'match_completed'
  | 'result_processing'
  | 'result_displayed'
  | 'ready_for_another';

export type KnockoutMatchEndReason =
  | 'timer_expired'
  | 'all_answered'
  | 'early_knockout'
  | 'forfeit';

export interface KnockoutAnswerRecord {
  id: Id;
  matchId: Id;
  participantId: Id; // userId or virtualOpponentId
  isVirtual: boolean;
  questionId: Id;
  questionIndex: number; // 0..14
  selectedOptionId: string | null; // null if skipped
  isCorrect: boolean;
  responseTimeMs: number;
  basePoints: number; // +100, -25, or 0
  speedBonus: number; // +15, +10, or 0
  pointsAwarded: number; // basePoints + speedBonus
  submittedAt: IsoDateString;
  submittedAtMs: number; // Epoch ms for authoritative replay & cutoff
}

export interface KnockoutParticipantSummary {
  participantId: Id;
  studentId: string;
  ratingBefore: number;
  ratingAfter: number;
  ratingDelta: number;
  tierBefore: LeagueTierName;
  tierAfter: LeagueTierName;
  isVirtual: boolean;
  score: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  attemptedCount: number;
  speedBonusTotal: number;
  veryFastCount: number;
  fastCount: number;
  totalTimeTakenMs: number;
}

export interface KnockoutMatchRecord {
  id: Id;
  isFriendly?: boolean;
  participantOneId: Id;
  participantOneStudentId: string;
  participantOneRating: number;
  participantOneTier: LeagueTierName;
  participantTwoId: Id;
  participantTwoStudentId: string;
  participantTwoRating: number;
  participantTwoTier: LeagueTierName;
  isVirtualOpponent: boolean;
  questionIds: Id[];
  questionSnapshots: QuestionAttemptSnapshot[];
  status: KnockoutMatchStatus;
  lifecycleState?: MatchLifecycleState;
  countdownEndsAt?: IsoDateString | null;
  countdownEndsAtMs?: number;
  startedAt: IsoDateString;
  startedAtMs: number;
  endsAt: IsoDateString;
  endsAtMs: number;
  endedAt: IsoDateString | null;
  endedReason: KnockoutMatchEndReason | null;
  winnerId: Id | null; // null for draw
  outcomeForPlayerOne: 'win' | 'loss' | 'draw' | null;
  participantOneAnswers: KnockoutAnswerRecord[];
  /**
   * Pre-scheduled or live opponent answers; only answers with submittedAtMs <= currentNowMs
   * are revealed and counted in live scoreboard!
   */
  participantTwoScheduledAnswers: KnockoutAnswerRecord[];
  finalSummary: {
    playerOne: KnockoutParticipantSummary;
    playerTwo: KnockoutParticipantSummary;
  } | null;
  ratingApplied: boolean;
  finalizationLock?: boolean;
  finalizedAt?: IsoDateString | null;
  bankId?: 'knockout_1v1';
  createdAt: IsoDateString;
}

export interface LeagueRatingHistoryRecord {
  id: Id;
  userId: Id;
  matchId: Id;
  previousRating: number;
  newRating: number;
  changeAmount: number;
  previousTier: LeagueTierName;
  newTier: LeagueTierName;
  outcome: 'win' | 'loss' | 'draw';
  opponentStudentId: string;
  opponentRating: number;
  playerScore: number;
  opponentScore: number;
  endedReason: KnockoutMatchEndReason;
  createdAt: IsoDateString;
}

export type ZustudyLeagueType = 'weekly' | 'biweekly';

export type ZustudyLeagueStatus =
  | 'upcoming'
  | 'active'
  | 'completed'
  | 'archived';

export interface ZustudyLeagueSeasonRecord {
  id: Id;
  type: ZustudyLeagueType;
  seasonNumber: number;
  title: string;
  startAt: IsoDateString;
  endAt: IsoDateString;
  timezone: string;
  status: ZustudyLeagueStatus;
  bankId?: 'weekly_league' | 'biweekly_league';
  scheduledBatchId?: Id | null;
  publishedAt?: IsoDateString | null;
  archivedAt?: IsoDateString | null;
  questionIds: Id[];
  questionSnapshots: QuestionAttemptSnapshot[];
  difficultyDistribution: {
    easy: number;
    medium: number;
    hard: number;
  };
  isLocked: boolean;
  createdBy: Id;
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export interface ZustudyLeagueResponseItem {
  questionId: Id;
  selectedOptionId: string | null;
  markedForReview?: boolean;
  timeSpentMs: number;
}

export interface ZustudyLeagueParticipationRecord {
  id: Id;
  seasonId: Id;
  seasonType: ZustudyLeagueType;
  seasonNumber: number;
  seasonTitle: string;
  userId: Id;
  studentId: string;
  leagueTier: LeagueTierName;
  attemptStatus: 'in_progress' | 'submitted';
  score: number;
  maxScore: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  completionTimeMs: number;
  currentQuestionIndex: number;
  responses: Record<Id, ZustudyLeagueResponseItem>;
  startedAt: IsoDateString;
  submittedAt: IsoDateString | null;
}

export interface ZustudyLeagueLeaderboardEntry {
  rank: number;
  participationId: Id;
  seasonId: Id;
  userId: Id;
  studentId: string;
  leagueTier: LeagueTierName;
  score: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  completionTimeMs: number;
  submittedAt: IsoDateString;
  isCurrentUser: boolean;
}

export interface VirtualOpponentAdminConfig {
  enabled: boolean;
  minMatchmakingWaitSeconds: number;
  maxMatchmakingWaitSeconds: number;
  ratingSpreadTolerance: number;
  countdownSeconds?: number;
  tierProfiles?: Partial<Record<LeagueTierName, VirtualOpponentSkillProfile>>;
  updatedAt: IsoDateString;
}

// =============================================================================
// Phase 3 & 4: Independent League Question Banks & Scheduled Content Rotation
// =============================================================================

export type LeagueQuestionBankId =
  | 'knockout_1v1'
  | 'weekly_league'
  | 'biweekly_league';

export type LeagueQuestionPublicationStatus =
  | 'draft'
  | 'published'
  | 'scheduled'
  | 'archived';

export type LeagueCorrectOptionLetter = 'A' | 'B' | 'C' | 'D';

export interface LeagueBilingualText {
  en: string;
  hi: string;
}

export interface LeagueBankQuestionRecord {
  id: Id;
  questionId: string; // Unique readable ID e.g. KO-SM-001
  bankId: LeagueQuestionBankId;
  question: LeagueBilingualText;
  options: Record<LeagueCorrectOptionLetter, LeagueBilingualText>;
  correctOption: LeagueCorrectOptionLetter;
  explanation: LeagueBilingualText;
  difficulty: QuestionDifficulty;
  category: string;
  status: LeagueQuestionPublicationStatus;
  scheduledBatchId?: Id | null;
  scheduledAt?: IsoDateString | null;
  publishedAt?: IsoDateString | null;
  uploadBatchId?: Id | null;
  createdBy: string;
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export type LeagueImportFormat = 'json' | 'csv' | 'xlsx';

export interface LeagueImportValidationRowError {
  rowNumber: number;
  questionId: string;
  errorType:
    | 'duplicate'
    | 'missing_translation'
    | 'invalid_options'
    | 'invalid_correct_answer'
    | 'missing_explanation'
    | 'invalid_difficulty'
    | 'missing_category'
    | 'disallowed_media'
    | 'invalid_field';
  message: string;
}

export interface LeagueImportPreview {
  bankId: LeagueQuestionBankId;
  format: LeagueImportFormat;
  fileName: string;
  fileChecksum: string;
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  duplicateRecords: number;
  missingTranslations: number;
  invalidCorrectAnswers: number;
  missingExplanations: number;
  difficultyDistribution: {
    easy: number;
    medium: number;
    hard: number;
  };
  validQuestions: LeagueBankQuestionRecord[];
  errors: LeagueImportValidationRowError[];
  fatalErrors: string[];
  isDuplicateBatch: boolean;
}

export interface LeagueUploadBatchRecord {
  id: Id;
  bankId: LeagueQuestionBankId;
  format: LeagueImportFormat;
  fileName: string;
  fileChecksum: string;
  totalRecords: number;
  importedCount: number;
  rejectedCount: number;
  validationStatus: 'verified' | 'partial_warnings' | 'failed';
  uploadedBy: string;
  uploadedByEmail: string;
  createdAt: IsoDateString;
}

export interface LeagueScheduledBatchRecord {
  id: Id;
  bankId: 'weekly_league' | 'biweekly_league';
  seasonType: ZustudyLeagueType;
  seasonNumber: number;
  title: string;
  questionIds: string[]; // 40 exact questionIds from bank
  scheduledAt: IsoDateString;
  seasonStartAt: IsoDateString;
  seasonEndAt: IsoDateString;
  status: 'scheduled' | 'activated' | 'cancelled';
  activatedSeasonId: Id | null;
  createdBy: string;
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export interface LeagueSeasonAvailability {
  weeklyAvailable: boolean;
  weeklyReason?: string;
  biweeklyAvailable: boolean;
  biweeklyReason?: string;
  adminWarnings: string[];
}
