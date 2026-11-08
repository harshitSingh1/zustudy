import { differenceInCalendarDays } from 'date-fns';
import {
  addDaysToDateKey,
  formatLocalDateKey,
  parseLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import {
  DEFAULT_REVISION_INTERVAL_DAYS,
  type MistakeNotebookEntry,
  type RevisionReviewHistoryEvent,
  type RevisionReviewOutcome,
  type RevisionScheduleEntry,
  type RevisionScheduleStatus,
} from '@/types/revision';

export function getLocalDateKeyFromIso(isoOrDate?: string | Date): string {
  if (!isoOrDate) {
    return formatLocalDateKey(new Date());
  }
  if (typeof isoOrDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) {
    return isoOrDate;
  }
  const parsed = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(parsed.getTime())) {
    return formatLocalDateKey(new Date());
  }
  return formatLocalDateKey(parsed);
}

export function normalizeIntervalSequence(sequence?: number[]): number[] {
  if (!Array.isArray(sequence) || sequence.length === 0) {
    return [...DEFAULT_REVISION_INTERVAL_DAYS];
  }
  const cleaned = sequence
    .map((val) => Math.max(1, Math.min(365, Math.round(Number(val)))))
    .filter((val) => Number.isFinite(val));
  return cleaned.length > 0 ? cleaned : [...DEFAULT_REVISION_INTERVAL_DAYS];
}

export function daysDifferenceBetweenDateKeys(
  fromDateKey: string,
  toDateKey: string,
): number {
  return differenceInCalendarDays(
    parseLocalDateKey(toDateKey),
    parseLocalDateKey(fromDateKey),
  );
}

export function resolveEffectiveScheduleStatus(
  schedule: RevisionScheduleEntry,
  entry: MistakeNotebookEntry,
  todayDateKey: string,
): RevisionScheduleStatus {
  if (entry.archivedAt || schedule.status === 'archived') {
    return 'archived';
  }
  if (schedule.status === 'mastered') {
    return 'mastered';
  }
  if (schedule.dueDate <= todayDateKey) {
    return 'due';
  }
  if (
    schedule.status === 'snoozed' &&
    schedule.snoozedUntilDate &&
    schedule.snoozedUntilDate > todayDateKey
  ) {
    return 'snoozed';
  }
  return 'upcoming';
}

export interface CreateInitialRevisionScheduleParams {
  scheduleId: string;
  notebookEntryId: string;
  sourceQuestionId: string;
  initialMistakeAtIso: string;
  intervalSequenceDays?: number[];
  todayDateKey?: string;
}

export function computeInitialRevisionSchedule(
  params: CreateInitialRevisionScheduleParams,
): RevisionScheduleEntry {
  const sequence = normalizeIntervalSequence(params.intervalSequenceDays);
  const initialIntervalDays = sequence[0] ?? 1;
  const mistakeDateKey = getLocalDateKeyFromIso(params.initialMistakeAtIso);
  const dueDate = addDaysToDateKey(mistakeDateKey, initialIntervalDays);
  const effectiveToday =
    params.todayDateKey ?? getLocalDateKeyFromIso(params.initialMistakeAtIso);

  return {
    id: params.scheduleId,
    notebookEntryId: params.notebookEntryId,
    sourceQuestionId: params.sourceQuestionId,
    currentIntervalIndex: 0,
    intervalDays: initialIntervalDays,
    dueDate,
    snoozedUntilDate: null,
    lastReviewedAt: null,
    reviewCount: 0,
    consecutiveSuccessfulReviews: 0,
    lastReviewOutcome: null,
    status: dueDate <= effectiveToday ? 'due' : 'upcoming',
    reviewHistory: [],
    createdAt: params.initialMistakeAtIso,
    updatedAt: params.initialMistakeAtIso,
  };
}

export interface EvaluateSpacedRepetitionReviewParams {
  schedule: RevisionScheduleEntry;
  outcome: RevisionReviewOutcome;
  todayDateKey?: string;
  nowIso?: string;
  intervalSequenceDays?: number[];
  reflectionNote?: string;
  sessionEventId?: string;
}

export function evaluateSpacedRepetitionReview(
  params: EvaluateSpacedRepetitionReviewParams,
): {
  updatedSchedule: RevisionScheduleEntry;
  event: RevisionReviewHistoryEvent | null;
  wasDuplicateClick: boolean;
} {
  const { schedule, outcome } = params;
  const nowIso = params.nowIso ?? new Date().toISOString();
  const todayDateKey = params.todayDateKey ?? getLocalDateKeyFromIso(nowIso);
  const sequence = normalizeIntervalSequence(params.intervalSequenceDays);

  // Guard against rapid duplicate clicks within 1.5 seconds for the exact same outcome
  const latestEvent = schedule.reviewHistory[schedule.reviewHistory.length - 1];
  if (latestEvent) {
    const prevMs = new Date(latestEvent.reviewedAt).getTime();
    const currMs = new Date(nowIso).getTime();
    if (
      !Number.isNaN(prevMs) &&
      !Number.isNaN(currMs) &&
      Math.abs(currMs - prevMs) < 1500 &&
      latestEvent.outcome === outcome
    ) {
      return {
        updatedSchedule: schedule,
        event: null,
        wasDuplicateClick: true,
      };
    }
  }

  const prevIndex = Math.max(
    0,
    Math.min(sequence.length - 1, schedule.currentIntervalIndex),
  );
  const prevIntervalDays = schedule.intervalDays || sequence[prevIndex] || 1;
  const prevDueDate = schedule.dueDate;
  const prevStatus = schedule.status;

  let newIndex = prevIndex;
  let newIntervalDays = prevIntervalDays;
  let newDueDate = prevDueDate;
  let newStatus: RevisionScheduleStatus = 'upcoming';
  let nextConsecutive = schedule.consecutiveSuccessfulReviews;

  if (outcome === 'did_not_remember') {
    newIndex = 0;
    newIntervalDays = sequence[0] ?? 1;
    newDueDate = addDaysToDateKey(todayDateKey, newIntervalDays);
    newStatus = 'upcoming';
    nextConsecutive = 0;
  } else if (outcome === 'remembered_with_difficulty') {
    newIndex = Math.max(0, prevIndex - 1);
    newIntervalDays = sequence[newIndex] ?? sequence[0] ?? 1;
    newDueDate = addDaysToDateKey(todayDateKey, newIntervalDays);
    newStatus = 'upcoming';
    nextConsecutive = 0;
  } else {
    // remembered_easily
    nextConsecutive = schedule.consecutiveSuccessfulReviews + 1;
    if (prevIndex >= sequence.length - 1) {
      // Completed the final interval (e.g. 30 days)
      newIndex = sequence.length - 1;
      newIntervalDays = sequence[newIndex] ?? 30;
      newDueDate = addDaysToDateKey(todayDateKey, newIntervalDays);
      newStatus = 'mastered';
    } else {
      newIndex = prevIndex + 1;
      newIntervalDays = sequence[newIndex] ?? 3;
      newDueDate = addDaysToDateKey(todayDateKey, newIntervalDays);
      newStatus = 'upcoming';
    }
  }

  const eventId =
    params.sessionEventId ??
    `rev_evt_${schedule.sourceQuestionId}_${schedule.reviewCount + 1}_${Date.now().toString(36)}`;

  const event: RevisionReviewHistoryEvent = {
    id: eventId,
    scheduleId: schedule.id,
    notebookEntryId: schedule.notebookEntryId,
    sourceQuestionId: schedule.sourceQuestionId,
    reviewedAt: nowIso,
    localDateKey: todayDateKey,
    outcome,
    previousIntervalIndex: prevIndex,
    newIntervalIndex: newIndex,
    previousIntervalDays: prevIntervalDays,
    newIntervalDays,
    previousDueDate: prevDueDate,
    newDueDate,
    previousStatus: prevStatus,
    newStatus,
    reflectionNote: params.reflectionNote?.trim() || undefined,
  };

  const updatedSchedule: RevisionScheduleEntry = {
    ...schedule,
    currentIntervalIndex: newIndex,
    intervalDays: newIntervalDays,
    dueDate: newDueDate,
    snoozedUntilDate: null,
    lastReviewedAt: nowIso,
    reviewCount: schedule.reviewCount + 1,
    consecutiveSuccessfulReviews: nextConsecutive,
    lastReviewOutcome: outcome,
    status: newStatus,
    reviewHistory: [...schedule.reviewHistory, event],
    updatedAt: nowIso,
  };

  return {
    updatedSchedule,
    event,
    wasDuplicateClick: false,
  };
}

export function reopenMasteredSchedule(
  schedule: RevisionScheduleEntry,
  todayDateKey: string,
  intervalSequenceDays?: number[],
  nowIso = new Date().toISOString(),
): RevisionScheduleEntry {
  const sequence = normalizeIntervalSequence(intervalSequenceDays);
  const firstIntervalDays = sequence[0] ?? 1;
  return {
    ...schedule,
    currentIntervalIndex: 0,
    intervalDays: firstIntervalDays,
    dueDate: todayDateKey,
    snoozedUntilDate: null,
    consecutiveSuccessfulReviews: 0,
    status: 'due',
    updatedAt: nowIso,
  };
}

export function snoozeRevisionSchedule(
  schedule: RevisionScheduleEntry,
  daysToSnooze: number,
  todayDateKey: string,
  nowIso = new Date().toISOString(),
): RevisionScheduleEntry {
  const safeDays = Math.max(1, Math.min(30, Math.round(daysToSnooze)));
  const baseDateKey =
    schedule.dueDate > todayDateKey ? schedule.dueDate : todayDateKey;
  const nextDueDate = addDaysToDateKey(baseDateKey, safeDays);

  return {
    ...schedule,
    dueDate: nextDueDate,
    snoozedUntilDate: nextDueDate,
    status: 'snoozed',
    updatedAt: nowIso,
  };
}

export function markScheduleMasteredManually(
  schedule: RevisionScheduleEntry,
  _todayDateKey: string,
  intervalSequenceDays?: number[],
  nowIso = new Date().toISOString(),
): RevisionScheduleEntry {
  const sequence = normalizeIntervalSequence(intervalSequenceDays);
  const maxIndex = sequence.length - 1;
  const maxIntervalDays = sequence[maxIndex] ?? 30;
  return {
    ...schedule,
    currentIntervalIndex: maxIndex,
    intervalDays: maxIntervalDays,
    snoozedUntilDate: null,
    status: 'mastered',
    updatedAt: nowIso,
  };
}

export function resetScheduleOnRepeatedMistake(
  schedule: RevisionScheduleEntry,
  mistakeAtIso: string,
  intervalSequenceDays?: number[],
  todayDateKey?: string,
): RevisionScheduleEntry {
  const sequence = normalizeIntervalSequence(intervalSequenceDays);
  const firstIntervalDays = sequence[0] ?? 1;
  const mistakeDateKey = getLocalDateKeyFromIso(mistakeAtIso);
  const dueDate = addDaysToDateKey(mistakeDateKey, firstIntervalDays);
  const effectiveToday = todayDateKey ?? mistakeDateKey;

  return {
    ...schedule,
    currentIntervalIndex: 0,
    intervalDays: firstIntervalDays,
    dueDate,
    snoozedUntilDate: null,
    consecutiveSuccessfulReviews: 0,
    status: dueDate <= effectiveToday ? 'due' : 'upcoming',
    updatedAt: mistakeAtIso,
  };
}
