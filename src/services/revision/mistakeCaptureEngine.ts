import {
  evaluateQuestionResponse,
  formatStudentResponseText,
} from '@/services/practice/answerEvaluator';
import {
  computeInitialRevisionSchedule,
  getLocalDateKeyFromIso,
  resetScheduleOnRepeatedMistake,
} from '@/services/revision/spacedRepetitionEngine';
import type {
  EvaluationOutcomeStatus,
  QuizAttemptRecord,
  QuizQuestionSnapshot,
  StudentQuestionResponseValue,
} from '@/types/practice';
import type {
  MistakeAttemptOccurrence,
  MistakeCaptureSource,
  MistakeNotebookEntry,
  RevisionPreferences,
  RevisionScheduleEntry,
  SavedQuestionEntry,
} from '@/types/revision';
import type { SubjectRecord, TaxonomySubjectRecord } from '@/types/domain';

export function buildNotebookEntryId(sourceQuestionId: string): string {
  return `notebook_${sourceQuestionId}`;
}

export function buildSavedQuestionId(sourceQuestionId: string): string {
  return `saved_${sourceQuestionId}`;
}

export function buildRevisionScheduleId(sourceQuestionId: string): string {
  return `rev_sched_${sourceQuestionId}`;
}

export function resolveStudentSubjectIdForGlobalSubject(
  globalSubjectId: string,
  globalSubjectName: string,
  studentSubjects: SubjectRecord[],
  taxonomySubjects: TaxonomySubjectRecord[],
): string | null {
  if (!studentSubjects.length) {
    return null;
  }
  const direct = studentSubjects.find((s) => s.id === globalSubjectId);
  if (direct) {
    return direct.id;
  }

  const taxSubject = taxonomySubjects.find((t) => t.id === globalSubjectId);
  const mappedKeys = new Set(
    (taxSubject?.mappedStudentSubjectKeys ?? []).map((k) => k.toLowerCase()),
  );
  const normalizedGlobalName = globalSubjectName.trim().toLowerCase();

  for (const subj of studentSubjects) {
    if (!subj.isActive) continue;
    const keyLower = (subj.subjectKey ?? '').toLowerCase();
    const nameLower = subj.name.trim().toLowerCase();
    if (
      (keyLower && mappedKeys.has(keyLower)) ||
      mappedKeys.has(nameLower) ||
      nameLower === normalizedGlobalName ||
      normalizedGlobalName.includes(nameLower) ||
      nameLower.includes(normalizedGlobalName)
    ) {
      return subj.id;
    }
  }

  return null;
}

export interface CaptureMistakesFromAttemptParams {
  attempt: QuizAttemptRecord;
  existingEntries: MistakeNotebookEntry[];
  existingSchedules: RevisionScheduleEntry[];
  existingSaved: SavedQuestionEntry[];
  preferences: RevisionPreferences;
  studentSubjects?: SubjectRecord[];
  taxonomySubjects?: TaxonomySubjectRecord[];
  todayDateKey?: string;
  allowInProgressEvaluated?: boolean;
  makeNewMistakesDueToday?: boolean;
  targetQuestionIds?: readonly string[];
}

export interface CaptureMistakesFromAttemptResult {
  entries: MistakeNotebookEntry[];
  schedules: RevisionScheduleEntry[];
  saved: SavedQuestionEntry[];
  newlyCapturedEntryIds: string[];
  updatedEntryIds: string[];
}

export function captureMistakesFromFinalizedAttempt(
  params: CaptureMistakesFromAttemptParams,
): CaptureMistakesFromAttemptResult {
  const {
    attempt,
    existingEntries,
    existingSchedules,
    existingSaved,
    preferences,
    studentSubjects = [],
    taxonomySubjects = [],
    allowInProgressEvaluated = false,
    makeNewMistakesDueToday = false,
    targetQuestionIds,
  } = params;

  const isFinalized =
    attempt.status === 'completed' || attempt.status === 'expired';
  if ((!isFinalized && !allowInProgressEvaluated) || !preferences.autoCaptureMistakes) {
    return {
      entries: existingEntries,
      schedules: existingSchedules,
      saved: existingSaved,
      newlyCapturedEntryIds: [],
      updatedEntryIds: [],
    };
  }

  const entryByQuestionId = new Map<string, MistakeNotebookEntry>(
    existingEntries.map((entry) => [entry.sourceQuestionId, entry]),
  );
  const scheduleByQuestionId = new Map<string, RevisionScheduleEntry>(
    existingSchedules.map((sched) => [sched.sourceQuestionId, sched]),
  );
  const savedByQuestionId = new Map<string, SavedQuestionEntry>(
    existingSaved.map((s) => [s.sourceQuestionId, s]),
  );

  const newlyCapturedEntryIds: string[] = [];
  const updatedEntryIds: string[] = [];
  const occurredAtIso =
    attempt.submittedAt || attempt.updatedAt || new Date().toISOString();
  const todayDateKey =
    params.todayDateKey ?? getLocalDateKeyFromIso(occurredAtIso);
  const targetIdSet =
    targetQuestionIds && targetQuestionIds.length > 0
      ? new Set(targetQuestionIds)
      : null;

  for (const snapshot of attempt.questionSnapshots) {
    if (targetIdSet && !targetIdSet.has(snapshot.questionId)) {
      continue;
    }

    const itemState = attempt.itemStates[snapshot.questionId];
    if (!isFinalized && allowInProgressEvaluated && !itemState?.immediateChecked) {
      continue;
    }

    const evaluation =
      itemState?.evaluation ??
      evaluateQuestionResponse(snapshot, itemState?.response ?? null);

    // Non-negotiable rule: Only auto-capture evaluated 'incorrect' responses.
    // Never auto-capture 'correct', 'pending_manual_review' short answers, or 'unanswered'.
    if (evaluation.status !== 'incorrect') {
      // However, if the student already has a MistakeNotebookEntry for this question
      // and attempted it in this quiz, update lastAttemptedAt without incrementing mistakeCount.
      const existingEntry = entryByQuestionId.get(snapshot.questionId);
      if (existingEntry && evaluation.isAttempted) {
        if (occurredAtIso > existingEntry.lastAttemptedAt) {
          entryByQuestionId.set(snapshot.questionId, {
            ...existingEntry,
            lastAttemptedAt: occurredAtIso,
            updatedAt: occurredAtIso,
          });
        }
      }
      continue;
    }

    const response = itemState?.response ?? null;
    const formattedResponse = formatStudentResponseText(snapshot, response);
    const occurrence: MistakeAttemptOccurrence = {
      attemptId: attempt.id,
      attemptTitle: attempt.config.title,
      occurredAt: occurredAtIso,
      submittedAnswer: response,
      formattedSubmittedAnswer: formattedResponse,
      evaluationStatus: 'incorrect',
    };

    const studentSubjectId = resolveStudentSubjectIdForGlobalSubject(
      snapshot.subjectId,
      snapshot.subjectName,
      studentSubjects,
      taxonomySubjects,
    );
    const savedEntry = savedByQuestionId.get(snapshot.questionId);
    const existingEntry = entryByQuestionId.get(snapshot.questionId);

    if (existingEntry) {
      // Idempotency guard: if this attemptId is already recorded in mistakeHistory, skip!
      const alreadyProcessedThisAttempt = existingEntry.mistakeHistory.some(
        (h) => h.attemptId === attempt.id,
      );
      if (alreadyProcessedThisAttempt) {
        continue;
      }

      const updatedHistory = [...existingEntry.mistakeHistory, occurrence];
      const updatedEntry: MistakeNotebookEntry = {
        ...existingEntry,
        questionSnapshot: snapshot,
        sourceAttemptId: attempt.id,
        sourceAttemptItemId: `${attempt.id}:${snapshot.questionId}`,
        studentSubjectId: existingEntry.studentSubjectId ?? studentSubjectId,
        lastMistakenAt: occurredAtIso,
        mistakeCount: existingEntry.mistakeCount + 1,
        lastAttemptedAt: occurredAtIso,
        lastSubmittedAnswer: response,
        formattedLastSubmittedAnswer: formattedResponse,
        latestEvaluationStatus: 'incorrect',
        mistakeHistory: updatedHistory,
        isBookmarked: Boolean(savedEntry && !savedEntry.archivedAt),
        archivedAt: null, // Unarchive if mistaken again
        updatedAt: occurredAtIso,
      };
      entryByQuestionId.set(snapshot.questionId, updatedEntry);
      updatedEntryIds.push(updatedEntry.id);

      const existingSchedule = scheduleByQuestionId.get(snapshot.questionId);
      if (existingSchedule) {
        const resetSchedule = resetScheduleOnRepeatedMistake(
          existingSchedule,
          occurredAtIso,
          preferences.intervalSequenceDays,
          todayDateKey,
        );
        scheduleByQuestionId.set(
          snapshot.questionId,
          makeNewMistakesDueToday
            ? {
                ...resetSchedule,
                dueDate: todayDateKey,
                status: 'due',
              }
            : resetSchedule,
        );
      } else {
        const newSchedule = computeInitialRevisionSchedule({
          scheduleId: buildRevisionScheduleId(snapshot.questionId),
          notebookEntryId: updatedEntry.id,
          sourceQuestionId: snapshot.questionId,
          initialMistakeAtIso: occurredAtIso,
          intervalSequenceDays: preferences.intervalSequenceDays,
          todayDateKey,
        });
        scheduleByQuestionId.set(
          snapshot.questionId,
          makeNewMistakesDueToday
            ? {
                ...newSchedule,
                dueDate: todayDateKey,
                status: 'due',
              }
            : newSchedule,
        );
      }
    } else {
      const entryId = buildNotebookEntryId(snapshot.questionId);
      const scheduleId = buildRevisionScheduleId(snapshot.questionId);
      const newEntry: MistakeNotebookEntry = {
        id: entryId,
        sourceQuestionId: snapshot.questionId,
        questionSnapshot: snapshot,
        sourceAttemptId: attempt.id,
        sourceAttemptItemId: `${attempt.id}:${snapshot.questionId}`,
        studentSubjectId,
        globalSubjectId: snapshot.subjectId,
        topicId: snapshot.topicId,
        subtopicId: snapshot.subtopicId ?? null,
        examIds: snapshot.examCategoryIds,
        difficulty: snapshot.difficulty,
        questionType: snapshot.type,
        captureSource: 'auto_incorrect',
        firstMistakenAt: occurredAtIso,
        lastMistakenAt: occurredAtIso,
        mistakeCount: 1,
        lastAttemptedAt: occurredAtIso,
        lastSubmittedAnswer: response,
        formattedLastSubmittedAnswer: formattedResponse,
        latestEvaluationStatus: 'incorrect',
        mistakeHistory: [occurrence],
        personalNote: savedEntry?.personalNote ?? '',
        isBookmarked: Boolean(savedEntry && !savedEntry.archivedAt),
        scheduleId,
        createdAt: occurredAtIso,
        updatedAt: occurredAtIso,
        archivedAt: null,
      };
      const baseSchedule = computeInitialRevisionSchedule({
        scheduleId,
        notebookEntryId: entryId,
        sourceQuestionId: snapshot.questionId,
        initialMistakeAtIso: occurredAtIso,
        intervalSequenceDays: preferences.intervalSequenceDays,
        todayDateKey,
      });
      const newSchedule = makeNewMistakesDueToday
        ? {
            ...baseSchedule,
            dueDate: todayDateKey,
            status: 'due' as const,
          }
        : baseSchedule;

      entryByQuestionId.set(snapshot.questionId, newEntry);
      scheduleByQuestionId.set(snapshot.questionId, newSchedule);
      newlyCapturedEntryIds.push(entryId);

      if (savedEntry) {
        savedByQuestionId.set(snapshot.questionId, {
          ...savedEntry,
          linkedNotebookEntryId: entryId,
          linkedScheduleId: scheduleId,
          updatedAt: occurredAtIso,
        });
      }
    }
  }

  return {
    entries: Array.from(entryByQuestionId.values()),
    schedules: Array.from(scheduleByQuestionId.values()),
    saved: Array.from(savedByQuestionId.values()),
    newlyCapturedEntryIds,
    updatedEntryIds,
  };
}

export interface ManualAddNotebookQuestionParams {
  snapshot: QuizQuestionSnapshot;
  sourceAttemptId?: string | null;
  attemptTitle?: string;
  response?: StudentQuestionResponseValue | null;
  evaluationStatus?: EvaluationOutcomeStatus;
  captureSource?: MistakeCaptureSource;
  personalNote?: string;
  existingEntries: MistakeNotebookEntry[];
  existingSchedules: RevisionScheduleEntry[];
  existingSaved: SavedQuestionEntry[];
  preferences: RevisionPreferences;
  studentSubjects?: SubjectRecord[];
  taxonomySubjects?: TaxonomySubjectRecord[];
  nowIso?: string;
  todayDateKey?: string;
}

export function manuallyAddQuestionToMistakeNotebook(
  params: ManualAddNotebookQuestionParams,
): {
  entry: MistakeNotebookEntry;
  schedule: RevisionScheduleEntry;
  entries: MistakeNotebookEntry[];
  schedules: RevisionScheduleEntry[];
  saved: SavedQuestionEntry[];
} {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const todayDateKey = params.todayDateKey ?? getLocalDateKeyFromIso(nowIso);
  const snapshot = params.snapshot;
  const response = params.response ?? null;
  const evalStatus = params.evaluationStatus ?? 'incorrect';
  const formattedResponse = formatStudentResponseText(snapshot, response);
  const captureSource = params.captureSource ?? 'manual_mistake';

  const entryByQuestionId = new Map<string, MistakeNotebookEntry>(
    params.existingEntries.map((e) => [e.sourceQuestionId, e]),
  );
  const scheduleByQuestionId = new Map<string, RevisionScheduleEntry>(
    params.existingSchedules.map((s) => [s.sourceQuestionId, s]),
  );
  const savedByQuestionId = new Map<string, SavedQuestionEntry>(
    params.existingSaved.map((s) => [s.sourceQuestionId, s]),
  );

  const studentSubjectId = resolveStudentSubjectIdForGlobalSubject(
    snapshot.subjectId,
    snapshot.subjectName,
    params.studentSubjects ?? [],
    params.taxonomySubjects ?? [],
  );

  const savedEntry = savedByQuestionId.get(snapshot.questionId);
  const existingEntry = entryByQuestionId.get(snapshot.questionId);
  const occurrenceAttemptId =
    params.sourceAttemptId ?? `manual_${snapshot.questionId}`;
  const occurrence: MistakeAttemptOccurrence = {
    attemptId: occurrenceAttemptId,
    attemptTitle: params.attemptTitle ?? 'Manual Revision Addition',
    occurredAt: nowIso,
    submittedAnswer: response,
    formattedSubmittedAnswer: formattedResponse,
    evaluationStatus: evalStatus,
  };

  let targetEntry: MistakeNotebookEntry;
  let targetSchedule: RevisionScheduleEntry;

  if (existingEntry) {
    const hasOccurrence = existingEntry.mistakeHistory.some(
      (h) => h.attemptId === occurrenceAttemptId,
    );
    targetEntry = {
      ...existingEntry,
      questionSnapshot: snapshot,
      studentSubjectId: existingEntry.studentSubjectId ?? studentSubjectId,
      personalNote:
        params.personalNote !== undefined
          ? params.personalNote
          : existingEntry.personalNote,
      mistakeHistory: hasOccurrence
        ? existingEntry.mistakeHistory
        : [...existingEntry.mistakeHistory, occurrence],
      archivedAt: null,
      updatedAt: nowIso,
    };
    const existingSchedule = scheduleByQuestionId.get(snapshot.questionId);
    targetSchedule =
      existingSchedule ??
      computeInitialRevisionSchedule({
        scheduleId: buildRevisionScheduleId(snapshot.questionId),
        notebookEntryId: targetEntry.id,
        sourceQuestionId: snapshot.questionId,
        initialMistakeAtIso: nowIso,
        intervalSequenceDays: params.preferences.intervalSequenceDays,
        todayDateKey,
      });
    if (targetSchedule.status === 'archived') {
      targetSchedule = {
        ...targetSchedule,
        status: targetSchedule.dueDate <= todayDateKey ? 'due' : 'upcoming',
        updatedAt: nowIso,
      };
    }
  } else {
    const entryId = buildNotebookEntryId(snapshot.questionId);
    const scheduleId = buildRevisionScheduleId(snapshot.questionId);
    targetEntry = {
      id: entryId,
      sourceQuestionId: snapshot.questionId,
      questionSnapshot: snapshot,
      sourceAttemptId: params.sourceAttemptId ?? null,
      sourceAttemptItemId: params.sourceAttemptId
        ? `${params.sourceAttemptId}:${snapshot.questionId}`
        : null,
      studentSubjectId,
      globalSubjectId: snapshot.subjectId,
      topicId: snapshot.topicId,
      subtopicId: snapshot.subtopicId ?? null,
      examIds: snapshot.examCategoryIds,
      difficulty: snapshot.difficulty,
      questionType: snapshot.type,
      captureSource,
      firstMistakenAt: nowIso,
      lastMistakenAt: nowIso,
      mistakeCount: evalStatus === 'incorrect' ? 1 : 0,
      lastAttemptedAt: nowIso,
      lastSubmittedAnswer: response,
      formattedLastSubmittedAnswer: formattedResponse,
      latestEvaluationStatus: evalStatus,
      mistakeHistory: [occurrence],
      personalNote: params.personalNote ?? savedEntry?.personalNote ?? '',
      isBookmarked: Boolean(savedEntry && !savedEntry.archivedAt),
      scheduleId,
      createdAt: nowIso,
      updatedAt: nowIso,
      archivedAt: null,
    };
    targetSchedule = computeInitialRevisionSchedule({
      scheduleId,
      notebookEntryId: entryId,
      sourceQuestionId: snapshot.questionId,
      initialMistakeAtIso: nowIso,
      intervalSequenceDays: params.preferences.intervalSequenceDays,
      todayDateKey,
    });
  }

  entryByQuestionId.set(snapshot.questionId, targetEntry);
  scheduleByQuestionId.set(snapshot.questionId, targetSchedule);

  if (savedEntry) {
    savedByQuestionId.set(snapshot.questionId, {
      ...savedEntry,
      linkedNotebookEntryId: targetEntry.id,
      linkedScheduleId: targetSchedule.id,
      updatedAt: nowIso,
    });
  }

  return {
    entry: targetEntry,
    schedule: targetSchedule,
    entries: Array.from(entryByQuestionId.values()),
    schedules: Array.from(scheduleByQuestionId.values()),
    saved: Array.from(savedByQuestionId.values()),
  };
}

export interface ToggleSavedQuestionBookmarkParams {
  snapshot: QuizQuestionSnapshot;
  sourceAttemptId?: string | null;
  tags?: string[];
  personalNote?: string;
  existingSaved: SavedQuestionEntry[];
  existingEntries: MistakeNotebookEntry[];
  studentSubjects?: SubjectRecord[];
  taxonomySubjects?: TaxonomySubjectRecord[];
  nowIso?: string;
}

export function toggleSavedQuestionBookmark(
  params: ToggleSavedQuestionBookmarkParams,
): {
  isSaved: boolean;
  savedEntry: SavedQuestionEntry | null;
  saved: SavedQuestionEntry[];
  entries: MistakeNotebookEntry[];
} {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const snapshot = params.snapshot;
  const savedMap = new Map<string, SavedQuestionEntry>(
    params.existingSaved.map((s) => [s.sourceQuestionId, s]),
  );
  const entryMap = new Map<string, MistakeNotebookEntry>(
    params.existingEntries.map((e) => [e.sourceQuestionId, e]),
  );

  const existingSaved = savedMap.get(snapshot.questionId);
  const linkedEntry = entryMap.get(snapshot.questionId);

  if (existingSaved && !existingSaved.archivedAt) {
    // Unbookmark
    savedMap.delete(snapshot.questionId);
    if (linkedEntry) {
      entryMap.set(snapshot.questionId, {
        ...linkedEntry,
        isBookmarked: false,
        updatedAt: nowIso,
      });
    }
    return {
      isSaved: false,
      savedEntry: null,
      saved: Array.from(savedMap.values()),
      entries: Array.from(entryMap.values()),
    };
  }

  const studentSubjectId = resolveStudentSubjectIdForGlobalSubject(
    snapshot.subjectId,
    snapshot.subjectName,
    params.studentSubjects ?? [],
    params.taxonomySubjects ?? [],
  );

  const newSaved: SavedQuestionEntry = {
    id: buildSavedQuestionId(snapshot.questionId),
    sourceQuestionId: snapshot.questionId,
    questionSnapshot: snapshot,
    sourceAttemptId:
      params.sourceAttemptId ?? existingSaved?.sourceAttemptId ?? null,
    studentSubjectId: existingSaved?.studentSubjectId ?? studentSubjectId,
    globalSubjectId: snapshot.subjectId,
    topicId: snapshot.topicId,
    subtopicId: snapshot.subtopicId ?? null,
    examIds: snapshot.examCategoryIds,
    savedAt: nowIso,
    personalNote:
      params.personalNote ??
      existingSaved?.personalNote ??
      linkedEntry?.personalNote ??
      '',
    tags: params.tags ?? existingSaved?.tags ?? ['important'],
    linkedNotebookEntryId: linkedEntry?.id ?? null,
    linkedScheduleId: linkedEntry?.scheduleId ?? null,
    createdAt: existingSaved?.createdAt ?? nowIso,
    updatedAt: nowIso,
    archivedAt: null,
  };

  savedMap.set(snapshot.questionId, newSaved);
  if (linkedEntry) {
    entryMap.set(snapshot.questionId, {
      ...linkedEntry,
      isBookmarked: true,
      personalNote: linkedEntry.personalNote || newSaved.personalNote,
      updatedAt: nowIso,
    });
  }

  return {
    isSaved: true,
    savedEntry: newSaved,
    saved: Array.from(savedMap.values()),
    entries: Array.from(entryMap.values()),
  };
}
