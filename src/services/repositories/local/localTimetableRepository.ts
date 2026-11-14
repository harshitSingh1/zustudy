import { resolveCanonicalBuiltInSubject } from '@/features/onboarding/constants/onboardingCatalog';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { timetableSessionBlockSchema } from '@/lib/validation/timetable';
import type { TimetableRepository } from '@/services/repositories/interfaces/TimetableRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import { recordBelongsToLocalUser } from '@/services/student/localUserOwnership';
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

function recoverPendingOutboxTimetableBlocks(
  existingBlocks: TimetableSessionBlock[],
): TimetableSessionBlock[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return existingBlocks;
  }
  try {
    const rawOutbox = window.localStorage.getItem('zustudy.v1.sync.outbox');
    if (!rawOutbox) return existingBlocks;
    const parsedOutbox = JSON.parse(rawOutbox) as unknown;
    if (!Array.isArray(parsedOutbox) || parsedOutbox.length === 0) {
      return existingBlocks;
    }

    const deletedIds = new Set<string>();
    const recoveredMap = new Map<string, TimetableSessionBlock>();

    for (const item of parsedOutbox) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as {
        entityType?: string;
        operation?: string;
        entityId?: string;
        payload?: unknown;
      };
      if (entry.entityType !== 'timetable' || typeof entry.entityId !== 'string') {
        continue;
      }
      if (entry.operation === 'DELETE') {
        deletedIds.add(entry.entityId);
        recoveredMap.delete(entry.entityId);
        continue;
      }
      if (
        (entry.operation === 'CREATE' || entry.operation === 'UPDATE') &&
        entry.payload &&
        typeof entry.payload === 'object'
      ) {
        const parsedBlock = timetableSessionBlockSchema.safeParse(entry.payload);
        if (parsedBlock.success) {
          deletedIds.delete(parsedBlock.data.id);
          recoveredMap.set(parsedBlock.data.id, parsedBlock.data);
        }
      }
    }

    if (recoveredMap.size === 0) {
      return existingBlocks;
    }

    const existingIds = new Set(existingBlocks.map((b) => b.id));
    const missingBlocks: TimetableSessionBlock[] = [];
    for (const [id, block] of recoveredMap.entries()) {
      if (!existingIds.has(id) && !deletedIds.has(id)) {
        missingBlocks.push(block);
      }
    }

    if (missingBlocks.length === 0) {
      return existingBlocks;
    }
    return [...existingBlocks, ...missingBlocks];
  } catch {
    return existingBlocks;
  }
}

export function createLocalTimetableRepository(
  timetableBlocksStore: VersionedStore<TimetableSessionBlock[]>,
  subjectsStore: VersionedStore<SubjectRecord[]>,
  topicsStore: VersionedStore<TopicRecord[]>,
): TimetableRepository {
  function readUserSubjects(userId: string): SubjectRecord[] {
    const allSubjects = subjectsStore.read() ?? [];
    return allSubjects.filter((s) => recordBelongsToLocalUser(s.userId, userId));
  }

  function reconcileBlockSubjectReference(
    block: TimetableSessionBlock,
    userSubjects: SubjectRecord[],
  ): TimetableSessionBlock {
    const directMatch = userSubjects.find((s) => s.id === block.subjectId);
    if (directMatch) {
      if (
        block.subjectName !== directMatch.name ||
        !block.iconKey ||
        !block.colorKey
      ) {
        return {
          ...block,
          subjectName: directMatch.name,
          iconKey: block.iconKey || directMatch.iconKey,
          colorKey: block.colorKey || directMatch.colorKey,
        };
      }
      return block;
    }

    const canonicalMatch =
      resolveCanonicalBuiltInSubject(block.subjectId) ??
      resolveCanonicalBuiltInSubject(block.subjectName);
    if (canonicalMatch) {
      const targetSubject = userSubjects.find(
        (s) =>
          s.subjectKey === canonicalMatch.subjectKey ||
          s.name.trim().toLowerCase() === canonicalMatch.name.toLowerCase(),
      );
      if (targetSubject) {
        return {
          ...block,
          subjectId: targetSubject.id,
          subjectName: targetSubject.name,
          iconKey: targetSubject.iconKey || block.iconKey,
          colorKey: targetSubject.colorKey || block.colorKey,
        };
      }
      return {
        ...block,
        subjectId: canonicalMatch.id,
        subjectName: block.subjectName || canonicalMatch.name,
        iconKey: block.iconKey || canonicalMatch.iconKey,
        colorKey: block.colorKey || canonicalMatch.colorKey,
      };
    }

    const byName = userSubjects.find(
      (s) => s.name.trim().toLowerCase() === block.subjectName.trim().toLowerCase(),
    );
    if (byName) {
      return {
        ...block,
        subjectId: byName.id,
        subjectName: byName.name,
        iconKey: byName.iconKey || block.iconKey,
        colorKey: byName.colorKey || block.colorKey,
      };
    }

    return block;
  }

  function readUserBlocks(userId: string): TimetableSessionBlock[] {
    const stored = timetableBlocksStore.read() ?? [];
    const withRecovered = recoverPendingOutboxTimetableBlocks(stored);
    if (withRecovered.length !== stored.length) {
      timetableBlocksStore.write(withRecovered);
    }

    const matching = withRecovered.filter((b) =>
      recordBelongsToLocalUser(b.userId, userId),
    );
    const userSubjects = readUserSubjects(userId);

    const dedupedById = new Map<string, TimetableSessionBlock>();
    for (const rawBlock of matching) {
      const reconciled = reconcileBlockSubjectReference(rawBlock, userSubjects);
      const existing = dedupedById.get(reconciled.id);
      if (!existing) {
        dedupedById.set(reconciled.id, reconciled);
        continue;
      }
      const existingTime = existing.updatedAt ? Date.parse(existing.updatedAt) : 0;
      const candidateTime = reconciled.updatedAt ? Date.parse(reconciled.updatedAt) : 0;
      if (candidateTime >= existingTime) {
        dedupedById.set(reconciled.id, reconciled);
      }
    }

    return Array.from(dedupedById.values());
  }

  function writeUserBlocks(
    userId: string,
    userBlocks: TimetableSessionBlock[],
  ): TimetableSessionBlock[] {
    const all = timetableBlocksStore.read() ?? [];
    const others = all.filter((b) => !recordBelongsToLocalUser(b.userId, userId));
    const dedupedMap = new Map<string, TimetableSessionBlock>();
    for (const block of userBlocks) {
      dedupedMap.set(block.id, block);
    }
    const dedupedUserBlocks = Array.from(dedupedMap.values());
    timetableBlocksStore.write([...others, ...dedupedUserBlocks]);
    return dedupedUserBlocks;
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
      const allSubjects = readUserSubjects(userId);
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
