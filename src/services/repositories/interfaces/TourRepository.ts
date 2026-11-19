import type { Id } from '@/types/common';
import type {
  TourAnalyticsEventRecord,
  TourAnalyticsEventType,
  TourKey,
  TourProgressRecord,
  TourStatus,
} from '@/types/tour';

export interface UpsertTourProgressInput {
  userId?: Id;
  tourKey: TourKey;
  tourVersion?: number;
  status: TourStatus;
  currentStepId?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  skippedAt?: string | null;
}

export interface TourRepository {
  getAllProgress(userId?: Id): Promise<TourProgressRecord[]>;
  getProgressForTour(
    tourKey: TourKey,
    tourVersion?: number,
    userId?: Id,
  ): Promise<TourProgressRecord | null>;
  upsertProgress(input: UpsertTourProgressInput): Promise<TourProgressRecord>;
  recordEvent(params: {
    userId?: Id;
    eventType: TourAnalyticsEventType;
    tourKey: TourKey;
    stepId?: string;
  }): Promise<TourAnalyticsEventRecord>;
  getEvents(userId?: Id): Promise<TourAnalyticsEventRecord[]>;
  resetAllProgress(userId?: Id): Promise<void>;
}
