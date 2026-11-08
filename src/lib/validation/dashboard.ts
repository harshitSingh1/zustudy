import { z } from 'zod';
import {
  localDatePattern,
  timetableSessionBlockListSchema,
  timetableSessionBlockSchema,
  timetableSessionStatusSchema,
  timetableSessionTypeSchema,
} from '@/lib/validation/timetable';

export {
  timetableSessionBlockListSchema,
  timetableSessionBlockSchema,
  timetableSessionStatusSchema,
};

export const focusTimerModeSchema = z.enum(['stopwatch', 'countdown', 'pomodoro']);

export const recordedStudySessionSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  localDate: z.string().regex(localDatePattern),
  subjectId: z.string().min(1),
  subjectName: z.string().optional(),
  topicId: z.string().min(1).optional(),
  topicTitle: z.string().optional(),
  timetableBlockId: z.string().min(1).optional(),
  sessionTitle: z.string().optional(),
  sessionType: timetableSessionTypeSchema.optional(),
  timerMode: focusTimerModeSchema.optional(),
  plannedMinutes: z.number().int().min(0).optional(),
  recordingMethod: z.enum(['timer', 'manual']),
  status: z.enum(['completed', 'interrupted']),
  activeMs: z.number().int().min(0),
  focusedSeconds: z.number().int().min(0).optional(),
  totalElapsedMs: z.number().int().min(0).optional(),
  pausedMs: z.number().int().min(0).optional(),
  breakMs: z.number().int().min(0).optional(),
  pauseCount: z.number().int().min(0).optional(),
  completedPomodoroCycles: z.number().int().min(0).optional(),
  notes: z.string().optional(),
  startedAt: z.string().min(1),
  endedAt: z.string().min(1),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  source: z.enum(['demo', 'user']),
});

export const recordedStudySessionListSchema = z.array(recordedStudySessionSchema);

