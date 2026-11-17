import { differenceInCalendarDays } from 'date-fns';
import { PROVISIONAL_SUBJECT_TARGET_MINUTES } from '@/services/student/availabilityGoalCalculator';
import { parseLocalDateKey } from '@/services/timetable/recurrenceEngine';
import type {
  ExpandedTimetableOccurrence,
  StudentOnboardingProfile,
  SubjectPriorityScoreBreakdown,
  SubjectPriorityWeights,
  SubjectWithMetrics,
} from '@/types/domain';

export const DEFAULT_PRIORITY_WEIGHTS: SubjectPriorityWeights = {
  primaryExamWeight: 32,
  secondaryExamWeight: 18,
  highPriorityWeight: 30,
  mediumPriorityWeight: 18,
  lowPriorityWeight: 8,
  difficultyHardWeight: 16,
  difficultyMediumWeight: 10,
  difficultyEasyWeight: 4,
  incompleteTopicsWeight: 18,
  needsRevisionWeight: 22,
  targetDeficitWeight: 25,
  examProximityWeight: 20,
  recentNeglectWeight: 14,
};

function computeDaysUntilExam(
  subjectItem: SubjectWithMetrics,
  profile: StudentOnboardingProfile,
  referenceDateKey: string,
): number | undefined {
  const refDate = parseLocalDateKey(referenceDateKey);
  const candidateDates: Date[] = [];

  if (
    subjectItem.subject.targetCompletionDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(subjectItem.subject.targetCompletionDate)
  ) {
    candidateDates.push(parseLocalDateKey(subjectItem.subject.targetCompletionDate));
  }

  for (const examId of subjectItem.subject.examIds) {
    const exam = profile.examinations.find((e) => e.id === examId);
    if (exam?.targetYear) {
      const month = exam.expectedMonth ? Math.max(1, Math.min(12, exam.expectedMonth)) : 6;
      const key = `${exam.targetYear}-${String(month).padStart(2, '0')}-15`;
      candidateDates.push(parseLocalDateKey(key));
    }
  }

  if (candidateDates.length === 0) {
    return undefined;
  }

  const validDiffs = candidateDates
    .map((d) => differenceInCalendarDays(d, refDate))
    .filter((days) => days >= 0);

  if (validDiffs.length === 0) {
    return 0;
  }

  return Math.min(...validDiffs);
}

export function buildPriorityExplanation(
  subjectName: string,
  priority: 'high' | 'medium' | 'low',
  isPrimaryExam: boolean,
  isSecondaryExam: boolean,
  incompleteTopicsCount: number,
  needsRevisionCount: number,
  deficitMinutes: number,
  daysUntilExam?: number,
): { primaryExplanation: string; reasons: string[]; reasonKeys: string[] } {
  const reasons: string[] = [];
  const reasonKeys: string[] = [];

  if (priority === 'high') {
    reasons.push('marked high priority');
    reasonKeys.push('high_priority');
  } else if (priority === 'medium') {
    reasons.push('marked medium priority');
    reasonKeys.push('medium_priority');
  }

  if (isPrimaryExam) {
    reasons.push('associated with your primary examination');
    reasonKeys.push('primary_exam');
  } else if (isSecondaryExam) {
    reasons.push('linked to your selected competitive examination');
    reasonKeys.push('secondary_exam');
  }

  if (needsRevisionCount > 0) {
    reasons.push(
      `has ${needsRevisionCount} topic${needsRevisionCount === 1 ? '' : 's'} marked for revision`,
    );
    reasonKeys.push('needs_revision');
  }

  if (incompleteTopicsCount > 0) {
    reasons.push(
      `has ${incompleteTopicsCount} incomplete topic${incompleteTopicsCount === 1 ? '' : 's'}`,
    );
    reasonKeys.push('incomplete_topics');
  }

  if (deficitMinutes >= 30) {
    reasons.push('is below its study target for this period');
    reasonKeys.push('target_deficit');
  }

  if (daysUntilExam !== undefined && daysUntilExam <= 45) {
    reasons.push(`has an approaching target date (${daysUntilExam} days remaining)`);
    reasonKeys.push('exam_proximity');
  }

  if (reasons.length === 0) {
    reasons.push('part of your active balanced study rotation');
    reasonKeys.push('balanced_rotation');
  }

  const topReasons = reasons.slice(0, 3);
  let joinedReasons = topReasons[0];
  if (topReasons.length === 2) {
    joinedReasons = `${topReasons[0]} and ${topReasons[1]}`;
  } else if (topReasons.length >= 3) {
    joinedReasons = `${topReasons[0]}, ${topReasons[1]}, and ${topReasons[2]}`;
  }

  return {
    primaryExplanation: `${subjectName} was prioritized because it is ${joinedReasons}.`,
    reasons,
    reasonKeys,
  };
}

export function scoreSubjectsForPlanning(
  subjectsWithMetrics: SubjectWithMetrics[],
  profile: StudentOnboardingProfile,
  existingKeptOccurrences: ExpandedTimetableOccurrence[],
  activeAvailableDaysCount: number,
  referenceDateKey: string,
  weights: SubjectPriorityWeights = DEFAULT_PRIORITY_WEIGHTS,
): SubjectPriorityScoreBreakdown[] {
  const activeSubjects = subjectsWithMetrics.filter((item) => item.subject.isActive);
  if (activeSubjects.length === 0) {
    return [];
  }

  const primaryExamId = profile.examinations[0]?.id;
  const secondaryExamIds = new Set(profile.examinations.slice(1).map((e) => e.id));
  const examNameById = new Map(profile.examinations.map((e) => [e.id, e.name]));

  const daysMultiplier = Math.max(1, activeAvailableDaysCount);

  // Total recent actual minutes across all subjects to gauge neglect/balance
  const maxActualMinutes = Math.max(
    60,
    ...activeSubjects.map((s) => s.totalActualMinutes + s.plannedMinutesToday),
  );

  const breakdowns: SubjectPriorityScoreBreakdown[] = activeSubjects.map((item) => {
    const { subject, topicProgress } = item;

    // 1. Exam importance
    const hasPrimaryExam = Boolean(
      primaryExamId && subject.examIds.includes(primaryExamId),
    );
    const hasSecondaryExam = subject.examIds.some((id) => secondaryExamIds.has(id));
    const isCompetitivePrimaryFallback =
      !primaryExamId &&
      subject.category === 'competitive' &&
      (profile.goals.primaryGoal === 'crack_exam' ||
        profile.goals.primaryGoal === 'balance_both');

    const isPrimaryExamSubject = hasPrimaryExam || isCompetitivePrimaryFallback;
    const isSecondaryExamSubject = !isPrimaryExamSubject && hasSecondaryExam;

    const examImportanceScore = isPrimaryExamSubject
      ? weights.primaryExamWeight
      : isSecondaryExamSubject
        ? weights.secondaryExamWeight
        : subject.category === 'college' || subject.category === 'school'
          ? Math.round(weights.secondaryExamWeight * 0.75)
          : 6;

    // 2. Subject priority
    const priorityLevelScore =
      subject.priority === 'high'
        ? weights.highPriorityWeight
        : subject.priority === 'medium'
          ? weights.mediumPriorityWeight
          : weights.lowPriorityWeight;

    // 3. Topic status (not_started + in_progress)
    const incompleteTopicsCount =
      topicProgress.notStartedTopics + topicProgress.inProgressTopics;
    const topicRatio =
      topicProgress.totalTopics > 0
        ? incompleteTopicsCount / topicProgress.totalTopics
        : 0.5;
    const topicStatusScore = Math.round(
      weights.incompleteTopicsWeight * Math.min(1, topicRatio + (incompleteTopicsCount > 0 ? 0.25 : 0)),
    );

    // 4. Revision need (needs_revision topics)
    const needsRevisionTopicsCount = topicProgress.needsRevisionTopics;
    const revisionNeedScore =
      needsRevisionTopicsCount > 0
        ? Math.min(
            weights.needsRevisionWeight,
            Math.round(
              weights.needsRevisionWeight *
                Math.min(1, 0.5 + needsRevisionTopicsCount * 0.25),
            ),
          )
        : 0;

    // 5. Difficulty
    const difficultyScore =
      subject.difficulty === 'hard'
        ? weights.difficultyHardWeight
        : subject.difficulty === 'medium'
          ? weights.difficultyMediumWeight
          : weights.difficultyEasyWeight;

    // 6. Target progress / deficit in planning period
    const dailyTarget = Math.max(
      15,
      subject.dailyTargetMinutes || PROVISIONAL_SUBJECT_TARGET_MINUTES,
    );
    const periodTargetMinutes = dailyTarget * daysMultiplier;
    const existingPlannedMinutes = existingKeptOccurrences
      .filter((o) => o.subjectId === subject.id && o.status !== 'skipped')
      .reduce((sum, o) => sum + o.plannedMinutes, 0);

    const deficitMinutes = Math.max(0, periodTargetMinutes - existingPlannedMinutes);
    const deficitRatio =
      periodTargetMinutes > 0 ? deficitMinutes / periodTargetMinutes : 0;
    const targetDeficitScore = Math.round(weights.targetDeficitWeight * deficitRatio);

    // 7. Exam proximity
    const daysUntilExam = computeDaysUntilExam(item, profile, referenceDateKey);
    let examProximityScore = 0;
    if (daysUntilExam !== undefined) {
      if (daysUntilExam <= 14) {
        examProximityScore = weights.examProximityWeight;
      } else if (daysUntilExam <= 45) {
        examProximityScore = Math.round(weights.examProximityWeight * 0.75);
      } else if (daysUntilExam <= 90) {
        examProximityScore = Math.round(weights.examProximityWeight * 0.45);
      } else {
        examProximityScore = Math.round(weights.examProximityWeight * 0.2);
      }
    }

    // 8. Recent study distribution (boost neglected subjects)
    const recentLoad = item.totalActualMinutes + existingPlannedMinutes;
    const neglectRatio = Math.max(0, 1 - recentLoad / maxActualMinutes);
    const recentDistributionScore = Math.round(
      weights.recentNeglectWeight * neglectRatio,
    );

    const totalScore =
      examImportanceScore +
      priorityLevelScore +
      topicStatusScore +
      revisionNeedScore +
      difficultyScore +
      targetDeficitScore +
      examProximityScore +
      recentDistributionScore;

    const associatedExamNames = subject.examIds
      .map((id) => examNameById.get(id))
      .filter((name): name is string => Boolean(name));

    const { primaryExplanation, reasons, reasonKeys } = buildPriorityExplanation(
      subject.name,
      subject.priority,
      isPrimaryExamSubject,
      isSecondaryExamSubject,
      incompleteTopicsCount,
      needsRevisionTopicsCount,
      deficitMinutes,
      daysUntilExam,
    );

    return {
      subjectId: subject.id,
      subjectName: subject.name,
      colorKey: subject.colorKey,
      iconKey: subject.iconKey,
      priority: subject.priority,
      difficulty: subject.difficulty,
      totalScore,
      examImportanceScore,
      priorityLevelScore,
      topicStatusScore,
      revisionNeedScore,
      difficultyScore,
      targetDeficitScore,
      examProximityScore,
      recentDistributionScore,
      isPrimaryExamSubject,
      isSecondaryExamSubject,
      associatedExamNames,
      incompleteTopicsCount,
      needsRevisionTopicsCount,
      daysUntilExam,
      periodTargetMinutes,
      existingPlannedMinutes,
      deficitMinutes,
      reasons,
      reasonKeys,
      primaryExplanation,
    };
  });

  return breakdowns.sort((a, b) => {
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    return a.subjectName.localeCompare(b.subjectName);
  });
}
