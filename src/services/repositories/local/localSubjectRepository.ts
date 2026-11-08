import { DEMO_USER_ID } from '@/lib/constants/app';
import type { SubjectRepository } from '@/services/repositories/interfaces/SubjectRepository';
import { formatLocalDateKey } from '@/services/repositories/local/localDashboardRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import { expandBlocksForDateRange } from '@/services/timetable/recurrenceEngine';
import type {
  RecordedStudySession,
  StudentOnboardingProfile,
  StudentSubject,
  SubjectRecord,
  SubjectUpsertInput,
  SubjectWithMetrics,
  TimetableSessionBlock,
  TopicProgressSummary,
  TopicRecord,
  TopicStatus,
  TopicUpsertInput,
} from '@/types/domain';

function createUniqueId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function slugifySubjectKey(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'custom_subject'
  );
}

/**
 * Calculates topic completion metrics strictly from actual topic status records.
 * Never fabricates progress or auto-marks topics from study duration.
 */
export function computeTopicProgressSummary(topics: TopicRecord[]): TopicProgressSummary {
  const totalTopics = topics.length;
  if (totalTopics === 0) {
    return {
      totalTopics: 0,
      completedTopics: 0,
      inProgressTopics: 0,
      notStartedTopics: 0,
      needsRevisionTopics: 0,
      completionPercentage: 0,
      totalEstimatedMinutes: 0,
    };
  }

  let completedTopics = 0;
  let inProgressTopics = 0;
  let notStartedTopics = 0;
  let needsRevisionTopics = 0;
  let totalEstimatedMinutes = 0;

  for (const t of topics) {
    totalEstimatedMinutes += t.estimatedMinutes;
    if (t.status === 'completed') {
      completedTopics += 1;
    } else if (t.status === 'in_progress') {
      inProgressTopics += 1;
    } else if (t.status === 'needs_revision') {
      needsRevisionTopics += 1;
    } else {
      notStartedTopics += 1;
    }
  }

  const completionPercentage = Math.min(
    100,
    Math.round((completedTopics / totalTopics) * 100),
  );

  return {
    totalTopics,
    completedTopics,
    inProgressTopics,
    notStartedTopics,
    needsRevisionTopics,
    completionPercentage,
    totalEstimatedMinutes,
  };
}

export function subjectRecordToStudentSubject(record: SubjectRecord): StudentSubject {
  return {
    id: record.id,
    subjectKey: record.subjectKey,
    name: record.name,
    description: record.description,
    category: record.category,
    iconKey: record.iconKey,
    colorKey: record.colorKey,
    priority: record.priority,
    difficulty: record.difficulty,
    dailyTargetMinutes: record.dailyTargetMinutes,
    targetCompletionDate: record.targetCompletionDate,
    isActive: record.isActive,
    examIds: record.examIds,
    isCustom: record.isCustom,
  };
}

export function studentSubjectToSubjectRecord(
  subject: StudentSubject,
  userId: string,
  displayOrder: number,
  defaultDailyTargetMinutes = 60,
  existing?: SubjectRecord,
): SubjectRecord {
  const now = new Date().toISOString();
  return {
    id: subject.id,
    userId,
    subjectKey: subject.subjectKey || slugifySubjectKey(subject.name),
    name: subject.name.trim(),
    description: subject.description ?? existing?.description,
    category: subject.category,
    iconKey: subject.iconKey || existing?.iconKey || 'book',
    colorKey: subject.colorKey || existing?.colorKey || 'sky',
    priority: subject.priority,
    difficulty: subject.difficulty,
    dailyTargetMinutes:
      subject.dailyTargetMinutes ?? existing?.dailyTargetMinutes ?? defaultDailyTargetMinutes,
    examIds: subject.examIds ?? existing?.examIds ?? [],
    targetCompletionDate: subject.targetCompletionDate ?? existing?.targetCompletionDate,
    isActive: subject.isActive ?? existing?.isActive ?? true,
    isCustom: subject.isCustom,
    displayOrder: existing?.displayOrder ?? displayOrder,
    source: existing?.source ?? 'user',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export function createLocalSubjectRepository(
  subjectsStore: VersionedStore<SubjectRecord[]>,
  topicsStore: VersionedStore<TopicRecord[]>,
  onboardingProfileStore: VersionedStore<StudentOnboardingProfile>,
  timetableBlocksStore: VersionedStore<TimetableSessionBlock[]>,
  recordedSessionsStore: VersionedStore<RecordedStudySession[]>,
): SubjectRepository {
  function syncSubjectsToOnboardingProfile(userId: string, userSubjects: SubjectRecord[]): void {
    const existingProfile = onboardingProfileStore.read();
    if (!existingProfile || existingProfile.userId !== userId) {
      return;
    }
    const mappedSubjects: StudentSubject[] = userSubjects
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map(subjectRecordToStudentSubject);

    onboardingProfileStore.write({
      ...existingProfile,
      subjects: mappedSubjects,
      updatedAt: new Date().toISOString(),
    });
  }

  function ensureHydratedFromOnboarding(userId: string): SubjectRecord[] {
    const allSubjects = subjectsStore.read() ?? [];
    const userSubjects = allSubjects
      .filter((s) => s.userId === userId)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    const onboardingProfile = onboardingProfileStore.read();

    if (
      userSubjects.length === 0 &&
      onboardingProfile &&
      onboardingProfile.userId === userId &&
      onboardingProfile.subjects.length > 0
    ) {
      const dailyTarget =
        onboardingProfile.goals.dailyStudyMinutes > 0
          ? onboardingProfile.goals.dailyStudyMinutes
          : onboardingProfile.availability.dailyAvailableMinutes || 240;
      const defaultTarget = Math.max(
        30,
        Math.round(dailyTarget / Math.max(1, onboardingProfile.subjects.length)),
      );

      const hydrated = onboardingProfile.subjects.map((sub, idx) =>
        studentSubjectToSubjectRecord(sub, userId, idx, defaultTarget),
      );
      const otherUsers = allSubjects.filter((s) => s.userId !== userId);
      subjectsStore.write([...otherUsers, ...hydrated]);
      return hydrated;
    }

    return userSubjects;
  }

  function buildSubjectMetrics(
    subject: SubjectRecord,
    allTopics: TopicRecord[],
    allBlocks: TimetableSessionBlock[],
    allSessions: RecordedStudySession[],
    todayKey: string,
  ): SubjectWithMetrics {
    const subjectTopics = allTopics
      .filter((t) => t.subjectId === subject.id)
      .sort((a, b) => a.order - b.order);

    const topicProgress = computeTopicProgressSummary(subjectTopics);

    const todayExpandedBlocks = expandBlocksForDateRange(allBlocks, todayKey, todayKey);
    const todaySubjectBlocks = todayExpandedBlocks.filter(
      (b) => b.subjectId === subject.id && b.date === todayKey && b.status !== 'skipped',
    );
    const plannedMinutesToday = todaySubjectBlocks.reduce(
      (acc, b) => acc + b.plannedMinutes,
      0,
    );

    const completedSubjectSessions = allSessions.filter(
      (s) => s.subjectId === subject.id && s.source === 'user' && s.status === 'completed',
    );
    const todayCompletedSessions = completedSubjectSessions.filter(
      (s) => s.localDate === todayKey,
    );

    const timerMinutesToday = Math.round(
      todayCompletedSessions
        .filter((s) => s.recordingMethod === 'timer')
        .reduce((acc, s) => acc + s.activeMs, 0) / 60_000,
    );
    const manualMinutesToday = Math.round(
      todayCompletedSessions
        .filter((s) => s.recordingMethod === 'manual')
        .reduce((acc, s) => acc + s.activeMs, 0) / 60_000,
    );
    const actualMinutesToday = timerMinutesToday + manualMinutesToday;

    const totalTimerMinutes = Math.round(
      completedSubjectSessions
        .filter((s) => s.recordingMethod === 'timer')
        .reduce((acc, s) => acc + s.activeMs, 0) / 60_000,
    );
    const totalManualMinutes = Math.round(
      completedSubjectSessions
        .filter((s) => s.recordingMethod === 'manual')
        .reduce((acc, s) => acc + s.activeMs, 0) / 60_000,
    );
    const totalActualMinutes = totalTimerMinutes + totalManualMinutes;

    const dailyCompletionPercentage =
      subject.dailyTargetMinutes > 0
        ? Math.min(100, Math.round((actualMinutesToday / subject.dailyTargetMinutes) * 100))
        : 0;

    // Story / overall progress: if topics exist, topic completion percentage is primary;
    // otherwise daily study target completion is used (0% when unstarted).
    const storyProgressPercentage =
      topicProgress.totalTopics > 0
        ? topicProgress.completionPercentage
        : dailyCompletionPercentage;

    const hasRecordedActivity =
      totalActualMinutes > 0 ||
      topicProgress.completedTopics > 0 ||
      topicProgress.inProgressTopics > 0;

    const recentSessions = [...completedSubjectSessions]
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, 5);

    return {
      subject,
      topics: subjectTopics,
      topicProgress,
      plannedMinutesToday,
      timerMinutesToday,
      manualMinutesToday,
      actualMinutesToday,
      totalTimerMinutes,
      totalManualMinutes,
      totalActualMinutes,
      dailyCompletionPercentage,
      storyProgressPercentage,
      hasRecordedActivity,
      recentSessions,
    };
  }

  return {
    computeTopicProgress: computeTopicProgressSummary,

    async getSubjects(userId = DEMO_USER_ID) {
      return ensureHydratedFromOnboarding(userId);
    },

    async getSubjectById(subjectId, userId = DEMO_USER_ID) {
      const subjects = ensureHydratedFromOnboarding(userId);
      return subjects.find((s) => s.id === subjectId) ?? null;
    },

    async saveSubject(input: SubjectUpsertInput, userId = DEMO_USER_ID) {
      const existingUserSubjects = ensureHydratedFromOnboarding(userId);
      const allSubjects = subjectsStore.read() ?? [];
      const otherUsers = allSubjects.filter((s) => s.userId !== userId);

      const trimmedName = input.name.trim();
      const duplicate = existingUserSubjects.find(
        (s) =>
          s.id !== input.id &&
          s.name.trim().toLowerCase() === trimmedName.toLowerCase(),
      );
      if (duplicate) {
        throw new Error('DUPLICATE_SUBJECT_NAME');
      }

      const now = new Date().toISOString();
      const existing = input.id
        ? existingUserSubjects.find((s) => s.id === input.id)
        : undefined;

      const nextDisplayOrder =
        existing !== undefined
          ? existing.displayOrder
          : existingUserSubjects.length > 0
            ? Math.max(...existingUserSubjects.map((s) => s.displayOrder)) + 1
            : 0;

      const cleanTargetDate =
        input.targetCompletionDate && input.targetCompletionDate.trim().length > 0
          ? input.targetCompletionDate.trim()
          : undefined;

      const record: SubjectRecord = {
        id: existing?.id ?? input.id ?? createUniqueId('subj'),
        userId,
        subjectKey: existing?.subjectKey ?? slugifySubjectKey(trimmedName),
        name: trimmedName,
        description: input.description?.trim() || undefined,
        category: input.category,
        iconKey: input.iconKey,
        colorKey: input.colorKey,
        priority: input.priority,
        difficulty: input.difficulty,
        dailyTargetMinutes: input.dailyTargetMinutes,
        examIds: input.examIds ?? existing?.examIds ?? [],
        targetCompletionDate: cleanTargetDate,
        isActive: input.isActive ?? existing?.isActive ?? true,
        isCustom: existing?.isCustom ?? true,
        displayOrder: nextDisplayOrder,
        source: existing?.source ?? 'user',
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      const nextUserSubjects = existing
        ? existingUserSubjects.map((s) => (s.id === record.id ? record : s))
        : [...existingUserSubjects, record];

      subjectsStore.write([...otherUsers, ...nextUserSubjects]);
      syncSubjectsToOnboardingProfile(userId, nextUserSubjects);

      if (existing) {
        const allBlocks = timetableBlocksStore.read() ?? [];
        const hasMatchingBlocks = allBlocks.some(
          (b) => b.userId === userId && b.subjectId === record.id,
        );
        if (hasMatchingBlocks) {
          timetableBlocksStore.write(
            allBlocks.map((b) =>
              b.userId === userId && b.subjectId === record.id
                ? {
                    ...b,
                    subjectName: record.name,
                    iconKey: record.iconKey,
                    colorKey:
                      b.colorKey === existing.colorKey ? record.colorKey : b.colorKey,
                    updatedAt: now,
                  }
                : b,
            ),
          );
        }
      }

      return record;
    },

    async deleteSubject(subjectId, userId = DEMO_USER_ID) {
      const existingUserSubjects = ensureHydratedFromOnboarding(userId);
      const allSubjects = subjectsStore.read() ?? [];
      const otherUsers = allSubjects.filter((s) => s.userId !== userId);
      const nextUserSubjects = existingUserSubjects
        .filter((s) => s.id !== subjectId)
        .map((s, idx) => ({ ...s, displayOrder: idx }));

      subjectsStore.write([...otherUsers, ...nextUserSubjects]);

      // Remove associated topics for this subject
      const allTopics = topicsStore.read() ?? [];
      const remainingTopics = allTopics.filter((t) => t.subjectId !== subjectId);
      topicsStore.write(remainingTopics);

      syncSubjectsToOnboardingProfile(userId, nextUserSubjects);
    },

    async getTopicsBySubject(subjectId) {
      const allTopics = topicsStore.read() ?? [];
      return allTopics
        .filter((t) => t.subjectId === subjectId)
        .sort((a, b) => a.order - b.order);
    },

    async saveTopic(input: TopicUpsertInput, userId = DEMO_USER_ID) {
      const allTopics = topicsStore.read() ?? [];
      const subjectTopics = allTopics
        .filter((t) => t.subjectId === input.subjectId)
        .sort((a, b) => a.order - b.order);

      const now = new Date().toISOString();
      const existing = input.id
        ? subjectTopics.find((t) => t.id === input.id)
        : undefined;

      const nextOrder =
        existing !== undefined
          ? existing.order
          : subjectTopics.length > 0
            ? Math.max(...subjectTopics.map((t) => t.order)) + 1
            : 0;

      const status: TopicStatus = input.status ?? existing?.status ?? 'not_started';
      const completedAt =
        status === 'completed'
          ? existing?.completedAt ?? now
          : undefined;

      const cleanTargetDate =
        input.targetCompletionDate && input.targetCompletionDate.trim().length > 0
          ? input.targetCompletionDate.trim()
          : undefined;

      const record: TopicRecord = {
        id: existing?.id ?? input.id ?? createUniqueId('topic'),
        userId: existing?.userId ?? userId,
        subjectId: input.subjectId,
        name: input.name.trim(),
        description: input.description?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        status,
        priority: input.priority ?? existing?.priority ?? 'medium',
        difficulty: input.difficulty ?? existing?.difficulty ?? 'medium',
        estimatedMinutes: input.estimatedMinutes ?? existing?.estimatedMinutes ?? 45,
        targetCompletionDate: cleanTargetDate,
        completedAt,
        order: nextOrder,
        source: existing?.source ?? 'user',
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      const nextAllTopics = existing
        ? allTopics.map((t) => (t.id === record.id ? record : t))
        : [...allTopics, record];

      topicsStore.write(nextAllTopics);

      // Touch parent subject's updatedAt timestamp
      const allSubjects = subjectsStore.read() ?? [];
      const updatedSubjects = allSubjects.map((s) =>
        s.id === input.subjectId ? { ...s, updatedAt: now } : s,
      );
      subjectsStore.write(updatedSubjects);

      return record;
    },

    async deleteTopic(topicId) {
      const allTopics = topicsStore.read() ?? [];
      const target = allTopics.find((t) => t.id === topicId);
      const remaining = allTopics.filter((t) => t.id !== topicId);

      if (target) {
        const subjectTopics = remaining
          .filter((t) => t.subjectId === target.subjectId)
          .sort((a, b) => a.order - b.order)
          .map((t, idx) => ({ ...t, order: idx }));

        const otherTopics = remaining.filter((t) => t.subjectId !== target.subjectId);
        topicsStore.write([...otherTopics, ...subjectTopics]);
      } else {
        topicsStore.write(remaining);
      }
    },

    async reorderTopics(subjectId, orderedTopicIds) {
      const allTopics = topicsStore.read() ?? [];
      const subjectTopics = allTopics.filter((t) => t.subjectId === subjectId);
      const otherTopics = allTopics.filter((t) => t.subjectId !== subjectId);
      const now = new Date().toISOString();

      const topicMap = new Map(subjectTopics.map((t) => [t.id, t]));
      const reordered: TopicRecord[] = [];

      orderedTopicIds.forEach((id, index) => {
        const found = topicMap.get(id);
        if (found) {
          reordered.push({ ...found, order: index, updatedAt: now });
          topicMap.delete(id);
        }
      });

      Array.from(topicMap.values())
        .sort((a, b) => a.order - b.order)
        .forEach((leftover) => {
          reordered.push({ ...leftover, order: reordered.length, updatedAt: now });
        });

      topicsStore.write([...otherTopics, ...reordered]);
      return reordered;
    },

    async updateTopicStatus(topicId, status) {
      const allTopics = topicsStore.read() ?? [];
      const existing = allTopics.find((t) => t.id === topicId);
      if (!existing) {
        return null;
      }

      const now = new Date().toISOString();
      const updated: TopicRecord = {
        ...existing,
        status,
        completedAt: status === 'completed' ? existing.completedAt ?? now : undefined,
        updatedAt: now,
      };

      topicsStore.write(allTopics.map((t) => (t.id === topicId ? updated : t)));

      const allSubjects = subjectsStore.read() ?? [];
      subjectsStore.write(
        allSubjects.map((s) =>
          s.id === existing.subjectId ? { ...s, updatedAt: now } : s,
        ),
      );

      return updated;
    },

    async syncFromOnboardingSubjects(
      userId,
      onboardingSubjects,
      defaultDailyTargetMinutes = 60,
    ) {
      const allSubjects = subjectsStore.read() ?? [];
      const existingUserSubjects = allSubjects.filter((s) => s.userId === userId);
      const otherUsers = allSubjects.filter((s) => s.userId !== userId);

      const existingById = new Map(existingUserSubjects.map((s) => [s.id, s]));
      const existingByName = new Map(
        existingUserSubjects.map((s) => [s.name.trim().toLowerCase(), s]),
      );

      const synced: SubjectRecord[] = onboardingSubjects.map((sub, index) => {
        const match =
          existingById.get(sub.id) ??
          existingByName.get(sub.name.trim().toLowerCase());
        return studentSubjectToSubjectRecord(
          match ? { ...sub, id: match.id } : sub,
          userId,
          index,
          defaultDailyTargetMinutes,
          match,
        );
      });

      subjectsStore.write([...otherUsers, ...synced]);
      return synced;
    },

    async getSubjectsWithMetrics(userId = DEMO_USER_ID, referenceDate = new Date()) {
      const userSubjects = ensureHydratedFromOnboarding(userId);
      const allTopics = topicsStore.read() ?? [];
      const allBlocks = (timetableBlocksStore.read() ?? []).filter((b) => b.userId === userId);
      const allSessions = (recordedSessionsStore.read() ?? []).filter((s) => s.userId === userId);
      const todayKey = formatLocalDateKey(referenceDate);

      return userSubjects.map((subject) =>
        buildSubjectMetrics(subject, allTopics, allBlocks, allSessions, todayKey),
      );
    },

    async getSubjectWithMetricsById(
      subjectId,
      userId = DEMO_USER_ID,
      referenceDate = new Date(),
    ) {
      const userSubjects = ensureHydratedFromOnboarding(userId);
      const subject = userSubjects.find((s) => s.id === subjectId);
      if (!subject) {
        return null;
      }

      const allTopics = topicsStore.read() ?? [];
      const allBlocks = (timetableBlocksStore.read() ?? []).filter((b) => b.userId === userId);
      const allSessions = (recordedSessionsStore.read() ?? []).filter((s) => s.userId === userId);
      const todayKey = formatLocalDateKey(referenceDate);

      return buildSubjectMetrics(subject, allTopics, allBlocks, allSessions, todayKey);
    },
  };
}
