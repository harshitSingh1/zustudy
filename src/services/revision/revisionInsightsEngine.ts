import {
  addDaysToDateKey,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import {
  buildDueRevisionQueue,
  enrichNotebookItems,
} from '@/services/revision/revisionQueueAndCalendarEngine';
import { resolveStudentSubjectIdForGlobalSubject } from '@/services/revision/mistakeCaptureEngine';
import type {
  MistakeNotebookEntry,
  PlannerRevisionTaskSuggestion,
  RevisionAnalyticsSummary,
  RevisionPreferences,
  RevisionScheduleEntry,
  RevisionWeakSubjectItem,
  RevisionWeakTopicItem,
  SavedQuestionEntry,
} from '@/types/revision';
import type {
  QuizAttemptRecord,
  SubjectRecord,
  TaxonomySubjectRecord,
  TimetableSessionBlock,
  TopicRecord,
} from '@/types/domain';

export interface ComputeRevisionAnalyticsParams {
  entries: MistakeNotebookEntry[];
  schedules: RevisionScheduleEntry[];
  saved: SavedQuestionEntry[];
  attempts?: QuizAttemptRecord[];
  studentSubjects?: SubjectRecord[];
  taxonomySubjects?: TaxonomySubjectRecord[];
  todayDateKey?: string;
  periodStartDateKey?: string;
  periodEndDateKey?: string;
}

export function computeRevisionAnalyticsSummary(
  params: ComputeRevisionAnalyticsParams,
): RevisionAnalyticsSummary {
  const todayDateKey = params.todayDateKey ?? formatLocalDateKey(new Date());
  const sevenDaysAgoKey = addDaysToDateKey(todayDateKey, -6);
  const thirtyDaysAgoKey = addDaysToDateKey(todayDateKey, -29);
  const periodStart = params.periodStartDateKey ?? sevenDaysAgoKey;
  const periodEnd = params.periodEndDateKey ?? todayDateKey;

  const enriched = enrichNotebookItems(
    params.entries,
    params.schedules,
    params.saved,
    todayDateKey,
  );
  const nonArchivedItems = enriched.filter(
    (item) => item.effectiveStatus !== 'archived',
  );
  const unsolvedItems = nonArchivedItems.filter(
    (item) => item.effectiveStatus !== 'mastered',
  );
  const solvedItems = nonArchivedItems.filter(
    (item) => item.effectiveStatus === 'mastered',
  );
  const archivedItems = enriched.filter(
    (item) => item.effectiveStatus === 'archived',
  );
  const queue = buildDueRevisionQueue(
    params.entries,
    params.schedules,
    params.saved,
    todayDateKey,
  );

  // Weekly & Monthly mistakes (based on lastMistakenAt or firstMistakenAt date)
  let weeklyMistakesCount = 0;
  let monthlyMistakesCount = 0;
  const difficultyCounts = {
    easy: 0,
    medium: 0,
    hard: 0,
    totalEasy: 0,
    totalMedium: 0,
    totalHard: 0,
  };

  for (const item of nonArchivedItems) {
    const mistakenDateKey = (
      item.entry.lastMistakenAt ||
      item.entry.firstMistakenAt ||
      ''
    ).slice(0, 10);
    if (mistakenDateKey >= sevenDaysAgoKey && mistakenDateKey <= todayDateKey) {
      weeklyMistakesCount += 1;
    }
    if (mistakenDateKey >= thirtyDaysAgoKey && mistakenDateKey <= todayDateKey) {
      monthlyMistakesCount += 1;
    }

    const diff = item.entry.difficulty;
    if (diff === 'easy') difficultyCounts.totalEasy += 1;
    else if (diff === 'hard') difficultyCounts.totalHard += 1;
    else difficultyCounts.totalMedium += 1;

    if (item.effectiveStatus !== 'mastered') {
      if (diff === 'easy') difficultyCounts.easy += 1;
      else if (diff === 'hard') difficultyCounts.hard += 1;
      else difficultyCounts.medium += 1;
    }
  }

  const activeSaved = params.saved.filter((s) => !s.archivedAt);
  const savedInRevisionCount = activeSaved.filter((s) => {
    const linked = unsolvedItems.find(
      (item) => item.entry.sourceQuestionId === s.sourceQuestionId,
    );
    return Boolean(linked);
  }).length;

  let totalReviewsCompletedAllTime = 0;
  let reviewsCompletedToday = 0;
  let reviewsCompletedLast7Days = 0;
  let reviewsCompletedInPeriod = 0;
  let easyRecallCountInPeriod = 0;
  let difficultRecallCountInPeriod = 0;
  let failedRecallCountInPeriod = 0;
  const activeDaysLast7Set = new Set<string>();

  for (const sched of params.schedules) {
    for (const ev of sched.reviewHistory) {
      totalReviewsCompletedAllTime += 1;
      if (ev.localDateKey === todayDateKey) {
        reviewsCompletedToday += 1;
      }
      if (
        ev.localDateKey >= sevenDaysAgoKey &&
        ev.localDateKey <= todayDateKey
      ) {
        reviewsCompletedLast7Days += 1;
        activeDaysLast7Set.add(ev.localDateKey);
      }
      if (ev.localDateKey >= periodStart && ev.localDateKey <= periodEnd) {
        reviewsCompletedInPeriod += 1;
        if (ev.outcome === 'remembered_easily') {
          easyRecallCountInPeriod += 1;
        } else if (ev.outcome === 'remembered_with_difficulty') {
          difficultRecallCountInPeriod += 1;
        } else {
          failedRecallCountInPeriod += 1;
        }
      }
    }
  }

  const recallSuccessRateInPeriod =
    reviewsCompletedInPeriod > 0
      ? Math.round(
          ((easyRecallCountInPeriod + difficultRecallCountInPeriod) /
            reviewsCompletedInPeriod) *
            100,
        )
      : null;

  const totalActionableToday =
    queue.totalDueAndOverdueCount + reviewsCompletedToday;
  const revisionCompletionRateToday =
    totalActionableToday > 0
      ? Math.round((reviewsCompletedToday / totalActionableToday) * 100)
      : null;

  // Aggregate attempt accuracy by globalSubjectId and topicId
  const subjAttemptStats = new Map<
    string,
    { evaluated: number; correct: number }
  >();
  const topicAttemptStats = new Map<
    string,
    { evaluated: number; correct: number }
  >();

  for (const attempt of params.attempts ?? []) {
    if (attempt.status !== 'completed' && attempt.status !== 'expired') {
      continue;
    }
    for (const snap of attempt.questionSnapshots) {
      const evaluation = attempt.itemStates[snap.questionId]?.evaluation;
      if (
        !evaluation ||
        (evaluation.status !== 'correct' && evaluation.status !== 'incorrect')
      ) {
        continue;
      }
      const sStat = subjAttemptStats.get(snap.subjectId) ?? {
        evaluated: 0,
        correct: 0,
      };
      sStat.evaluated += 1;
      if (evaluation.status === 'correct') sStat.correct += 1;
      subjAttemptStats.set(snap.subjectId, sStat);

      const tStat = topicAttemptStats.get(snap.topicId) ?? {
        evaluated: 0,
        correct: 0,
      };
      tStat.evaluated += 1;
      if (evaluation.status === 'correct') tStat.correct += 1;
      topicAttemptStats.set(snap.topicId, tStat);
    }
  }

  // Weak subjects aggregation
  const subjectMap = new Map<string, RevisionWeakSubjectItem>();
  for (const item of nonArchivedItems) {
    const snap = item.entry.questionSnapshot;
    const gId = item.entry.globalSubjectId;
    const studentSubjectId =
      item.entry.studentSubjectId ??
      resolveStudentSubjectIdForGlobalSubject(
        gId,
        snap.subjectName,
        params.studentSubjects ?? [],
        params.taxonomySubjects ?? [],
      );
    const existing = subjectMap.get(gId) ?? {
      globalSubjectId: gId,
      studentSubjectId,
      subjectName: snap.subjectName,
      subjectNameHi: snap.subjectNameHi,
      uniqueMistakeCount: 0,
      totalMistakeOccurrences: 0,
      repeatedMistakeCount: 0,
      dueRevisionCount: 0,
      overdueRevisionCount: 0,
      masteredCount: 0,
      savedQuestionCount: 0,
      attemptEvaluatedCount: subjAttemptStats.get(gId)?.evaluated ?? 0,
      attemptCorrectCount: subjAttemptStats.get(gId)?.correct ?? 0,
      accuracyPercentage: null,
      lowRecallReviewCount: 0,
      totalReviewsRecorded: 0,
      recallSuccessRate: null,
    };

    if (item.effectiveStatus === 'mastered') {
      existing.masteredCount += 1;
    } else {
      existing.uniqueMistakeCount += 1;
      existing.totalMistakeOccurrences += item.entry.mistakeCount;
      if (item.entry.mistakeCount >= 2) existing.repeatedMistakeCount += 1;
      if (item.effectiveStatus === 'due') existing.dueRevisionCount += 1;
      if (item.isOverdue) existing.overdueRevisionCount += 1;
    }

    for (const ev of item.schedule.reviewHistory) {
      existing.totalReviewsRecorded += 1;
      if (ev.outcome !== 'remembered_easily') {
        existing.lowRecallReviewCount += 1;
      }
    }

    subjectMap.set(gId, existing);
  }

  for (const sv of activeSaved) {
    const existing = subjectMap.get(sv.globalSubjectId);
    if (existing) {
      existing.savedQuestionCount += 1;
    }
  }

  const weakSubjects = Array.from(subjectMap.values())
    .map((subj) => {
      const accuracyPercentage =
        subj.attemptEvaluatedCount > 0
          ? Math.round(
              (subj.attemptCorrectCount / subj.attemptEvaluatedCount) * 100,
            )
          : null;
      const recallSuccessRate =
        subj.totalReviewsRecorded > 0
          ? Math.round(
              ((subj.totalReviewsRecorded - subj.lowRecallReviewCount) /
                subj.totalReviewsRecorded) *
                100,
            )
          : null;
      return {
        ...subj,
        accuracyPercentage,
        recallSuccessRate,
      };
    })
    .sort((a, b) => {
      if (b.uniqueMistakeCount !== a.uniqueMistakeCount) {
        return b.uniqueMistakeCount - a.uniqueMistakeCount;
      }
      if (b.repeatedMistakeCount !== a.repeatedMistakeCount) {
        return b.repeatedMistakeCount - a.repeatedMistakeCount;
      }
      return b.masteredCount - a.masteredCount;
    });

  // Weak topics aggregation (based on active unsolved mistakes + solved count)
  const topicMap = new Map<string, RevisionWeakTopicItem>();
  for (const item of nonArchivedItems) {
    const snap = item.entry.questionSnapshot;
    const tId = item.entry.topicId;
    const gId = item.entry.globalSubjectId;
    const studentSubjectId =
      item.entry.studentSubjectId ??
      resolveStudentSubjectIdForGlobalSubject(
        gId,
        snap.subjectName,
        params.studentSubjects ?? [],
        params.taxonomySubjects ?? [],
      );
    const tAttempt = topicAttemptStats.get(tId);

    const existing = topicMap.get(tId) ?? {
      topicId: tId,
      topicName: snap.topicName,
      topicNameHi: snap.topicNameHi,
      globalSubjectId: gId,
      studentSubjectId,
      subjectName: snap.subjectName,
      subjectNameHi: snap.subjectNameHi,
      uniqueMistakeCount: 0,
      totalMistakeOccurrences: 0,
      repeatedMistakeCount: 0,
      dueRevisionCount: 0,
      overdueRevisionCount: 0,
      masteredCount: 0,
      attemptEvaluatedCount: tAttempt?.evaluated ?? 0,
      attemptCorrectCount: tAttempt?.correct ?? 0,
      accuracyPercentage: null,
      isSmallSample: (tAttempt?.evaluated ?? 0) < 3,
      lowRecallReviewCount: 0,
      totalReviewsRecorded: 0,
      recallSuccessRate: null,
      priorityScore: 0,
      whySuggested: '',
    };

    if (item.effectiveStatus === 'mastered') {
      existing.masteredCount += 1;
    } else {
      existing.uniqueMistakeCount += 1;
      existing.totalMistakeOccurrences += item.entry.mistakeCount;
      if (item.entry.mistakeCount >= 2) existing.repeatedMistakeCount += 1;
      if (item.effectiveStatus === 'due') existing.dueRevisionCount += 1;
      if (item.isOverdue) existing.overdueRevisionCount += 1;
    }

    for (const ev of item.schedule.reviewHistory) {
      existing.totalReviewsRecorded += 1;
      if (ev.outcome !== 'remembered_easily') {
        existing.lowRecallReviewCount += 1;
      }
    }

    topicMap.set(tId, existing);
  }

  const weakTopics = Array.from(topicMap.values())
    .filter((t) => t.uniqueMistakeCount > 0)
    .map((topic) => {
      const accuracyPercentage =
        topic.attemptEvaluatedCount > 0
          ? Math.round(
              (topic.attemptCorrectCount / topic.attemptEvaluatedCount) * 100,
            )
          : null;
      const recallSuccessRate =
        topic.totalReviewsRecorded > 0
          ? Math.round(
              ((topic.totalReviewsRecorded - topic.lowRecallReviewCount) /
                topic.totalReviewsRecorded) *
                100,
            )
          : null;

      const priorityScore =
        topic.overdueRevisionCount * 5 +
        topic.dueRevisionCount * 3 +
        topic.repeatedMistakeCount * 4 +
        topic.uniqueMistakeCount * 3 +
        topic.lowRecallReviewCount * 2;

      const reasons: string[] = [];
      if (topic.repeatedMistakeCount > 0) {
        reasons.push(`${topic.repeatedMistakeCount} repeated mistakes`);
      } else {
        reasons.push(`${topic.uniqueMistakeCount} mistake(s) left`);
      }
      if (accuracyPercentage !== null && !topic.isSmallSample) {
        reasons.push(`${accuracyPercentage}% practice accuracy`);
      }

      return {
        ...topic,
        accuracyPercentage,
        recallSuccessRate,
        priorityScore,
        whySuggested: reasons.join(' • '),
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const repeatedMistakeItems = unsolvedItems
    .filter((item) => item.entry.mistakeCount >= 2)
    .sort((a, b) => {
      if (b.entry.mistakeCount !== a.entry.mistakeCount) {
        return b.entry.mistakeCount - a.entry.mistakeCount;
      }
      return b.entry.lastMistakenAt.localeCompare(a.entry.lastMistakenAt);
    });

  return {
    totalUniqueMistakes: nonArchivedItems.length,
    activeMistakesCount: unsolvedItems.length,
    archivedMistakesCount: archivedItems.length,
    weeklyMistakesCount,
    monthlyMistakesCount,
    solvedMistakesCount: solvedItems.length,
    mistakesLeftCount: unsolvedItems.length,
    difficultyCounts,
    dueTodayCount: queue.dueToday.length,
    overdueCount: queue.overdue.length,
    dueTomorrowCount: queue.dueTomorrow.length,
    upcomingCount: queue.upcoming.length,
    totalDueNowCount: queue.totalDueAndOverdueCount,
    repeatedMistakesCount: repeatedMistakeItems.length,
    masteredCount: solvedItems.length,
    savedQuestionsCount: activeSaved.length,
    savedInRevisionCount,
    totalReviewsCompletedAllTime,
    reviewsCompletedToday,
    reviewsCompletedLast7Days,
    reviewsCompletedInPeriod,
    easyRecallCountInPeriod,
    difficultRecallCountInPeriod,
    failedRecallCountInPeriod,
    recallSuccessRateInPeriod,
    revisionCompletionRateToday,
    activeRevisionDaysLast7: activeDaysLast7Set.size,
    weakSubjects,
    weakTopics,
    repeatedMistakeItems,
  };
}

export function computePlannerRevisionSuggestions(params: {
  entries: MistakeNotebookEntry[];
  schedules: RevisionScheduleEntry[];
  saved: SavedQuestionEntry[];
  preferences: RevisionPreferences;
  studentSubjects?: SubjectRecord[];
  studentTopics?: TopicRecord[];
  taxonomySubjects?: TaxonomySubjectRecord[];
  existingBlocks?: TimetableSessionBlock[];
  todayDateKey?: string;
}): PlannerRevisionTaskSuggestion[] {
  const todayDateKey = params.todayDateKey ?? formatLocalDateKey(new Date());
  const existingBlocks = (params.existingBlocks ?? []).filter(
    (b) => b.status !== 'skipped',
  );
  const minsPerQ = Math.max(
    1,
    params.preferences.estimatedMinutesPerRevisionQuestion || 3,
  );
  const queue = buildDueRevisionQueue(
    params.entries,
    params.schedules,
    params.saved,
    todayDateKey,
  );

  const suggestions: PlannerRevisionTaskSuggestion[] = [];

  // Group actionable (overdue + dueToday) items by topic
  const byTopic = new Map<string, typeof queue.actionableQueue>();
  for (const item of queue.actionableQueue) {
    const list = byTopic.get(item.entry.topicId) ?? [];
    list.push(item);
    byTopic.set(item.entry.topicId, list);
  }

  for (const [topicId, items] of byTopic.entries()) {
    const first = items[0];
    if (!first) continue;
    const snap = first.entry.questionSnapshot;
    const studentSubjectId =
      first.entry.studentSubjectId ??
      resolveStudentSubjectIdForGlobalSubject(
        first.entry.globalSubjectId,
        snap.subjectName,
        params.studentSubjects ?? [],
        params.taxonomySubjects ?? [],
      );
    const matchingStudentTopic = (params.studentTopics ?? []).find(
      (t) =>
        t.subjectId === studentSubjectId &&
        t.name.trim().toLowerCase() === snap.topicName.trim().toLowerCase(),
    );

    const suggestionTitle = `Revision: ${snap.subjectName} – ${snap.topicName}`;
    const normTitle = suggestionTitle.trim().toLowerCase();
    const normTopicName = snap.topicName.trim().toLowerCase();
    const deterministicPrefix = `tblock-rev-${topicId || first.entry.globalSubjectId}-`;

    const isAlreadyInTimetable = existingBlocks.some((b) => {
      if (b.id.startsWith(deterministicPrefix)) {
        return true;
      }
      if ((b.title ?? '').trim().toLowerCase() === normTitle) {
        return true;
      }
      const isActiveDate =
        b.date >= todayDateKey ||
        Boolean(b.recurrence && b.recurrence.frequency !== 'none');
      if (!isActiveDate) {
        return false;
      }
      if (
        normTopicName.length > 0 &&
        b.topicTitle &&
        b.topicTitle.trim().toLowerCase() === normTopicName
      ) {
        return true;
      }
      if (
        normTopicName.length > 0 &&
        b.sessionType === 'revision' &&
        (b.title ?? '').trim().toLowerCase().includes(normTopicName)
      ) {
        return true;
      }
      if (
        b.topicId &&
        (b.topicId === topicId ||
          (matchingStudentTopic?.id && b.topicId === matchingStudentTopic.id))
      ) {
        return true;
      }
      return false;
    });

    if (isAlreadyInTimetable) {
      continue;
    }

    const overdueCount = items.filter((i) => i.isOverdue).length;
    const dueTodayCount = items.filter((i) => i.isDueToday).length;
    const repeatedCount = items.filter((i) => i.entry.mistakeCount >= 2).length;
    const estMinutes = Math.max(
      15,
      Math.min(90, Math.ceil((items.length * minsPerQ) / 5) * 5),
    );

    const reasonParts: string[] = [];
    if (overdueCount > 0) reasonParts.push(`${overdueCount} overdue`);
    if (dueTodayCount > 0) reasonParts.push(`${dueTodayCount} due today`);
    if (repeatedCount > 0)
      reasonParts.push(`${repeatedCount} repeated mistake(s)`);

    suggestions.push({
      id: `rev_plan_topic_${topicId}_${todayDateKey}`,
      kind:
        repeatedCount > 0
          ? 'repeated_mistakes_revision'
          : 'due_subject_revision',
      title: suggestionTitle,
      globalSubjectId: first.entry.globalSubjectId,
      studentSubjectId,
      subjectName: snap.subjectName,
      topicId,
      topicName: snap.topicName,
      studentTopicId: matchingStudentTopic?.id ?? null,
      questionCount: items.length,
      overdueCount,
      dueTodayCount,
      repeatedCount,
      estimatedDurationMinutes: estMinutes,
      recommendedDateKey: todayDateKey,
      reason: reasonParts.join(' • ') || 'Due for spaced-repetition recall',
      entryIds: items.map((i) => i.entry.id),
    });
  }

  suggestions.sort((a, b) => {
    if (b.overdueCount !== a.overdueCount)
      return b.overdueCount - a.overdueCount;
    if (b.repeatedCount !== a.repeatedCount)
      return b.repeatedCount - a.repeatedCount;
    return b.questionCount - a.questionCount;
  });

  return suggestions;
}

export function buildTimetableBlocksForRevisionSelection(params: {
  selectedSuggestions: PlannerRevisionTaskSuggestion[];
  existingBlocks: TimetableSessionBlock[];
  studentSubjects: SubjectRecord[];
  targetDateKey?: string;
}): {
  newBlocks: TimetableSessionBlock[];
  skippedDuplicateSuggestionIds: string[];
} {
  const targetDateKey = params.targetDateKey ?? formatLocalDateKey(new Date());
  const fallbackSubjectId = params.studentSubjects[0]?.id ?? 'subj-math';
  const nowIso = new Date().toISOString();

  const parseMins = (timeStr: string): number => {
    const [h, m] = timeStr.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  const occupiedRanges: Array<{ start: number; end: number }> = [];
  for (const blk of params.existingBlocks) {
    if (blk.status === 'skipped') continue;
    const isRec = Boolean(blk.recurrence && blk.recurrence.frequency !== 'none');
    if (blk.date === targetDateKey || (isRec && blk.date <= targetDateKey)) {
      const sMin = parseMins(blk.startTime);
      const eMin = Math.max(sMin + 15, parseMins(blk.endTime)) + (blk.breakMinutes || 10);
      occupiedRanges.push({ start: sMin - 10, end: eMin });
    }
  }

  const isWindowFree = (startMin: number, endMin: number): boolean => {
    return !occupiedRanges.some(
      (iv) => startMin < iv.end && endMin > iv.start,
    );
  };

  const findNextFreeSlot = (duration: number, preferredStart = 17 * 60): number => {
    for (let slot = preferredStart; slot + duration <= 23 * 60 + 30; slot += 15) {
      if (isWindowFree(slot, slot + duration)) {
        return slot;
      }
    }
    for (let slot = 6 * 60; slot < preferredStart && slot + duration <= 23 * 60 + 30; slot += 15) {
      if (isWindowFree(slot, slot + duration)) {
        return slot;
      }
    }
    return preferredStart;
  };

  let nextSearchStart = 17 * 60;
  const newBlocks: TimetableSessionBlock[] = [];
  const skippedDuplicateSuggestionIds: string[] = [];

  for (const suggestion of params.selectedSuggestions) {
    const deterministicBlockId = `tblock-rev-${suggestion.topicId || suggestion.globalSubjectId}-${targetDateKey}`;
    const alreadyExists = params.existingBlocks.some(
      (b) =>
        b.id === deterministicBlockId ||
        (b.date === targetDateKey &&
          b.sessionType === 'revision' &&
          b.title === suggestion.title),
    );

    if (alreadyExists) {
      skippedDuplicateSuggestionIds.push(suggestion.id);
      continue;
    }

    const matchingStudentSubject = params.studentSubjects.find(
      (s) => s.id === suggestion.studentSubjectId,
    );
    const subjectId =
      matchingStudentSubject?.id ??
      suggestion.studentSubjectId ??
      fallbackSubjectId;
    const duration = Math.max(
      15,
      Math.min(90, suggestion.estimatedDurationMinutes),
    );
    const startMins = findNextFreeSlot(duration, nextSearchStart);
    const endMins = Math.min(23 * 60 + 45, startMins + duration);

    const startTime = `${String(Math.floor(startMins / 60)).padStart(2, '0')}:${String(startMins % 60).padStart(2, '0')}`;
    const endTime = `${String(Math.floor(endMins / 60)).padStart(2, '0')}:${String(endMins % 60).padStart(2, '0')}`;

    occupiedRanges.push({ start: startMins - 10, end: endMins + 10 });
    nextSearchStart = Math.min(22 * 60, endMins + 15);

    newBlocks.push({
      id: deterministicBlockId,
      userId: 'demo-student',
      title: suggestion.title,
      subjectId,
      subjectName: matchingStudentSubject?.name ?? suggestion.subjectName,
      iconKey: matchingStudentSubject?.iconKey ?? 'BookOpen',
      colorKey: matchingStudentSubject?.colorKey ?? 'sky',
      topicId: suggestion.studentTopicId ?? undefined,
      topicTitle: suggestion.topicName,
      sessionType: 'revision',
      date: targetDateKey,
      startTime,
      endTime,
      plannedMinutes: endMins - startMins,
      status: 'planned',
      priority: suggestion.overdueCount > 0 ? 'high' : 'medium',
      notes: `${suggestion.questionCount} revision question(s) (${suggestion.reason})`,
      explanation: `Scheduled from Smart Revision Centre (${suggestion.reason})`,
      generationSource: 'generated',
      source: 'user',
      recurrence: { frequency: 'none', interval: 1 },
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return {
    newBlocks,
    skippedDuplicateSuggestionIds,
  };
}
