import { differenceInCalendarDays } from 'date-fns';
import {
  calculateDailyAvailability,
  listDateKeysInRange,
} from '@/services/planner/availabilityCalculator';
import {
  addDaysToDateKey,
  expandBlocksForDateRange,
  formatLocalDateKey,
  minutesToTime,
  parseLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import type {
  ExpandedTimetableOccurrence,
  MissedSessionCandidate,
  MissedSessionRecoveryOverview,
  PlannerPreferences,
  ProposedStudySession,
  RecoverySessionProposal,
  RecoveryStrategy,
  StudentOnboardingProfile,
  SubjectPriority,
  SubjectWithMetrics,
  TimetableSessionBlock,
} from '@/types/domain';

const PRIORITY_RANK: Record<SubjectPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

/**
 * Identifies overdue/missed timetable sessions without mutating any records.
 *
 * Rules:
 * - Scheduled strictly in the past (`occ.date < todayKey`) and still in `'planned'` or `'missed'` status,
 *   OR scheduled on `todayKey` and explicitly marked `'missed'`.
 * - Never includes `'completed'`, `'skipped'`, future sessions (`occ.date > todayKey`),
 *   or excluded recurring dates.
 */
export function computeMissedSessionRecoveryOverview(
  masterBlocks: TimetableSessionBlock[],
  subjectsWithMetrics: SubjectWithMetrics[],
  profile: StudentOnboardingProfile,
  todayKey = formatLocalDateKey(new Date()),
  lookbackDays = 30,
): MissedSessionRecoveryOverview {
  const lookbackStartKey = addDaysToDateKey(todayKey, -Math.max(7, lookbackDays));
  const futureHorizonKey = addDaysToDateKey(todayKey, 30);

  const allExpanded = expandBlocksForDateRange(
    masterBlocks,
    lookbackStartKey,
    futureHorizonKey,
  );

  // Track which original session IDs already have a scheduled/completed recovery session
  const recoveredOriginalIds = new Set<string>();
  for (const occ of allExpanded) {
    if (occ.recoveredFromSessionId && occ.status !== 'skipped') {
      recoveredOriginalIds.add(occ.recoveredFromSessionId);
    }
  }

  const subjectById = new Map(subjectsWithMetrics.map((s) => [s.subject.id, s.subject]));
  const examNameById = new Map(profile.examinations.map((e) => [e.id, e.name]));
  const todayDate = parseLocalDateKey(todayKey);

  const overdueCandidates: MissedSessionCandidate[] = [];

  for (const occ of allExpanded) {
    const isPastPlanned =
      occ.date < todayKey &&
      (occ.status === 'planned' || occ.status === 'missed');
    const isTodayExplicitlyMissed =
      occ.date === todayKey && occ.status === 'missed';

    if (!isPastPlanned && !isTodayExplicitlyMissed) {
      continue;
    }

    const subject = subjectById.get(occ.subjectId);
    const examIds = subject?.examIds ?? [];
    const examNames = examIds
      .map((id) => examNameById.get(id))
      .filter((n): n is string => Boolean(n));

    const daysOverdue = Math.max(
      1,
      differenceInCalendarDays(todayDate, parseLocalDateKey(occ.date)),
    );

    const isAlreadyRecovered =
      Boolean(occ.recoveryResolvedBySessionId) || recoveredOriginalIds.has(occ.id);
    const isDismissed = Boolean(occ.recoveryDismissed);

    const resolvedPriority: SubjectPriority =
      occ.priority === 'high' || subject?.priority === 'high'
        ? 'high'
        : occ.priority && occ.priority !== 'medium'
          ? occ.priority
          : subject?.priority ?? occ.priority ?? 'medium';

    overdueCandidates.push({
      occurrence: occ,
      subjectId: occ.subjectId,
      subjectName: occ.subjectName,
      colorKey: occ.colorKey,
      iconKey: occ.iconKey,
      topicId: occ.topicId,
      topicTitle: occ.topicTitle,
      originalDate: occ.date,
      originalStartTime: occ.startTime,
      originalEndTime: occ.endTime,
      plannedMinutes: occ.plannedMinutes,
      priority: resolvedPriority,
      daysOverdue,
      examNames,
      isAlreadyRecovered,
      isDismissed,
    });
  }

  // Sort overdue candidates: actionable first, then high priority, then most recent overdue date
  overdueCandidates.sort((a, b) => {
    const actA = !a.isAlreadyRecovered && !a.isDismissed ? 1 : 0;
    const actB = !b.isAlreadyRecovered && !b.isDismissed ? 1 : 0;
    if (actB !== actA) return actB - actA;

    const prioDiff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
    if (prioDiff !== 0) return prioDiff;

    return b.originalDate.localeCompare(a.originalDate);
  });

  const actionableCandidates = overdueCandidates.filter(
    (c) => !c.isAlreadyRecovered && !c.isDismissed,
  );

  const totalOverdueCount = actionableCandidates.length;
  const totalOutstandingMinutes = actionableCandidates.reduce(
    (sum, c) => sum + c.plannedMinutes,
    0,
  );
  const highPriorityOverdueCount = actionableCandidates.filter(
    (c) => c.priority === 'high',
  ).length;

  const allRecoveredOccurrences = allExpanded.filter(
    (occ) => occ.generationSource === 'recovered' && occ.status !== 'skipped',
  );
  const upcomingRecoveryOccurrences = allRecoveredOccurrences.filter(
    (occ) =>
      occ.date >= todayKey &&
      (occ.status === 'planned' || occ.status === 'in_progress'),
  );
  const completedRecoveryCount = allRecoveredOccurrences.filter(
    (occ) => occ.status === 'completed',
  ).length;
  const totalRecoveryScheduledCount = allRecoveredOccurrences.length;
  const recoveryCompletionRate =
    totalRecoveryScheduledCount > 0
      ? Math.min(
          100,
          Math.round((completedRecoveryCount / totalRecoveryScheduledCount) * 100),
        )
      : 0;

  return {
    overdueCandidates,
    actionableCandidates,
    totalOverdueCount,
    totalOutstandingMinutes,
    highPriorityOverdueCount,
    upcomingRecoveryOccurrences,
    completedRecoveryCount,
    totalRecoveryScheduledCount,
    recoveryCompletionRate,
  };
}

export interface ProposeRecoveryOptions {
  candidate: MissedSessionCandidate;
  strategy: RecoveryStrategy;
  targetDate?: string; // Used when strategy === 'selected_date'
  profile: StudentOnboardingProfile;
  masterBlocks: TimetableSessionBlock[];
  preferences: PlannerPreferences;
  todayKey?: string;
  additionalReservedOccurrences?: ExpandedTimetableOccurrence[];
}

export function proposeRecoveryForCandidate({
  candidate,
  strategy,
  targetDate,
  profile,
  masterBlocks,
  preferences,
  todayKey = formatLocalDateKey(new Date()),
  additionalReservedOccurrences = [],
}: ProposeRecoveryOptions): RecoverySessionProposal | null {
  const { occurrence } = candidate;
  const batchId = `rec-${todayKey.replace(/-/g, '')}`;

  // Determine search window based on strategy
  let searchStartKey = todayKey;
  let searchEndKey = addDaysToDateKey(todayKey, 14);
  let ignoreUnavailableDay = false;

  if (strategy === 'tomorrow') {
    searchStartKey = addDaysToDateKey(todayKey, 1);
    searchEndKey = addDaysToDateKey(todayKey, 7);
  } else if (strategy === 'next_week') {
    searchStartKey = addDaysToDateKey(todayKey, 7);
    searchEndKey = addDaysToDateKey(todayKey, 14);
  } else if (strategy === 'selected_date' && targetDate) {
    searchStartKey = targetDate;
    searchEndKey = targetDate;
    ignoreUnavailableDay = true;
  }

  const expanded = [
    ...expandBlocksForDateRange(masterBlocks, searchStartKey, searchEndKey),
    ...additionalReservedOccurrences,
  ];
  const candidateDates = listDateKeysInRange(searchStartKey, searchEndKey);

  // Split strategy: break into 2 smaller recovery sessions
  if (strategy === 'split_sessions') {
    const part1Mins = Math.max(20, Math.round(candidate.plannedMinutes / 2 / 5) * 5);
    const part2Mins = Math.max(20, candidate.plannedMinutes - part1Mins);
    const partsNeeded = [part1Mins, part2Mins];
    const proposedParts: ProposedStudySession[] = [];
    const localReserved: ExpandedTimetableOccurrence[] = [...expanded];

    for (let idx = 0; idx < partsNeeded.length; idx += 1) {
      const neededMins = partsNeeded[idx];
      let placed = false;

      for (const dateKey of candidateDates) {
        const dayOccs = localReserved.filter((o) => o.date === dateKey);
        const dayAvail = calculateDailyAvailability(dateKey, profile, dayOccs, {
          todayKey,
          preferredPeriods: preferences.preferredPeriods,
          minimumGapMinutes: preferences.minimumGapMinutes,
          replaceExistingGenerated: false,
          protectManualSessions: true,
        });

        if (!dayAvail.isAvailableDay) continue;
        const slot = dayAvail.freeSlots.find((s) => s.durationMinutes >= neededMins);
        if (!slot) continue;

        const startMin = slot.startMinutes;
        const endMin = startMin + neededMins;
        const startStr = minutesToTime(startMin);
        const endStr = minutesToTime(endMin);

        const partSession: ProposedStudySession = {
          id: `rec-${occurrence.id}-part-${idx + 1}-${dateKey}-${startMin}`,
          date: dateKey,
          startTime: startStr,
          endTime: endStr,
          plannedMinutes: neededMins,
          breakAfterMinutes: preferences.breakDurationMinutes,
          title: `${occurrence.title || occurrence.subjectName} (Recovery ${idx + 1}/2)`,
          subjectId: occurrence.subjectId,
          subjectName: occurrence.subjectName,
          iconKey: occurrence.iconKey,
          colorKey: occurrence.colorKey,
          topicId: occurrence.topicId,
          topicTitle: occurrence.topicTitle,
          sessionType: occurrence.sessionType ?? 'study',
          priority: candidate.priority,
          generationSource: 'recovered',
          generationBatchId: batchId,
          explanation: `Split recovery session (${idx + 1}/2) for missed session from ${candidate.originalDate}.`,
          reasons: [
            `Split from ${candidate.originalDate} session into manageable ${neededMins}m blocks`,
          ],
          reasonKeys: ['recovered_split'],
          isPreferredSlot: slot.isPreferredPeriod,
          isLocked: false,
          selected: true,
          recoveredFromSessionId: occurrence.id,
          recoveredFromDate: candidate.originalDate,
        };

        proposedParts.push(partSession);
        localReserved.push({
          ...occurrence,
          id: partSession.id,
          masterBlockId: partSession.id,
          date: dateKey,
          occurrenceDate: dateKey,
          startTime: startStr,
          endTime: endStr,
          plannedMinutes: neededMins,
        });
        placed = true;
        break;
      }

      if (!placed) {
        return null;
      }
    }

    return {
      id: `proposal-${occurrence.id}-split`,
      missedCandidate: candidate,
      strategy,
      selected: true,
      proposedSessions: proposedParts,
      explanation: `Split ${candidate.plannedMinutes}m missed session into two ${partsNeeded[0]}m / ${partsNeeded[1]}m recovery sessions.`,
    };
  }

  // Standard single-block recovery strategies
  for (const dateKey of candidateDates) {
    const dayOccs = expanded.filter((o) => o.date === dateKey);
    const dayAvail = calculateDailyAvailability(dateKey, profile, dayOccs, {
      todayKey,
      preferredPeriods: preferences.preferredPeriods,
      minimumGapMinutes: preferences.minimumGapMinutes,
      replaceExistingGenerated: false,
      protectManualSessions: true,
      ignoreUnavailableDayFlag: ignoreUnavailableDay,
    });

    if (!dayAvail.isAvailableDay && !ignoreUnavailableDay) continue;

    const matchingSlot = dayAvail.freeSlots.find((s) => {
      if (s.durationMinutes < candidate.plannedMinutes) return false;
      if (strategy === 'preferred_period' && !s.isPreferredPeriod) return false;
      return true;
    });

    const fallbackSlot =
      matchingSlot ??
      (strategy === 'preferred_period'
        ? undefined
        : dayAvail.freeSlots.find(
            (s) => s.durationMinutes >= Math.min(25, candidate.plannedMinutes),
          ));

    if (!fallbackSlot) continue;

    const duration = Math.min(
      candidate.plannedMinutes,
      fallbackSlot.durationMinutes,
    );
    const startMin = fallbackSlot.startMinutes;
    const endMin = startMin + duration;
    const startStr = minutesToTime(startMin);
    const endStr = minutesToTime(endMin);

    const explanation =
      strategy === 'preferred_period'
        ? `Rescheduled into your preferred ${fallbackSlot.periodKey?.replace('_', ' ') ?? 'study'} period on ${dateKey} (${startStr}–${endStr}).`
        : strategy === 'tomorrow'
          ? `Added to tomorrow's study schedule (${dateKey} · ${startStr}–${endStr}).`
          : strategy === 'next_week'
            ? `Scheduled into next week's plan on ${dateKey} (${startStr}–${endStr}).`
            : strategy === 'selected_date'
              ? `Moved to conflict-free window on ${dateKey} (${startStr}–${endStr}).`
              : `Rescheduled to the next available conflict-free slot on ${dateKey} (${startStr}–${endStr}).`;

    const recoveredSession: ProposedStudySession = {
      id: `rec-${occurrence.id}-${dateKey}-${startMin}`,
      date: dateKey,
      startTime: startStr,
      endTime: endStr,
      plannedMinutes: duration,
      breakAfterMinutes: preferences.breakDurationMinutes,
      title: `${occurrence.title || occurrence.subjectName} (Recovery)`,
      subjectId: occurrence.subjectId,
      subjectName: occurrence.subjectName,
      iconKey: occurrence.iconKey,
      colorKey: occurrence.colorKey,
      topicId: occurrence.topicId,
      topicTitle: occurrence.topicTitle,
      sessionType: occurrence.sessionType ?? 'study',
      priority: candidate.priority,
      generationSource: 'recovered',
      generationBatchId: batchId,
      explanation,
      reasons: [explanation],
      reasonKeys: ['recovered_session'],
      isPreferredSlot: fallbackSlot.isPreferredPeriod,
      isLocked: false,
      selected: true,
      recoveredFromSessionId: occurrence.id,
      recoveredFromDate: candidate.originalDate,
    };

    return {
      id: `proposal-${occurrence.id}-${strategy}`,
      missedCandidate: candidate,
      strategy,
      selected: true,
      proposedSessions: [recoveredSession],
      explanation,
    };
  }

  return null;
}

export function generateBulkRecoveryPreview(
  actionableCandidates: MissedSessionCandidate[],
  profile: StudentOnboardingProfile,
  masterBlocks: TimetableSessionBlock[],
  preferences: PlannerPreferences,
  todayKey = formatLocalDateKey(new Date()),
): RecoverySessionProposal[] {
  const proposals: RecoverySessionProposal[] = [];
  const reserved: ExpandedTimetableOccurrence[] = [];

  for (const candidate of actionableCandidates) {
    const proposal = proposeRecoveryForCandidate({
      candidate,
      strategy: 'next_available',
      profile,
      masterBlocks,
      preferences,
      todayKey,
      additionalReservedOccurrences: reserved,
    });

    if (proposal) {
      proposals.push(proposal);
      for (const s of proposal.proposedSessions) {
        reserved.push({
          ...candidate.occurrence,
          id: s.id,
          masterBlockId: s.id,
          date: s.date,
          occurrenceDate: s.date,
          startTime: s.startTime,
          endTime: s.endTime,
          plannedMinutes: s.plannedMinutes,
        });
      }
    }
  }

  return proposals;
}
