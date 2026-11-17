import { addDays, startOfWeek } from 'date-fns';
import {
  formatLocalDateKey,
  parseLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import type {
  ExpandedTimetableOccurrence,
  RevisionFrequencyPreference,
  StudentOnboardingProfile,
  SubjectPriority,
  SubjectWithMetrics,
  SubjectWorkspacePlannerInsight,
  TimetableSessionType,
  TopicRecord,
} from '@/types/domain';

const PRIORITY_RANK: Record<SubjectPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export interface TopicAllocationSelection {
  topicId?: string;
  topicTitle?: string;
  sessionType: TimetableSessionType;
  recommendedMinutes: number;
  reasonTag:
    | 'needs_revision_topic'
    | 'in_progress_topic'
    | 'high_priority_topic'
    | 'next_syllabus_topic'
    | 'periodic_revision'
    | 'general_subject_study';
}

export interface TopicAllocatorOptions {
  includeRevisionSessions: boolean;
  includeNeedsRevisionTopics: boolean;
  revisionFrequency: RevisionFrequencyPreference;
  preferredSessionDurationMinutes: number;
}

export interface SubjectTopicQueueState {
  subjectId: string;
  entries: Array<{
    topic: TopicRecord;
    remainingMinutes: number;
    sessionType: TimetableSessionType;
    reasonTag: TopicAllocationSelection['reasonTag'];
  }>;
  cursor: number;
  sessionsAllocatedCount: number;
}

export function sortCandidateTopicsForPlanning(
  topics: TopicRecord[],
  includeNeedsRevisionTopics: boolean,
): TopicRecord[] {
  const eligible = topics.filter((t) => {
    if (t.status === 'completed') return false;
    if (t.status === 'needs_revision' && !includeNeedsRevisionTopics) return false;
    return true;
  });

  const statusWeight = (status: TopicRecord['status']): number => {
    if (status === 'needs_revision') return 4;
    if (status === 'in_progress') return 3;
    if (status === 'not_started') return 2;
    return 0;
  };

  return [...eligible].sort((a, b) => {
    const sw = statusWeight(b.status) - statusWeight(a.status);
    if (sw !== 0) return sw;
    const pw = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
    if (pw !== 0) return pw;
    return a.order - b.order;
  });
}

export function createSubjectTopicQueue(
  subjectItem: SubjectWithMetrics,
  options: TopicAllocatorOptions,
): SubjectTopicQueueState {
  const sorted = sortCandidateTopicsForPlanning(
    subjectItem.topics,
    options.includeNeedsRevisionTopics,
  );

  const entries = sorted.map((topic) => {
    const isRevision = topic.status === 'needs_revision';
    const reasonTag: TopicAllocationSelection['reasonTag'] = isRevision
      ? 'needs_revision_topic'
      : topic.status === 'in_progress'
        ? 'in_progress_topic'
        : topic.priority === 'high'
          ? 'high_priority_topic'
          : 'next_syllabus_topic';

    return {
      topic,
      remainingMinutes: Math.max(20, Math.min(240, topic.estimatedMinutes || 45)),
      sessionType: (isRevision ? 'revision' : 'study') as TimetableSessionType,
      reasonTag,
    };
  });

  return {
    subjectId: subjectItem.subject.id,
    entries,
    cursor: 0,
    sessionsAllocatedCount: 0,
  };
}

export function pickNextTopicFromQueue(
  queue: SubjectTopicQueueState,
  subjectItem: SubjectWithMetrics,
  options: TopicAllocatorOptions,
): TopicAllocationSelection {
  queue.sessionsAllocatedCount += 1;
  const { subject } = subjectItem;

  // Determine base session duration adjusted for difficulty
  const basePref = Math.max(20, options.preferredSessionDurationMinutes || 45);
  const difficultyAdjustedMinutes =
    subject.difficulty === 'hard' && basePref >= 60 ? 45 : basePref;

  // Check if this slot should be a periodic revision session
  const revisionCadence =
    options.revisionFrequency === 'high'
      ? 2
      : options.revisionFrequency === 'balanced'
        ? 3
        : 5;

  const shouldSchedulePeriodicRevision =
    options.includeRevisionSessions &&
    queue.sessionsAllocatedCount > 1 &&
    queue.sessionsAllocatedCount % revisionCadence === 0;

  if (queue.entries.length === 0) {
    // Subject has no incomplete topics (or no topics defined) - schedule general subject study/revision
    return {
      topicId: undefined,
      topicTitle: undefined,
      sessionType: shouldSchedulePeriodicRevision ? 'revision' : 'study',
      recommendedMinutes: shouldSchedulePeriodicRevision
        ? Math.max(25, Math.min(40, difficultyAdjustedMinutes))
        : difficultyAdjustedMinutes,
      reasonTag: shouldSchedulePeriodicRevision
        ? 'periodic_revision'
        : 'general_subject_study',
    };
  }

  // Find next entry with remainingMinutes > 0, or reset remainingMinutes if all have been covered once
  let attempts = 0;
  while (attempts < queue.entries.length) {
    const idx = (queue.cursor + attempts) % queue.entries.length;
    if (queue.entries[idx].remainingMinutes > 0) {
      queue.cursor = idx;
      break;
    }
    attempts += 1;
  }

  if (attempts === queue.entries.length) {
    // All incomplete topics have been allocated at least their estimated duration; reset for continued study
    for (const entry of queue.entries) {
      entry.remainingMinutes = Math.max(
        25,
        Math.min(180, entry.topic.estimatedMinutes || 45),
      );
    }
    queue.cursor = 0;
  }

  const currentEntry = queue.entries[queue.cursor];
  const isRevision =
    currentEntry.sessionType === 'revision' || shouldSchedulePeriodicRevision;

  const targetMinutes = isRevision
    ? Math.max(25, Math.min(45, difficultyAdjustedMinutes))
    : Math.max(
        25,
        Math.min(difficultyAdjustedMinutes, currentEntry.remainingMinutes),
      );

  currentEntry.remainingMinutes = Math.max(
    0,
    currentEntry.remainingMinutes - targetMinutes,
  );
  if (currentEntry.remainingMinutes < 15) {
    currentEntry.remainingMinutes = 0;
    queue.cursor = (queue.cursor + 1) % queue.entries.length;
  }

  return {
    topicId: currentEntry.topic.id,
    topicTitle: currentEntry.topic.name,
    sessionType: isRevision ? 'revision' : currentEntry.sessionType,
    recommendedMinutes: targetMinutes,
    reasonTag:
      shouldSchedulePeriodicRevision && currentEntry.sessionType !== 'revision'
        ? 'periodic_revision'
        : currentEntry.reasonTag,
  };
}

export function computeSubjectWorkspacePlannerInsight(
  subjectItem: SubjectWithMetrics,
  profile: StudentOnboardingProfile,
  allOccurrences: ExpandedTimetableOccurrence[],
  excludedSubjectIds: string[],
  todayKey = formatLocalDateKey(new Date()),
): SubjectWorkspacePlannerInsight {
  const { subject, topics, plannedMinutesToday, actualMinutesToday } = subjectItem;
  const sortedCandidates = sortCandidateTopicsForPlanning(topics, true);
  const recommendedNextTopic = sortedCandidates[0] ?? null;
  const revisionTopics = topics.filter((t) => t.status === 'needs_revision');

  const basePref = profile.preferences?.sessionDurationMinutes || 45;
  const suggestedSessionMinutes =
    subject.difficulty === 'hard' && basePref > 45
      ? 45
      : recommendedNextTopic
        ? Math.max(25, Math.min(basePref, recommendedNextTopic.estimatedMinutes || basePref))
        : basePref;

  const upcomingGeneratedSessions = allOccurrences.filter(
    (occ) =>
      occ.subjectId === subject.id &&
      occ.date >= todayKey &&
      occ.status !== 'skipped' &&
      (occ.generationSource === 'generated' ||
        occ.generationSource === 'optimized' ||
        occ.generationSource === 'recovered'),
  );

  const dailyTargetMinutes = Math.max(30, subject.dailyTargetMinutes || 60);
  const effectiveTodayMinutes = Math.max(plannedMinutesToday, actualMinutesToday);
  const dailyDeficitMinutes = Math.max(0, dailyTargetMinutes - effectiveTodayMinutes);
  const isBehindDailyTarget = dailyDeficitMinutes >= 15;

  const weekStart = startOfWeek(parseLocalDateKey(todayKey), { weekStartsOn: 1 });
  const weekStartKey = formatLocalDateKey(weekStart);
  const weekEndKey = formatLocalDateKey(addDays(weekStart, 6));
  const activeStudyDaysCount = Math.max(
    1,
    profile.availability?.availableDays?.length || 6,
  );
  const weeklyTargetMinutes = dailyTargetMinutes * activeStudyDaysCount;

  const plannedMinutesThisWeek = allOccurrences
    .filter(
      (occ) =>
        occ.subjectId === subject.id &&
        occ.date >= weekStartKey &&
        occ.date <= weekEndKey &&
        occ.status !== 'skipped',
    )
    .reduce((sum, occ) => sum + occ.plannedMinutes, 0);

  const weeklyDeficitMinutes = Math.max(
    0,
    weeklyTargetMinutes - plannedMinutesThisWeek,
  );
  const isBehindWeeklyTarget = weeklyDeficitMinutes >= 30;

  let recommendationExplanation = `${subject.name} is on track with your study targets.`;
  if (recommendedNextTopic?.status === 'needs_revision') {
    recommendationExplanation = `Focus on "${recommendedNextTopic.name}" next because it is marked for revision.`;
  } else if (recommendedNextTopic?.status === 'in_progress') {
    recommendationExplanation = `Continue "${recommendedNextTopic.name}" (${suggestedSessionMinutes}m session recommended) to finish your in-progress syllabus topic.`;
  } else if (recommendedNextTopic) {
    recommendationExplanation = `Start "${recommendedNextTopic.name}" next based on its ${recommendedNextTopic.priority} priority and syllabus sequence.`;
  } else if (isBehindDailyTarget) {
    recommendationExplanation = `${subject.name} is ${dailyDeficitMinutes}m behind today's target of ${dailyTargetMinutes}m.`;
  }

  return {
    subjectId: subject.id,
    recommendedNextTopic,
    revisionTopics,
    suggestedSessionMinutes,
    upcomingGeneratedSessions,
    isIncludedInNextPlan: !excludedSubjectIds.includes(subject.id),
    dailyTargetMinutes,
    plannedMinutesToday,
    isBehindDailyTarget,
    dailyDeficitMinutes,
    weeklyTargetMinutes,
    plannedMinutesThisWeek,
    isBehindWeeklyTarget,
    weeklyDeficitMinutes,
    recommendationExplanation,
  };
}
