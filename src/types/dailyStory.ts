import type { Id, IsoDateTime } from '@/types/common';

export type DailyStoryStatus =
  | 'new_available'
  | 'answered_correct'
  | 'answered_incorrect'
  | 'no_bank';

export interface DailySubjectStoryRecord {
  id: Id; // `${dateKey}__${canonicalSubjectKey}`
  userId: Id;
  dateKey: string; // YYYY-MM-DD (local calendar day)
  subjectId: Id;
  canonicalSubjectKey: string;
  questionId: Id;
  topicId: Id;
  topicCode: string;
  selectedOptionId: string | null;
  correctOptionId: string | null;
  isCorrect: boolean | null;
  xpAwarded: number;
  assignedAt: IsoDateTime;
  answeredAt: IsoDateTime | null;
  quizAttemptId: Id | null;
  updatedAt: IsoDateTime;
}
