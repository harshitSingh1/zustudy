import { hasUsableAnswer } from '@/services/league/knockoutReview';
import { resolveEffectiveStudentUserId } from '@/services/student/localUserOwnership';
import { create } from 'zustand';
import {
  questionTaxonomyRepository,
  quizAttemptRepository,
  revisionRepository,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import { createDefaultRevisionPreferences } from '@/services/repositories/local/localRevisionRepository';
import {
  captureMistakesFromFinalizedAttempt,
  manuallyAddQuestionToMistakeNotebook,
  toggleSavedQuestionBookmark,
} from '@/services/revision/mistakeCaptureEngine';
import {
  evaluateSpacedRepetitionReview,
  getLocalDateKeyFromIso,
  markScheduleMasteredManually,
  reopenMasteredSchedule,
  snoozeRevisionSchedule,
} from '@/services/revision/spacedRepetitionEngine';
import { buildTimetableBlocksForRevisionSelection } from '@/services/revision/revisionInsightsEngine';
import { syncEngine } from '@/services/sync/syncEngine';
import { useGamificationStore } from '@/store/useGamificationStore';
import type {
  EvaluationOutcomeStatus,
  MistakeCaptureSource,
  MistakeNotebookEntry,
  PlannerRevisionTaskSuggestion,
  QuizAttemptRecord,
  QuizQuestionSnapshot,
  RevisionPreferences,
  RevisionReviewHistoryEvent,
  RevisionReviewOutcome,
  RevisionScheduleEntry,
  SavedQuestionEntry,
  StudentQuestionResponseValue,
} from '@/types/domain';

interface RevisionState {
  notebookEntries: MistakeNotebookEntry[];
  savedQuestions: SavedQuestionEntry[];
  schedules: RevisionScheduleEntry[];
  preferences: RevisionPreferences;
  isHydrated: boolean;
  isLoading: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;
  repairKnockoutSnapshots: (userId: string, snapshots: ReadonlyMap<string, QuizQuestionSnapshot>) => Promise<void>;
  processFinalizedAttempt: (
    attempt: QuizAttemptRecord,
    todayDateKey?: string,
  ) => Promise<{
    newlyCapturedEntryIds: string[];
    updatedEntryIds: string[];
  }>;
  processEvaluatedQuestionInAttempt: (
    attempt: QuizAttemptRecord,
    questionId?: string,
    todayDateKey?: string,
  ) => Promise<{
    newlyCapturedEntryIds: string[];
    updatedEntryIds: string[];
  }>;
  syncAllHistoricalAttempts: (todayDateKey?: string) => Promise<void>;
  manuallyAddQuestionToNotebook: (params: {
    snapshot: QuizQuestionSnapshot;
    sourceAttemptId?: string | null;
    attemptTitle?: string;
    response?: StudentQuestionResponseValue | null;
    evaluationStatus?: EvaluationOutcomeStatus;
    captureSource?: MistakeCaptureSource;
    personalNote?: string;
    todayDateKey?: string;
  }) => Promise<MistakeNotebookEntry>;
  removeOrArchiveNotebookEntry: (
    entryIdOrQuestionId: string,
    mode?: 'archive' | 'restore' | 'delete',
  ) => Promise<void>;
  updatePersonalNote: (
    sourceQuestionId: string,
    personalNote: string,
  ) => Promise<void>;
  toggleSaveQuestion: (params: {
    snapshot: QuizQuestionSnapshot;
    sourceAttemptId?: string | null;
    tags?: string[];
    personalNote?: string;
  }) => Promise<boolean>;
  updateSavedQuestionTagsAndNote: (
    sourceQuestionId: string,
    updates: { tags?: string[]; personalNote?: string },
  ) => Promise<void>;
  addSavedQuestionToRevision: (
    sourceQuestionId: string,
    todayDateKey?: string,
  ) => Promise<MistakeNotebookEntry | null>;
  recordRevisionReviewOutcome: (params: {
    sourceQuestionId: string;
    outcome: RevisionReviewOutcome;
    reflectionNote?: string;
    todayDateKey?: string;
    nowIso?: string;
  }) => Promise<{
    updatedSchedule: RevisionScheduleEntry | null;
    event: RevisionReviewHistoryEvent | null;
  }>;
  snoozeSchedule: (
    sourceQuestionId: string,
    daysToSnooze: number,
    todayDateKey?: string,
  ) => Promise<void>;
  markMastered: (
    sourceQuestionId: string,
    todayDateKey?: string,
  ) => Promise<void>;
  reopenMastered: (
    sourceQuestionId: string,
    todayDateKey?: string,
  ) => Promise<void>;
  updatePreferences: (
    updates: Partial<Omit<RevisionPreferences, 'updatedAt'>>,
  ) => Promise<RevisionPreferences>;
  scheduleRevisionSuggestionsIntoTimetable: (
    suggestions: PlannerRevisionTaskSuggestion[],
    targetDateKey?: string,
  ) => Promise<{
    scheduledCount: number;
    skippedDuplicateCount: number;
  }>;
}

export const useRevisionStore = create<RevisionState>((set, get) => ({
  notebookEntries: [],
  savedQuestions: [],
  schedules: [],
  preferences: createDefaultRevisionPreferences(),
  isHydrated: false,
  isLoading: false,
  error: null,

  hydrate: async () => {
    set({ isLoading: true, error: null });
    try {
      const [
        notebookEntries,
        savedQuestions,
        schedules,
        preferences,
        attempts,
        studentSubjects,
        taxonomySnapshot,
      ] = await Promise.all([
        revisionRepository.getNotebookEntries(),
        revisionRepository.getSavedQuestions(),
        revisionRepository.getSchedules(),
        revisionRepository.getPreferences(),
        quizAttemptRepository.getAll(),
        subjectRepository.getSubjects('local-student'),
        questionTaxonomyRepository.getSnapshot(),
      ]);

      let nextEntries = notebookEntries;
      let nextSchedules = schedules;
      let nextSaved = savedQuestions;
      let mutated = false;

      if (preferences.autoCaptureMistakes && attempts.length > 0) {
        const chronologicalAttempts = [...attempts]
          .filter(
            (a) =>
              a.status === 'completed' ||
              a.status === 'expired' ||
              a.status === 'in_progress' ||
              a.status === 'paused',
          )
          .sort((a, b) =>
            (a.submittedAt || a.updatedAt).localeCompare(
              b.submittedAt || b.updatedAt,
            ),
          );

        for (const attempt of chronologicalAttempts) {
          const result = captureMistakesFromFinalizedAttempt({
            attempt,
            existingEntries: nextEntries,
            existingSchedules: nextSchedules,
            existingSaved: nextSaved,
            preferences,
            studentSubjects,
            taxonomySubjects: taxonomySnapshot.subjects,
            allowInProgressEvaluated: true,
            makeNewMistakesDueToday: true,
          });
          if (
            result.newlyCapturedEntryIds.length > 0 ||
            result.updatedEntryIds.length > 0
          ) {
            nextEntries = result.entries;
            nextSchedules = result.schedules;
            nextSaved = result.saved;
            mutated = true;
          }
        }
      }

      if (mutated) {
        await Promise.all([
          revisionRepository.saveNotebookEntries(nextEntries),
          revisionRepository.saveSchedules(nextSchedules),
          revisionRepository.saveSavedQuestions(nextSaved),
        ]);
      }

      set({
        notebookEntries: nextEntries,
        savedQuestions: nextSaved,
        schedules: nextSchedules,
        preferences,
        isHydrated: true,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to load revision centre data',
      });
    }
  },

  repairKnockoutSnapshots: async (userId, snapshots) => {
    if (resolveEffectiveStudentUserId() !== userId || !snapshots.size) return;
    const [entries,saved] = await Promise.all([revisionRepository.getNotebookEntries(),revisionRepository.getSavedQuestions()]);
    if (resolveEffectiveStudentUserId() !== userId) return;
    const changedEntries: MistakeNotebookEntry[] = [];
    const changedSaved: SavedQuestionEntry[] = [];
    const repair = <T extends MistakeNotebookEntry | SavedQuestionEntry>(item: T): T => {
      if (hasUsableAnswer(item.questionSnapshot)) return item;
      const snapshot = snapshots.get(item.sourceQuestionId);
      if (!snapshot || !hasUsableAnswer(snapshot) || snapshot.questionId !== item.questionSnapshot.questionId) return item;
      return {...item,questionSnapshot:snapshot,updatedAt:new Date().toISOString()};
    };
    const nextEntries=entries.map(e=>{const next=repair(e);if(next!==e)changedEntries.push(next);return next;});
    const nextSaved=saved.map(e=>{const next=repair(e);if(next!==e)changedSaved.push(next);return next;});
    if (!changedEntries.length && !changedSaved.length) return;
    await Promise.all([
      changedEntries.length ? revisionRepository.saveNotebookEntries(nextEntries) : Promise.resolve(),
      changedSaved.length ? revisionRepository.saveSavedQuestions(nextSaved) : Promise.resolve(),
    ]);
    if (resolveEffectiveStudentUserId() !== userId) return;
    set({notebookEntries:nextEntries,savedQuestions:nextSaved});
    try {
      for (const item of changedEntries) {
        if (resolveEffectiveStudentUserId() !== userId) return;
        await syncEngine.trackMutation('mistake',item.id,'UPDATE',item as unknown as Record<string,unknown>);
      }
      for (const item of changedSaved) {
        if (resolveEffectiveStudentUserId() !== userId) return;
        await syncEngine.trackMutation('saved_question',item.id,'UPDATE',item as unknown as Record<string,unknown>);
      }
    } catch { /* preserve local repair */ }
  },

  refresh: async () => {
    const [notebookEntries, savedQuestions, schedules, preferences] =
      await Promise.all([
        revisionRepository.getNotebookEntries(),
        revisionRepository.getSavedQuestions(),
        revisionRepository.getSchedules(),
        revisionRepository.getPreferences(),
      ]);
    set({
      notebookEntries,
      savedQuestions,
      schedules,
      preferences,
      isHydrated: true,
    });
  },

  processFinalizedAttempt: async (attempt, todayDateKey) => {
    const [
      existingEntries,
      existingSchedules,
      existingSaved,
      preferences,
      studentSubjects,
      taxonomySnapshot,
    ] = await Promise.all([
      revisionRepository.getNotebookEntries(),
      revisionRepository.getSchedules(),
      revisionRepository.getSavedQuestions(),
      revisionRepository.getPreferences(),
      subjectRepository.getSubjects('local-student'),
      questionTaxonomyRepository.getSnapshot(),
    ]);

    const result = captureMistakesFromFinalizedAttempt({
      attempt,
      existingEntries,
      existingSchedules,
      existingSaved,
      preferences,
      studentSubjects,
      taxonomySubjects: taxonomySnapshot.subjects,
      todayDateKey: todayDateKey ?? getLocalDateKeyFromIso(new Date()),
      makeNewMistakesDueToday: true,
    });

    if (
      result.newlyCapturedEntryIds.length > 0 ||
      result.updatedEntryIds.length > 0 ||
      result.entries !== existingEntries
    ) {
      await Promise.all([
        revisionRepository.saveNotebookEntries(result.entries),
        revisionRepository.saveSchedules(result.schedules),
        revisionRepository.saveSavedQuestions(result.saved),
      ]);
      try {
        for (const id of [...result.newlyCapturedEntryIds, ...result.updatedEntryIds]) {
          const entry = result.entries.find((e) => e.id === id);
          if (entry) {
            await syncEngine.trackMutation('mistake', entry.id, 'UPDATE', entry as unknown as Record<string, unknown>);
          }
          const sched = result.schedules.find((s) => s.notebookEntryId === id);
          if (sched) {
            await syncEngine.trackMutation('revision_schedule', sched.id, 'UPDATE', sched as unknown as Record<string, unknown>);
          }
        }
      } catch {
        // Non-fatal
      }
      set({
        notebookEntries: result.entries,
        schedules: result.schedules,
        savedQuestions: result.saved,
        preferences,
        isHydrated: true,
      });
    }

    return {
      newlyCapturedEntryIds: result.newlyCapturedEntryIds,
      updatedEntryIds: result.updatedEntryIds,
    };
  },

  processEvaluatedQuestionInAttempt: async (attempt, questionId, todayDateKey) => {
    const [
      existingEntries,
      existingSchedules,
      existingSaved,
      preferences,
      studentSubjects,
      taxonomySnapshot,
    ] = await Promise.all([
      revisionRepository.getNotebookEntries(),
      revisionRepository.getSchedules(),
      revisionRepository.getSavedQuestions(),
      revisionRepository.getPreferences(),
      subjectRepository.getSubjects('local-student'),
      questionTaxonomyRepository.getSnapshot(),
    ]);

    const result = captureMistakesFromFinalizedAttempt({
      attempt,
      existingEntries,
      existingSchedules,
      existingSaved,
      preferences,
      studentSubjects,
      taxonomySubjects: taxonomySnapshot.subjects,
      todayDateKey: todayDateKey ?? getLocalDateKeyFromIso(new Date()),
      allowInProgressEvaluated: true,
      makeNewMistakesDueToday: true,
      targetQuestionIds: questionId ? [questionId] : undefined,
    });

    if (
      result.newlyCapturedEntryIds.length > 0 ||
      result.updatedEntryIds.length > 0 ||
      result.entries !== existingEntries
    ) {
      await Promise.all([
        revisionRepository.saveNotebookEntries(result.entries),
        revisionRepository.saveSchedules(result.schedules),
        revisionRepository.saveSavedQuestions(result.saved),
      ]);
      try {
        for (const id of [...result.newlyCapturedEntryIds, ...result.updatedEntryIds]) {
          const entry = result.entries.find((e) => e.id === id);
          if (entry) {
            await syncEngine.trackMutation('mistake', entry.id, 'UPDATE', entry as unknown as Record<string, unknown>);
          }
          const sched = result.schedules.find((s) => s.notebookEntryId === id);
          if (sched) {
            await syncEngine.trackMutation('revision_schedule', sched.id, 'UPDATE', sched as unknown as Record<string, unknown>);
          }
        }
      } catch {
        // Non-fatal
      }
      set({
        notebookEntries: result.entries,
        schedules: result.schedules,
        savedQuestions: result.saved,
        preferences,
        isHydrated: true,
      });
    }

    return {
      newlyCapturedEntryIds: result.newlyCapturedEntryIds,
      updatedEntryIds: result.updatedEntryIds,
    };
  },

  syncAllHistoricalAttempts: async (todayDateKey) => {
    const attempts = await quizAttemptRepository.getAll();
    const finalized = [...attempts]
      .filter((a) => a.status === 'completed' || a.status === 'expired')
      .sort((a, b) =>
        (a.submittedAt || a.updatedAt).localeCompare(
          b.submittedAt || b.updatedAt,
        ),
      );
    for (const attempt of finalized) {
      await get().processFinalizedAttempt(attempt, todayDateKey);
    }
  },

  manuallyAddQuestionToNotebook: async (params) => {
    const [
      existingEntries,
      existingSchedules,
      existingSaved,
      preferences,
      studentSubjects,
      taxonomySnapshot,
    ] = await Promise.all([
      revisionRepository.getNotebookEntries(),
      revisionRepository.getSchedules(),
      revisionRepository.getSavedQuestions(),
      revisionRepository.getPreferences(),
      subjectRepository.getSubjects('local-student'),
      questionTaxonomyRepository.getSnapshot(),
    ]);

    const result = manuallyAddQuestionToMistakeNotebook({
      ...params,
      existingEntries,
      existingSchedules,
      existingSaved,
      preferences,
      studentSubjects,
      taxonomySubjects: taxonomySnapshot.subjects,
    });

    await Promise.all([
      revisionRepository.saveNotebookEntries(result.entries),
      revisionRepository.saveSchedules(result.schedules),
      revisionRepository.saveSavedQuestions(result.saved),
    ]);
    try {
      await syncEngine.trackMutation('mistake', result.entry.id, 'UPDATE', result.entry as unknown as Record<string, unknown>);
      const linkedSchedule = result.schedules.find((s) => s.sourceQuestionId === result.entry.sourceQuestionId);
      if (linkedSchedule) {
        await syncEngine.trackMutation('revision_schedule', linkedSchedule.id, 'UPDATE', linkedSchedule as unknown as Record<string, unknown>);
      }
    } catch {
      // Non-fatal
    }

    set({
      notebookEntries: result.entries,
      schedules: result.schedules,
      savedQuestions: result.saved,
      preferences,
      isHydrated: true,
    });

    return result.entry;
  },

  removeOrArchiveNotebookEntry: async (
    entryIdOrQuestionId,
    mode = 'archive',
  ) => {
    const [entries, schedules, saved] = await Promise.all([
      revisionRepository.getNotebookEntries(),
      revisionRepository.getSchedules(),
      revisionRepository.getSavedQuestions(),
    ]);
    const nowIso = new Date().toISOString();
    const todayDateKey = getLocalDateKeyFromIso(nowIso);

    const target = entries.find(
      (e) =>
        e.id === entryIdOrQuestionId ||
        e.sourceQuestionId === entryIdOrQuestionId,
    );
    if (!target) return;

    let nextEntries: MistakeNotebookEntry[];
    let nextSchedules: RevisionScheduleEntry[];
    let nextSaved = saved;

    if (mode === 'delete') {
      nextEntries = entries.filter((e) => e.id !== target.id);
      nextSchedules = schedules.filter(
        (s) => s.sourceQuestionId !== target.sourceQuestionId,
      );
      nextSaved = saved.map((s) =>
        s.sourceQuestionId === target.sourceQuestionId
          ? {
              ...s,
              linkedNotebookEntryId: null,
              linkedScheduleId: null,
              updatedAt: nowIso,
            }
          : s,
      );
    } else if (mode === 'restore') {
      nextEntries = entries.map((e) =>
        e.id === target.id
          ? { ...e, archivedAt: null, updatedAt: nowIso }
          : e,
      );
      nextSchedules = schedules.map((s) =>
        s.sourceQuestionId === target.sourceQuestionId
          ? {
              ...s,
              status: s.dueDate <= todayDateKey ? 'due' : 'upcoming',
              updatedAt: nowIso,
            }
          : s,
      );
    } else {
      // archive
      nextEntries = entries.map((e) =>
        e.id === target.id
          ? { ...e, archivedAt: nowIso, updatedAt: nowIso }
          : e,
      );
      nextSchedules = schedules.map((s) =>
        s.sourceQuestionId === target.sourceQuestionId
          ? { ...s, status: 'archived', updatedAt: nowIso }
          : s,
      );
    }

    await Promise.all([
      revisionRepository.saveNotebookEntries(nextEntries),
      revisionRepository.saveSchedules(nextSchedules),
      revisionRepository.saveSavedQuestions(nextSaved),
    ]);

    set({
      notebookEntries: nextEntries,
      schedules: nextSchedules,
      savedQuestions: nextSaved,
    });
  },

  updatePersonalNote: async (sourceQuestionId, personalNote) => {
    const [entries, saved] = await Promise.all([
      revisionRepository.getNotebookEntries(),
      revisionRepository.getSavedQuestions(),
    ]);
    const nowIso = new Date().toISOString();

    const nextEntries = entries.map((e) =>
      e.sourceQuestionId === sourceQuestionId || e.id === sourceQuestionId
        ? { ...e, personalNote, updatedAt: nowIso }
        : e,
    );
    const nextSaved = saved.map((s) =>
      s.sourceQuestionId === sourceQuestionId || s.id === sourceQuestionId
        ? { ...s, personalNote, updatedAt: nowIso }
        : s,
    );

    await Promise.all([
      revisionRepository.saveNotebookEntries(nextEntries),
      revisionRepository.saveSavedQuestions(nextSaved),
    ]);

    set({
      notebookEntries: nextEntries,
      savedQuestions: nextSaved,
    });
  },

  toggleSaveQuestion: async (params) => {
    if (!hasUsableAnswer(params.snapshot)) return false;
    const [
      existingSaved,
      existingEntries,
      studentSubjects,
      taxonomySnapshot,
    ] = await Promise.all([
      revisionRepository.getSavedQuestions(),
      revisionRepository.getNotebookEntries(),
      subjectRepository.getSubjects('local-student'),
      questionTaxonomyRepository.getSnapshot(),
    ]);

    const result = toggleSavedQuestionBookmark({
      ...params,
      existingSaved,
      existingEntries,
      studentSubjects,
      taxonomySubjects: taxonomySnapshot.subjects,
    });

    await Promise.all([
      revisionRepository.saveSavedQuestions(result.saved),
      revisionRepository.saveNotebookEntries(result.entries),
    ]);
    try {
      if (result.isSaved) {
        const savedItem = result.saved.find((s) => s.sourceQuestionId === params.snapshot.questionId);
        if (savedItem) {
          await syncEngine.trackMutation('saved_question', savedItem.id, 'CREATE', savedItem as unknown as Record<string, unknown>);
        }
      } else {
        const deletedSaved = existingSaved.find((s) => s.sourceQuestionId === params.snapshot.questionId);
        if (deletedSaved) {
          await syncEngine.trackMutation('saved_question', deletedSaved.id, 'DELETE', null);
        }
      }
    } catch {
      // Non-fatal
    }

    set({
      savedQuestions: result.saved,
      notebookEntries: result.entries,
      isHydrated: true,
    });

    return result.isSaved;
  },

  updateSavedQuestionTagsAndNote: async (sourceQuestionId, updates) => {
    const [saved, entries] = await Promise.all([
      revisionRepository.getSavedQuestions(),
      revisionRepository.getNotebookEntries(),
    ]);
    const nowIso = new Date().toISOString();

    const nextSaved = saved.map((s) => {
      if (s.sourceQuestionId !== sourceQuestionId && s.id !== sourceQuestionId) {
        return s;
      }
      return {
        ...s,
        tags: updates.tags !== undefined ? updates.tags : s.tags,
        personalNote:
          updates.personalNote !== undefined
            ? updates.personalNote
            : s.personalNote,
        updatedAt: nowIso,
      };
    });

    const nextEntries =
      updates.personalNote !== undefined
        ? entries.map((e) =>
            e.sourceQuestionId === sourceQuestionId
              ? { ...e, personalNote: updates.personalNote!, updatedAt: nowIso }
              : e,
          )
        : entries;

    await Promise.all([
      revisionRepository.saveSavedQuestions(nextSaved),
      revisionRepository.saveNotebookEntries(nextEntries),
    ]);

    set({
      savedQuestions: nextSaved,
      notebookEntries: nextEntries,
    });
  },

  addSavedQuestionToRevision: async (sourceQuestionId, todayDateKey) => {
    const saved = await revisionRepository.getSavedQuestions();
    const targetSaved = saved.find(
      (s) =>
        s.sourceQuestionId === sourceQuestionId || s.id === sourceQuestionId,
    );
    if (!targetSaved) return null;

    return get().manuallyAddQuestionToNotebook({
      snapshot: targetSaved.questionSnapshot,
      sourceAttemptId: targetSaved.sourceAttemptId ?? null,
      attemptTitle: 'Added from Saved Questions',
      captureSource: 'manual_from_saved',
      personalNote: targetSaved.personalNote,
      todayDateKey,
    });
  },

  recordRevisionReviewOutcome: async (params) => {
    const [entries, schedules, preferences] = await Promise.all([
      revisionRepository.getNotebookEntries(),
      revisionRepository.getSchedules(),
      revisionRepository.getPreferences(),
    ]);

    const targetSchedule = schedules.find(
      (s) =>
        s.sourceQuestionId === params.sourceQuestionId ||
        s.notebookEntryId === params.sourceQuestionId ||
        s.id === params.sourceQuestionId,
    );

    if (!targetSchedule) {
      return { updatedSchedule: null, event: null };
    }

    const { updatedSchedule, event, wasDuplicateClick } =
      evaluateSpacedRepetitionReview({
        schedule: targetSchedule,
        outcome: params.outcome,
        todayDateKey: params.todayDateKey,
        nowIso: params.nowIso,
        intervalSequenceDays: preferences.intervalSequenceDays,
        reflectionNote: params.reflectionNote,
      });

    if (wasDuplicateClick) {
      return { updatedSchedule, event: null };
    }

    const nextSchedules = schedules.map((s) =>
      s.id === updatedSchedule.id ? updatedSchedule : s,
    );

    const nextEntries = entries.map((e) =>
      e.sourceQuestionId === updatedSchedule.sourceQuestionId
        ? {
            ...e,
            updatedAt: updatedSchedule.updatedAt,
            personalNote: params.reflectionNote?.trim()
              ? e.personalNote
                ? `${e.personalNote}\n${params.reflectionNote.trim()}`
                : params.reflectionNote.trim()
              : e.personalNote,
          }
        : e,
    );

    await Promise.all([
      revisionRepository.saveSchedules(nextSchedules),
      revisionRepository.saveNotebookEntries(nextEntries),
    ]);
    try {
      await syncEngine.trackMutation('revision_schedule', updatedSchedule.id, 'UPDATE', updatedSchedule as unknown as Record<string, unknown>);
      const updatedEntry = nextEntries.find((e) => e.sourceQuestionId === updatedSchedule.sourceQuestionId);
      if (updatedEntry) {
        await syncEngine.trackMutation('mistake', updatedEntry.id, 'UPDATE', updatedEntry as unknown as Record<string, unknown>);
      }
    } catch {
      // Non-fatal
    }

    set({
      schedules: nextSchedules,
      notebookEntries: nextEntries,
    });

    const { useConsistencyStore } = await import('@/store/useConsistencyStore');
    await useConsistencyStore.getState().refreshConsistencyModule(true);
    void useGamificationStore.getState().hydrateAndSync({ emitNotifications: true });

    return { updatedSchedule, event };
  },

  snoozeSchedule: async (sourceQuestionId, daysToSnooze, todayDateKey) => {
    const schedules = await revisionRepository.getSchedules();
    const nowIso = new Date().toISOString();
    const effectiveToday = todayDateKey ?? getLocalDateKeyFromIso(nowIso);

    const nextSchedules = schedules.map((s) =>
      s.sourceQuestionId === sourceQuestionId ||
      s.notebookEntryId === sourceQuestionId
        ? snoozeRevisionSchedule(s, daysToSnooze, effectiveToday, nowIso)
        : s,
    );

    await revisionRepository.saveSchedules(nextSchedules);
    set({ schedules: nextSchedules });
  },

  markMastered: async (sourceQuestionId, todayDateKey) => {
    const [schedules, preferences] = await Promise.all([
      revisionRepository.getSchedules(),
      revisionRepository.getPreferences(),
    ]);
    const nowIso = new Date().toISOString();
    const effectiveToday = todayDateKey ?? getLocalDateKeyFromIso(nowIso);

    const nextSchedules = schedules.map((s) =>
      s.sourceQuestionId === sourceQuestionId ||
      s.notebookEntryId === sourceQuestionId
        ? markScheduleMasteredManually(
            s,
            effectiveToday,
            preferences.intervalSequenceDays,
            nowIso,
          )
        : s,
    );

    await revisionRepository.saveSchedules(nextSchedules);
    set({ schedules: nextSchedules });
    void useGamificationStore.getState().hydrateAndSync({ emitNotifications: true });
  },

  reopenMastered: async (sourceQuestionId, todayDateKey) => {
    const [schedules, preferences] = await Promise.all([
      revisionRepository.getSchedules(),
      revisionRepository.getPreferences(),
    ]);
    const nowIso = new Date().toISOString();
    const effectiveToday = todayDateKey ?? getLocalDateKeyFromIso(nowIso);

    const nextSchedules = schedules.map((s) =>
      s.sourceQuestionId === sourceQuestionId ||
      s.notebookEntryId === sourceQuestionId
        ? reopenMasteredSchedule(
            s,
            effectiveToday,
            preferences.intervalSequenceDays,
            nowIso,
          )
        : s,
    );

    await revisionRepository.saveSchedules(nextSchedules);
    set({ schedules: nextSchedules });
  },

  updatePreferences: async (updates) => {
    const current = await revisionRepository.getPreferences();
    const nextPrefs: RevisionPreferences = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await revisionRepository.savePreferences(nextPrefs);
    set({ preferences: nextPrefs });
    return nextPrefs;
  },

  scheduleRevisionSuggestionsIntoTimetable: async (
    suggestions,
    targetDateKey,
  ) => {
    const [existingBlocks, studentSubjects] = await Promise.all([
      timetableRepository.getMasterBlocks(),
      subjectRepository.getSubjects('local-student'),
    ]);

    const { newBlocks, skippedDuplicateSuggestionIds } =
      buildTimetableBlocksForRevisionSelection({
        selectedSuggestions: suggestions,
        existingBlocks,
        studentSubjects,
        targetDateKey,
      });

    if (newBlocks.length > 0) {
      await timetableRepository.saveMasterBlocks([
        ...existingBlocks,
        ...newBlocks,
      ]);
      for (const blk of newBlocks) {
        try {
          await syncEngine.trackMutation('timetable', blk.id, 'CREATE', blk as unknown as Record<string, unknown>);
        } catch {
          // Non-fatal
        }
      }
    }

    return {
      scheduledCount: newBlocks.length,
      skippedDuplicateCount: skippedDuplicateSuggestionIds.length,
    };
  },
}));
