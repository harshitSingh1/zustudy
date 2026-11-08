import {
  calculateDailyAvailability,
  listDateKeysInRange,
} from '@/services/planner/availabilityCalculator';
import { scoreSubjectsForPlanning } from '@/services/planner/subjectPriorityScorer';
import { sortCandidateTopicsForPlanning } from '@/services/planner/topicAllocator';
import { detectSessionConflicts } from '@/services/timetable/conflictDetector';
import {
  expandBlocksForDateRange,
  formatLocalDateKey,
  minutesToTime,
  timeToMinutes,
} from '@/services/timetable/recurrenceEngine';
import type {
  ExpandedTimetableOccurrence,
  PlannerPreferences,
  ProposedOptimizationChange,
  ProposedStudySession,
  ScheduleOptimizationIssue,
  ScheduleOptimizationResult,
  StudentOnboardingProfile,
  SubjectWithMetrics,
  TimetableSessionBlock,
} from '@/types/domain';

export function isOccurrenceMovableByOptimizer(
  occ: ExpandedTimetableOccurrence,
  todayKey: string,
  protectManualSessions: boolean,
): boolean {
  if (occ.date < todayKey) return false;
  if (occ.status === 'completed' || occ.status === 'skipped') return false;
  if (occ.isLocked) return false;
  if (occ.isRecurring) return false;

  const isManual = (occ.generationSource ?? 'manual') === 'manual';
  if (isManual && protectManualSessions) {
    return false;
  }

  return true;
}

export function computeOptimizedPreviewOccurrences(
  beforeOccurrences: ExpandedTimetableOccurrence[],
  proposedChanges: ProposedOptimizationChange[],
): ExpandedTimetableOccurrence[] {
  const selectedChanges = proposedChanges.filter((c) => c.selected);
  if (selectedChanges.length === 0) {
    return beforeOccurrences;
  }

  const removedIds = new Set<string>();
  const addedOccurrences: ExpandedTimetableOccurrence[] = [];

  for (const change of selectedChanges) {
    if (change.originalOccurrence) {
      removedIds.add(change.originalOccurrence.id);
    }
    if (change.secondaryOriginalOccurrence) {
      removedIds.add(change.secondaryOriginalOccurrence.id);
    }

    for (const prop of change.proposedSessions) {
      addedOccurrences.push({
        id: prop.id,
        masterBlockId: prop.id,
        userId: beforeOccurrences[0]?.userId ?? 'demo-student',
        date: prop.date,
        occurrenceDate: prop.date,
        originalOccurrenceDate: prop.date,
        isRecurring: false,
        isRecurringOccurrence: false,
        occurrenceIndex: 0,
        title: prop.title,
        subjectId: prop.subjectId,
        subjectName: prop.subjectName,
        iconKey: prop.iconKey,
        colorKey: prop.colorKey,
        topicId: prop.topicId,
        topicTitle: prop.topicTitle,
        startTime: prop.startTime,
        endTime: prop.endTime,
        plannedMinutes: prop.plannedMinutes,
        breakMinutes: prop.breakAfterMinutes,
        priority: prop.priority,
        sessionType: prop.sessionType,
        status: 'planned',
        generationSource: 'optimized',
        generationBatchId: prop.generationBatchId,
        explanation: prop.explanation,
        reasonKeys: prop.reasonKeys,
        isLocked: prop.isLocked,
        source: 'user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  }

  const remaining = beforeOccurrences.filter((o) => !removedIds.has(o.id));
  return [...remaining, ...addedOccurrences].sort(
    (a, b) =>
      a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
  );
}

export interface OptimizeScheduleInput {
  startDate: string;
  endDate: string;
  profile: StudentOnboardingProfile;
  subjectsWithMetrics: SubjectWithMetrics[];
  masterBlocks: TimetableSessionBlock[];
  preferences: PlannerPreferences;
  protectManualSessionsOverride?: boolean;
  referenceDate?: Date;
}

/**
 * Analyzes an existing schedule across `[startDate, endDate]` and proposes
 * non-destructive, explainable improvements while respecting manual, completed,
 * recurring, and locked session safeguards.
 */
export function analyzeAndOptimizeSchedule({
  startDate,
  endDate,
  profile,
  subjectsWithMetrics,
  masterBlocks,
  preferences,
  protectManualSessionsOverride,
  referenceDate = new Date(),
}: OptimizeScheduleInput): ScheduleOptimizationResult {
  const todayKey = formatLocalDateKey(referenceDate);
  const batchId = `opt-${startDate.replace(/-/g, '')}-${Date.now().toString(36).slice(-4)}`;
  const createdAt = referenceDate.toISOString();
  const protectManual =
    protectManualSessionsOverride ?? preferences.protectManualSessions;

  const beforeOccurrences = expandBlocksForDateRange(
    masterBlocks,
    startDate,
    endDate,
  ).filter((o) => o.status !== 'skipped');

  const preservedManualCount = beforeOccurrences.filter(
    (o) => (o.generationSource ?? 'manual') === 'manual' && protectManual,
  ).length;
  const preservedCompletedCount = beforeOccurrences.filter(
    (o) => o.status === 'completed',
  ).length;
  const preservedLockedCount = beforeOccurrences.filter((o) => o.isLocked).length;

  const issuesDetected: ScheduleOptimizationIssue[] = [];
  const proposedChanges: ProposedOptimizationChange[] = [];
  const touchedOccurrenceIds = new Set<string>();

  const dateKeys = listDateKeysInRange(startDate, endDate);

  // Track virtual occurrences per date so proposed moves/additions never collide
  const virtualByDate = new Map<string, ExpandedTimetableOccurrence[]>();
  for (const d of dateKeys) {
    virtualByDate.set(
      d,
      beforeOccurrences.filter((o) => o.date === d),
    );
  }

  // 1. Check each date for conflicts, overly long sessions, fragmented sessions, or sessions outside preferred periods
  for (const dateKey of dateKeys) {
    const dayOccs = virtualByDate.get(dateKey) ?? [];

    for (const occ of dayOccs) {
      if (touchedOccurrenceIds.has(occ.id)) continue;

      const conflicts = detectSessionConflicts(
        {
          id: occ.id,
          masterBlockId: occ.masterBlockId,
          date: occ.date,
          startTime: occ.startTime,
          endTime: occ.endTime,
          title: occ.title,
        },
        dayOccs,
        profile,
      );

      const hardConflict = conflicts.find((c) => c.severity === 'hard');
      const outsidePreferred = conflicts.find(
        (c) => c.kind === 'outside_preferred_period' || c.kind === 'outside_wake_sleep',
      );

      if (hardConflict) {
        issuesDetected.push({
          id: `issue-conflict-${occ.id}`,
          kind: 'schedule_conflict',
          severity: 'warning',
          date: dateKey,
          subjectId: occ.subjectId,
          subjectName: occ.subjectName,
          title: `Schedule overlap on ${dateKey}`,
          description: `${occ.subjectName} (${occ.startTime}–${occ.endTime}) overlaps with ${hardConflict.conflictingTitle || 'another commitment'}.`,
        });

        if (isOccurrenceMovableByOptimizer(occ, todayKey, protectManual)) {
          const otherOccs = dayOccs.filter((o) => o.id !== occ.id);
          const dayAvail = calculateDailyAvailability(dateKey, profile, otherOccs, {
            todayKey,
            preferredPeriods: preferences.preferredPeriods,
            minimumGapMinutes: preferences.minimumGapMinutes,
            replaceExistingGenerated: false,
            protectManualSessions: true,
          });

          const targetSlot = dayAvail.freeSlots.find(
            (s) => s.durationMinutes >= occ.plannedMinutes,
          );

          if (targetSlot) {
            const newStart = targetSlot.startMinutes;
            const newEnd = newStart + occ.plannedMinutes;
            const newStartStr = minutesToTime(newStart);
            const newEndStr = minutesToTime(newEnd);

            const movedSession: ProposedStudySession = {
              id: `opt-move-${occ.id}`,
              date: dateKey,
              startTime: newStartStr,
              endTime: newEndStr,
              plannedMinutes: occ.plannedMinutes,
              breakAfterMinutes: preferences.breakDurationMinutes,
              title: occ.title || occ.subjectName,
              subjectId: occ.subjectId,
              subjectName: occ.subjectName,
              iconKey: occ.iconKey,
              colorKey: occ.colorKey,
              topicId: occ.topicId,
              topicTitle: occ.topicTitle,
              sessionType: occ.sessionType ?? 'study',
              priority: occ.priority ?? 'medium',
              generationSource: 'optimized',
              generationBatchId: batchId,
              explanation: `Moved from ${occ.startTime}–${occ.endTime} to resolve overlap with ${hardConflict.conflictingTitle || 'existing commitment'}.`,
              reasons: [
                `Moved to avoid overlap with ${hardConflict.conflictingTitle || 'commitment'}`,
              ],
              reasonKeys: ['resolve_conflict'],
              isPreferredSlot: targetSlot.isPreferredPeriod,
              isLocked: false,
              selected: true,
            };

            proposedChanges.push({
              id: `change-conflict-${occ.id}`,
              changeType: 'move_session',
              selected: true,
              date: dateKey,
              subjectId: occ.subjectId,
              subjectName: occ.subjectName,
              colorKey: occ.colorKey,
              iconKey: occ.iconKey,
              topicId: occ.topicId,
              topicTitle: occ.topicTitle,
              originalOccurrence: occ,
              proposedSessions: [movedSession],
              beforeSummary: `${dateKey} · ${occ.startTime} – ${occ.endTime} (${occ.plannedMinutes}m)`,
              afterSummary: `${dateKey} · ${newStartStr} – ${newEndStr} (${occ.plannedMinutes}m)`,
              reason: movedSession.explanation,
            });

            touchedOccurrenceIds.add(occ.id);
            virtualByDate.set(dateKey, [
              ...otherOccs,
              {
                ...occ,
                startTime: newStartStr,
                endTime: newEndStr,
              },
            ]);
            continue;
          }
        }
      }

      // Check overly long single session (> maxConsecutiveStudyMinutes or >= 100m)
      if (
        occ.plannedMinutes > Math.max(90, preferences.maxConsecutiveStudyMinutes) &&
        isOccurrenceMovableByOptimizer(occ, todayKey, protectManual)
      ) {
        issuesDetected.push({
          id: `issue-long-${occ.id}`,
          kind: 'excessive_consecutive',
          severity: 'info',
          date: dateKey,
          subjectId: occ.subjectId,
          subjectName: occ.subjectName,
          title: `Long uninterrupted block (${occ.plannedMinutes}m)`,
          description: `${occ.subjectName} on ${dateKey} runs for ${occ.plannedMinutes}m without a recovery break.`,
        });

        const breakMins = Math.max(10, preferences.breakDurationMinutes);
        const firstPartMins =
          Math.floor((occ.plannedMinutes - breakMins) / 2 / 5) * 5;
        const secondPartMins = occ.plannedMinutes - breakMins - firstPartMins;

        if (firstPartMins >= 25 && secondPartMins >= 25) {
          const origStartMin = timeToMinutes(occ.startTime);
          const part1EndMin = origStartMin + firstPartMins;
          const part2StartMin = part1EndMin + breakMins;
          const part2EndMin = part2StartMin + secondPartMins;

          const part1: ProposedStudySession = {
            id: `opt-split-1-${occ.id}`,
            date: dateKey,
            startTime: minutesToTime(origStartMin),
            endTime: minutesToTime(part1EndMin),
            plannedMinutes: firstPartMins,
            breakAfterMinutes: breakMins,
            title: `${occ.title || occ.subjectName} (Part 1)`,
            subjectId: occ.subjectId,
            subjectName: occ.subjectName,
            iconKey: occ.iconKey,
            colorKey: occ.colorKey,
            topicId: occ.topicId,
            topicTitle: occ.topicTitle,
            sessionType: occ.sessionType ?? 'study',
            priority: occ.priority ?? 'medium',
            generationSource: 'optimized',
            generationBatchId: batchId,
            explanation: `Split long ${occ.plannedMinutes}m block into two focused sessions with a ${breakMins}m break.`,
            reasons: ['Split long session to maintain high concentration'],
            reasonKeys: ['split_long_session'],
            isPreferredSlot: true,
            isLocked: false,
            selected: true,
          };

          const part2: ProposedStudySession = {
            ...part1,
            id: `opt-split-2-${occ.id}`,
            startTime: minutesToTime(part2StartMin),
            endTime: minutesToTime(part2EndMin),
            plannedMinutes: secondPartMins,
            title: `${occ.title || occ.subjectName} (Part 2)`,
          };

          proposedChanges.push({
            id: `change-split-${occ.id}`,
            changeType: 'split_session',
            selected: true,
            date: dateKey,
            subjectId: occ.subjectId,
            subjectName: occ.subjectName,
            colorKey: occ.colorKey,
            iconKey: occ.iconKey,
            topicId: occ.topicId,
            topicTitle: occ.topicTitle,
            originalOccurrence: occ,
            proposedSessions: [part1, part2],
            beforeSummary: `${dateKey} · ${occ.startTime} – ${occ.endTime} (${occ.plannedMinutes}m continuous)`,
            afterSummary: `${dateKey} · ${part1.startTime}–${part1.endTime} (${firstPartMins}m) + ${breakMins}m break + ${part2.startTime}–${part2.endTime} (${secondPartMins}m)`,
            reason: part1.explanation,
          });

          touchedOccurrenceIds.add(occ.id);
          continue;
        }
      }

      // Check session outside preferred study period
      if (
        outsidePreferred &&
        isOccurrenceMovableByOptimizer(occ, todayKey, protectManual)
      ) {
        const otherOccs = (virtualByDate.get(dateKey) ?? []).filter(
          (o) => o.id !== occ.id,
        );
        const dayAvail = calculateDailyAvailability(dateKey, profile, otherOccs, {
          todayKey,
          preferredPeriods: preferences.preferredPeriods,
          minimumGapMinutes: preferences.minimumGapMinutes,
          replaceExistingGenerated: false,
          protectManualSessions: true,
        });

        const preferredSlot = dayAvail.freeSlots.find(
          (s) => s.isPreferredPeriod && s.durationMinutes >= occ.plannedMinutes,
        );

        if (preferredSlot) {
          issuesDetected.push({
            id: `issue-pref-${occ.id}`,
            kind: 'outside_preferred_period',
            severity: 'info',
            date: dateKey,
            subjectId: occ.subjectId,
            subjectName: occ.subjectName,
            title: `Session outside preferred study hours`,
            description: `${occ.subjectName} (${occ.startTime}–${occ.endTime}) can be moved into your preferred ${preferredSlot.periodKey?.replace('_', ' ') ?? 'study'} window.`,
          });

          const newStart = preferredSlot.startMinutes;
          const newEnd = newStart + occ.plannedMinutes;
          const newStartStr = minutesToTime(newStart);
          const newEndStr = minutesToTime(newEnd);

          const movedSession: ProposedStudySession = {
            id: `opt-pref-${occ.id}`,
            date: dateKey,
            startTime: newStartStr,
            endTime: newEndStr,
            plannedMinutes: occ.plannedMinutes,
            breakAfterMinutes: preferences.breakDurationMinutes,
            title: occ.title || occ.subjectName,
            subjectId: occ.subjectId,
            subjectName: occ.subjectName,
            iconKey: occ.iconKey,
            colorKey: occ.colorKey,
            topicId: occ.topicId,
            topicTitle: occ.topicTitle,
            sessionType: occ.sessionType ?? 'study',
            priority: occ.priority ?? 'medium',
            generationSource: 'optimized',
            generationBatchId: batchId,
            explanation: `Moved into your preferred ${preferredSlot.periodKey?.replace('_', ' ') ?? 'study'} period (${newStartStr}–${newEndStr}).`,
            reasons: ['Scheduled during your preferred study period'],
            reasonKeys: ['preferred_period'],
            isPreferredSlot: true,
            isLocked: false,
            selected: true,
          };

          proposedChanges.push({
            id: `change-pref-${occ.id}`,
            changeType: 'move_session',
            selected: true,
            date: dateKey,
            subjectId: occ.subjectId,
            subjectName: occ.subjectName,
            colorKey: occ.colorKey,
            iconKey: occ.iconKey,
            topicId: occ.topicId,
            topicTitle: occ.topicTitle,
            originalOccurrence: occ,
            proposedSessions: [movedSession],
            beforeSummary: `${dateKey} · ${occ.startTime} – ${occ.endTime} (${occ.plannedMinutes}m)`,
            afterSummary: `${dateKey} · ${newStartStr} – ${newEndStr} (${occ.plannedMinutes}m, preferred window)`,
            reason: movedSession.explanation,
          });

          touchedOccurrenceIds.add(occ.id);
          virtualByDate.set(dateKey, [
            ...otherOccs,
            {
              ...occ,
              startTime: newStartStr,
              endTime: newEndStr,
            },
          ]);
        }
      }
    }
  }

  // 2. Check for under-allocated high-priority subjects or neglected revision topics
  const activeDaysCount = Math.max(1, dateKeys.length);
  const priorityBreakdowns = scoreSubjectsForPlanning(
    subjectsWithMetrics,
    profile,
    beforeOccurrences,
    activeDaysCount,
    startDate,
  );

  for (const breakdown of priorityBreakdowns) {
    const subjectItem = subjectsWithMetrics.find(
      (s) => s.subject.id === breakdown.subjectId,
    );
    if (!subjectItem) continue;

    const needsRevisionTopics = subjectItem.topics.filter(
      (t) => t.status === 'needs_revision',
    );
    const hasRevisionSessionScheduled = beforeOccurrences.some(
      (o) => o.subjectId === breakdown.subjectId && o.sessionType === 'revision',
    );

    const isSeverelyUnderTarget =
      breakdown.existingPlannedMinutes === 0 ||
      (breakdown.priority === 'high' &&
        breakdown.deficitMinutes >= Math.min(60, breakdown.periodTargetMinutes * 0.5));

    if (needsRevisionTopics.length > 0 && !hasRevisionSessionScheduled) {
      issuesDetected.push({
        id: `issue-rev-${breakdown.subjectId}`,
        kind: 'missing_revision',
        severity: 'warning',
        subjectId: breakdown.subjectId,
        subjectName: breakdown.subjectName,
        title: `Missing revision for ${breakdown.subjectName}`,
        description: `${breakdown.subjectName} has ${needsRevisionTopics.length} topic${needsRevisionTopics.length === 1 ? '' : 's'} marked "Needs Revision" with no revision session scheduled.`,
      });
    } else if (isSeverelyUnderTarget) {
      issuesDetected.push({
        id: `issue-under-${breakdown.subjectId}`,
        kind: 'insufficient_subject_time',
        severity: breakdown.priority === 'high' ? 'warning' : 'info',
        subjectId: breakdown.subjectId,
        subjectName: breakdown.subjectName,
        title: `${breakdown.subjectName} is below its study target`,
        description: `${breakdown.subjectName} has ${breakdown.existingPlannedMinutes}m scheduled against a ${breakdown.periodTargetMinutes}m target.`,
      });
    }

    if (
      (needsRevisionTopics.length > 0 && !hasRevisionSessionScheduled) ||
      isSeverelyUnderTarget
    ) {
      // Find a date >= todayKey with an open preferred/available slot to propose an addition
      for (const dateKey of dateKeys) {
        if (dateKey < todayKey) continue;
        const currentDayOccs = virtualByDate.get(dateKey) ?? [];
        const dayAvail = calculateDailyAvailability(
          dateKey,
          profile,
          currentDayOccs,
          {
            todayKey,
            preferredPeriods: preferences.preferredPeriods,
            minimumGapMinutes: preferences.minimumGapMinutes,
            replaceExistingGenerated: false,
            protectManualSessions: true,
          },
        );

        if (!dayAvail.isAvailableDay) continue;
        const currentDayTotal = currentDayOccs.reduce(
          (sum, o) => sum + o.plannedMinutes,
          0,
        );
        if (currentDayTotal >= preferences.defaultDailyTargetMinutes) continue;

        const desiredDuration = Math.min(
          preferences.preferredSessionDurationMinutes || 45,
          preferences.defaultDailyTargetMinutes - currentDayTotal,
        );
        if (desiredDuration < 25) continue;

        const slot = dayAvail.freeSlots.find(
          (s) => s.durationMinutes >= desiredDuration,
        );
        if (!slot) continue;

        const candidateTopics = sortCandidateTopicsForPlanning(
          subjectItem.topics,
          true,
        );
        const selectedTopic =
          needsRevisionTopics[0] ?? candidateTopics[0] ?? undefined;
        const isRev =
          Boolean(needsRevisionTopics.length > 0 && !hasRevisionSessionScheduled) ||
          selectedTopic?.status === 'needs_revision';

        const startMin = slot.startMinutes;
        const endMin = startMin + desiredDuration;
        const startStr = minutesToTime(startMin);
        const endStr = minutesToTime(endMin);

        const reason = isRev
          ? `Added revision session for ${selectedTopic ? `"${selectedTopic.name}"` : breakdown.subjectName} because it is marked for revision.`
          : `Added ${desiredDuration}m session because ${breakdown.subjectName} is below its study target (${breakdown.existingPlannedMinutes}m / ${breakdown.periodTargetMinutes}m).`;

        const addedSession: ProposedStudySession = {
          id: `opt-add-${breakdown.subjectId}-${dateKey}-${startMin}`,
          date: dateKey,
          startTime: startStr,
          endTime: endStr,
          plannedMinutes: desiredDuration,
          breakAfterMinutes: preferences.breakDurationMinutes,
          title: selectedTopic
            ? `${breakdown.subjectName}: ${selectedTopic.name}`
            : isRev
              ? `${breakdown.subjectName} Revision`
              : breakdown.subjectName,
          subjectId: breakdown.subjectId,
          subjectName: breakdown.subjectName,
          iconKey: breakdown.iconKey,
          colorKey: breakdown.colorKey,
          topicId: selectedTopic?.id,
          topicTitle: selectedTopic?.name,
          sessionType: isRev ? 'revision' : 'study',
          priority: breakdown.priority,
          generationSource: 'optimized',
          generationBatchId: batchId,
          explanation: reason,
          reasons: [reason],
          reasonKeys: [isRev ? 'needs_revision' : 'target_deficit'],
          isPreferredSlot: slot.isPreferredPeriod,
          isLocked: false,
          selected: true,
        };

        proposedChanges.push({
          id: `change-add-${breakdown.subjectId}-${dateKey}`,
          changeType: 'add_session',
          selected: true,
          date: dateKey,
          subjectId: breakdown.subjectId,
          subjectName: breakdown.subjectName,
          colorKey: breakdown.colorKey,
          iconKey: breakdown.iconKey,
          topicId: selectedTopic?.id,
          topicTitle: selectedTopic?.name,
          proposedSessions: [addedSession],
          beforeSummary: 'Unscheduled free window',
          afterSummary: `${dateKey} · ${startStr} – ${endStr} (${desiredDuration}m ${isRev ? 'Revision' : 'Study'})`,
          reason,
        });

        virtualByDate.set(dateKey, [
          ...currentDayOccs,
          {
            id: addedSession.id,
            masterBlockId: addedSession.id,
            userId: profile.userId,
            date: dateKey,
            occurrenceDate: dateKey,
            originalOccurrenceDate: dateKey,
            isRecurring: false,
            occurrenceIndex: 0,
            title: addedSession.title,
            subjectId: addedSession.subjectId,
            subjectName: addedSession.subjectName,
            iconKey: addedSession.iconKey,
            colorKey: addedSession.colorKey,
            topicId: addedSession.topicId,
            topicTitle: addedSession.topicTitle,
            startTime: startStr,
            endTime: endStr,
            plannedMinutes: desiredDuration,
            status: 'planned',
            generationSource: 'optimized',
            source: 'user',
            createdAt,
            updatedAt: createdAt,
          },
        ]);
        break;
      }
    }
  }

  const afterPreviewOccurrences = computeOptimizedPreviewOccurrences(
    beforeOccurrences,
    proposedChanges,
  );

  return {
    batchId,
    createdAt,
    startDate,
    endDate,
    issuesDetected,
    proposedChanges,
    beforeOccurrences,
    afterPreviewOccurrences,
    preservedManualCount,
    preservedCompletedCount,
    preservedLockedCount,
  };
}
