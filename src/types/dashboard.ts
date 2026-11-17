import type { DataSource, Id, IsoDateTime } from '@/types/common';
import type {
  PrimaryGoalKey,
  StudentOnboardingProfile,
  StudentSubject,
} from '@/types/onboarding';

import type {
  TimetableSessionBlock,
  TimetableSessionStatus,
  TimetableSessionType,
} from '@/types/timetable';

export type { TimetableSessionBlock, TimetableSessionStatus, TimetableSessionType };

export type StudyRecordingMethod = 'timer' | 'manual';

export type FocusTimerMode = 'stopwatch' | 'countdown' | 'pomodoro';

export interface RecordedStudySession {
  id: Id;
  userId: Id;
  localDate: string; // YYYY-MM-DD
  subjectId: Id;
  subjectName?: string;
  topicId?: Id;
  topicTitle?: string;
  timetableBlockId?: Id;
  sessionTitle?: string;
  sessionType?: TimetableSessionType;
  timerMode?: FocusTimerMode;
  plannedMinutes?: number;
  recordingMethod: StudyRecordingMethod;
  status: 'completed' | 'interrupted';
  activeMs: number; // integer milliseconds of actual focused study
  focusedSeconds?: number; // integer seconds of actual focused study
  totalElapsedMs?: number; // integer milliseconds of total wall-clock elapsed
  pausedMs?: number; // integer milliseconds spent paused
  breakMs?: number; // integer milliseconds spent on break (never counted as activeMs)
  pauseCount?: number;
  completedPomodoroCycles?: number;
  notes?: string;
  startedAt: IsoDateTime;
  endedAt: IsoDateTime;
  createdAt?: IsoDateTime;
  updatedAt?: IsoDateTime;
  source: DataSource;
}

export interface DailyStudyOverview {
  date: string; // YYYY-MM-DD
  dailyTargetMinutes: number;
  plannedStudyMinutes: number;
  timerStudyMinutes: number;
  engagementMinutes?: number;
  manualStudyMinutes: number;
  manualCompletionCreditMinutes?: number;
  measuredStudyMinutes?: number;
  actualStudyMinutes: number;
  creditedGoalMinutes?: number;
  remainingTargetMinutes: number;
  completedSessionsCount: number;
  pendingSessionsCount: number;
  completionPercentage: number;
  hasActiveStudyPlan?: boolean;
}

export interface SubjectProgressSummary {
  subject: StudentSubject;
  dailyTargetMinutes: number;
  targetSource?: 'provisional' | 'planner' | 'manual_override';
  plannedMinutesToday: number;
  timerMinutesToday: number;
  engagementMinutesToday?: number;
  manualMinutesToday: number;
  manualCompletionCreditMinutesToday?: number;
  actualMinutesToday: number;
  creditedMinutesToday?: number;
  completionPercentage: number;
}

export interface WeeklyConsistencyDay {
  date: string; // YYYY-MM-DD
  dayOfWeek: number; // 1 (Monday) .. 7 (Sunday)
  isScheduledStudyDay: boolean;
  actualMinutes: number;
  plannedMinutes: number;
  targetMinutes: number;
  hasActivity: boolean;
}

export interface GoalsAndConsistencySummary {
  dailyTargetMinutes: number;
  weeklyTargetMinutes: number;
  weeklyActualMinutes: number;
  weeklyCompletionPercentage: number;
  currentStreakDays: number;
  hasRecordedSessions: boolean;
  weeklyDays: WeeklyConsistencyDay[];
  primaryGoal: PrimaryGoalKey;
  customGoalNote?: string;
}

export interface DashboardSnapshot {
  date: string; // YYYY-MM-DD
  profile: StudentOnboardingProfile;
  overview: DailyStudyOverview;
  todayTimetableBlocks: TimetableSessionBlock[];
  subjectProgress: SubjectProgressSummary[];
  goalsAndConsistency: GoalsAndConsistencySummary;
}
