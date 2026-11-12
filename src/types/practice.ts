import type { Id, IsoDateTime, Language } from '@/types/common';
import type {
  QuestionDifficulty,
  QuestionOption,
  QuestionType,
  StructuredQuestionAnswer,
} from '@/types/question';
import type { CompetitiveExamCategoryKey } from '@/types/questionTaxonomy';
import type { SubjectColorKey } from '@/types/onboarding';

export type PracticeMode =
  | 'quick_practice'
  | 'topic_practice'
  | 'exam_practice'
  | 'timed_quiz'
  | 'mixed_practice'
  | 'weak_area_practice'
  | 'retry_incorrect';

export type PracticeFeedbackMode = 'immediate' | 'review_at_end';

export type PracticeTimingMode = 'untimed' | 'timed';

export type PracticePausePolicy = 'allowed' | 'disabled';

export type QuestionPaletteState =
  | 'not_visited'
  | 'visited_unanswered'
  | 'answered'
  | 'marked_for_review'
  | 'answered_marked_for_review';

export type QuizAttemptStatus =
  | 'in_progress'
  | 'paused'
  | 'completed'
  | 'expired'
  | 'abandoned';

export type StudentQuestionResponseValue =
  | {
      kind: 'single_choice';
      selectedOptionId: string | null;
    }
  | {
      kind: 'multiple_select';
      selectedOptionIds: string[];
    }
  | {
      kind: 'true_false';
      selectedBoolean: boolean | null;
    }
  | {
      kind: 'numerical';
      rawInput: string;
      numericValue: number | null;
    }
  | {
      kind: 'fill_blank';
      textValue: string;
    }
  | {
      kind: 'short_answer';
      textValue: string;
    };

export type EvaluationOutcomeStatus =
  | 'correct'
  | 'incorrect'
  | 'unanswered'
  | 'pending_manual_review';

export interface QuestionEvaluationResult {
  questionId: Id;
  status: EvaluationOutcomeStatus;
  isAttempted: boolean;
  isCorrect: boolean;
  requiresManualReview: boolean;
  maxMarks: number;
  negativeMarks: number;
  marksAwarded: number;
  negativeMarksDeducted: number;
  netMarks: number;
  feedbackMessage?: string;
}

export interface QuizQuestionSnapshot {
  questionId: Id;
  topicCode?: string;
  version: number;
  type: QuestionType;
  statement: string;
  statementHi?: string;
  language: Language;
  latexExpression?: string;
  mediaUrl?: string;
  mediaAlt?: string;
  /** Options in the exact presented order for this attempt */
  options: QuestionOption[];
  optionOrderIds: string[];
  answerSnapshot: StructuredQuestionAnswer;
  explanation: string;
  explanationHi?: string;
  solutionSteps?: string;
  solutionStepsHi?: string;
  hintText?: string;
  subjectId: Id;
  subjectName: string;
  subjectNameHi?: string;
  topicId: Id;
  topicName: string;
  topicNameHi?: string;
  subtopicId?: Id | null;
  subtopicName?: string;
  examCategoryIds: Id[];
  examNames: string[];
  difficulty: QuestionDifficulty;
  marks: number;
  negativeMarks: number;
  estimatedSeconds: number;
  tags: string[];
}

export interface QuizAttemptItemState {
  questionId: Id;
  visited: boolean;
  markedForReview: boolean;
  hintRevealed: boolean;
  immediateChecked: boolean;
  response: StudentQuestionResponseValue | null;
  evaluation?: QuestionEvaluationResult;
  timeSpentMs: number;
  lastAnsweredAt?: IsoDateTime;
}

export interface QuizTimerState {
  timingMode: PracticeTimingMode;
  pausePolicy: PracticePausePolicy;
  configuredDurationMs: number | null;
  startedAtMs: number;
  lastTransitionAtMs: number;
  lastHeartbeatAtMs: number;
  pausedAtMs: number | null;
  accumulatedPausedMs: number;
  accumulatedElapsedMs: number;
  submittedAtMs: number | null;
  expiredByTimer: boolean;
  ownerTabId: string;
  hasClockAnomaly: boolean;
  clockAnomalyNote?: string;
}

export interface QuizTimerRuntimeSnapshot {
  timingMode: PracticeTimingMode;
  pausePolicy: PracticePausePolicy;
  isPaused: boolean;
  isExpired: boolean;
  elapsedActiveMs: number;
  remainingMs: number | null;
  configuredDurationMs: number | null;
  progressPercentage: number;
  hasClockAnomaly: boolean;
  clockAnomalyNote?: string;
}

export interface QuizScoreSummary {
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  pendingManualReviewCount: number;
  markedForReviewCount: number;
  totalPossibleMarks: number;
  autoGradablePossibleMarks: number;
  marksEarned: number;
  negativeMarksDeducted: number;
  netScore: number;
  scorePercentage: number;
  accuracyPercentage: number;
  isProvisionalScore: boolean;
  totalTimeTakenMs: number;
  averageTimePerAttemptedMs: number;
}

export interface QuizAttemptConfig {
  mode: PracticeMode;
  title: string;
  examId?: Id | 'all';
  subjectIds: Id[];
  topicId?: Id | 'all';
  subtopicId?: Id | 'all';
  difficulty: QuestionDifficulty | 'mixed';
  questionTypes: QuestionType[];
  language: Language | 'all';
  tag?: string;
  requestedQuestionCount: number;
  timingMode: PracticeTimingMode;
  durationMinutes: number | null;
  pausePolicy: PracticePausePolicy;
  feedbackMode: PracticeFeedbackMode;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  excludeAttemptedQuestions: boolean;
  sourceAttemptId?: Id;
}

export interface QuizAttemptRecord {
  id: Id;
  userId: Id;
  config: QuizAttemptConfig;
  status: QuizAttemptStatus;
  currentQuestionIndex: number;
  questionIds: Id[];
  questionSnapshots: QuizQuestionSnapshot[];
  itemStates: Record<Id, QuizAttemptItemState>;
  timer: QuizTimerState;
  scoreSummary: QuizScoreSummary | null;
  selectionWarnings: string[];
  startedAt: IsoDateTime;
  submittedAt: IsoDateTime | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface QuizPerformanceBucket {
  id: string;
  label: string;
  labelHi?: string;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  pendingManualReviewCount: number;
  maxMarks: number;
  marksEarned: number;
  negativeMarksDeducted: number;
  netMarks: number;
  accuracyPercentage: number;
  timeSpentMs: number;
}

export interface QuizQuestionReviewItem {
  index: number;
  snapshot: QuizQuestionSnapshot;
  itemState: QuizAttemptItemState;
  paletteState: QuestionPaletteState;
  evaluation: QuestionEvaluationResult;
  formattedStudentAnswer: string;
  formattedCorrectAnswer: string;
}

export interface QuizDetailedResultReport {
  attempt: QuizAttemptRecord;
  scoreSummary: QuizScoreSummary;
  bySubject: QuizPerformanceBucket[];
  byTopic: QuizPerformanceBucket[];
  byDifficulty: QuizPerformanceBucket[];
  byQuestionType: QuizPerformanceBucket[];
  reviewItems: QuizQuestionReviewItem[];
  incorrectQuestionIds: Id[];
  unansweredQuestionIds: Id[];
}

export interface PracticeTopicDiscoveryItem {
  topicId: Id;
  subjectId: Id;
  parentTopicId: Id | null;
  name: string;
  nameHi?: string;
  description?: string;
  publishedQuestionCount: number;
  byDifficulty: Record<QuestionDifficulty, number>;
  attemptedQuestionCount: number;
  correctQuestionCount: number;
  accuracyPercentage: number | null;
  subtopics: PracticeTopicDiscoveryItem[];
}

export interface PracticeSubjectDiscoveryItem {
  subjectId: Id;
  slug: string;
  name: string;
  nameHi?: string;
  description?: string;
  colorKey: SubjectColorKey;
  iconKey: string;
  mappedStudentSubjectKeys: string[];
  publishedQuestionCount: number;
  topicCount: number;
  byDifficulty: Record<QuestionDifficulty, number>;
  attemptedQuestionCount: number;
  correctQuestionCount: number;
  accuracyPercentage: number | null;
  topics: PracticeTopicDiscoveryItem[];
}

export interface PracticeExamDiscoveryItem {
  examId: Id;
  slug: string;
  name: string;
  nameHi?: string;
  category: CompetitiveExamCategoryKey;
  description?: string;
  publishedQuestionCount: number;
  availableSubjectIds: Id[];
  availableSubjects: Array<{
    subjectId: Id;
    name: string;
    nameHi?: string;
    questionCount: number;
  }>;
  attemptedCount: number;
  accuracyPercentage: number | null;
}

export interface WeakAreaRecommendationItem {
  id: string;
  kind: 'topic' | 'subject';
  subjectId: Id;
  subjectName: string;
  subjectNameHi?: string;
  topicId?: Id;
  topicName?: string;
  topicNameHi?: string;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPercentage: number;
  availablePublishedCount: number;
  reason: string;
}

export interface PracticeHistoryFilterState {
  query: string;
  subjectId: Id | 'all';
  examId: Id | 'all';
  status: QuizAttemptStatus | 'all';
  mode: PracticeMode | 'all';
  dateFrom: string;
  dateTo: string;
  sortBy: 'date_desc' | 'date_asc' | 'score_desc' | 'accuracy_desc';
}

export interface PracticeArenaOverviewStats {
  totalPublishedQuestions: number;
  availableSubjectsCount: number;
  availableExamsCount: number;
  totalAttemptsCount: number;
  completedAttemptsCount: number;
  inProgressAttemptsCount: number;
  uniqueQuestionsAttempted: number;
  questionsAttemptedToday: number;
  overallAccuracyPercentage: number | null;
  averageScorePercentage: number | null;
  totalPracticeTimeMs: number;
  hasSufficientHistoryForWeakAreas: boolean;
  weakAreas: WeakAreaRecommendationItem[];
}
