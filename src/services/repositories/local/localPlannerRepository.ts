import { DEMO_USER_ID } from '@/lib/constants/app';
import { resolveAuthoritativeStudyTargets } from '@/services/student/canonicalStudentService';
import { recordBelongsToLocalUser } from '@/services/student/localUserOwnership';
import type { PlannerRepository } from '@/services/repositories/interfaces/PlannerRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import { getIntervalOverlapMinutes } from '@/services/timetable/conflictDetector';
import {
  applyScopedSessionUpdate,
  expandBlocksForDateRange,
  isRecurringBlock,
  minutesToTime,
  timeToMinutes,
} from '@/services/timetable/recurrenceEngine';
import type {
  PlannerPreferences,
  ProposedStudySession,
  StudentOnboardingProfile,
  StudyPeriodKey,
  TimetableSessionBlock,
} from '@/types/domain';

export function buildDefaultPlannerPreferences(
  userId = DEMO_USER_ID,
  profile?: StudentOnboardingProfile,
): PlannerPreferences {
  const dailyTarget = resolveAuthoritativeStudyTargets({
    profile,
  }).dailyTargetMinutes;

  const sessionDuration =
    profile?.preferences?.sessionDurationMinutes &&
    profile.preferences.sessionDurationMinutes >= 15
      ? profile.preferences.sessionDurationMinutes
      : 45;

  const breakDuration =
    profile?.preferences?.breakDurationMinutes !== undefined &&
    profile.preferences.breakDurationMinutes >= 0
      ? profile.preferences.breakDurationMinutes
      : 10;

  const preferredPeriods: StudyPeriodKey[] =
    profile?.availability?.preferredPeriods &&
    profile.availability.preferredPeriods.length > 0
      ? [...profile.availability.preferredPeriods]
      : ['morning', 'evening'];

  return {
    userId,
    horizonPreset: 'next_7_days',
    defaultDailyTargetMinutes: Math.max(30, Math.min(960, dailyTarget)),
    preferredSessionDurationMinutes: Math.max(15, Math.min(180, sessionDuration)),
    breakDurationMinutes: Math.max(0, Math.min(60, breakDuration)),
    minimumGapMinutes: 10,
    maxConsecutiveStudyMinutes: 120,
    preferredPeriods,
    maxSubjectsPerDay: 12,
    revisionFrequency: 'balanced',
    includeNeedsRevisionTopics: true,
    autoRefreshGeneratedInPreview: false,
    protectManualSessions: true,
    excludedSubjectIds: [],
    updatedAt: new Date().toISOString(),
  };
}

function proposedSessionToBlock(
  session: ProposedStudySession,
  userId: string,
  nowIso: string,
): TimetableSessionBlock {
  return {
    id: session.id,
    userId,
    date: session.date,
    title: session.title,
    subjectId: session.subjectId,
    subjectName: session.subjectName,
    iconKey: session.iconKey,
    colorKey: session.colorKey,
    topicId: session.topicId,
    topicTitle: session.topicTitle,
    startTime: session.startTime,
    endTime: session.endTime,
    plannedMinutes: session.plannedMinutes,
    breakMinutes: session.breakAfterMinutes,
    priority: session.priority,
    sessionType: session.sessionType,
    tags: [],
    status: 'planned',
    excludedDates: [],
    overrides: {},
    generationSource: session.generationSource,
    generationBatchId: session.generationBatchId,
    explanation: session.explanation,
    reasonKeys: session.reasonKeys,
    isLocked: session.isLocked,
    recoveredFromSessionId: session.recoveredFromSessionId,
    recoveredFromDate: session.recoveredFromDate,
    source: 'user',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function createLocalPlannerRepository(
  plannerPreferencesStore: VersionedStore<PlannerPreferences>,
  timetableBlocksStore: VersionedStore<TimetableSessionBlock[]>,
  onboardingProfileStore: VersionedStore<StudentOnboardingProfile>,
): PlannerRepository {
  function readUserBlocks(userId: string): TimetableSessionBlock[] {
    const all = timetableBlocksStore.read() ?? [];
    return all.filter((b) => recordBelongsToLocalUser(b.userId, userId));
  }

  function writeUserBlocks(
    userId: string,
    userBlocks: TimetableSessionBlock[],
  ): TimetableSessionBlock[] {
    const all = timetableBlocksStore.read() ?? [];
    const others = all.filter((b) => !recordBelongsToLocalUser(b.userId, userId));
    timetableBlocksStore.write([...others, ...userBlocks]);
    return userBlocks;
  }

  function getOrHydratePreferences(
    userId: string,
    profileArg?: StudentOnboardingProfile,
  ): PlannerPreferences {
    const stored = plannerPreferencesStore.read();
    if (
      stored &&
      (stored.userId === userId ||
        (userId === DEMO_USER_ID && !stored.userId.startsWith('usr-student-')))
    ) {
      return {
        ...stored,
        autoRefreshGeneratedInPreview: false,
      };
    }
    const profile = profileArg ?? onboardingProfileStore.read() ?? undefined;
    const defaults = buildDefaultPlannerPreferences(userId, profile);
    plannerPreferencesStore.write(defaults);
    return defaults;
  }

  return {
    async getPreferences(userId = DEMO_USER_ID, profile) {
      return getOrHydratePreferences(userId, profile);
    },

    async savePreferences(updates, userId = DEMO_USER_ID, profile) {
      const current = getOrHydratePreferences(userId, profile);
      const next: PlannerPreferences = {
        ...current,
        ...updates,
        autoRefreshGeneratedInPreview: false,
        userId,
        updatedAt: new Date().toISOString(),
      };
      plannerPreferencesStore.write(next);
      return next;
    },

    async toggleSubjectInclusion(
      subjectId,
      included,
      userId = DEMO_USER_ID,
      profile,
    ) {
      const current = getOrHydratePreferences(userId, profile);
      const excludedSet = new Set(current.excludedSubjectIds);
      if (included) {
        excludedSet.delete(subjectId);
      } else {
        excludedSet.add(subjectId);
      }
      const next: PlannerPreferences = {
        ...current,
        excludedSubjectIds: Array.from(excludedSet),
        updatedAt: new Date().toISOString(),
      };
      plannerPreferencesStore.write(next);
      return next;
    },

    async applyProposedPlan(plan, todayKey, userId = DEMO_USER_ID) {
      const now = new Date().toISOString();
      const existingBlocks = readUserBlocks(userId);
      const replacedMasterIds = new Set(
        plan.replacedGeneratedOccurrences.map((o) => o.masterBlockId),
      );

      // Retain all existing blocks in the current plan
      const retainedBlocks = existingBlocks.filter((block) => {
        if (isRecurringBlock(block)) return true;
        if (block.date < todayKey) return true;
        if (block.status === 'completed' || block.status === 'skipped') return true;
        if (block.isLocked) return true;
        if (block.generationSource === 'recovered') return true;
        if (
          plan.request.protectManualSessions &&
          (block.generationSource ?? 'manual') === 'manual'
        ) {
          return true;
        }
        if (replacedMasterIds.has(block.id)) {
          return false;
        }
        return true;
      });

      const selectedProposed = plan.proposedSessions.filter((s) => s.selected);
      const existingSignatures = new Set(
        retainedBlocks.map(
          (b) => `${b.date}|${b.startTime}|${b.endTime}|${b.subjectId}`,
        ),
      );

      const minGap = Math.max(0, plan.request.minimumGapMinutes ?? 10);
      const newBlocks: TimetableSessionBlock[] = [];

      for (const session of selectedProposed) {
        const sig = `${session.date}|${session.startTime}|${session.endTime}|${session.subjectId}`;
        if (existingSignatures.has(sig)) {
          continue; // Idempotent guard against duplicate allocations
        }

        const dayExpanded = expandBlocksForDateRange(
          [...retainedBlocks, ...newBlocks],
          session.date,
          session.date,
        ).filter((o) => o.status !== 'skipped');

        const duration = Math.max(
          15,
          session.plannedMinutes ||
            timeToMinutes(session.endTime) - timeToMinutes(session.startTime),
        );
        let startMin = timeToMinutes(session.startTime);
        let endMin = startMin + duration;

        const hasOverlap = (candStart: number, candEnd: number): boolean => {
          return dayExpanded.some((occ) => {
            const oStart = timeToMinutes(occ.startTime) - minGap;
            const oEnd =
              Math.max(
                timeToMinutes(occ.startTime) + 5,
                timeToMinutes(occ.endTime),
              ) + Math.max(minGap, occ.breakMinutes ?? 0);
            return getIntervalOverlapMinutes(candStart, candEnd, oStart, oEnd) > 0;
          });
        };

        if (hasOverlap(startMin, endMin)) {
          // Find next non-overlapping slot on the same date
          let foundFree = false;
          for (let slot = 6 * 60; slot + duration <= 23 * 60 + 30; slot += 15) {
            if (!hasOverlap(slot, slot + duration)) {
              startMin = slot;
              endMin = slot + duration;
              foundFree = true;
              break;
            }
          }
          if (!foundFree) {
            continue;
          }
        }

        const resolvedSession: ProposedStudySession = {
          ...session,
          startTime: minutesToTime(startMin),
          endTime: minutesToTime(endMin),
          plannedMinutes: duration,
        };
        const resolvedSig = `${resolvedSession.date}|${resolvedSession.startTime}|${resolvedSession.endTime}|${resolvedSession.subjectId}`;
        if (existingSignatures.has(resolvedSig)) {
          continue;
        }
        existingSignatures.add(resolvedSig);
        newBlocks.push(proposedSessionToBlock(resolvedSession, userId, now));
      }

      return writeUserBlocks(userId, [...retainedBlocks, ...newBlocks]);
    },

    async applyOptimizationResult(result, userId = DEMO_USER_ID) {
      const now = new Date().toISOString();
      let workingBlocks = readUserBlocks(userId);
      const selectedChanges = result.proposedChanges.filter((c) => c.selected);

      for (const change of selectedChanges) {
        // Remove or update original non-recurring occurrence if present
        if (change.originalOccurrence && !change.originalOccurrence.isRecurring) {
          const origId = change.originalOccurrence.masterBlockId;
          workingBlocks = workingBlocks.filter((b) => {
            if (b.id !== origId) return true;
            // Safeguard: never delete completed or locked blocks
            if (b.status === 'completed' || b.isLocked) return true;
            return false;
          });
        }

        if (
          change.secondaryOriginalOccurrence &&
          !change.secondaryOriginalOccurrence.isRecurring
        ) {
          const secId = change.secondaryOriginalOccurrence.masterBlockId;
          workingBlocks = workingBlocks.filter((b) => {
            if (b.id !== secId) return true;
            if (b.status === 'completed' || b.isLocked) return true;
            return false;
          });
        }

        for (const prop of change.proposedSessions) {
          workingBlocks.push(
            proposedSessionToBlock(
              {
                ...prop,
                generationSource: 'optimized',
              },
              userId,
              now,
            ),
          );
        }
      }

      return writeUserBlocks(userId, workingBlocks);
    },

    async applyRecoveryProposals(proposals, userId = DEMO_USER_ID) {
      const now = new Date().toISOString();
      let workingBlocks = readUserBlocks(userId);
      const selectedProposals = proposals.filter((p) => p.selected);

      for (const proposal of selectedProposals) {
        const activeSessions = proposal.proposedSessions.filter((s) => s.selected);
        if (activeSessions.length === 0) continue;

        const firstRecoveryId = activeSessions[0].id;
        const origOcc = proposal.missedCandidate.occurrence;

        // Preserve original historical session and link it to the recovery session
        workingBlocks = applyScopedSessionUpdate(
          workingBlocks,
          origOcc,
          {
            status: origOcc.status === 'planned' ? 'missed' : origOcc.status,
            recoveryResolvedBySessionId: firstRecoveryId,
          },
          'single',
        );

        for (const recSession of activeSessions) {
          const alreadyExists = workingBlocks.some(
            (b) =>
              b.recoveredFromSessionId === origOcc.id &&
              b.date === recSession.date &&
              b.startTime === recSession.startTime,
          );
          if (alreadyExists) continue;

          workingBlocks.push(
            proposedSessionToBlock(
              {
                ...recSession,
                generationSource: 'recovered',
                recoveredFromSessionId: origOcc.id,
                recoveredFromDate: proposal.missedCandidate.originalDate,
              },
              userId,
              now,
            ),
          );
        }
      }

      return writeUserBlocks(userId, workingBlocks);
    },

    async dismissMissedSession(candidate, userId = DEMO_USER_ID) {
      const workingBlocks = readUserBlocks(userId);
      const updated = applyScopedSessionUpdate(
        workingBlocks,
        candidate.occurrence,
        {
          recoveryDismissed: true,
        },
        'single',
      );
      return writeUserBlocks(userId, updated);
    },

    async skipMissedSessionIntentionally(candidate, userId = DEMO_USER_ID) {
      const workingBlocks = readUserBlocks(userId);
      const updated = applyScopedSessionUpdate(
        workingBlocks,
        candidate.occurrence,
        {
          status: 'skipped',
        },
        'single',
      );
      return writeUserBlocks(userId, updated);
    },
  };
}
