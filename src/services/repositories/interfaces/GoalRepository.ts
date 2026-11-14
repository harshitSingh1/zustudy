import type {
  GoalFrequency,
  GoalRecord,
  GoalStatus,
  GoalType,
  Id,
  SubjectColorKey,
} from '@/types/domain';

export interface SaveGoalInput {
  id?: Id;
  type: GoalType;
  title: string;
  description?: string;
  frequency: GoalFrequency;
  targetValue: number;
  subjectId?: Id;
  subjectName?: string;
  subjectColorKey?: SubjectColorKey;
  timerOnly?: boolean;
  status?: GoalStatus;
  startDate?: string;
  endDate?: string;
  isPrimaryOnboardingGoal?: boolean;
  changeNote?: string;
}

export interface GoalRepository {
  getGoals(userId: Id): Promise<GoalRecord[]>;
  saveGoal(userId: Id, input: SaveGoalInput): Promise<GoalRecord>;
  updateGoalStatus(
    userId: Id,
    goalId: Id,
    status: GoalStatus,
    note?: string,
  ): Promise<GoalRecord | null>;
  deleteGoal(userId: Id, goalId: Id): Promise<void>;
  replaceAllGoals(userId: Id, goals: GoalRecord[]): Promise<GoalRecord[]>;
}
