import {
  onboardingProfileStore,
  plannerPreferencesStore,
  subjectsStore,
  timetableBlocksStore,
  dailySubjectTargetsStore,
} from '@/services/repositories';
import {
  PROVISIONAL_SUBJECT_TARGET_MINUTES,
  computeCanonicalWeeklyGoalMinutes,
  resolveAvailabilityMinutesRange,
} from '@/services/student/availabilityGoalCalculator';
import { formatLocalDateKey } from '@/services/timetable/recurrenceEngine';
import type { StudentOnboardingProfile, SubjectRecord } from '@/types/domain';

const MIGRATION_KEY = 'zustudy.unified_study_tracking_migrated.v1';

/**
 * Idempotent local data migration for existing student profiles and subjects:
 * - Preserves all historical sessions, achievements, streaks, topics, and manual logs.
 * - Backfills `dailyAvailableMinMinutes` and `dailyAvailableMaxMinutes` on profile availability.
 * - Synchronizes `goals.weeklyStudyMinutes` and `plannerPreferences.defaultDailyTargetMinutes`
 *   when missing or stale compared to Academic Profile availability.
 * - Marks legacy subjects without an active study plan as `targetSource: 'provisional'`
 *   with canonical 45-minute provisional target (never altering manual overrides or
 *   subjects that already have generated plan allocations).
 */
export function runIdempotentUnifiedStudyMigration(): {
  migrated: boolean;
  updatedProfile: boolean;
  updatedSubjectsCount: number;
} {
  let updatedProfile = false;
  let updatedSubjectsCount = 0;

  try {
    const profile = onboardingProfileStore.read();
    const subjects = subjectsStore.read() ?? [];
    const blocks = timetableBlocksStore.read() ?? [];
    const dailyTargets = dailySubjectTargetsStore.read() ?? [];
    const todayKey = formatLocalDateKey(new Date());
    const nowIso = new Date().toISOString();

    const hasGeneratedPlan = blocks.some(
      (b) =>
        b.status !== 'skipped' &&
        (b.generationSource === 'generated' || b.generationSource === 'optimized'),
    );

    if (profile) {
      const range = resolveAvailabilityMinutesRange(profile.availability);
      const nextMin =
        profile.availability.dailyAvailableMinMinutes ?? range.minMinutes;
      const nextMax =
        profile.availability.dailyAvailableMaxMinutes ?? range.maxMinutes;
      const canonicalDaily =
        profile.goals.dailyStudyMinutes > 0
          ? profile.goals.dailyStudyMinutes
          : range.canonicalDailyGoalMinutes;
      const expectedWeekly = computeCanonicalWeeklyGoalMinutes(
        canonicalDaily,
        profile.availability.availableDays,
      );

      const needsProfilePatch =
        profile.availability.dailyAvailableMinMinutes === undefined ||
        profile.availability.dailyAvailableMaxMinutes === undefined ||
        profile.goals.dailyStudyMinutes !== canonicalDaily ||
        profile.goals.weeklyStudyMinutes <= 0;

      if (needsProfilePatch) {
        const patchedProfile: StudentOnboardingProfile = {
          ...profile,
          availability: {
            ...profile.availability,
            dailyAvailableMinMinutes: nextMin,
            dailyAvailableMaxMinutes: nextMax,
          },
          goals: {
            ...profile.goals,
            dailyStudyMinutes: canonicalDaily,
            weeklyStudyMinutes:
              profile.goals.weeklyStudyMinutes > 0
                ? profile.goals.weeklyStudyMinutes
                : expectedWeekly,
          },
          subjects: profile.subjects.map((sub) => {
            const matched = subjects.find((s) => s.id === sub.id);
            if (!hasGeneratedPlan && !matched?.targetSource) {
              return {
                ...sub,
                dailyTargetMinutes: PROVISIONAL_SUBJECT_TARGET_MINUTES,
              };
            }
            return sub;
          }),
          updatedAt: nowIso,
        };
        onboardingProfileStore.write(patchedProfile);
        updatedProfile = true;
      }

      const plannerPrefs = plannerPreferencesStore.read();
      if (
        plannerPrefs &&
        plannerPrefs.defaultDailyTargetMinutes !== canonicalDaily &&
        !hasGeneratedPlan
      ) {
        plannerPreferencesStore.write({
          ...plannerPrefs,
          defaultDailyTargetMinutes: Math.max(30, Math.min(960, canonicalDaily)),
          updatedAt: nowIso,
        });
      }
    }

    if (subjects.length > 0) {
      const plannedTodayBySubject = new Map<string, number>();
      for (const blk of blocks) {
        if (blk.status === 'skipped') continue;
        if (
          blk.date === todayKey &&
          (blk.generationSource === 'generated' ||
            blk.generationSource === 'optimized')
        ) {
          plannedTodayBySubject.set(
            blk.subjectId,
            (plannedTodayBySubject.get(blk.subjectId) ?? 0) + blk.plannedMinutes,
          );
        }
      }

      const nextSubjects: SubjectRecord[] = subjects.map((subj) => {
        if (subj.targetSource === 'manual_override') {
          return subj;
        }
        const plannedToday = plannedTodayBySubject.get(subj.id);
        const savedTodayTarget = dailyTargets.find(
          (t) => t.localDate === todayKey && t.subjectId === subj.id,
        );

        if (hasGeneratedPlan && (plannedToday || savedTodayTarget)) {
          const nextMinutes = plannedToday ?? savedTodayTarget?.targetMinutes ?? subj.dailyTargetMinutes;
          if (
            subj.targetSource !== 'planner' ||
            (nextMinutes > 0 && subj.dailyTargetMinutes !== nextMinutes)
          ) {
            updatedSubjectsCount += 1;
            return {
              ...subj,
              targetSource: 'planner',
              dailyTargetMinutes:
                nextMinutes > 0 ? nextMinutes : subj.dailyTargetMinutes,
              updatedAt: nowIso,
            };
          }
          return subj;
        }

        if (
          !hasGeneratedPlan &&
          (!subj.targetSource ||
            (subj.targetSource === 'provisional' &&
              subj.dailyTargetMinutes !== PROVISIONAL_SUBJECT_TARGET_MINUTES))
        ) {
          updatedSubjectsCount += 1;
          return {
            ...subj,
            targetSource: 'provisional',
            dailyTargetMinutes: PROVISIONAL_SUBJECT_TARGET_MINUTES,
            updatedAt: nowIso,
          };
        }

        return subj;
      });

      if (updatedSubjectsCount > 0) {
        subjectsStore.write(nextSubjects);
      }
    }

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MIGRATION_KEY, '1');
      } catch {
        // Ignore storage errors
      }
    }

    return {
      migrated: updatedProfile || updatedSubjectsCount > 0,
      updatedProfile,
      updatedSubjectsCount,
    };
  } catch {
    return {
      migrated: false,
      updatedProfile: false,
      updatedSubjectsCount: 0,
    };
  }
}
