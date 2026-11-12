import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  differenceInCalendarWeeks,
  format,
  getDaysInMonth,
} from 'date-fns';
import type {
  ExpandedTimetableOccurrence,
  RecurrenceModificationScope,
  RecurrenceRule,
  TimetableOccurrenceOverride,
  TimetableSessionBlock,
} from '@/types/domain';

const MAX_SERIES_ITERATIONS = 1095; // 3 years safety cap

/**
 * Parses a local YYYY-MM-DD key into a Date anchored at 12:00 local noon
 * so DST shifts never push the date across midnight boundaries.
 */
export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((part) => Number(part));
  if (!y || !m || !d) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
  }
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function formatLocalDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  return formatLocalDateKey(addDays(parseLocalDateKey(dateKey), deltaDays));
}

/**
 * Returns ISO weekday number: 1 = Monday .. 7 = Sunday
 */
export function getIsoDayOfWeek(dateKey: string): number {
  const jsDay = parseLocalDateKey(dateKey).getDay();
  return jsDay === 0 ? 7 : jsDay;
}

/**
 * Converts HH:mm (24h) string to minutes since midnight (0..1440).
 */
export function timeToMinutes(time: string): number {
  const [hoursStr, minutesStr] = time.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return 0;
  }
  return Math.max(0, Math.min(1440, hours * 60 + minutes));
}

/**
 * Converts minutes since midnight (0..1439) to HH:mm (24h).
 */
export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/**
 * Calculates positive duration in minutes between startTime and endTime.
 * Returns <= 0 if endTime is not after startTime.
 */
export function calculateDurationMinutes(startTime: string, endTime: string): number {
  return timeToMinutes(endTime) - timeToMinutes(startTime);
}

/**
 * Snaps a minute value to the nearest increment (default 15 minutes).
 */
export function snapMinutesToIncrement(minutes: number, step = 15): number {
  return Math.round(minutes / step) * step;
}

export function isRecurringBlock(block: TimetableSessionBlock): boolean {
  return Boolean(block.recurrence && block.recurrence.frequency !== 'none');
}

export function buildOccurrenceId(masterBlockId: string, originalDate: string): string {
  return `${masterBlockId}__occ__${originalDate}`;
}

export function parseOccurrenceId(id: string): {
  masterBlockId: string;
  originalDate?: string;
} {
  const sepIndex = id.indexOf('__occ__');
  if (sepIndex === -1) {
    return { masterBlockId: id };
  }
  return {
    masterBlockId: id.slice(0, sepIndex),
    originalDate: id.slice(sepIndex + '__occ__'.length),
  };
}

function createSeriesSplitId(prefix = 'tblock'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Generates raw occurrence dates for a recurring block up to `horizonEndKey`,
 * accurately tracking `occurrenceIndex` and `maxOccurrences` from `block.date`.
 *
 * Monthly recurrence rule:
 * - Uses the anchor day-of-month from `block.date` (e.g. 31st or Feb 29).
 * - In months with fewer days (e.g. Feb 28/29 or 30-day months), clamps to the
 *   last valid day of that month (`Math.min(anchorDay, getDaysInMonth(targetMonth))`).
 */
export function generateRawSeriesOccurrences(
  block: TimetableSessionBlock,
  horizonEndKey: string,
): Array<{ originalDate: string; occurrenceIndex: number }> {
  const rule = block.recurrence;
  if (!rule || rule.frequency === 'none') {
    return [{ originalDate: block.date, occurrenceIndex: 0 }];
  }

  const interval = Math.max(1, rule.interval || 1);
  const untilKey =
    rule.untilDate && rule.untilDate.trim().length > 0 ? rule.untilDate.trim() : undefined;
  const maxOccurrences =
    rule.maxOccurrences && rule.maxOccurrences > 0 ? rule.maxOccurrences : undefined;

  const effectiveEndKey =
    untilKey && untilKey < horizonEndKey ? untilKey : horizonEndKey;

  if (effectiveEndKey < block.date) {
    return [];
  }

  const results: Array<{ originalDate: string; occurrenceIndex: number }> = [];
  const startDate = parseLocalDateKey(block.date);
  const anchorIsoDay = getIsoDayOfWeek(block.date);
  const anchorDayOfMonth = startDate.getDate();

  if (rule.frequency === 'monthly') {
    let monthStep = 0;
    while (monthStep < MAX_SERIES_ITERATIONS) {
      const targetMonthBase = addMonths(
        new Date(startDate.getFullYear(), startDate.getMonth(), 1, 12, 0, 0, 0),
        monthStep * interval,
      );
      const maxDayInMonth = getDaysInMonth(targetMonthBase);
      const targetDay = Math.min(anchorDayOfMonth, maxDayInMonth);
      const candidateDate = new Date(
        targetMonthBase.getFullYear(),
        targetMonthBase.getMonth(),
        targetDay,
        12,
        0,
        0,
        0,
      );
      const candidateKey = formatLocalDateKey(candidateDate);

      if (candidateKey < block.date) {
        monthStep += 1;
        continue;
      }
      if (candidateKey > effectiveEndKey) {
        break;
      }

      results.push({
        originalDate: candidateKey,
        occurrenceIndex: results.length,
      });

      if (maxOccurrences && results.length >= maxOccurrences) {
        break;
      }

      monthStep += 1;
    }
    return results;
  }

  // Day-by-day iteration from startDate for daily, weekdays, weekly, custom_weekdays
  const selectedDaysSet = new Set<number>(
    rule.frequency === 'weekdays'
      ? [1, 2, 3, 4, 5]
      : rule.daysOfWeek && rule.daysOfWeek.length > 0
        ? rule.daysOfWeek
        : [anchorIsoDay],
  );

  let dayOffset = 0;
  while (dayOffset < MAX_SERIES_ITERATIONS) {
    const candidateDate = addDays(startDate, dayOffset);
    const candidateKey = formatLocalDateKey(candidateDate);

    if (candidateKey > effectiveEndKey) {
      break;
    }

    const isoDay = getIsoDayOfWeek(candidateKey);
    let matches = false;

    switch (rule.frequency) {
      case 'daily': {
        const diffDays = differenceInCalendarDays(candidateDate, startDate);
        matches = diffDays >= 0 && diffDays % interval === 0;
        break;
      }
      case 'weekdays': {
        const diffWeeks = differenceInCalendarWeeks(candidateDate, startDate, {
          weekStartsOn: 1,
        });
        matches =
          diffWeeks >= 0 && diffWeeks % interval === 0 && isoDay >= 1 && isoDay <= 5;
        break;
      }
      case 'weekly': {
        const diffWeeks = differenceInCalendarWeeks(candidateDate, startDate, {
          weekStartsOn: 1,
        });
        const allowedDays =
          rule.daysOfWeek && rule.daysOfWeek.length > 0
            ? selectedDaysSet
            : new Set([anchorIsoDay]);
        matches = diffWeeks >= 0 && diffWeeks % interval === 0 && allowedDays.has(isoDay);
        break;
      }
      case 'custom_weekdays': {
        const diffWeeks = differenceInCalendarWeeks(candidateDate, startDate, {
          weekStartsOn: 1,
        });
        matches =
          diffWeeks >= 0 && diffWeeks % interval === 0 && selectedDaysSet.has(isoDay);
        break;
      }
      default:
        matches = dayOffset === 0;
        break;
    }

    if (matches) {
      results.push({
        originalDate: candidateKey,
        occurrenceIndex: results.length,
      });

      if (maxOccurrences && results.length >= maxOccurrences) {
        break;
      }
    }

    dayOffset += 1;
  }

  return results;
}

/**
 * Expands a list of master `TimetableSessionBlock` records into concrete
 * `ExpandedTimetableOccurrence` items within `[startDateKey, endDateKey]`.
 *
 * Deterministic & idempotent:
 * - Never mutates stored master blocks or creates duplicate occurrences on reload.
 * - Applies `excludedDates` and per-date `overrides` cleanly.
 */
export function expandBlocksForDateRange(
  blocks: TimetableSessionBlock[],
  startDateKey: string,
  endDateKey: string,
): ExpandedTimetableOccurrence[] {
  const expanded: ExpandedTimetableOccurrence[] = [];

  for (const block of blocks) {
    const recurring = isRecurringBlock(block);
    const excludedSet = new Set(block.excludedDates ?? []);
    const overridesMap = block.overrides ?? {};

    if (!recurring) {
      if (excludedSet.has(block.date)) {
        continue;
      }
      const override = overridesMap[block.date];
      const effectiveDate = override?.targetDate ?? block.date;
      if (effectiveDate < startDateKey || effectiveDate > endDateKey) {
        continue;
      }

      expanded.push(materializeOccurrence(block, block.date, 0, false, override));
      continue;
    }

    // Determine horizon so overrides moved into [startDateKey, endDateKey] from a later date are also captured
    let horizonEndKey = endDateKey;
    for (const ovKey of Object.keys(overridesMap)) {
      if (ovKey > horizonEndKey) {
        horizonEndKey = ovKey;
      }
    }

    const rawOccurrences = generateRawSeriesOccurrences(block, horizonEndKey);

    for (const { originalDate, occurrenceIndex } of rawOccurrences) {
      if (excludedSet.has(originalDate)) {
        continue;
      }

      const override = overridesMap[originalDate];
      const effectiveDate = override?.targetDate ?? originalDate;

      if (effectiveDate < startDateKey || effectiveDate > endDateKey) {
        continue;
      }

      expanded.push(
        materializeOccurrence(block, originalDate, occurrenceIndex, true, override),
      );
    }
  }

  return expanded.sort((a, b) => {
    const dateDiff = a.date.localeCompare(b.date);
    if (dateDiff !== 0) return dateDiff;
    const startDiff = a.startTime.localeCompare(b.startTime);
    if (startDiff !== 0) return startDiff;
    return a.id.localeCompare(b.id);
  });
}

function materializeOccurrence(
  block: TimetableSessionBlock,
  originalDate: string,
  occurrenceIndex: number,
  isRecurring: boolean,
  override?: TimetableOccurrenceOverride,
): ExpandedTimetableOccurrence {
  const effectiveDate = override?.targetDate ?? originalDate;
  const startTime = override?.startTime ?? block.startTime;
  const endTime = override?.endTime ?? block.endTime;
  const computedDuration = calculateDurationMinutes(startTime, endTime);
  const plannedMinutes =
    override?.plannedMinutes ??
    (computedDuration > 0 ? computedDuration : block.plannedMinutes);

  const occurrenceId = isRecurring
    ? buildOccurrenceId(block.id, originalDate)
    : block.id;

  return {
    ...block,
    id: occurrenceId,
    masterBlockId: block.id,
    seriesId: isRecurring ? block.seriesId ?? block.id : undefined,
    date: effectiveDate,
    occurrenceDate: effectiveDate,
    originalOccurrenceDate: originalDate,
    isRecurring,
    isRecurringOccurrence: isRecurring,
    occurrenceIndex,
    title: override?.title ?? block.title ?? block.subjectName,
    subjectId: override?.subjectId ?? block.subjectId,
    subjectName: override?.subjectName ?? block.subjectName,
    iconKey: override?.iconKey ?? block.iconKey,
    colorKey: override?.colorKey ?? block.colorKey,
    topicId: override?.topicId !== undefined ? override.topicId : block.topicId,
    topicTitle:
      override?.topicTitle !== undefined ? override.topicTitle : block.topicTitle,
    description:
      override?.description !== undefined ? override.description : block.description,
    notes: override?.notes !== undefined ? override.notes : block.notes,
    startTime,
    endTime,
    plannedMinutes,
    breakMinutes:
      override?.breakMinutes !== undefined ? override.breakMinutes : block.breakMinutes,
    priority: override?.priority ?? block.priority ?? 'medium',
    sessionType: override?.sessionType ?? block.sessionType ?? 'study',
    tags: override?.tags ?? block.tags ?? [],
    status:
      override?.status ??
      (isRecurring && originalDate !== block.date ? 'planned' : block.status),
    generationSource: override?.generationSource ?? block.generationSource ?? 'manual',
    generationBatchId: override?.generationBatchId ?? block.generationBatchId,
    explanation: override?.explanation ?? block.explanation,
    reasonKeys: override?.reasonKeys ?? block.reasonKeys,
    isLocked: override?.isLocked !== undefined ? override.isLocked : block.isLocked,
    recoveredFromSessionId:
      override?.recoveredFromSessionId ?? block.recoveredFromSessionId,
    recoveredFromDate: override?.recoveredFromDate ?? block.recoveredFromDate,
    recoveryResolvedBySessionId:
      override?.recoveryResolvedBySessionId ??
      (isRecurring && originalDate !== block.date
        ? undefined
        : block.recoveryResolvedBySessionId),
    recoveryDismissed:
      override?.recoveryDismissed !== undefined
        ? override.recoveryDismissed
        : isRecurring && originalDate !== block.date
          ? false
          : block.recoveryDismissed,
    updatedAt: override?.updatedAt ?? block.updatedAt,
  };
}

/**
 * Applies an update to a single occurrence, this and future occurrences, or the entire series.
 */
export function applyScopedSessionUpdate(
  blocks: TimetableSessionBlock[],
  target: ExpandedTimetableOccurrence,
  changes: Partial<TimetableSessionBlock> & { recurrence?: RecurrenceRule },
  scope: RecurrenceModificationScope,
): TimetableSessionBlock[] {
  const now = new Date().toISOString();
  const masterIndex = blocks.findIndex((b) => b.id === target.masterBlockId);
  if (masterIndex === -1) {
    return blocks;
  }

  const master = blocks[masterIndex];
  const recurring = isRecurringBlock(master);

  // Non-recurring or entire series update
  if (!recurring || scope === 'all') {
    const nextStartTime = changes.startTime ?? master.startTime;
    const nextEndTime = changes.endTime ?? master.endTime;
    const nextDuration =
      changes.plannedMinutes ??
      Math.max(5, calculateDurationMinutes(nextStartTime, nextEndTime));

    const updatedMaster: TimetableSessionBlock = {
      ...master,
      ...changes,
      date:
        !recurring && changes.date
          ? changes.date
          : scope === 'all' && changes.date && changes.date === target.originalOccurrenceDate
            ? master.date
            : changes.date && !recurring
              ? changes.date
              : master.date,
      startTime: nextStartTime,
      endTime: nextEndTime,
      plannedMinutes: nextDuration,
      updatedAt: now,
    };

    const next = [...blocks];
    next[masterIndex] = updatedMaster;
    return next;
  }

  // Single occurrence override
  if (scope === 'single') {
    const existingOverride = master.overrides?.[target.originalOccurrenceDate];
    const nextStartTime =
      changes.startTime ?? existingOverride?.startTime ?? target.startTime;
    const nextEndTime = changes.endTime ?? existingOverride?.endTime ?? target.endTime;
    const nextDuration =
      changes.plannedMinutes ??
      Math.max(5, calculateDurationMinutes(nextStartTime, nextEndTime));

    const nextOverride: TimetableOccurrenceOverride = {
      ...existingOverride,
      originalDate: target.originalOccurrenceDate,
      targetDate:
        changes.date && changes.date !== target.originalOccurrenceDate
          ? changes.date
          : existingOverride?.targetDate,
      title: changes.title !== undefined ? changes.title : existingOverride?.title,
      subjectId:
        changes.subjectId !== undefined ? changes.subjectId : existingOverride?.subjectId,
      subjectName:
        changes.subjectName !== undefined
          ? changes.subjectName
          : existingOverride?.subjectName,
      iconKey: changes.iconKey !== undefined ? changes.iconKey : existingOverride?.iconKey,
      colorKey:
        changes.colorKey !== undefined ? changes.colorKey : existingOverride?.colorKey,
      topicId: changes.topicId !== undefined ? changes.topicId : existingOverride?.topicId,
      topicTitle:
        changes.topicTitle !== undefined
          ? changes.topicTitle
          : existingOverride?.topicTitle,
      description:
        changes.description !== undefined
          ? changes.description
          : existingOverride?.description,
      notes: changes.notes !== undefined ? changes.notes : existingOverride?.notes,
      startTime: nextStartTime,
      endTime: nextEndTime,
      plannedMinutes: nextDuration,
      breakMinutes:
        changes.breakMinutes !== undefined
          ? changes.breakMinutes
          : existingOverride?.breakMinutes,
      priority:
        changes.priority !== undefined ? changes.priority : existingOverride?.priority,
      sessionType:
        changes.sessionType !== undefined
          ? changes.sessionType
          : existingOverride?.sessionType,
      tags: changes.tags !== undefined ? changes.tags : existingOverride?.tags,
      status: changes.status !== undefined ? changes.status : existingOverride?.status,
      generationSource:
        changes.generationSource !== undefined
          ? changes.generationSource
          : existingOverride?.generationSource,
      generationBatchId:
        changes.generationBatchId !== undefined
          ? changes.generationBatchId
          : existingOverride?.generationBatchId,
      explanation:
        changes.explanation !== undefined
          ? changes.explanation
          : existingOverride?.explanation,
      reasonKeys:
        changes.reasonKeys !== undefined
          ? changes.reasonKeys
          : existingOverride?.reasonKeys,
      isLocked:
        changes.isLocked !== undefined ? changes.isLocked : existingOverride?.isLocked,
      recoveredFromSessionId:
        changes.recoveredFromSessionId !== undefined
          ? changes.recoveredFromSessionId
          : existingOverride?.recoveredFromSessionId,
      recoveredFromDate:
        changes.recoveredFromDate !== undefined
          ? changes.recoveredFromDate
          : existingOverride?.recoveredFromDate,
      recoveryResolvedBySessionId:
        changes.recoveryResolvedBySessionId !== undefined
          ? changes.recoveryResolvedBySessionId
          : existingOverride?.recoveryResolvedBySessionId,
      recoveryDismissed:
        changes.recoveryDismissed !== undefined
          ? changes.recoveryDismissed
          : existingOverride?.recoveryDismissed,
      updatedAt: now,
    };

    // If targetDate was moved back to originalDate, clear targetDate
    if (changes.date === target.originalOccurrenceDate) {
      delete nextOverride.targetDate;
    }

    const updatedMaster: TimetableSessionBlock = {
      ...master,
      overrides: {
        ...(master.overrides ?? {}),
        [target.originalOccurrenceDate]: nextOverride,
      },
      updatedAt: now,
    };

    const next = [...blocks];
    next[masterIndex] = updatedMaster;
    return next;
  }

  // Scope === 'future' ("this and future occurrences")
  if (target.originalOccurrenceDate <= master.date) {
    // Splitting at the very first occurrence is equivalent to updating the whole series from the new date
    const nextStartTime = changes.startTime ?? master.startTime;
    const nextEndTime = changes.endTime ?? master.endTime;
    const nextDuration =
      changes.plannedMinutes ??
      Math.max(5, calculateDurationMinutes(nextStartTime, nextEndTime));

    const updatedMaster: TimetableSessionBlock = {
      ...master,
      ...changes,
      date: changes.date ?? master.date,
      startTime: nextStartTime,
      endTime: nextEndTime,
      plannedMinutes: nextDuration,
      updatedAt: now,
    };
    const next = [...blocks];
    next[masterIndex] = updatedMaster;
    return next;
  }

  const splitCutoffKey = addDaysToDateKey(target.originalOccurrenceDate, -1);

  // Clean up overrides and excludedDates on the old master that were on/after originalOccurrenceDate
  const oldOverrides: Record<string, TimetableOccurrenceOverride> = {};
  for (const [k, v] of Object.entries(master.overrides ?? {})) {
    if (k <= splitCutoffKey) {
      oldOverrides[k] = v;
    }
  }
  const oldExcluded = (master.excludedDates ?? []).filter((d) => d <= splitCutoffKey);

  const truncatedMaster: TimetableSessionBlock = {
    ...master,
    recurrence: master.recurrence
      ? {
          ...master.recurrence,
          endType: 'until_date',
          untilDate: splitCutoffKey,
        }
      : undefined,
    overrides: oldOverrides,
    excludedDates: oldExcluded,
    updatedAt: now,
  };

  const newSeriesStartDate = changes.date ?? target.occurrenceDate;
  const nextStartTime = changes.startTime ?? target.startTime;
  const nextEndTime = changes.endTime ?? target.endTime;
  const nextDuration =
    changes.plannedMinutes ??
    Math.max(5, calculateDurationMinutes(nextStartTime, nextEndTime));

  const newSeriesId = createSeriesSplitId('tblock');
  const futureRule: RecurrenceRule | undefined =
    changes.recurrence !== undefined
      ? changes.recurrence
      : master.recurrence
        ? {
            ...master.recurrence,
            maxOccurrences: master.recurrence.maxOccurrences
              ? Math.max(1, master.recurrence.maxOccurrences - target.occurrenceIndex)
              : undefined,
          }
        : undefined;

  const newFutureMaster: TimetableSessionBlock = {
    ...master,
    ...changes,
    id: newSeriesId,
    seriesId: newSeriesId,
    date: newSeriesStartDate,
    startTime: nextStartTime,
    endTime: nextEndTime,
    plannedMinutes: nextDuration,
    status: changes.status ?? 'planned',
    recurrence: futureRule,
    excludedDates: [],
    overrides: {},
    createdAt: now,
    updatedAt: now,
  };

  const next = [...blocks];
  next[masterIndex] = truncatedMaster;
  next.push(newFutureMaster);
  return next;
}

/**
 * Deletes a single occurrence, this and future occurrences, or the entire series.
 */
export function applyScopedSessionDelete(
  blocks: TimetableSessionBlock[],
  target: ExpandedTimetableOccurrence,
  scope: RecurrenceModificationScope,
): TimetableSessionBlock[] {
  const now = new Date().toISOString();
  const masterIndex = blocks.findIndex((b) => b.id === target.masterBlockId);
  if (masterIndex === -1) {
    return blocks;
  }

  const master = blocks[masterIndex];
  const recurring = isRecurringBlock(master);

  if (!recurring || scope === 'all') {
    return blocks.filter((b) => b.id !== target.masterBlockId);
  }

  if (scope === 'single') {
    const nextExcluded = Array.from(
      new Set([...(master.excludedDates ?? []), target.originalOccurrenceDate]),
    );
    const updatedMaster: TimetableSessionBlock = {
      ...master,
      excludedDates: nextExcluded,
      updatedAt: now,
    };
    const next = [...blocks];
    next[masterIndex] = updatedMaster;
    return next;
  }

  // scope === 'future'
  if (target.originalOccurrenceDate <= master.date) {
    return blocks.filter((b) => b.id !== target.masterBlockId);
  }

  const splitCutoffKey = addDaysToDateKey(target.originalOccurrenceDate, -1);
  const updatedMaster: TimetableSessionBlock = {
    ...master,
    recurrence: master.recurrence
      ? {
          ...master.recurrence,
          endType: 'until_date',
          untilDate: splitCutoffKey,
        }
      : undefined,
    updatedAt: now,
  };

  const next = [...blocks];
  next[masterIndex] = updatedMaster;
  return next;
}

export const parseDateKeyToLocal = parseLocalDateKey;
export const expandBlocksForRange = expandBlocksForDateRange;

export function getTodayDateKey(): string {
  return formatLocalDateKey(new Date());
}

export function getWeekDaysMondayFirst(dateKey: string): string[] {
  const anchor = parseLocalDateKey(dateKey);
  const jsDay = anchor.getDay();
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = addDays(anchor, offsetToMonday);
  return Array.from({ length: 7 }, (_, i) => formatLocalDateKey(addDays(monday, i)));
}

export function getMonthGridRange(dateKey: string): { start: string; end: string } {
  const anchor = parseLocalDateKey(dateKey);
  const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12, 0, 0, 0);
  const firstWeekDays = getWeekDaysMondayFirst(formatLocalDateKey(firstOfMonth));
  const start = firstWeekDays[0];
  const end = addDaysToDateKey(start, 41);
  return { start, end };
}

export function formatDateHeading(dateKey: string, locale = 'en-IN'): string {
  const d = parseLocalDateKey(dateKey);
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

export function formatMonthHeading(dateKey: string, locale = 'en-IN'): string {
  const d = parseLocalDateKey(dateKey);
  return new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  }).format(d);
}

