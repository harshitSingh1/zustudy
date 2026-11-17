import {
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import {
  addDaysToDateKey,
  formatLocalDateKey,
  parseLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import {
  daysDifferenceBetweenDateKeys,
  getLocalDateKeyFromIso,
  resolveEffectiveScheduleStatus,
} from '@/services/revision/spacedRepetitionEngine';
import type {
  DueRevisionQueueSummary,
  EnrichedNotebookItem,
  MistakeNotebookEntry,
  MistakeNotebookFilterState,
  RevisionCalendarDayCell,
  RevisionReviewHistoryEvent,
  RevisionScheduleEntry,
  SavedQuestionEntry,
} from '@/types/revision';

const DIFFICULTY_WEIGHT: Record<string, number> = {
  hard: 3,
  medium: 2,
  easy: 1,
};

export function enrichNotebookItems(
  entries: MistakeNotebookEntry[],
  schedules: RevisionScheduleEntry[],
  saved: SavedQuestionEntry[],
  todayDateKey = formatLocalDateKey(new Date()),
): EnrichedNotebookItem[] {
  const scheduleByQuestionId = new Map<string, RevisionScheduleEntry>(
    schedules.map((s) => [s.sourceQuestionId, s]),
  );
  const savedByQuestionId = new Map<string, SavedQuestionEntry>(
    saved.map((s) => [s.sourceQuestionId, s]),
  );
  const tomorrowDateKey = addDaysToDateKey(todayDateKey, 1);

  return entries.map((entry) => {
    const fallbackSchedule: RevisionScheduleEntry = {
      id: entry.scheduleId || `rev_sched_${entry.sourceQuestionId}`,
      notebookEntryId: entry.id,
      sourceQuestionId: entry.sourceQuestionId,
      currentIntervalIndex: 0,
      intervalDays: 1,
      dueDate: todayDateKey,
      snoozedUntilDate: null,
      lastReviewedAt: null,
      reviewCount: 0,
      consecutiveSuccessfulReviews: 0,
      lastReviewOutcome: null,
      status: entry.archivedAt ? 'archived' : 'due',
      reviewHistory: [],
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    };

    const schedule =
      scheduleByQuestionId.get(entry.sourceQuestionId) ?? fallbackSchedule;
    const effectiveStatus = resolveEffectiveScheduleStatus(
      schedule,
      entry,
      todayDateKey,
    );
    const daysFromToday = daysDifferenceBetweenDateKeys(
      todayDateKey,
      schedule.dueDate,
    );
    const isOverdue = effectiveStatus === 'due' && schedule.dueDate < todayDateKey;
    const isDueToday =
      effectiveStatus === 'due' && schedule.dueDate === todayDateKey;
    const isDueTomorrow =
      effectiveStatus !== 'archived' &&
      effectiveStatus !== 'mastered' &&
      schedule.dueDate === tomorrowDateKey;
    const savedEntry = savedByQuestionId.get(entry.sourceQuestionId) ?? null;

    return {
      entry: {
        ...entry,
        isBookmarked: Boolean(savedEntry && !savedEntry.archivedAt),
      },
      schedule,
      effectiveStatus,
      isOverdue,
      isDueToday,
      isDueTomorrow,
      daysFromToday,
      savedEntry: savedEntry && !savedEntry.archivedAt ? savedEntry : null,
    };
  });
}

export function compareActionableRevisionPriority(
  a: EnrichedNotebookItem,
  b: EnrichedNotebookItem,
): number {
  // 1. Overdue entries before due-today entries
  if (a.isOverdue !== b.isOverdue) {
    return a.isOverdue ? -1 : 1;
  }
  // 2. Older due dates first (more days overdue)
  if (a.schedule.dueDate !== b.schedule.dueDate) {
    return a.schedule.dueDate.localeCompare(b.schedule.dueDate);
  }
  // 3. Repeated mistakes (higher mistakeCount first)
  if (b.entry.mistakeCount !== a.entry.mistakeCount) {
    return b.entry.mistakeCount - a.entry.mistakeCount;
  }
  // 4. Exam-linked questions before non-exam questions
  const aHasExams = a.entry.examIds.length > 0 ? 1 : 0;
  const bHasExams = b.entry.examIds.length > 0 ? 1 : 0;
  if (bHasExams !== aHasExams) {
    return bHasExams - aHasExams;
  }
  // 5. Higher difficulty first
  const aDiff = DIFFICULTY_WEIGHT[a.entry.difficulty] ?? 1;
  const bDiff = DIFFICULTY_WEIGHT[b.entry.difficulty] ?? 1;
  if (bDiff !== aDiff) {
    return bDiff - aDiff;
  }
  // 6. Deterministic tie-breaker
  return a.entry.sourceQuestionId.localeCompare(b.entry.sourceQuestionId);
}

export function buildDueRevisionQueue(
  entries: MistakeNotebookEntry[],
  schedules: RevisionScheduleEntry[],
  saved: SavedQuestionEntry[] = [],
  todayDateKey = formatLocalDateKey(new Date()),
): DueRevisionQueueSummary {
  const enriched = enrichNotebookItems(entries, schedules, saved, todayDateKey);
  const activeItems = enriched.filter(
    (item) => item.effectiveStatus !== 'archived',
  );

  const overdue: EnrichedNotebookItem[] = [];
  const dueToday: EnrichedNotebookItem[] = [];
  const dueTomorrow: EnrichedNotebookItem[] = [];
  const upcoming: EnrichedNotebookItem[] = [];
  const sevenDaysAgoKey = addDaysToDateKey(todayDateKey, -7);
  const recentlyCompleted: {
    item: EnrichedNotebookItem;
    event: RevisionReviewHistoryEvent;
  }[] = [];

  for (const item of activeItems) {
    if (item.schedule.reviewHistory.length > 0) {
      const latestEvent =
        item.schedule.reviewHistory[item.schedule.reviewHistory.length - 1];
      if (latestEvent && latestEvent.localDateKey >= sevenDaysAgoKey) {
        recentlyCompleted.push({ item, event: latestEvent });
      }
    }

    if (item.effectiveStatus === 'mastered') {
      continue;
    }

    if (item.isOverdue) {
      overdue.push(item);
    } else if (item.isDueToday) {
      dueToday.push(item);
    } else if (item.isDueTomorrow) {
      dueTomorrow.push(item);
    } else {
      upcoming.push(item);
    }
  }

  overdue.sort(compareActionableRevisionPriority);
  dueToday.sort(compareActionableRevisionPriority);
  dueTomorrow.sort(compareActionableRevisionPriority);
  upcoming.sort((a, b) => {
    if (a.schedule.dueDate !== b.schedule.dueDate) {
      return a.schedule.dueDate.localeCompare(b.schedule.dueDate);
    }
    return compareActionableRevisionPriority(a, b);
  });

  recentlyCompleted.sort((a, b) =>
    b.event.reviewedAt.localeCompare(a.event.reviewedAt),
  );

  const actionableQueue = [...overdue, ...dueToday];

  return {
    todayDateKey,
    overdue,
    dueToday,
    dueTomorrow,
    upcoming,
    recentlyCompleted,
    actionableQueue,
    totalDueAndOverdueCount: actionableQueue.length,
  };
}

export function filterAndSortNotebookItems(
  items: EnrichedNotebookItem[],
  filters: MistakeNotebookFilterState,
): EnrichedNotebookItem[] {
  const query = filters.searchQuery.trim().toLowerCase();

  const filtered = items.filter((item) => {
    const { entry, schedule, effectiveStatus } = item;
    const snap = entry.questionSnapshot;

    // Status filter
    if (filters.status === 'archived') {
      if (effectiveStatus !== 'archived') return false;
    } else if (filters.status === 'mastered') {
      if (effectiveStatus !== 'mastered') return false;
    } else {
      if (effectiveStatus === 'archived' || effectiveStatus === 'mastered') {
        return false;
      }
      if (filters.status === 'due' && effectiveStatus !== 'due') return false;
      if (filters.status === 'overdue' && !item.isOverdue) return false;
      if (filters.status === 'upcoming' && effectiveStatus !== 'upcoming')
        return false;
      if (filters.status === 'snoozed' && effectiveStatus !== 'snoozed')
        return false;
    }

    if (filters.subjectId && filters.subjectId !== 'all') {
      const matchesGlobal = entry.globalSubjectId === filters.subjectId;
      const matchesStudent = entry.studentSubjectId === filters.subjectId;
      if (!matchesGlobal && !matchesStudent) return false;
    }

    if (
      filters.topicId &&
      filters.topicId !== 'all' &&
      entry.topicId !== filters.topicId
    ) {
      return false;
    }

    if (
      filters.subtopicId &&
      filters.subtopicId !== 'all' &&
      entry.subtopicId !== filters.subtopicId
    ) {
      return false;
    }

    if (
      filters.examId &&
      filters.examId !== 'all' &&
      !entry.examIds.includes(filters.examId)
    ) {
      return false;
    }

    if (
      filters.difficulty !== 'all' &&
      entry.difficulty !== filters.difficulty
    ) {
      return false;
    }

    if (
      filters.questionType !== 'all' &&
      entry.questionType !== filters.questionType
    ) {
      return false;
    }

    if (filters.repeatedOnly && entry.mistakeCount < 2) {
      return false;
    }

    if (filters.bookmarkedOnly && !entry.isBookmarked) {
      return false;
    }

    if (filters.hasNotesOnly && !entry.personalNote.trim()) {
      return false;
    }

    if (filters.dateFrom) {
      const lastMistakeDateKey = getLocalDateKeyFromIso(entry.lastMistakenAt);
      if (lastMistakeDateKey < filters.dateFrom) return false;
    }

    if (filters.dateTo) {
      const lastMistakeDateKey = getLocalDateKeyFromIso(entry.lastMistakenAt);
      if (lastMistakeDateKey > filters.dateTo) return false;
    }

    if (query) {
      const haystack = [
        snap.statement,
        snap.explanation,
        snap.subjectName,
        snap.subjectNameHi ?? '',
        snap.topicName,
        snap.topicNameHi ?? '',
        snap.subtopicName ?? '',
        entry.personalNote,
        ...snap.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return Boolean(schedule);
  });

  filtered.sort((a, b) => {
    switch (filters.sortBy) {
      case 'due_soonest':
        return compareActionableRevisionPriority(a, b);
      case 'most_recent_mistake':
        return b.entry.lastMistakenAt.localeCompare(a.entry.lastMistakenAt);
      case 'highest_mistake_count':
        if (b.entry.mistakeCount !== a.entry.mistakeCount) {
          return b.entry.mistakeCount - a.entry.mistakeCount;
        }
        return b.entry.lastMistakenAt.localeCompare(a.entry.lastMistakenAt);
      case 'difficulty_desc': {
        const diffDelta =
          (DIFFICULTY_WEIGHT[b.entry.difficulty] ?? 1) -
          (DIFFICULTY_WEIGHT[a.entry.difficulty] ?? 1);
        if (diffDelta !== 0) return diffDelta;
        return compareActionableRevisionPriority(a, b);
      }
      case 'subject_asc': {
        const cmp = a.entry.questionSnapshot.subjectName.localeCompare(
          b.entry.questionSnapshot.subjectName,
        );
        if (cmp !== 0) return cmp;
        return a.entry.questionSnapshot.topicName.localeCompare(
          b.entry.questionSnapshot.topicName,
        );
      }
      default:
        return compareActionableRevisionPriority(a, b);
    }
  });

  return filtered;
}

export function buildRevisionCalendarMonth(
  anchorDateKey: string,
  entries: MistakeNotebookEntry[],
  schedules: RevisionScheduleEntry[],
  saved: SavedQuestionEntry[] = [],
  todayDateKey = formatLocalDateKey(new Date()),
): {
  monthTitle: string;
  monthStartKey: string;
  monthEndKey: string;
  cells: RevisionCalendarDayCell[];
} {
  const anchorDate = parseLocalDateKey(anchorDateKey);
  const monthStart = startOfMonth(anchorDate);
  const monthEnd = endOfMonth(anchorDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const enriched = enrichNotebookItems(
    entries,
    schedules,
    saved,
    todayDateKey,
  ).filter((item) => item.effectiveStatus !== 'archived');

  const dueByDate = new Map<string, EnrichedNotebookItem[]>();
  const completedByDate = new Map<
    string,
    { item: EnrichedNotebookItem; event: RevisionReviewHistoryEvent }[]
  >();

  for (const item of enriched) {
    if (item.effectiveStatus !== 'mastered') {
      const list = dueByDate.get(item.schedule.dueDate) ?? [];
      list.push(item);
      dueByDate.set(item.schedule.dueDate, list);
    }
    for (const event of item.schedule.reviewHistory) {
      const evList = completedByDate.get(event.localDateKey) ?? [];
      evList.push({ item, event });
      completedByDate.set(event.localDateKey, evList);
    }
  }

  const cells: RevisionCalendarDayCell[] = [];
  let cursorKey = formatLocalDateKey(gridStart);
  const endKey = formatLocalDateKey(gridEnd);
  const monthPrefix = format(monthStart, 'yyyy-MM');

  while (cursorKey <= endKey) {
    const cursorDate = parseLocalDateKey(cursorKey);
    const dueItems = (dueByDate.get(cursorKey) ?? []).sort(
      compareActionableRevisionPriority,
    );
    const completedEvents = completedByDate.get(cursorKey) ?? [];
    const isPast = cursorKey < todayDateKey;
    const isToday = cursorKey === todayDateKey;
    const overdueCount = isPast ? dueItems.length : 0;
    const dueCount = isPast ? 0 : dueItems.length;
    const masteredCount = completedEvents.filter(
      (c) => c.event.newStatus === 'mastered',
    ).length;

    cells.push({
      dateKey: cursorKey,
      dayOfMonth: cursorDate.getDate(),
      isCurrentMonth: cursorKey.startsWith(monthPrefix),
      isToday,
      isPast,
      overdueCount,
      dueCount,
      completedCount: completedEvents.length,
      masteredCount,
      dueItems,
      completedEvents,
    });

    cursorKey = addDaysToDateKey(cursorKey, 1);
  }

  return {
    monthTitle: format(monthStart, 'MMMM yyyy'),
    monthStartKey: formatLocalDateKey(monthStart),
    monthEndKey: formatLocalDateKey(monthEnd),
    cells,
  };
}

export function buildRevisionCalendarWeek(
  anchorDateKey: string,
  entries: MistakeNotebookEntry[],
  schedules: RevisionScheduleEntry[],
  saved: SavedQuestionEntry[] = [],
  todayDateKey = formatLocalDateKey(new Date()),
): RevisionCalendarDayCell[] {
  const anchorDate = parseLocalDateKey(anchorDateKey);
  const weekStart = startOfWeek(anchorDate, { weekStartsOn: 1 });
  const enriched = enrichNotebookItems(
    entries,
    schedules,
    saved,
    todayDateKey,
  ).filter((item) => item.effectiveStatus !== 'archived');

  const dueByDate = new Map<string, EnrichedNotebookItem[]>();
  const completedByDate = new Map<
    string,
    { item: EnrichedNotebookItem; event: RevisionReviewHistoryEvent }[]
  >();

  for (const item of enriched) {
    if (item.effectiveStatus !== 'mastered') {
      const list = dueByDate.get(item.schedule.dueDate) ?? [];
      list.push(item);
      dueByDate.set(item.schedule.dueDate, list);
    }
    for (const event of item.schedule.reviewHistory) {
      const evList = completedByDate.get(event.localDateKey) ?? [];
      evList.push({ item, event });
      completedByDate.set(event.localDateKey, evList);
    }
  }

  const cells: RevisionCalendarDayCell[] = [];
  for (let i = 0; i < 7; i += 1) {
    const dateKey = addDaysToDateKey(formatLocalDateKey(weekStart), i);
    const dateObj = parseLocalDateKey(dateKey);
    const dueItems = (dueByDate.get(dateKey) ?? []).sort(
      compareActionableRevisionPriority,
    );
    const completedEvents = completedByDate.get(dateKey) ?? [];
    const isPast = dateKey < todayDateKey;
    const isToday = dateKey === todayDateKey;

    cells.push({
      dateKey,
      dayOfMonth: dateObj.getDate(),
      isCurrentMonth: true,
      isToday,
      isPast,
      overdueCount: isPast ? dueItems.length : 0,
      dueCount: isPast ? 0 : dueItems.length,
      completedCount: completedEvents.length,
      masteredCount: completedEvents.filter(
        (c) => c.event.newStatus === 'mastered',
      ).length,
      dueItems,
      completedEvents,
    });
  }

  return cells;
}
