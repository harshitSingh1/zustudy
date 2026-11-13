import { DEMO_USER_ID } from '@/lib/constants/app';
import { generateId } from '@/lib/utils/id';
import type { VersionedStore } from '@/services/storage/versionedStore';
import { createDefaultFocusPreferences } from '@/services/focus/timerEngine';
import {
  addDaysToDateKey,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import type { FocusSessionRepository } from '@/services/repositories/interfaces/FocusSessionRepository';
import type {
  ActiveFocusTimerRecord,
  FocusSessionHistoryFilter,
  FocusSessionHistorySummary,
  FocusTimerPreferences,
  RecordedStudySession,
  StudentOnboardingProfile,
  SubjectRecord,
  TimetableSessionBlock,
  TopicRecord,
} from '@/types/domain';

export interface LocalFocusSessionRepositoryDeps {
  activeTimerStore: VersionedStore<ActiveFocusTimerRecord | null>;
  preferencesStore: VersionedStore<FocusTimerPreferences>;
  recordedSessionsStore: VersionedStore<RecordedStudySession[]>;
  timetableBlocksStore: VersionedStore<TimetableSessionBlock[]>;
  subjectsStore: VersionedStore<SubjectRecord[]>;
  topicsStore: VersionedStore<TopicRecord[]>;
  onboardingProfileStore: VersionedStore<StudentOnboardingProfile>;
}

function updateLinkedTimetableSessionStatus(
  timetableBlocksStore: VersionedStore<TimetableSessionBlock[]>,
  timetableBlockId: string,
  nextStatus: 'completed' | 'in_progress',
): void {
  const blocks = timetableBlocksStore.read() ?? [];
  if (blocks.length === 0) return;

  const nowIso = new Date().toISOString();
  const occMatch = timetableBlockId.match(/^(.+)_occ_(\d{4}-\d{2}-\d{2})$/);
  const masterId = occMatch ? occMatch[1] : timetableBlockId;
  const occDate = occMatch ? occMatch[2] : null;

  let changed = false;
  const updated = blocks.map((block) => {
    if (block.id !== masterId) {
      return block;
    }
    changed = true;
    if (
      occDate &&
      block.recurrence &&
      block.recurrence.frequency !== 'none'
    ) {
      const existingOverrides = block.overrides ?? {};
      const prevOverride = existingOverrides[occDate] ?? {
        originalDate: occDate,
      };
      return {
        ...block,
        overrides: {
          ...existingOverrides,
          [occDate]: {
            ...prevOverride,
            status: nextStatus,
            updatedAt: nowIso,
          },
        },
        updatedAt: nowIso,
      };
    }

    return {
      ...block,
      status: nextStatus,
      updatedAt: nowIso,
    };
  });

  if (changed) {
    timetableBlocksStore.write(updated);
  }
}

export function createLocalFocusSessionRepository(
  deps: LocalFocusSessionRepositoryDeps,
): FocusSessionRepository {
  const {
    activeTimerStore,
    preferencesStore,
    recordedSessionsStore,
    timetableBlocksStore,
    subjectsStore,
    topicsStore,
    onboardingProfileStore,
  } = deps;

  function ensurePreferences(): FocusTimerPreferences {
    const existing = preferencesStore.read();
    if (existing) {
      return existing;
    }
    const profile = onboardingProfileStore.read();
    const seeded = createDefaultFocusPreferences(profile);
    preferencesStore.write(seeded);
    return seeded;
  }

  function getSortedSessions(): RecordedStudySession[] {
    const raw = recordedSessionsStore.read() ?? [];
    const subjects = subjectsStore.read() ?? [];
    const topics = topicsStore.read() ?? [];

    const enriched = raw.map((session) => {
      const subjectMatch = subjects.find((s) => s.id === session.subjectId);
      const topicMatch = session.topicId
        ? topics.find((t) => t.id === session.topicId)
        : undefined;
      return {
        ...session,
        subjectName: session.subjectName || subjectMatch?.name,
        topicTitle: session.topicTitle || topicMatch?.name,
        focusedSeconds:
          session.focusedSeconds ?? Math.floor(session.activeMs / 1000),
      };
    });

    return [...enriched].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }

  function applyFilter(
    sessions: RecordedStudySession[],
    filter?: FocusSessionHistoryFilter,
  ): RecordedStudySession[] {
    if (!filter) return sessions;

    return sessions.filter((session) => {
      if (
        filter.subjectId &&
        filter.subjectId !== 'all' &&
        session.subjectId !== filter.subjectId
      ) {
        return false;
      }

      if (
        filter.recordingMethod &&
        filter.recordingMethod !== 'all' &&
        session.recordingMethod !== filter.recordingMethod
      ) {
        return false;
      }

      if (filter.dateFrom && session.localDate < filter.dateFrom) {
        return false;
      }

      if (filter.dateTo && session.localDate > filter.dateTo) {
        return false;
      }

      if (filter.searchQuery && filter.searchQuery.trim().length > 0) {
        const q = filter.searchQuery.trim().toLowerCase();
        const haystack = [
          session.sessionTitle ?? '',
          session.subjectName ?? '',
          session.topicTitle ?? '',
          session.notes ?? '',
          session.localDate,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }

  return {
    async getActiveTimer() {
      return activeTimerStore.read() ?? null;
    },

    async saveActiveTimer(record) {
      const next: ActiveFocusTimerRecord = {
        ...record,
        updatedAt: new Date().toISOString(),
      };
      activeTimerStore.write(next);
      return next;
    },

    async clearActiveTimer() {
      activeTimerStore.clear();
    },

    async getPreferences() {
      return ensurePreferences();
    },

    async savePreferences(patch) {
      const current = ensurePreferences();
      const updated: FocusTimerPreferences = {
        ...current,
        ...patch,
        pomodoro: {
          ...current.pomodoro,
          ...(patch.pomodoro ?? {}),
        },
        updatedAt: new Date().toISOString(),
      };
      preferencesStore.write(updated);
      return updated;
    },

    async getRecordedSessions(filter) {
      const sorted = getSortedSessions();
      return applyFilter(sorted, filter);
    },

    async saveFocusSession(input) {
      const current = recordedSessionsStore.read() ?? [];
      const sessionId = input.id?.trim() || `study-session-${generateId()}`;

      // Strictly idempotent: if this focus session ID was already saved, return the existing record without duplicating or overwriting
      const existingIndex = current.findIndex((item) => item.id === sessionId);
      if (existingIndex >= 0) {
        return current[existingIndex];
      }

      const profile = onboardingProfileStore.read();
      const subjects = subjectsStore.read() ?? [];
      const topics = topicsStore.read() ?? [];
      const subjectMatch = subjects.find((s) => s.id === input.subjectId);
      const topicMatch = input.topicId
        ? topics.find((t) => t.id === input.topicId)
        : undefined;

      const nowIso = new Date().toISOString();
      const activeMs = Math.max(0, Math.round(input.activeMs));
      const focusedSeconds = Math.floor(activeMs / 1000);
      const pausedMs = Math.max(0, Math.round(input.pausedMs ?? 0));
      const breakMs = Math.max(0, Math.round(input.breakMs ?? 0));
      const totalElapsedMs = activeMs + pausedMs + breakMs;
      const localDate =
        input.localDate ||
        formatLocalDateKey(new Date(input.endedAt || nowIso));

      const record: RecordedStudySession = {
        id: sessionId,
        userId: profile?.userId ?? DEMO_USER_ID,
        localDate,
        subjectId: input.subjectId,
        subjectName: input.subjectName || subjectMatch?.name || 'Study Session',
        topicId: input.topicId,
        topicTitle: input.topicTitle || topicMatch?.name,
        timetableBlockId: input.timetableBlockId,
        sessionTitle:
          input.sessionTitle?.trim() ||
          input.topicTitle ||
          input.subjectName ||
          subjectMatch?.name ||
          'Focus Session',
        sessionType: input.sessionType ?? 'study',
        timerMode: input.timerMode ?? 'stopwatch',
        plannedMinutes: input.plannedMinutes,
        recordingMethod: input.recordingMethod,
        status: input.status,
        activeMs,
        focusedSeconds,
        totalElapsedMs,
        pausedMs,
        breakMs,
        pauseCount: input.pauseCount ?? 0,
        completedPomodoroCycles: input.completedPomodoroCycles ?? 0,
        notes: input.notes?.trim() || undefined,
        startedAt: input.startedAt,
        endedAt: input.endedAt,
        createdAt: nowIso,
        updatedAt: nowIso,
        source: 'user',
      };

      const nextList = [...current, record];
      recordedSessionsStore.write(nextList);

      // Update associated timetable block if linked
      if (input.timetableBlockId) {
        updateLinkedTimetableSessionStatus(
          timetableBlocksStore,
          input.timetableBlockId,
          input.markTimetableSessionCompleted ? 'completed' : 'in_progress',
        );
      }

      // If topic was studied and is still 'not_started', advance it to 'in_progress'
      if (input.topicId && activeMs >= 60_000) {
        const allTopics = topicsStore.read() ?? [];
        const topicIdx = allTopics.findIndex((t) => t.id === input.topicId);
        if (topicIdx >= 0 && allTopics[topicIdx].status === 'not_started') {
          const nextTopics = [...allTopics];
          nextTopics[topicIdx] = {
            ...nextTopics[topicIdx],
            status: 'in_progress',
            updatedAt: nowIso,
          };
          topicsStore.write(nextTopics);
        }
      }

      return record;
    },

    async updateRecordedSession(input) {
      const current = recordedSessionsStore.read() ?? [];
      const index = current.findIndex((s) => s.id === input.id);
      if (index < 0) return null;

      const prev = current[index];
      const subjects = subjectsStore.read() ?? [];
      const topics = topicsStore.read() ?? [];

      const nextSubjectId = input.subjectId ?? prev.subjectId;
      const subjectMatch = subjects.find((s) => s.id === nextSubjectId);
      const nextTopicId =
        input.topicId !== undefined ? input.topicId : prev.topicId;
      const topicMatch = nextTopicId
        ? topics.find((t) => t.id === nextTopicId)
        : undefined;

      const nextActiveMs =
        input.activeMs !== undefined
          ? Math.max(60_000, Math.round(input.activeMs))
          : prev.activeMs;
      const nowIso = new Date().toISOString();

      const updated: RecordedStudySession = {
        ...prev,
        subjectId: nextSubjectId,
        subjectName:
          input.subjectName ?? subjectMatch?.name ?? prev.subjectName,
        topicId: nextTopicId || undefined,
        topicTitle: nextTopicId
          ? input.topicTitle ?? topicMatch?.name ?? prev.topicTitle
          : undefined,
        sessionTitle:
          input.sessionTitle !== undefined
            ? input.sessionTitle.trim() || prev.sessionTitle
            : prev.sessionTitle,
        activeMs: nextActiveMs,
        focusedSeconds: Math.floor(nextActiveMs / 1000),
        notes:
          input.notes !== undefined
            ? input.notes.trim() || undefined
            : prev.notes,
        localDate: input.localDate ?? prev.localDate,
        updatedAt: nowIso,
      };

      const nextList = [...current];
      nextList[index] = updated;
      recordedSessionsStore.write(nextList);
      return updated;
    },

    async deleteRecordedSession(sessionId) {
      const current = recordedSessionsStore.read() ?? [];
      const next = current.filter((item) => item.id !== sessionId);
      recordedSessionsStore.write(next);
    },

    async getTimetableSessionActualSummary(timetableSessionId, plannedMinutes) {
      const allSessions = getSortedSessions();
      const occMatch = timetableSessionId.match(
        /^(.+)_occ_(\d{4}-\d{2}-\d{2})$/,
      );
      const masterId = occMatch ? occMatch[1] : timetableSessionId;
      const occDate = occMatch ? occMatch[2] : null;

      const matching = allSessions.filter((s) => {
        if (!s.timetableBlockId) return false;
        if (s.timetableBlockId === timetableSessionId) return true;
        if (
          occDate &&
          s.timetableBlockId === masterId &&
          s.localDate === occDate
        ) {
          return true;
        }
        return false;
      });

      const recordedFocusMs = matching.reduce((sum, s) => sum + s.activeMs, 0);
      const recordedFocusMinutes =
        recordedFocusMs > 0
          ? Math.max(1, Math.round(recordedFocusMs / 60_000))
          : 0;
      const remainingMinutes = Math.max(
        0,
        plannedMinutes - recordedFocusMinutes,
      );
      const differenceMinutes = recordedFocusMinutes - plannedMinutes;

      return {
        timetableSessionId,
        plannedMinutes,
        recordedFocusMinutes,
        recordedFocusMs,
        remainingMinutes,
        differenceMinutes,
        sessionsCount: matching.length,
        sessions: matching,
      };
    },

    computeHistorySummary(
      allSessions,
      filteredSessions,
      referenceDate = new Date(),
    ): FocusSessionHistorySummary {
      const todayKey = formatLocalDateKey(referenceDate);
      const weekStartKey = addDaysToDateKey(todayKey, -6);

      const todaySessions = allSessions.filter((s) => s.localDate === todayKey);
      const todayTimerMs = todaySessions
        .filter((s) => s.recordingMethod === 'timer')
        .reduce((acc, s) => acc + s.activeMs, 0);
      const todayManualMs = todaySessions
        .filter((s) => s.recordingMethod === 'manual')
        .reduce((acc, s) => acc + s.activeMs, 0);

      const weekSessions = allSessions.filter(
        (s) => s.localDate >= weekStartKey && s.localDate <= todayKey,
      );
      const weekTimerMs = weekSessions
        .filter((s) => s.recordingMethod === 'timer')
        .reduce((acc, s) => acc + s.activeMs, 0);
      const weekManualMs = weekSessions
        .filter((s) => s.recordingMethod === 'manual')
        .reduce((acc, s) => acc + s.activeMs, 0);

      const filteredTimerMs = filteredSessions
        .filter((s) => s.recordingMethod === 'timer')
        .reduce((acc, s) => acc + s.activeMs, 0);
      const filteredManualMs = filteredSessions
        .filter((s) => s.recordingMethod === 'manual')
        .reduce((acc, s) => acc + s.activeMs, 0);

      const todayTimerMinutes = Math.round(todayTimerMs / 60_000);
      const todayManualMinutes = Math.round(todayManualMs / 60_000);
      const weeklyTimerMinutes = Math.round(weekTimerMs / 60_000);
      const weeklyManualMinutes = Math.round(weekManualMs / 60_000);
      const filteredTimerMinutes = Math.round(filteredTimerMs / 60_000);
      const filteredManualMinutes = Math.round(filteredManualMs / 60_000);

      return {
        todayDate: todayKey,
        todayTimerMinutes,
        todayManualMinutes,
        todayTotalMinutes: todayTimerMinutes + todayManualMinutes,
        todaySessionsCount: todaySessions.length,
        weeklyTimerMinutes,
        weeklyManualMinutes,
        weeklyTotalMinutes: weeklyTimerMinutes + weeklyManualMinutes,
        weeklySessionsCount: weekSessions.length,
        filteredTotalMinutes: filteredTimerMinutes + filteredManualMinutes,
        filteredTimerMinutes,
        filteredManualMinutes,
        filteredSessionsCount: filteredSessions.length,
      };
    },
  };
}
