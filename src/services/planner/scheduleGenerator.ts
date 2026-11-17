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

/**
 * Largest-remainder (Hamilton) integer minute allocation.
 * Guarantees that the sum of integer minutes allocated across items equals
 * `totalMinutes` strictly, using deterministic remainder & tie-breaking.
 */
export function allocateMinutesLargestRemainder(
  totalMinutes: number,
  weightedItems: Array<{ subjectId: string; weight: number; sortName: string }>,
): Map<string, number> {
  const result = new Map<string, number>();
  const target = Math.max(0, Math.round(totalMinutes));
  if (target <= 0 || weightedItems.length === 0) {
    for (const item of weightedItems) {
      result.set(item.subjectId, 0);
    }
    return result;
  }

  const sanitized = weightedItems.map((item) => ({
    ...item,
    weight: Math.max(1, item.weight),
  }));
  const totalWeight = sanitized.reduce((sum, item) => sum + item.weight, 0);

  const rows = sanitized.map((item) => {
    const exact = (target * item.weight) / totalWeight;
    const floored = Math.floor(exact);
    return {
      subjectId: item.subjectId,
      weight: item.weight,
      sortName: item.sortName,
      floored,
      remainder: exact - floored,
    };
  });

  let allocatedSum = rows.reduce((sum, r) => sum + r.floored, 0);
  const missing = target - allocatedSum;

  const rankedForRemainder = [...rows].sort((a, b) => {
    if (Math.abs(b.remainder - a.remainder) > 1e-9) {
      return b.remainder - a.remainder;
    }
    if (b.weight !== a.weight) {
      return b.weight - a.weight;
    }
    return a.sortName.localeCompare(b.sortName);
  });

  for (let i = 0; i < missing && i < rankedForRemainder.length; i += 1) {
    rankedForRemainder[i].floored += 1;
    allocatedSum += 1;
  }

  for (const r of rows) {
    result.set(r.subjectId, r.floored);
  }
  return result;
}

function splitQuotaIntoSessionChunks(
  quotaMinutes: number,
  preferredDurationMinutes: number,
  minChunkMinutes = 15,
): number[] {
  const total = Math.max(0, Math.round(quotaMinutes));
  if (total <= 0) return [];
  if (total <= Math.max(preferredDurationMinutes + 20, 65)) {
    return [total];
  }

  const targetChunk = Math.max(25, Math.min(90, preferredDurationMinutes || 45));
  let count = Math.max(1, Math.round(total / targetChunk));
  const maxPossibleChunks = Math.max(1, Math.floor(total / minChunkMinutes));
  count = Math.min(count, maxPossibleChunks);

  if (count <= 1) {
    return [total];
  }

  const base = Math.floor(total / count);
  const rem = total - base * count;
  const chunks: number[] = [];
  for (let i = 0; i < count; i += 1) {
    chunks.push(base + (i < rem ? 1 : 0));
  }
  return chunks;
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
 * Distributes the full canonical daily goal using largest-remainder integer
 * minute allocation weighted by genuine academic signals while respecting breaks,
 * fixed commitments, and protected sessions.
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
        false,
        request.protectManualSessions,
      )
    ) {
      replacedGeneratedOccurrences.push(occ);
    } else {
      keptExistingOccurrences.push(occ);
    }
  }

  // Calculate availability per day (15m minimum slot granularity)
  const dailyAvailability: DailyAvailabilitySummary[] = dateKeys.map((dateKey) => {
    const dayOccs = allExpandedInRange.filter((o) => o.date === dateKey);
    return calculateDailyAvailability(dateKey, profile, dayOccs, {
      todayKey,
      preferredPeriods: request.preferredPeriods,
      minimumGapMinutes: request.minimumGapMinutes,
      minSlotMinutes: 15,
      replaceExistingGenerated: false,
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

  const allocatedBySubject = new Map<string, number>();
  for (const b of priorityBreakdowns) {
    allocatedBySubject.set(b.subjectId, b.existingPlannedMinutes);
  }

  const proposedSessions: ProposedStudySession[] = [];
  let availableDayIdx = 0;

  const allDaysAlreadyAtTarget = dailyAvailability
    .filter((d) => d.isAvailableDay)
    .every((d) => {
      const kept = keptExistingOccurrences
        .filter((o) => o.date === d.date)
        .reduce((sum, o) => sum + o.plannedMinutes, 0);
      return kept >= Math.round(request.dailyStudyTargetMinutes);
    });

  for (const dayAvail of dailyAvailability) {
    if (!dayAvail.isAvailableDay || priorityBreakdowns.length === 0) {
      continue;
    }

    const keptMinutesOnDay = keptExistingOccurrences
      .filter((o) => o.date === dayAvail.date)
      .reduce((sum, o) => sum + o.plannedMinutes, 0);

    const remainingDailyGoalMinutes = Math.max(
      0,
      Math.round(request.dailyStudyTargetMinutes - keptMinutesOnDay),
    );
    const neededNewMinutes =
      remainingDailyGoalMinutes > 0
        ? remainingDailyGoalMinutes
        : allDaysAlreadyAtTarget
          ? Math.min(
              Math.round(request.preferredSessionDurationMinutes || 60),
              dayAvail.freeStudyMinutes,
            )
          : 0;

    if (neededNewMinutes <= 0 || dayAvail.freeSlots.length === 0) {
      availableDayIdx += 1;
      continue;
    }

    // Determine how many distinct subjects can be comfortably scheduled today without tiny fragments
    const requestedMaxSubjects =
      request.maxSubjectsPerDay > 0
        ? request.maxSubjectsPerDay
        : priorityBreakdowns.length;
    const minViableSubjectMinutes = 15;
    const maxSubjectsForBudget = Math.max(
      1,
      Math.floor(neededNewMinutes / minViableSubjectMinutes),
    );
    const daySubjectLimit = Math.min(
      priorityBreakdowns.length,
      requestedMaxSubjects,
      maxSubjectsForBudget,
    );

    // Choose subjects for today: rotate cleanly across multi-day plans if capped, otherwise include all eligible
    let daySubjects: SubjectPriorityScoreBreakdown[];
    if (daySubjectLimit >= priorityBreakdowns.length) {
      daySubjects = priorityBreakdowns;
    } else {
      // Always prioritize highest score, rotating tail candidates across days so every subject receives sessions
      const pinnedCount = Math.max(1, Math.min(daySubjectLimit - 1, 2));
      const pinned = priorityBreakdowns.slice(0, pinnedCount);
      const rotatingPool = priorityBreakdowns.slice(pinnedCount);
      const slotsLeft = daySubjectLimit - pinned.length;
      const startRot =
        rotatingPool.length > 0 ? (availableDayIdx * slotsLeft) % rotatingPool.length : 0;
      const rotated: SubjectPriorityScoreBreakdown[] = [];
      for (let i = 0; i < slotsLeft && i < rotatingPool.length; i += 1) {
        rotated.push(rotatingPool[(startRot + i) % rotatingPool.length]);
      }
      daySubjects = [...pinned, ...rotated];
    }

    // Mutable copy of free slots for this day (preserving preferred-first order)
    const slotsQueue: AvailableTimeSlot[] = dayAvail.freeSlots.map((s) => ({ ...s }));
    const totalFreeWindowMinutes = slotsQueue.reduce(
      (sum, s) => sum + s.durationMinutes,
      0,
    );

    // Determine feasible daily study target on this day (never exceeding raw free time)
    const targetToAllocateToday = Math.min(neededNewMinutes, totalFreeWindowMinutes);
    if (targetToAllocateToday <= 0) {
      availableDayIdx += 1;
      continue;
    }

    // Compute exact whole-minute quotas per subject using Largest-Remainder allocation
    const dailyQuotas = allocateMinutesLargestRemainder(
      targetToAllocateToday,
      daySubjects.map((b) => {
        const allocatedSoFar = allocatedBySubject.get(b.subjectId) ?? 0;
        const avgDailyAllocated = allocatedSoFar / Math.max(1, availableDayIdx + 1);
        // Combine priority breakdown score with gentle catch-up balance weight
        const weight = Math.max(10, b.totalScore + Math.max(0, 20 - Math.round(avgDailyAllocated / 10)));
        return {
          subjectId: b.subjectId,
          weight,
          sortName: b.subjectName,
        };
      }),
    );

    // Build interleaved chunk queue across subjects so daily sequence alternates smoothly
    const chunksBySubject = new Map<string, number[]>();
    for (const b of daySubjects) {
      const q = dailyQuotas.get(b.subjectId) ?? 0;
      if (q > 0) {
        chunksBySubject.set(
          b.subjectId,
          splitQuotaIntoSessionChunks(q, request.preferredSessionDurationMinutes, 15),
        );
      }
    }

    const sessionQueue: Array<{ breakdown: SubjectPriorityScoreBreakdown; minutes: number }> = [];
    let addedInPass = true;
    while (addedInPass) {
      addedInPass = false;
      for (const b of daySubjects) {
        const list = chunksBySubject.get(b.subjectId);
        if (list && list.length > 0) {
          sessionQueue.push({ breakdown: b, minutes: list.shift()! });
          addedInPass = true;
        }
      }
    }

    let consecutiveMinutesInCurrentRun = 0;
    let lastSessionEndMin = -1;

    let guard = 0;
    while (sessionQueue.length > 0 && slotsQueue.length > 0 && guard < 120) {
      guard += 1;
      const nextItem = sessionQueue.shift()!;
      const chosenBreakdown = nextItem.breakdown;
      const desiredChunkMinutes = nextItem.minutes;

      // Remove exhausted slots (< 5m unless exact small remainder fits)
      while (slotsQueue.length > 0 && slotsQueue[0].durationMinutes < 10) {
        slotsQueue.shift();
      }
      if (slotsQueue.length === 0) {
        break;
      }

      // Pick the first slot that can hold the full chunk; otherwise take largest/front slot
      let slotIdx = slotsQueue.findIndex((s) => s.durationMinutes >= desiredChunkMinutes);
      if (slotIdx === -1) {
        slotIdx = 0;
      }
      const slot = slotsQueue[slotIdx];

      if (lastSessionEndMin !== -1 && slot.startMinutes - lastSessionEndMin > 25) {
        consecutiveMinutesInCurrentRun = 0;
      }

      let sessionMinutes = desiredChunkMinutes;
      let leftoverMinutes = 0;

      if (slot.durationMinutes < desiredChunkMinutes) {
        // Fit what we can cleanly into this slot and requeue remainder (keeping >= 15m chunks if possible)
        if (desiredChunkMinutes - slot.durationMinutes >= 15 || slotsQueue.length === 1) {
          sessionMinutes = slot.durationMinutes;
          leftoverMinutes = desiredChunkMinutes - sessionMinutes;
        } else {
          const splitFit = Math.max(15, desiredChunkMinutes - 15);
          if (splitFit <= slot.durationMinutes) {
            sessionMinutes = splitFit;
            leftoverMinutes = desiredChunkMinutes - sessionMinutes;
          } else {
            sessionMinutes = slot.durationMinutes;
            leftoverMinutes = desiredChunkMinutes - sessionMinutes;
          }
        }
      }

      if (leftoverMinutes > 0) {
        sessionQueue.unshift({
          breakdown: chosenBreakdown,
          minutes: leftoverMinutes,
        });
      }

      if (sessionMinutes <= 0) {
        slotsQueue.splice(slotIdx, 1);
        continue;
      }

      const subjectItem = subjectById.get(chosenBreakdown.subjectId)!;
      const topicQueue = topicQueues.get(chosenBreakdown.subjectId)!;
      const topicSelection = pickNextTopicFromQueue(topicQueue, subjectItem, {
        includeRevisionSessions: request.includeRevisionSessions,
        includeNeedsRevisionTopics: request.includeNeedsRevisionTopics,
        revisionFrequency: request.revisionFrequency,
        preferredSessionDurationMinutes: sessionMinutes,
      });

      const startMin = slot.startMinutes;
      const endMin = startMin + sessionMinutes;

      consecutiveMinutesInCurrentRun += sessionMinutes;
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
      allocatedBySubject.set(
        chosenBreakdown.subjectId,
        (allocatedBySubject.get(chosenBreakdown.subjectId) ?? 0) + sessionMinutes,
      );
      lastSessionEndMin = endMin;

      // Advance slot by sessionMinutes + breakAfterMinutes (or exact remaining if break wouldn't leave room for another session)
      const nextSlotStart = endMin + breakAfterMinutes;
      if (slot.endMinutes - nextSlotStart >= 15) {
        slotsQueue[slotIdx] = {
          ...slot,
          startMinutes: nextSlotStart,
          startTime: minutesToTime(nextSlotStart),
          durationMinutes: slot.endMinutes - nextSlotStart,
        };
      } else {
        slotsQueue.splice(slotIdx, 1);
      }
    }

    availableDayIdx += 1;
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

  const tightPerSubjectBudget =
    eligibleSubjects.length > 1 &&
    request.dailyStudyTargetMinutes / eligibleSubjects.length < 30;

  const isInsufficientTime =
    eligibleSubjects.length > 0 &&
    (unallocatedTargetMinutes > 0 || tightPerSubjectBudget);

  if (isInsufficientTime) {
    warnings.push({
      id: 'warn-insufficient-time',
      kind: 'insufficient_time',
      severity: 'warning',
      missingMinutes: unallocatedTargetMinutes,
      message:
        unallocatedTargetMinutes > 0
          ? `Your available free windows allow ${totalProposedNewMinutes}m of new sessions, leaving ${unallocatedTargetMinutes}m of your study goal unallocated due to wake/sleep hours, fixed commitments, or existing sessions.`
          : `Your ${request.dailyStudyTargetMinutes}m daily study goal across ${eligibleSubjects.length} subjects leaves under 30m per subject. Top-priority subjects were prioritized first.`,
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
    isInsufficientTime,
    warnings,
  };
}
