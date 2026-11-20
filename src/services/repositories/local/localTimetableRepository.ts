import { resolveCanonicalBuiltInSubject } from '@/features/onboarding/constants/onboardingCatalog';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { timetableSessionBlockSchema } from '@/lib/validation/timetable';
import type { TimetableRepository } from '@/services/repositories/interfaces/TimetableRepository';
import {
  buildScopedStorageKey,
  type VersionedStore,
} from '@/services/storage/versionedStore';
import {
  getActiveAuthenticatedUserId,
  recordBelongsToLocalUser,
} from '@/services/student/localUserOwnership';
import {
  buildSyncedDailySubjectTargetsFromSchedule,
  reconcileManualSessionCompletionRecords,
} from '@/services/studyTracking/studyGoalEngine';
import {
  applyScopedSessionDelete,
  applyScopedSessionUpdate,
  calculateDurationMinutes,
  expandBlocksForDateRange,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import type {
  DailySubjectTarget,
  ExpandedTimetableOccurrence,
  RecordedStudySession,
  StudentOnboardingProfile,
  StudyActivityRecord,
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
    const outboxKey = buildScopedStorageKey('sync.outbox', 'user');
    const rawOutbox = window.localStorage.getItem(outboxKey);
    if (!rawOutbox) return existingBlocks;
    const parsedRaw = JSON.parse(rawOutbox) as unknown;
    const parsedOutbox = Array.isArray(parsedRaw)
      ? parsedRaw
      : parsedRaw &&
          typeof parsedRaw === 'object' &&
          Array.isArray((parsedRaw as { data?: unknown }).data)
        ? ((parsedRaw as { data: unknown[] }).data)
        : [];
    if (parsedOutbox.length === 0) {
      return existingBlocks;
    }

    const activeAuthId = getActiveAuthenticatedUserId();
    const deletedIds = new Set<string>();
    const recoveredMap = new Map<string, TimetableSessionBlock>();

    for (const item of parsedOutbox) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as {
        entityType?: string;
        operation?: string;
        entityId?: string;
        ownerUserId?: string | null;
        payload?: unknown;
      };
      if (entry.entityType !== 'timetable' || typeof entry.entityId !== 'string') {
        continue;
      }
      if (
        activeAuthId &&
        entry.ownerUserId &&
        entry.ownerUserId !== activeAuthId
      ) {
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
        if (
          parsedBlock.success &&
          (!activeAuthId ||
            recordBelongsToLocalUser(parsedBlock.data.userId, activeAuthId))
        ) {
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

export interface LocalTimetableTrackingStores {
  onboardingProfileStore?: VersionedStore<StudentOnboardingProfile>;
  recordedSessionsStore?: VersionedStore<RecordedStudySession[]>;
  activityRecordsStore?: VersionedStore<StudyActivityRecord[]>;
  dailySubjectTargetsStore?: VersionedStore<DailySubjectTarget[]>;
}

export function createLocalTimetableRepository(
  timetableBlocksStore: VersionedStore<TimetableSessionBlock[]>,
  subjectsStore: VersionedStore<SubjectRecord[]>,
  topicsStore: VersionedStore<TopicRecord[]>,
  trackingStores?: LocalTimetableTrackingStores,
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

  function syncTargetsForDates(
    userId: string,
    dates: string[],
    updatedUserBlocks: TimetableSessionBlock[],
  ): void {
    if (!trackingStores?.dailySubjectTargetsStore) return;
    const todayKey = formatLocalDateKey(new Date());
    const allSubjects = subjectsStore.read() ?? [];
    const userSubjects = allSubjects.filter((s) =>
      recordBelongsToLocalUser(s.userId, userId),
    );
    const otherSubjects = allSubjects.filter(
      (s) => !recordBelongsToLocalUser(s.userId, userId),
    );
    const existingTargets = trackingStores.dailySubjectTargetsStore.read() ?? [];
    const uniqueDates = Array.from(new Set(dates));

    const synced = buildSyncedDailySubjectTargetsFromSchedule({
      userId,
      dates: uniqueDates,
      referenceDateKey: todayKey,
      masterBlocks: updatedUserBlocks,
      subjects: userSubjects,
      existingTargets,
    });

    if (synced.changedTargets.length > 0) {
      trackingStores.dailySubjectTargetsStore.write(synced.dailyTargets);
    }
    if (synced.changedSubjects.length > 0) {
      subjectsStore.write([...otherSubjects, ...synced.updatedSubjects]);
    }
  }

  function reconcileOccurrenceCompletionCredit(
    userId: string,
    occurrence: ExpandedTimetableOccurrence,
    nextStatus: TimetableSessionBlock['status'],
    nextPlannedMinutes: number | undefined,
    updatedUserBlocks: TimetableSessionBlock[],
  ): void {
    if (!trackingStores?.activityRecordsStore) return;
    const timezone = trackingStores.onboardingProfileStore?.read()?.timezone;
    const recordedSessions = (trackingStores.recordedSessionsStore?.read() ?? []).filter(
      (s) => recordBelongsToLocalUser(s.userId, userId),
    );
    const allActivities = trackingStores.activityRecordsStore.read() ?? [];
    const dayOccurrences = expandBlocksForDateRange(
      updatedUserBlocks,
      occurrence.date,
      occurrence.date,
    );

    const res = reconcileManualSessionCompletionRecords({
      occurrence,
      nextStatus,
      nextPlannedMinutes,
      userId,
      dayOccurrences,
      recordedSessions,
      activityRecords: allActivities,
      timezone,
    });

    if (res.changedRecord !== null || res.removedRecordId !== null) {
      trackingStores.activityRecordsStore.write(res.updatedActivityRecords);
    }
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

      const written = writeUserBlocks(userId, [...userBlocks, newBlock]);
      syncTargetsForDates(userId, [newBlock.date], written);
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
      const written = writeUserBlocks(userId, updated);

      const affectedDate = changes.date ?? target.date;
      const expanded = expandBlocksForDateRange(written, affectedDate, affectedDate);
      const refreshedOcc = expanded.find(
        (o) =>
          o.id === target.id ||
          (o.masterBlockId === target.masterBlockId && o.date === affectedDate),
      );
      if (refreshedOcc) {
        reconcileOccurrenceCompletionCredit(
          userId,
          refreshedOcc,
          refreshedOcc.status,
          refreshedOcc.plannedMinutes,
          written,
        );
      } else if (changes.status && changes.status !== 'completed') {
        reconcileOccurrenceCompletionCredit(
          userId,
          target,
          changes.status,
          changes.plannedMinutes ?? target.plannedMinutes,
          written,
        );
      }
      syncTargetsForDates(userId, [target.date, affectedDate], written);
      return written;
    },

    async deleteSessionOccurrence(target, scope, userId = DEMO_USER_ID) {
      const userBlocks = readUserBlocks(userId);
      const updated = applyScopedSessionDelete(userBlocks, target, scope);
      const written = writeUserBlocks(userId, updated);

      reconcileOccurrenceCompletionCredit(
        userId,
        target,
        'skipped',
        target.plannedMinutes,
        written,
      );
      if (scope !== 'single' && trackingStores?.activityRecordsStore) {
        const prefix = `manual_comp:${target.masterBlockId}_occ_`;
        const allActivities = trackingStores.activityRecordsStore.read() ?? [];
        const cleaned = allActivities.filter((act) => {
          if (!act.idempotencyKey?.startsWith(prefix)) return true;
          if (scope === 'all') return false;
          return act.localDate < target.date;
        });
        if (cleaned.length !== allActivities.length) {
          trackingStores.activityRecordsStore.write(cleaned);
        }
      }
      syncTargetsForDates(userId, [target.date], written);
      return written;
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

      const written = writeUserBlocks(userId, [...userBlocks, duplicated]);
      syncTargetsForDates(userId, [duplicated.date], written);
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
      const written = writeUserBlocks(userId, updated);
      reconcileOccurrenceCompletionCredit(
        userId,
        { ...target, status },
        status,
        target.plannedMinutes,
        written,
      );
      syncTargetsForDates(userId, [target.date], written);
      return written;
    },
  };
}
