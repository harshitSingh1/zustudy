import type { Id, IsoDateTime } from '@/types/common';
import type { FocusTimerMode, RecordedStudySession, StudyRecordingMethod } from '@/types/dashboard';
import type { SubjectColorKey } from '@/types/onboarding';
import type { TimetableSessionType } from '@/types/timetable';

export type { FocusTimerMode };

export type FocusTimerStateStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'break_running'
  | 'break_paused'
  | 'completed'
  | 'interrupted';

export type PomodoroBreakKind = 'short' | 'long';

export interface FocusPomodoroSettings {
  focusDurationMinutes: number; // default 25
  shortBreakMinutes: number; // default 5
  longBreakMinutes: number; // default 15
  sessionsBeforeLongBreak: number; // default 4
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
}

export interface FocusTimerPreferences {
  userId: Id;
  defaultMode: FocusTimerMode;
  defaultCountdownMinutes: number; // default 45
  pomodoro: FocusPomodoroSettings;
  soundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  distractionFreeDefault: boolean;
  updatedAt: IsoDateTime;
}

export interface ActiveFocusTimerRecord {
  id: Id;
  userId: Id;
  ownerTabId: string;
  status: FocusTimerStateStatus;
  mode: FocusTimerMode;
  subjectId: Id;
  subjectName: string;
  subjectColorKey: SubjectColorKey;
  subjectIconKey: string;
  topicId?: Id;
  topicTitle?: string;
  timetableSessionId?: Id;
  sessionTitle: string;
  sessionType: TimetableSessionType;
  plannedMinutes: number; // target duration for countdown/pomodoro or linked session
  targetFocusMs: number; // 0 for stopwatch, >0 for countdown/pomodoro
  targetBreakMs: number; // target duration for current break segment
  currentBreakKind?: PomodoroBreakKind;
  completedFocusCycles: number; // count of completed focus intervals in this session
  sessionsBeforeLongBreak: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  startedAt: IsoDateTime;
  startedAtMs: number;
  lastTransitionAtMs: number;
  lastHeartbeatAtMs: number;
  currentSegmentStartedAtMs: number | null; // non-null when running or break_running
  pausedAtMs: number | null; // non-null when paused or break_paused
  accumulatedFocusMs: number; // strictly focused study time from completed segments
  accumulatedPauseMs: number; // time spent paused
  accumulatedBreakMs: number; // time spent in break mode (never counted as focus)
  currentBreakElapsedMs: number; // accumulated break ms in the current break interval
  pauseCount: number;
  notes: string;
  hasClockAnomaly?: boolean;
  anomalyReason?: 'negative_delta' | 'excessive_continuous_run';
  updatedAt: IsoDateTime;
}

export interface ComputedTimerSnapshot {
  status: FocusTimerStateStatus;
  mode: FocusTimerMode;
  focusedMs: number;
  focusedSeconds: number;
  focusedMinutesRounded: number;
  remainingFocusMs: number;
  focusProgressPercentage: number;
  pausedMs: number;
  totalBreakMs: number;
  currentBreakElapsedMs: number;
  remainingBreakMs: number;
  breakProgressPercentage: number;
  totalWallClockMs: number;
  isTargetReached: boolean;
  isBreakTargetReached: boolean;
  hasClockAnomaly: boolean;
  anomalyReason?: 'negative_delta' | 'excessive_continuous_run';
}

export interface StartFocusTimerInput {
  mode: FocusTimerMode;
  subjectId: Id;
  subjectName: string;
  subjectColorKey: SubjectColorKey;
  subjectIconKey: string;
  topicId?: Id;
  topicTitle?: string;
  timetableSessionId?: Id;
  sessionTitle?: string;
  sessionType?: TimetableSessionType;
  plannedMinutes?: number;
  notes?: string;
  preferences: FocusTimerPreferences;
  ownerTabId: string;
  nowMs?: number;
}

export interface SaveFocusSessionInput {
  id?: Id;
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
  activeMs: number;
  pausedMs?: number;
  breakMs?: number;
  pauseCount?: number;
  completedPomodoroCycles?: number;
  notes?: string;
  startedAt: IsoDateTime;
  endedAt: IsoDateTime;
  localDate?: string;
  markTimetableSessionCompleted?: boolean;
}

export interface UpdateRecordedSessionInput {
  id: Id;
  subjectId?: Id;
  subjectName?: string;
  topicId?: Id;
  topicTitle?: string;
  sessionTitle?: string;
  activeMs?: number;
  notes?: string;
  localDate?: string;
}

export interface FocusSessionHistoryFilter {
  subjectId?: Id | 'all';
  dateFrom?: string; // YYYY-MM-DD
  dateTo?: string; // YYYY-MM-DD
  recordingMethod?: StudyRecordingMethod | 'all';
  searchQuery?: string;
}

export interface FocusSessionHistorySummary {
  todayDate: string;
  todayTimerMinutes: number;
  todayManualMinutes: number;
  todayTotalMinutes: number;
  todaySessionsCount: number;
  weeklyTimerMinutes: number;
  weeklyManualMinutes: number;
  weeklyTotalMinutes: number;
  weeklySessionsCount: number;
  filteredTotalMinutes: number;
  filteredTimerMinutes: number;
  filteredManualMinutes: number;
  filteredSessionsCount: number;
}

export interface TimetableSessionActualSummary {
  timetableSessionId: Id;
  plannedMinutes: number;
  recordedFocusMinutes: number;
  recordedFocusMs: number;
  remainingMinutes: number;
  differenceMinutes: number; // actual - planned
  sessionsCount: number;
  sessions: RecordedStudySession[];
}
