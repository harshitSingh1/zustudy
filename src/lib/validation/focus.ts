import { z } from 'zod';
import { subjectColorSchema } from '@/lib/validation/onboarding';
import { timetableSessionTypeSchema } from '@/lib/validation/timetable';
import { focusTimerModeSchema } from '@/lib/validation/dashboard';

export const focusTimerStateStatusSchema = z.enum([
  'idle',
  'running',
  'paused',
  'break_running',
  'break_paused',
  'completed',
  'interrupted',
]);

export const pomodoroBreakKindSchema = z.enum(['short', 'long']);

export const focusPomodoroSettingsSchema = z.object({
  focusDurationMinutes: z.number().int().min(1).max(240),
  shortBreakMinutes: z.number().int().min(1).max(60),
  longBreakMinutes: z.number().int().min(1).max(120),
  sessionsBeforeLongBreak: z.number().int().min(1).max(12),
  autoStartBreaks: z.boolean(),
  autoStartFocus: z.boolean(),
});

export const focusTimerPreferencesSchema = z.object({
  userId: z.string().min(1),
  defaultMode: focusTimerModeSchema,
  defaultCountdownMinutes: z.number().int().min(1).max(360),
  pomodoro: focusPomodoroSettingsSchema,
  soundEnabled: z.boolean(),
  browserNotificationsEnabled: z.boolean(),
  distractionFreeDefault: z.boolean(),
  updatedAt: z.string().min(1),
});

export const activeFocusTimerRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  ownerTabId: z.string().min(1),
  status: focusTimerStateStatusSchema,
  mode: focusTimerModeSchema,
  subjectId: z.string().min(1),
  subjectName: z.string().min(1),
  subjectColorKey: subjectColorSchema,
  subjectIconKey: z.string().min(1),
  topicId: z.string().min(1).optional(),
  topicTitle: z.string().optional(),
  timetableSessionId: z.string().min(1).optional(),
  sessionTitle: z.string().min(1),
  sessionType: timetableSessionTypeSchema,
  plannedMinutes: z.number().int().min(0),
  targetFocusMs: z.number().int().min(0),
  targetBreakMs: z.number().int().min(0),
  currentBreakKind: pomodoroBreakKindSchema.optional(),
  completedFocusCycles: z.number().int().min(0),
  sessionsBeforeLongBreak: z.number().int().min(1),
  shortBreakMinutes: z.number().int().min(1),
  longBreakMinutes: z.number().int().min(1),
  autoStartBreaks: z.boolean(),
  autoStartFocus: z.boolean(),
  startedAt: z.string().min(1),
  startedAtMs: z.number().int().min(0),
  lastTransitionAtMs: z.number().int().min(0),
  lastHeartbeatAtMs: z.number().int().min(0),
  currentSegmentStartedAtMs: z.number().int().min(0).nullable(),
  pausedAtMs: z.number().int().min(0).nullable(),
  accumulatedFocusMs: z.number().int().min(0),
  accumulatedPauseMs: z.number().int().min(0),
  accumulatedBreakMs: z.number().int().min(0),
  currentBreakElapsedMs: z.number().int().min(0),
  pauseCount: z.number().int().min(0),
  notes: z.string(),
  hasClockAnomaly: z.boolean().optional(),
  anomalyReason: z.enum(['negative_delta', 'excessive_continuous_run']).optional(),
  updatedAt: z.string().min(1),
});

export const nullableActiveFocusTimerRecordSchema =
  activeFocusTimerRecordSchema.nullable();
