import { DEMO_USER_ID } from '@/lib/constants/app';
import type { TimetableRepository } from '@/services/repositories/interfaces/TimetableRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import {
  applyScopedSessionDelete,
  applyScopedSessionUpdate,
  calculateDurationMinutes,
  expandBlocksForDateRange,
} from '@/services/timetable/recurrenceEngine';
import type {
  ExpandedTimetableOccurrence,
  SubjectRecord,
  TimetablePeriodSummary,
  TimetableSessionBlock,
  TimetableSessionUpsertInput,
  TimetableSubjectSummaryItem,
  TopicRecord,
} from '@/types/domain';

function createUniqueBlockId(prefix = 'tblock'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function computeTimetablePeriodSummary(
  occurrences: ExpandedTimetableOccurrence[],
  startDate: string,
  endDate: string,
): TimetablePeriodSummary {
  let totalPlannedMinutes = 0;
  let totalSessionsCount = 0;
  let completedCount = 0;
  let pendingCount = 0;
  let skippedCount = 0;
  let missedCount = 0;

  const subjectMap = new Map<string, TimetableSubjectSummaryItem>();

  for (const occ of occurrences) {
    totalSessionsCount += 1;

    if (occ.status === 'skipped') {
      skippedCount += 1;
      continue;
    }

    totalPlannedMinutes += occ.plannedMinutes;

    if (occ.status === 'completed') {
      completedCount += 1;
    } else if (occ.status === 'missed') {
      missedCount += 1;
    } else {
      pendingCount += 1;
    }

    const existing = subjectMap.get(occ.subjectId);
    if (existing) {
      existing.plannedMinutes += occ.plannedMinutes;
      existing.sessionsCount += 1;
      if (occ.status === 'completed') {
        existing.completedCount += 1;
      }
    } else {
      subjectMap.set(occ.subjectId, {
        subjectId: occ.subjectId,
        subjectName: occ.subjectName,
        colorKey: occ.colorKey,
        iconKey: occ.iconKey,
        plannedMinutes: occ.plannedMinutes,
        sessionsCount: 1,
        completedCount: occ.status === 'completed' ? 1 : 0,
      });
    }
  }

  const bySubject = Array.from(subjectMap.values()).sort(
    (a, b) => b.plannedMinutes - a.plannedMinutes || a.subjectName.localeCompare(b.subjectName),
  );

  return {
    startDate,
    endDate,
    totalPlannedMinutes,
    totalSessionsCount,
    completedCount,
    pendingCount,
    skippedCount,
    missedCount,
    bySubject,
  };
}

export function createLocalTimetableRepository(
  timetableBlocksStore: VersionedStore<TimetableSessionBlock[]>,
  subjectsStore: VersionedStore<SubjectRecord[]>,
  topicsStore: VersionedStore<TopicRecord[]>,
): TimetableRepository {
  function readUserBlocks(userId: string): TimetableSessionBlock[] {
    const all = timetableBlocksStore.read() ?? [];
    return all.filter((b) => b.userId === userId);
  }

  function writeUserBlocks(
    userId: string,
    userBlocks: TimetableSessionBlock[],
  ): TimetableSessionBlock[] {
    const all = timetableBlocksStore.read() ?? [];
    const others = all.filter((b) => b.userId !== userId);
    timetableBlocksStore.write([...others, ...userBlocks]);
    return userBlocks;
  }

  return {
    computePeriodSummary: computeTimetablePeriodSummary,

    async getMasterBlocks(userId = DEMO_USER_ID) {
      return readUserBlocks(userId);
    },

    async saveMasterBlocks(blocks, userId = DEMO_USER_ID) {
      return writeUserBlocks(userId, blocks);
    },

    async getOccurrencesForRange(startDateKey, endDateKey, userId = DEMO_USER_ID) {
      const blocks = readUserBlocks(userId);
      return expandBlocksForDateRange(blocks, startDateKey, endDateKey);
    },

    async getOccurrencesForSubject(
      subjectId,
      startDateKey,
      endDateKey,
      userId = DEMO_USER_ID,
    ) {
      const blocks = readUserBlocks(userId);
      const expanded = expandBlocksForDateRange(blocks, startDateKey, endDateKey);
      return expanded.filter((occ) => occ.subjectId === subjectId);
    },

    async createSession(input: TimetableSessionUpsertInput, userId = DEMO_USER_ID) {
      const userBlocks = readUserBlocks(userId);
      const allSubjects = (subjectsStore.read() ?? []).filter((s) => s.userId === userId);
      const matchedSubject = allSubjects.find((s) => s.id === input.subjectId);

      const allTopics = topicsStore.read() ?? [];
      const matchedTopic = input.topicId
        ? allTopics.find((t) => t.id === input.topicId)
        : undefined;

      const duration = Math.max(
        5,
        calculateDurationMinutes(input.startTime, input.endTime),
      );
      const now = new Date().toISOString();
      const id = input.id ?? createUniqueBlockId('tblock');
      const isRecurring = Boolean(
        input.recurrence && input.recurrence.frequency !== 'none',
      );

      const newBlock: TimetableSessionBlock = {
        id,
        userId,
        date: input.date,
        title: input.title.trim() || matchedSubject?.name || input.subjectName || 'Study Session',
        subjectId: input.subjectId,
        subjectName: matchedSubject?.name ?? input.subjectName ?? 'General Study',
        iconKey: input.iconKey ?? matchedSubject?.iconKey ?? 'book',
        colorKey: input.colorKey ?? matchedSubject?.colorKey ?? 'sky',
        topicId: input.topicId || undefined,
        topicTitle: matchedTopic?.name ?? input.topicTitle?.trim() ?? undefined,
        description: input.description?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        startTime: input.startTime,
        endTime: input.endTime,
        plannedMinutes: duration,
        breakMinutes: input.breakMinutes,
        priority: input.priority ?? matchedSubject?.priority ?? 'medium',
        sessionType: input.sessionType ?? 'study',
        tags: input.tags ?? [],
        status: input.status ?? 'planned',
        recurrence: isRecurring ? input.recurrence : undefined,
        excludedDates: [],
        overrides: {},
        seriesId: isRecurring ? id : undefined,
        generationSource: input.generationSource ?? 'manual',
        generationBatchId: input.generationBatchId,
        explanation: input.explanation,
        reasonKeys: input.reasonKeys,
        isLocked: input.isLocked,
        recoveredFromSessionId: input.recoveredFromSessionId,
        recoveredFromDate: input.recoveredFromDate,
        source: 'user',
        createdAt: now,
        updatedAt: now,
      };

      writeUserBlocks(userId, [...userBlocks, newBlock]);
      return newBlock;
    },

    async updateSessionOccurrence(
      target,
      changes,
      scope,
      userId = DEMO_USER_ID,
    ) {
      const userBlocks = readUserBlocks(userId);
      const updated = applyScopedSessionUpdate(userBlocks, target, changes, scope);
      return writeUserBlocks(userId, updated);
    },

    async deleteSessionOccurrence(target, scope, userId = DEMO_USER_ID) {
      const userBlocks = readUserBlocks(userId);
      const updated = applyScopedSessionDelete(userBlocks, target, scope);
      return writeUserBlocks(userId, updated);
    },

    async duplicateSessionOccurrence(
      target,
      targetDate,
      userId = DEMO_USER_ID,
    ) {
      const userBlocks = readUserBlocks(userId);
      const now = new Date().toISOString();
      const id = createUniqueBlockId('tblock');

      const duplicated: TimetableSessionBlock = {
        id,
        userId,
        date: targetDate ?? target.date,
        title: target.title ?? target.subjectName,
        subjectId: target.subjectId,
        subjectName: target.subjectName,
        iconKey: target.iconKey,
        colorKey: target.colorKey,
        topicId: target.topicId,
        topicTitle: target.topicTitle,
        description: target.description,
        notes: target.notes,
        startTime: target.startTime,
        endTime: target.endTime,
        plannedMinutes: target.plannedMinutes,
        breakMinutes: target.breakMinutes,
        priority: target.priority ?? 'medium',
        sessionType: target.sessionType ?? 'study',
        tags: target.tags ? [...target.tags] : [],
        status: 'planned',
        recurrence: undefined, // Duplicating creates an independent single session
        excludedDates: [],
        overrides: {},
        source: 'user',
        createdAt: now,
        updatedAt: now,
      };

      writeUserBlocks(userId, [...userBlocks, duplicated]);
      return duplicated;
    },

    async updateOccurrenceStatus(target, status, userId = DEMO_USER_ID) {
      const userBlocks = readUserBlocks(userId);
      // Status updates on recurring series apply only to the specific occurrence
      const updated = applyScopedSessionUpdate(
        userBlocks,
        target,
        { status },
        'single',
      );
      return writeUserBlocks(userId, updated);
    },
  };
}
