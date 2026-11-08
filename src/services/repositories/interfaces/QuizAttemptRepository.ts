import type { Id, QuizAttemptRecord } from '@/types/domain';

export interface QuizAttemptRepository {
  getAll(): Promise<QuizAttemptRecord[]>;
  getById(attemptId: Id): Promise<QuizAttemptRecord | null>;
  saveAttempt(attempt: QuizAttemptRecord): Promise<QuizAttemptRecord>;
  abandonAttempt(attemptId: Id): Promise<QuizAttemptRecord | null>;
  deleteAttempt(attemptId: Id): Promise<void>;
  clearAll(): Promise<void>;
}
