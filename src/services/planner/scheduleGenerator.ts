import {
  calculateDailyAvailability,
  isReplacableGeneratedOccurrence,
  listDateKeysInRange,
} from '@/services/planner/availabilityCalculator';
import { scoreSubjectsForPlanning } from '@/services/planner/subjectPriorityScorer';
import {
  createSubjectTopicQueue,
  pickNextTopicFromQueue,
  type SubjectTopicQueueState,
  type TopicAllocationSelection,
} from '@/services/planner/topicAllocator';
import {
  expandBlocksForDateRange,
  formatLocalDateKey,
  minutesToTime,
  snapMinutesToIncrement,
} from '@/services/timetable/recurrenceEngine';
import type {
  AvailableTimeSlot,
  DailyAvailabilitySummary,
  ExpandedTimetableOccurrence,
  PlannerWarningItem,
  PlanningRequest,
  ProposedSchedulePlan,
  ProposedStudySession,
  StudentOnboardingProfile,
  SubjectAllocationSummary,
  SubjectPriorityScoreBreakdown,
  SubjectWithMetrics,
  TimetableSessionBlock,
} from '@/types/domain';

function createDeterministicSessionId(
  batchId: string,
  dateKey: string,
  startMin: number,
  subjectId: string,
): string {
  return `plan-${batchId}-${dateKey}-${startMin}-${subjectId.slice(0, 8)}`;
}

export function buildSessionExplanation(
  subjectBreakdown: SubjectPriorityScoreBreakdown,
  topicSelection: TopicAllocationSelection,
  slot: AvailableTimeSlot,
): { explanation: string; reasons: string[]; reasonKeys: string[] } {
  const reasons: string[] = [];
  const reasonKeys: string[] = [...subjectBreakdown.reasonKeys];

  if (slot.isPreferredPeriod && slot.periodKey) {
    const periodLabel = slot.periodKey.replace('_', ' ');
    reasons.push(`Scheduled during your preferred ${periodLabel} study period`);
    reasonKeys.push('preferred_period');
  } else {
    reasons.push('Placed in an open, conflict-free study window');
    reasonKeys.push('conflict_free_slot');
  }

  if (subjectBreakdown.isPrimaryExamSubject) {
    reasons.push('Prioritized because this is your primary exam subject');
  } else if (subjectBreakdown.priority === 'high') {
    reasons.push('Prioritized because this subject is marked high priority');
  }

  if (topicSelection.reasonTag === 'needs_revision_topic' && topicSelection.topicTitle) {
    reasons.push(`Added because "${topicSelection.topicTitle}" needs revision`);
    reasonKeys.push('topic_needs_revision');
  } else if (
    topicSelection.reasonTag === 'in_progress_topic' &&
    topicSelection.topicTitle
  ) {
    reasons.push(`Continues your in-progress topic "${topicSelection.topicTitle}"`);
    reasonKeys.push('topic_in_progress');
  } else if (
    topicSelection.reasonTag === 'high_priority_topic' &&
    topicSelection.topicTitle
  ) {
    reasons.push(`Focuses on high-priority topic "${topicSelection.topicTitle}"`);
    reasonKeys.push('topic_high_priority');
  } else if (topicSelection.reasonTag === 'periodic_revision') {
    reasons.push('Includes spaced revision to reinforce retention');
    reasonKeys.push('periodic_revision');
  }

  if (subjectBreakdown.deficitMinutes >= 30) {
    reasons.push('Selected because this subject is below its study target');
  }

  const explanation = `${reasons.slice(0, 2).join('. ')}.`;
  return { explanation, reasons, reasonKeys };
}

export interface GenerateStudyPlanInput {
  request: PlanningRequest;
  profile: StudentOnboardingProfile;
  subjectsWithMetrics: SubjectWithMetrics[];
  masterBlocks: TimetableSessionBlock[];
  referenceDate?: Date;
  batchId?: string;
}

/**
 * Deterministic, explainable study plan generator.
 * Never mutates stored timetable records — returns a ProposedSchedulePlan preview.
 */
export function generateStudyPlan({
  request,
  profile,
  subjectsWithMetrics,
  masterBlocks,
  referenceDate = new Date(),
  batchId: customBatchId,
}: GenerateStudyPlanInput): ProposedSchedulePlan {
  const todayKey = formatLocalDateKey(referenceDate);
  const batchId =
    customBatchId ??
    `batch-${request.startDate.replace(/-/g, '')}-${request.includedSubjectIds.length}`;
  const createdAt = referenceDate.toISOString();

  const dateKeys = listDateKeysInRange(request.startDate, request.endDate);
  const allExpandedInRange = expandBlocksForDateRange(
    masterBlocks,
    request.startDate,
    request.endDate,
  );

  const keptExistingOccurrences: ExpandedTimetableOccurrence[] = [];
  const replacedGeneratedOccurrences: ExpandedTimetableOccurrence[] = [];

  for (const occ of allExpandedInRange) {
    if (occ.status === 'skipped') continue;
    if (
      isReplacableGeneratedOccurrence(
        occ,
        todayKey,
        request.replaceExistingGenerated,
        request.protectManualSessions,
      )
    ) {
      replacedGeneratedOccurrences.push(occ);
    } else {
      keptExistingOccurrences.push(occ);
    }
  }

  // Calculate availability per day
  const dailyAvailability: DailyAvailabilitySummary[] = dateKeys.map((dateKey) => {
    const dayOccs = allExpandedInRange.filter((o) => o.date === dateKey);
    return calculateDailyAvailability(dateKey, profile, dayOccs, {
      todayKey,
      preferredPeriods: request.preferredPeriods,
      minimumGapMinutes: request.minimumGapMinutes,
      minSlotMinutes: 20,
      replaceExistingGenerated: request.replaceExistingGenerated,
      protectManualSessions: request.protectManualSessions,
      dailyTargetMinutesOverride: request.dailyStudyTargetMinutes,
    });
  });

  const activeAvailableDaysCount = dailyAvailability.filter(
    (d) => d.isAvailableDay,
  ).length;

  // Filter included active subjects
  const includedSet = new Set(request.includedSubjectIds);
  const eligibleSubjects = subjectsWithMetrics.filter(
    (item) =>
      item.subject.isActive &&
      (includedSet.size === 0 || includedSet.has(item.subject.id)),
  );

  const warnings: PlannerWarningItem[] = [];

  if (eligibleSubjects.length === 0) {
    warnings.push({
      id: 'warn-no-subjects',
      kind: 'no_subjects',
      severity: 'warning',
      message:
        'No active subjects are selected for plan generation. Add or select at least one subject to build a schedule.',
    });
  }

  const unavailableDaysCount = dailyAvailability.filter(
    (d) => !d.isAvailableDay,
  ).length;
  if (unavailableDaysCount > 0) {
    warnings.push({
      id: 'warn-unavailable-days',
      kind: 'unavailable_days',
      severity: 'info',
      message: `${unavailableDaysCount} day${unavailableDaysCount === 1 ? ' is' : 's are'} marked as non-study days in your availability settings and were skipped.`,
    });
  }

  const priorityBreakdowns = scoreSubjectsForPlanning(
    eligibleSubjects,
    profile,
    keptExistingOccurrences,
    activeAvailableDaysCount,
    request.startDate,
  );

  const subjectById = new Map(eligibleSubjects.map((s) => [s.subject.id, s]));
  const topicQueues = new Map<string, SubjectTopicQueueState>();
  for (const item of eligibleSubjects) {
    topicQueues.set(
      item.subject.id,
      createSubjectTopicQueue(item, {
        includeRevisionSessions: request.includeRevisionSessions,
        includeNeedsRevisionTopics: request.includeNeedsRevisionTopics,
        revisionFrequency: request.revisionFrequency,
        preferredSessionDurationMinutes: request.preferredSessionDurationMinutes,
      }),
    );
  }

  // Track cumulative allocated minutes per subject across the planning period
  const allocatedBySubject = new Map<string, number>();
  for (const b of priorityBreakdowns) {
    allocatedBySubject.set(b.subjectId, b.existingPlannedMinutes);
  }

  const proposedSessions: ProposedStudySession[] = [];
  let rotationOffset = 0;

  for (const dayAvail of dailyAvailability) {
    if (!dayAvail.isAvailableDay || priorityBreakdowns.length === 0) {
      continue;
    }

    const keptMinutesOnDay = keptExistingOccurrences
      .filter((o) => o.date === dayAvail.date)
      .reduce((sum, o) => sum + o.plannedMinutes, 0);

    let remainingDailyBudget = Math.max(
      0,
      request.dailyStudyTargetMinutes - keptMinutesOnDay,
    );

    if (remainingDailyBudget < 20 || dayAvail.freeSlots.length === 0) {
      continue;
    }

    // Track subjects used today and sessions per subject today to prevent single-subject monopoly
    const subjectsUsedToday = new Set<string>();
    const sessionsPerSubjectToday = new Map<string, number>();
    const maxSessionsPerSingleSubjectToday =
      priorityBreakdowns.length > 1 ? 2 : 6;

    // Mutable copy of free slots for this day
    const slotsQueue: AvailableTimeSlot[] = dayAvail.freeSlots.map((s) => ({ ...s }));
    let consecutiveMinutesInCurrentRun = 0;
    let lastSessionEndMin = -1;

    while (remainingDailyBudget >= 20 && slotsQueue.length > 0) {
      const slot = slotsQueue[0];
      if (slot.durationMinutes < 20) {
        slotsQueue.shift();
        continue;
      }

      // Check if we continuing a consecutive run or starting fresh
      if (lastSessionEndMin !== -1 && slot.startMinutes - lastSessionEndMin > 25) {
        consecutiveMinutesInCurrentRun = 0;
      }

      // Pick the best subject for this slot using priority score + remaining deficit + rotation
      const allEligibleToday = priorityBreakdowns.filter((b) => {
        const countToday = sessionsPerSubjectToday.get(b.subjectId) ?? 0;
        if (countToday >= maxSessionsPerSingleSubjectToday) return false;
        if (
          !subjectsUsedToday.has(b.subjectId) &&
          subjectsUsedToday.size >= request.maxSubjectsPerDay
        ) {
          return false;
        }
        return true;
      });

      if (allEligibleToday.length === 0) {
        break;
      }

      // Prefer subjects that have not yet met their periodTargetMinutes so no subject is over-allocated while others have deficit
      const underTargetCandidates = allEligibleToday.filter(
        (b) => (allocatedBySubject.get(b.subjectId) ?? 0) < b.periodTargetMinutes,
      );
      const candidateBreakdowns =
        underTargetCandidates.length > 0 ? underTargetCandidates : allEligibleToday;

      // Rank candidates dynamically by (priorityScore * deficitMultiplier - todayCountPenalty)
      const rankedCandidates = [...candidateBreakdowns].sort((a, b) => {
        const allocA = allocatedBySubject.get(a.subjectId) ?? 0;
        const allocB = allocatedBySubject.get(b.subjectId) ?? 0;
        const remA = Math.max(0, a.periodTargetMinutes - allocA);
        const remB = Math.max(0, b.periodTargetMinutes - allocB);
        const todayCountA = sessionsPerSubjectToday.get(a.subjectId) ?? 0;
        const todayCountB = sessionsPerSubjectToday.get(b.subjectId) ?? 0;

        // Encourage variety across the day while respecting priority and deficit
        const dynamicScoreA =
          a.totalScore +
          Math.min(45, Math.round(remA / 10)) -
          todayCountA * 35 +
          (priorityBreakdowns.indexOf(a) === rotationOffset % priorityBreakdowns.length
            ? 12
            : 0);
        const dynamicScoreB =
          b.totalScore +
          Math.min(45, Math.round(remB / 10)) -
          todayCountB * 35 +
          (priorityBreakdowns.indexOf(b) === rotationOffset % priorityBreakdowns.length
            ? 12
            : 0);

        if (dynamicScoreB !== dynamicScoreA) {
          return dynamicScoreB - dynamicScoreA;
        }
        return a.subjectName.localeCompare(b.subjectName);
      });

      const chosenBreakdown = rankedCandidates[0];
      const subjectItem = subjectById.get(chosenBreakdown.subjectId)!;
      const topicQueue = topicQueues.get(chosenBreakdown.subjectId)!;

      const topicSelection = pickNextTopicFromQueue(topicQueue, subjectItem, {
        includeRevisionSessions: request.includeRevisionSessions,
        includeNeedsRevisionTopics: request.includeNeedsRevisionTopics,
        revisionFrequency: request.revisionFrequency,
        preferredSessionDurationMinutes: request.preferredSessionDurationMinutes,
      });

      const currentSubjectAllocated =
        allocatedBySubject.get(chosenBreakdown.subjectId) ?? 0;
      const remainingSubjectTarget = Math.max(
        20,
        chosenBreakdown.periodTargetMinutes - currentSubjectAllocated,
      );

      // Compute concrete session duration (snapped to 5m, minimum 20m)
      const desiredMinutes = Math.min(
        topicSelection.recommendedMinutes,
        remainingDailyBudget,
        slot.durationMinutes,
        underTargetCandidates.length > 0
          ? remainingSubjectTarget
          : topicSelection.recommendedMinutes,
      );
      const sessionMinutes = Math.max(
        20,
        Math.min(
          slot.durationMinutes,
          Math.round(desiredMinutes / 5) * 5,
        ),
      );

      const startMin = slot.startMinutes;
      const endMin = startMin + sessionMinutes;

      consecutiveMinutesInCurrentRun += sessionMinutes;

      // Determine break after this session
      const hitConsecutiveCap =
        consecutiveMinutesInCurrentRun >= request.maxConsecutiveStudyMinutes;
      const breakAfterMinutes = hitConsecutiveCap
        ? Math.max(15, request.breakDurationMinutes + 5)
        : request.breakDurationMinutes;

      if (hitConsecutiveCap) {
        consecutiveMinutesInCurrentRun = 0;
      }

      const { explanation, reasons, reasonKeys } = buildSessionExplanation(
        chosenBreakdown,
        topicSelection,
        slot,
      );

      const sessionTitle = topicSelection.topicTitle
        ? `${chosenBreakdown.subjectName}: ${topicSelection.topicTitle}`
        : topicSelection.sessionType === 'revision'
          ? `${chosenBreakdown.subjectName} Revision`
          : chosenBreakdown.subjectName;

      const proposedSession: ProposedStudySession = {
        id: createDeterministicSessionId(
          batchId,
          dayAvail.date,
          startMin,
          chosenBreakdown.subjectId,
        ),
        date: dayAvail.date,
        startTime: minutesToTime(startMin),
        endTime: minutesToTime(endMin),
        plannedMinutes: sessionMinutes,
        breakAfterMinutes,
        title: sessionTitle,
        subjectId: chosenBreakdown.subjectId,
        subjectName: chosenBreakdown.subjectName,
        iconKey: chosenBreakdown.iconKey,
        colorKey: chosenBreakdown.colorKey,
        topicId: topicSelection.topicId,
        topicTitle: topicSelection.topicTitle,
        sessionType: topicSelection.sessionType,
        priority: chosenBreakdown.priority,
        generationSource: 'generated',
        generationBatchId: batchId,
        explanation,
        reasons,
        reasonKeys,
        isPreferredSlot: slot.isPreferredPeriod,
        isLocked: false,
        selected: true,
      };

      proposedSessions.push(proposedSession);

      // Update tracking counters
      remainingDailyBudget = Math.max(0, remainingDailyBudget - sessionMinutes);
      subjectsUsedToday.add(chosenBreakdown.subjectId);
      sessionsPerSubjectToday.set(
        chosenBreakdown.subjectId,
        (sessionsPerSubjectToday.get(chosenBreakdown.subjectId) ?? 0) + 1,
      );
      allocatedBySubject.set(
        chosenBreakdown.subjectId,
        (allocatedBySubject.get(chosenBreakdown.subjectId) ?? 0) + sessionMinutes,
      );
      lastSessionEndMin = endMin;
      rotationOffset += 1;

      // Advance or consume current slot by sessionMinutes + breakAfterMinutes
      const nextSlotStartRaw = endMin + breakAfterMinutes;
      const nextSlotStart = snapMinutesToIncrement(nextSlotStartRaw, 5);
      if (slot.endMinutes - nextSlotStart >= 20) {
        slotsQueue[0] = {
          ...slot,
          startMinutes: nextSlotStart,
          startTime: minutesToTime(nextSlotStart),
          durationMinutes: slot.endMinutes - nextSlotStart,
        };
      } else {
        slotsQueue.shift();
      }
    }
  }

  // Sort proposed sessions chronologically by date + startTime
  proposedSessions.sort(
    (a, b) =>
      a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
  );

  // Build per-subject allocation summaries
  const subjectAllocations: SubjectAllocationSummary[] = priorityBreakdowns.map(
    (b) => {
      const subjectProposed = proposedSessions.filter(
        (s) => s.subjectId === b.subjectId && s.selected,
      );
      const proposedNewMinutes = subjectProposed.reduce(
        (sum, s) => sum + s.plannedMinutes,
        0,
      );
      const topicsSet = new Set<string>();
      for (const s of subjectProposed) {
        if (s.topicTitle) {
          topicsSet.add(s.topicTitle);
        }
      }

      const totalAllocatedMinutes = b.existingPlannedMinutes + proposedNewMinutes;

      return {
        subjectId: b.subjectId,
        subjectName: b.subjectName,
        colorKey: b.colorKey,
        iconKey: b.iconKey,
        priority: b.priority,
        difficulty: b.difficulty,
        targetMinutesInPeriod: b.periodTargetMinutes,
        existingKeptMinutes: b.existingPlannedMinutes,
        proposedNewMinutes,
        totalAllocatedMinutes,
        sessionsCount: subjectProposed.length,
        topicsCovered: Array.from(topicsSet),
        priorityScore: b.totalScore,
        explanation: b.primaryExplanation,
      };
    },
  );

  const totalAvailableMinutes = dailyAvailability.reduce(
    (sum, d) => sum + d.freeStudyMinutes,
    0,
  );
  const totalTargetMinutes = dailyAvailability.reduce(
    (sum, d) => sum + d.dailyTargetMinutes,
    0,
  );
  const totalExistingKeptMinutes = keptExistingOccurrences.reduce(
    (sum, o) => sum + o.plannedMinutes,
    0,
  );
  const totalProposedNewMinutes = proposedSessions.reduce(
    (sum, s) => sum + s.plannedMinutes,
    0,
  );
  const totalPlannedMinutesAfterSave =
    totalExistingKeptMinutes + totalProposedNewMinutes;
  const unallocatedTargetMinutes = Math.max(
    0,
    totalTargetMinutes - totalPlannedMinutesAfterSave,
  );

  if (
    eligibleSubjects.length > 0 &&
    unallocatedTargetMinutes >= 30 &&
    totalAvailableMinutes < Math.max(0, totalTargetMinutes - totalExistingKeptMinutes)
  ) {
    warnings.push({
      id: 'warn-insufficient-time',
      kind: 'insufficient_time',
      severity: 'warning',
      missingMinutes: unallocatedTargetMinutes,
      message: `Your available free windows allow ${totalAvailableMinutes}m of new sessions, leaving ${unallocatedTargetMinutes}m of your period study target unallocated due to fixed commitments or existing sessions.`,
    });
  }

  for (const alloc of subjectAllocations) {
    const shortfall = alloc.targetMinutesInPeriod - alloc.totalAllocatedMinutes;
    if (shortfall >= 45 && alloc.priority === 'high') {
      warnings.push({
        id: `warn-subject-shortfall-${alloc.subjectId}`,
        kind: 'subject_under_target',
        severity: 'info',
        subjectId: alloc.subjectId,
        subjectName: alloc.subjectName,
        missingMinutes: shortfall,
        message: `${alloc.subjectName} received ${alloc.totalAllocatedMinutes}m (target: ${alloc.targetMinutesInPeriod}m) to keep your daily workload balanced across subjects.`,
      });
    }
  }

  const nonPreferredCount = proposedSessions.filter(
    (s) => !s.isPreferredSlot,
  ).length;
  if (nonPreferredCount > 0 && request.preferredPeriods.length > 0) {
    warnings.push({
      id: 'warn-outside-preferred',
      kind: 'outside_preferred_period',
      severity: 'info',
      message: `${nonPreferredCount} session${nonPreferredCount === 1 ? ' was' : 's were'} placed outside your preferred study periods because preferred windows were full.`,
    });
  }

  return {
    batchId,
    createdAt,
    startDate: request.startDate,
    endDate: request.endDate,
    request,
    proposedSessions,
    keptExistingOccurrences,
    replacedGeneratedOccurrences,
    dailyAvailability,
    subjectAllocations,
    priorityBreakdowns,
    totalAvailableMinutes,
    totalTargetMinutes,
    totalExistingKeptMinutes,
    totalProposedNewMinutes,
    totalPlannedMinutesAfterSave,
    unallocatedTargetMinutes,
    warnings,
  };
}
