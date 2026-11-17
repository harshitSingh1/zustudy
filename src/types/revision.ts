import type { Id, IsoDateTime } from '@/types/common';
import type { QuestionDifficulty, QuestionType } from '@/types/question';
import type {
  EvaluationOutcomeStatus,
  QuizQuestionSnapshot,
  StudentQuestionResponseValue,
} from '@/types/practice';

export const DEFAULT_REVISION_INTERVAL_DAYS = [1, 3, 7, 14, 30] as const;

export type RevisionReviewOutcome =
  | 'did_not_remember'
  | 'remembered_with_difficulty'
  | 'remembered_easily';

export type RevisionScheduleStatus =
  | 'due'
  | 'upcoming'
  | 'mastered'
  | 'snoozed'
  | 'archived';

export type MistakeCaptureSource =
  | 'auto_incorrect'
  | 'manual_mistake'
  | 'manual_from_saved';

export type SavedQuestionPredefinedTag =
  | 'important'
  | 'formula'
  | 'concept'
  | 'revisit';

export interface MistakeAttemptOccurrence {
  attemptId: Id;
  attemptTitle: string;
  occurredAt: IsoDateTime;
  submittedAnswer: StudentQuestionResponseValue | null;
  formattedSubmittedAnswer: string;
  evaluationStatus: EvaluationOutcomeStatus;
}

export interface MistakeNotebookEntry {
  id: Id;
  userId?: Id;
  sourceQuestionId: Id;
  questionSnapshot: QuizQuestionSnapshot;
  sourceAttemptId: Id | null;
  sourceAttemptItemId: string | null;
  studentSubjectId: Id | null;
  globalSubjectId: Id;
  topicId: Id;
  subtopicId: Id | null;
  examIds: Id[];
  difficulty: QuestionDifficulty;
  questionType: QuestionType;
  captureSource: MistakeCaptureSource;
  firstMistakenAt: IsoDateTime;
  lastMistakenAt: IsoDateTime;
  mistakeCount: number;
  lastAttemptedAt: IsoDateTime;
  lastSubmittedAnswer: StudentQuestionResponseValue | null;
  formattedLastSubmittedAnswer: string;
  latestEvaluationStatus: EvaluationOutcomeStatus;
  mistakeHistory: MistakeAttemptOccurrence[];
  personalNote: string;
  isBookmarked: boolean;
  scheduleId: Id;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  archivedAt: IsoDateTime | null;
}

export interface SavedQuestionEntry {
  id: Id;
  userId?: Id;
  sourceQuestionId: Id;
  questionSnapshot: QuizQuestionSnapshot;
  sourceAttemptId: Id | null;
  studentSubjectId: Id | null;
  globalSubjectId: Id;
  topicId: Id;
  subtopicId: Id | null;
  examIds: Id[];
  savedAt: IsoDateTime;
  personalNote: string;
  tags: string[];
  linkedNotebookEntryId: Id | null;
  linkedScheduleId: Id | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  archivedAt: IsoDateTime | null;
}

export interface RevisionReviewHistoryEvent {
  id: Id;
  scheduleId: Id;
  notebookEntryId: Id;
  sourceQuestionId: Id;
  reviewedAt: IsoDateTime;
  localDateKey: string;
  outcome: RevisionReviewOutcome;
  previousIntervalIndex: number;
  newIntervalIndex: number;
  previousIntervalDays: number;
  newIntervalDays: number;
  previousDueDate: string;
  newDueDate: string;
  previousStatus: RevisionScheduleStatus;
  newStatus: RevisionScheduleStatus;
  reflectionNote?: string;
}

export interface RevisionScheduleEntry {
  id: Id;
  notebookEntryId: Id;
  sourceQuestionId: Id;
  currentIntervalIndex: number;
  intervalDays: number;
  dueDate: string;
  nextReviewDate?: string;
  snoozedUntilDate: string | null;
  lastReviewedAt: IsoDateTime | null;
  reviewCount: number;
  consecutiveSuccessfulReviews: number;
  lastReviewOutcome: RevisionReviewOutcome | null;
  status: RevisionScheduleStatus;
  reviewHistory: RevisionReviewHistoryEvent[];
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface RevisionPreferences {
  autoCaptureMistakes: boolean;
  intervalSequenceDays: number[];
  dailyRevisionReminderEnabled: boolean;
  dailyRevisionTargetCount: number;
  preferredSessionQuestionCount: number;
  allowUnansweredManualCapture: boolean;
  estimatedMinutesPerRevisionQuestion: number;
  updatedAt: IsoDateTime;
}

export type MistakeNotebookStatusFilter =
  | 'all_active'
  | 'due'
  | 'overdue'
  | 'upcoming'
  | 'mastered'
  | 'snoozed'
  | 'archived';

export type MistakeNotebookSortOption =
  | 'due_soonest'
  | 'most_recent_mistake'
  | 'highest_mistake_count'
  | 'difficulty_desc'
  | 'subject_asc';

export interface MistakeNotebookFilterState {
  searchQuery: string;
  subjectId: string;
  topicId: string;
  subtopicId: string;
  examId: string;
  difficulty: QuestionDifficulty | 'all';
  questionType: QuestionType | 'all';
  status: MistakeNotebookStatusFilter;
  repeatedOnly: boolean;
  bookmarkedOnly: boolean;
  hasNotesOnly: boolean;
  dateFrom?: string;
  dateTo?: string;
  sortBy: MistakeNotebookSortOption;
}

export interface EnrichedNotebookItem {
  entry: MistakeNotebookEntry;
  schedule: RevisionScheduleEntry;
  effectiveStatus: RevisionScheduleStatus;
  isOverdue: boolean;
  isDueToday: boolean;
  isDueTomorrow: boolean;
  daysFromToday: number;
  savedEntry: SavedQuestionEntry | null;
}

export interface DueRevisionQueueSummary {
  todayDateKey: string;
  overdue: EnrichedNotebookItem[];
  dueToday: EnrichedNotebookItem[];
  dueTomorrow: EnrichedNotebookItem[];
  upcoming: EnrichedNotebookItem[];
  recentlyCompleted: {
    item: EnrichedNotebookItem;
    event: RevisionReviewHistoryEvent;
  }[];
  actionableQueue: EnrichedNotebookItem[];
  totalDueAndOverdueCount: number;
}

export interface RevisionCalendarDayCell {
  dateKey: string;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  overdueCount: number;
  dueCount: number;
  completedCount: number;
  masteredCount: number;
  dueItems: EnrichedNotebookItem[];
  completedEvents: {
    item: EnrichedNotebookItem;
    event: RevisionReviewHistoryEvent;
  }[];
}

export interface RevisionWeakSubjectItem {
  globalSubjectId: Id;
  studentSubjectId: Id | null;
  subjectName: string;
  subjectNameHi?: string;
  uniqueMistakeCount: number;
  totalMistakeOccurrences: number;
  repeatedMistakeCount: number;
  dueRevisionCount: number;
  overdueRevisionCount: number;
  masteredCount: number;
  savedQuestionCount: number;
  attemptEvaluatedCount: number;
  attemptCorrectCount: number;
  accuracyPercentage: number | null;
  lowRecallReviewCount: number;
  totalReviewsRecorded: number;
  recallSuccessRate: number | null;
}

export interface RevisionWeakTopicItem {
  topicId: Id;
  topicName: string;
  topicNameHi?: string;
  globalSubjectId: Id;
  studentSubjectId: Id | null;
  subjectName: string;
  subjectNameHi?: string;
  uniqueMistakeCount: number;
  totalMistakeOccurrences: number;
  repeatedMistakeCount: number;
  dueRevisionCount: number;
  overdueRevisionCount: number;
  masteredCount: number;
  attemptEvaluatedCount: number;
  attemptCorrectCount: number;
  accuracyPercentage: number | null;
  isSmallSample: boolean;
  lowRecallReviewCount: number;
  totalReviewsRecorded: number;
  recallSuccessRate: number | null;
  priorityScore: number;
  whySuggested: string;
}

export interface RevisionDifficultyBreakdown {
  easy: number;
  medium: number;
  hard: number;
  totalEasy: number;
  totalMedium: number;
  totalHard: number;
}

export interface RevisionAnalyticsSummary {
  totalUniqueMistakes: number;
  activeMistakesCount: number;
  archivedMistakesCount: number;
  weeklyMistakesCount: number;
  monthlyMistakesCount: number;
  solvedMistakesCount: number;
  mistakesLeftCount: number;
  difficultyCounts: RevisionDifficultyBreakdown;
  dueTodayCount: number;
  overdueCount: number;
  dueTomorrowCount: number;
  upcomingCount: number;
  totalDueNowCount: number;
  repeatedMistakesCount: number;
  masteredCount: number;
  savedQuestionsCount: number;
  savedInRevisionCount: number;
  totalReviewsCompletedAllTime: number;
  reviewsCompletedToday: number;
  reviewsCompletedLast7Days: number;
  reviewsCompletedInPeriod: number;
  easyRecallCountInPeriod: number;
  difficultRecallCountInPeriod: number;
  failedRecallCountInPeriod: number;
  recallSuccessRateInPeriod: number | null;
  revisionCompletionRateToday: number | null;
  activeRevisionDaysLast7: number;
  weakSubjects: RevisionWeakSubjectItem[];
  weakTopics: RevisionWeakTopicItem[];
  repeatedMistakeItems: EnrichedNotebookItem[];
}

export interface PlannerRevisionTaskSuggestion {
  id: string;
  kind: 'due_subject_revision' | 'weak_topic_revision' | 'repeated_mistakes_revision';
  title: string;
  globalSubjectId: Id;
  studentSubjectId: Id | null;
  subjectName: string;
  topicId?: Id;
  topicName?: string;
  studentTopicId?: Id | null;
  questionCount: number;
  overdueCount: number;
  dueTodayCount: number;
  repeatedCount: number;
  estimatedDurationMinutes: number;
  recommendedDateKey: string;
  reason: string;
  entryIds: Id[];
}
