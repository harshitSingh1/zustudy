import { expandBlocksForDateRange } from '@/services/timetable/recurrenceEngine';
import type {
  PlannerPreferences,
  ProfileAvailabilityChangeState,
  StudentAvailabilityDetails,
  StudentOnboardingProfile,
  SubjectRecord,
  TimetableSessionBlock,
} from '@/types/domain';

export const PROVISIONAL_SUBJECT_TARGET_MINUTES = 45;

export interface AvailabilityMinutesRange {
  presetKey?: string;
  minMinutes: number;
  maxMinutes: number;
  canonicalDailyGoalMinutes: number;
  isRange: boolean;
}

export const AVAILABILITY_RANGE_PRESETS: Readonly<
  Record<string, { minMinutes: number; maxMinutes: number; midpointMinutes: number }>
> = {
  '1_to_2': { minMinutes: 60, maxMinutes: 120, midpointMinutes: 90 },
  '2_to_3': { minMinutes: 120, maxMinutes: 180, midpointMinutes: 150 },
  '3_to_4': { minMinutes: 180, maxMinutes: 240, midpointMinutes: 210 },
  '4_to_5': { minMinutes: 240, maxMinutes: 300, midpointMinutes: 270 },
  '5_to_6': { minMinutes: 300, maxMinutes: 360, midpointMinutes: 330 },
  '7_to_8': { minMinutes: 420, maxMinutes: 480, midpointMinutes: 450 },
  '8_to_9': { minMinutes: 480, maxMinutes: 540, midpointMinutes: 510 },
  over_8: { minMinutes: 480, maxMinutes: 540, midpointMinutes: 510 },
};

function clampDailyMinutes(value: number): number {
  if (!Number.isFinite(value)) return 210;
  return Math.max(30, Math.min(960, Math.round(value)));
}

/**
 * Resolves a daily study availability input (range preset key, hour range,
 * exact duration in minutes, or existing availability object) into
 * `{ minMinutes, maxMinutes, canonicalDailyGoalMinutes }`.
 *
 * Range inputs ALWAYS use their exact integer midpoint (e.g., 2–3h -> 150m,
 * 4–5h -> 270m, 5–6h -> 330m, 7–8h -> 450m, 8–9h -> 510m).
 * Exact duration inputs preserve the exact integer minutes (`min === max === exact`).
 */
export function resolveAvailabilityMinutesRange(
  input:
    | string
    | number
    | {
        presetKey?: string;
        minHours?: number;
        maxHours?: number;
        minMinutes?: number;
        maxMinutes?: number;
        exactMinutes?: number;
      }
    | Partial<StudentAvailabilityDetails>
    | null
    | undefined,
): AvailabilityMinutesRange {
  if (typeof input === 'string') {
    const preset = AVAILABILITY_RANGE_PRESETS[input.trim()];
    if (preset) {
      return {
        presetKey: input.trim(),
        minMinutes: preset.minMinutes,
        maxMinutes: preset.maxMinutes,
        canonicalDailyGoalMinutes: preset.midpointMinutes,
        isRange: true,
      };
    }
    const parsedNum = Number(input);
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      const exact = clampDailyMinutes(parsedNum);
      return {
        minMinutes: exact,
        maxMinutes: exact,
        canonicalDailyGoalMinutes: exact,
        isRange: false,
      };
    }
  }

  if (typeof input === 'number') {
    const exact = clampDailyMinutes(input);
    return {
      minMinutes: exact,
      maxMinutes: exact,
      canonicalDailyGoalMinutes: exact,
      isRange: false,
    };
  }

  if (input && typeof input === 'object') {
    if ('presetKey' in input && input.presetKey) {
      const preset = AVAILABILITY_RANGE_PRESETS[input.presetKey];
      if (preset) {
        return {
          presetKey: input.presetKey,
          minMinutes: preset.minMinutes,
          maxMinutes: preset.maxMinutes,
          canonicalDailyGoalMinutes: preset.midpointMinutes,
          isRange: true,
        };
      }
    }

    if (
      'exactMinutes' in input &&
      typeof input.exactMinutes === 'number' &&
      Number.isFinite(input.exactMinutes) &&
      input.exactMinutes > 0
    ) {
      const exact = clampDailyMinutes(input.exactMinutes);
      return {
        minMinutes: exact,
        maxMinutes: exact,
        canonicalDailyGoalMinutes: exact,
        isRange: false,
      };
    }

    if (
      'minHours' in input &&
      'maxHours' in input &&
      typeof input.minHours === 'number' &&
      typeof input.maxHours === 'number'
    ) {
      const minM = clampDailyMinutes(Math.min(input.minHours, input.maxHours) * 60);
      const maxM = clampDailyMinutes(Math.max(input.minHours, input.maxHours) * 60);
      const midpoint = clampDailyMinutes((minM + maxM) / 2);
      return {
        minMinutes: minM,
        maxMinutes: maxM,
        canonicalDailyGoalMinutes: midpoint,
        isRange: minM !== maxM,
      };
    }

    if (
      'dailyAvailableMinMinutes' in input ||
      'dailyAvailableMaxMinutes' in input ||
      'dailyAvailableMinutes' in input
    ) {
      const avail = input as Partial<StudentAvailabilityDetails>;
      const rawMin = avail.dailyAvailableMinMinutes;
      const rawMax = avail.dailyAvailableMaxMinutes;
      const rawCanonical = avail.dailyAvailableMinutes;

      if (
        typeof rawMin === 'number' &&
        typeof rawMax === 'number' &&
        rawMin > 0 &&
        rawMax >= rawMin
      ) {
        const minM = clampDailyMinutes(rawMin);
        const maxM = clampDailyMinutes(rawMax);
        const canonical =
          typeof rawCanonical === 'number' &&
          rawCanonical >= minM &&
          rawCanonical <= maxM
            ? clampDailyMinutes(rawCanonical)
            : clampDailyMinutes((minM + maxM) / 2);
        return {
          minMinutes: minM,
          maxMinutes: maxM,
          canonicalDailyGoalMinutes: canonical,
          isRange: minM !== maxM,
        };
      }

      if (typeof rawCanonical === 'number' && rawCanonical > 0) {
        const exact = clampDailyMinutes(rawCanonical);
        return {
          minMinutes: exact,
          maxMinutes: exact,
          canonicalDailyGoalMinutes: exact,
          isRange: false,
        };
      }
    }

    if (
      'minMinutes' in input &&
      'maxMinutes' in input &&
      typeof input.minMinutes === 'number' &&
      typeof input.maxMinutes === 'number'
    ) {
      const minM = clampDailyMinutes(Math.min(input.minMinutes, input.maxMinutes));
      const maxM = clampDailyMinutes(Math.max(input.minMinutes, input.maxMinutes));
      return {
        minMinutes: minM,
        maxMinutes: maxM,
        canonicalDailyGoalMinutes: clampDailyMinutes((minM + maxM) / 2),
        isRange: minM !== maxM,
      };
    }
  }

  // Balanced default: 3–4 hours -> 210 minutes
  return {
    presetKey: '3_to_4',
    minMinutes: 180,
    maxMinutes: 240,
    canonicalDailyGoalMinutes: 210,
    isRange: true,
  };
}

/**
 * Matches a stored availability object (with min/max/canonical minutes) back to
 * one of the preset keys (`'1_to_2'`, `'3_to_4'`, `'5_to_6'`, `'7_to_8'`, `'over_8'`, etc.)
 * or returns `'custom'` for exact / non-preset durations.
 */
export function matchAvailabilityPresetKey(
  availability: Partial<StudentAvailabilityDetails> | null | undefined,
): string {
  if (!availability) return '3_to_4';
  const min = availability.dailyAvailableMinMinutes;
  const max = availability.dailyAvailableMaxMinutes;
  const canonical = availability.dailyAvailableMinutes;

  for (const [key, range] of Object.entries(AVAILABILITY_RANGE_PRESETS)) {
    if (key === '8_to_9') continue;
    if (
      typeof min === 'number' &&
      typeof max === 'number' &&
      min === range.minMinutes &&
      max === range.maxMinutes
    ) {
      return key;
    }
    if (
      (min === undefined || max === undefined) &&
      typeof canonical === 'number' &&
      canonical === range.midpointMinutes
    ) {
      return key;
    }
  }
  return 'custom';
}

export function computeCanonicalWeeklyGoalMinutes(
  dailyGoalMinutes: number,
  availableDays?: readonly number[] | null,
): number {
  const safeDaily = clampDailyMinutes(dailyGoalMinutes);
  const daysCount =
    Array.isArray(availableDays) && availableDays.length > 0
      ? Math.min(7, availableDays.length)
      : 6;
  return Math.max(safeDaily, safeDaily * daysCount);
}

/**
 * Returns the canonical overall daily study goal from the Academic Profile
 * without ever summing provisional subject targets.
 */
export function resolveCanonicalDailyGoalFromProfile(
  profile: StudentOnboardingProfile | null | undefined,
): AvailabilityMinutesRange {
  if (!profile) {
    return resolveAvailabilityMinutesRange('3_to_4');
  }
  const availRange = resolveAvailabilityMinutesRange(profile.availability);
  const goalMinutes = profile.goals?.dailyStudyMinutes;

  if (typeof goalMinutes === 'number' && goalMinutes >= 30 && goalMinutes <= 960) {
    // Preserve profile min/max bounds while honoring the canonical goal minutes
    const minMinutes =
      profile.availability?.dailyAvailableMinMinutes &&
      profile.availability.dailyAvailableMinMinutes <= goalMinutes
        ? profile.availability.dailyAvailableMinMinutes
        : availRange.minMinutes <= goalMinutes
          ? availRange.minMinutes
          : Math.round(goalMinutes);
    const maxMinutes =
      profile.availability?.dailyAvailableMaxMinutes &&
      profile.availability.dailyAvailableMaxMinutes >= goalMinutes
        ? profile.availability.dailyAvailableMaxMinutes
        : availRange.maxMinutes >= goalMinutes
          ? availRange.maxMinutes
          : Math.round(goalMinutes);
    return {
      presetKey: availRange.presetKey,
      minMinutes,
      maxMinutes,
      canonicalDailyGoalMinutes: Math.round(goalMinutes),
      isRange: minMinutes !== maxMinutes,
    };
  }

  return availRange;
}

/**
 * Detects whether the student's saved Academic Profile availability/subjects
 * has diverged from an existing generated Study Plan so the UI can prompt
 * regeneration instead of silently overwriting an active/completed plan.
 */
export function detectProfileAvailabilityChangeForPlan(params: {
  profile: StudentOnboardingProfile | null | undefined;
  subjects: SubjectRecord[];
  masterBlocks: TimetableSessionBlock[];
  plannerPreferences?: PlannerPreferences | null;
  referenceDateKey: string;
}): ProfileAvailabilityChangeState {
  const { profile, subjects, masterBlocks, plannerPreferences, referenceDateKey } = params;
  const resolved = resolveCanonicalDailyGoalFromProfile(profile);
  const profileDailyGoalMinutes = resolved.canonicalDailyGoalMinutes;
  const plannerPreferenceTargetMinutes =
    plannerPreferences?.defaultDailyTargetMinutes ?? profileDailyGoalMinutes;

  const endHorizon = referenceDateKey;
  const todayOccurrences = expandBlocksForDateRange(
    masterBlocks,
    referenceDateKey,
    endHorizon,
  ).filter((o) => o.status !== 'skipped');

  const futureOrTodayGenerated = masterBlocks.filter(
    (b) =>
      b.status !== 'skipped' &&
      b.date >= referenceDateKey &&
      (b.generationSource === 'generated' || b.generationSource === 'optimized'),
  );

  const hasSavedPlan = futureOrTodayGenerated.length > 0;
  const plannedDailyMinutesToday = todayOccurrences.reduce(
    (sum, occ) => sum + (occ.plannedMinutes || 0),
    0,
  );

  const latestGeneratedPlanAt = futureOrTodayGenerated.reduce((latest, block) => {
    const stamp = block.updatedAt || block.createdAt || '';
    return stamp > latest ? stamp : latest;
  }, '');

  const profileUpdatedAt = profile?.updatedAt ?? '';
  const prefsUpdatedAt = plannerPreferences?.updatedAt ?? '';

  // If the saved study plan (or planner preferences sync from plan save) is at least as recent
  // as the profile's last update, the plan has already been regenerated for the current profile.
  const planGeneratedAfterProfileUpdate =
    hasSavedPlan &&
    Boolean(latestGeneratedPlanAt) &&
    (!profileUpdatedAt || latestGeneratedPlanAt >= profileUpdatedAt);

  const excludedSet = new Set(plannerPreferences?.excludedSubjectIds ?? []);
  const activeSubjects = subjects.filter(
    (s) => s.isActive && !excludedSet.has(s.id),
  );
  const activeSubjectIds = new Set(activeSubjects.map((s) => s.id));
  const plannedSubjectIds = new Set(
    futureOrTodayGenerated.map((b) => b.subjectId),
  );

  // Only flag missing subjects that were created after the last generated plan
  const missingSubjectIds = activeSubjects
    .filter(
      (s) =>
        hasSavedPlan &&
        !plannedSubjectIds.has(s.id) &&
        Boolean(latestGeneratedPlanAt) &&
        Boolean(s.createdAt) &&
        s.createdAt > latestGeneratedPlanAt,
    )
    .map((s) => s.id);

  const extraSubjectIds = Array.from(plannedSubjectIds).filter(
    (id) =>
      hasSavedPlan &&
      !activeSubjectIds.has(id) &&
      !excludedSet.has(id),
  );

  const prefDiverged =
    hasSavedPlan &&
    !planGeneratedAfterProfileUpdate &&
    Math.abs(plannerPreferenceTargetMinutes - profileDailyGoalMinutes) >= 15;

  const goalDiverged =
    hasSavedPlan &&
    !planGeneratedAfterProfileUpdate &&
    Boolean(profileUpdatedAt) &&
    Boolean(latestGeneratedPlanAt) &&
    profileUpdatedAt > latestGeneratedPlanAt &&
     (!prefsUpdatedAt || profileUpdatedAt > prefsUpdatedAt) &&
    plannedDailyMinutesToday > 0 &&
    plannedDailyMinutesToday < profileDailyGoalMinutes - 15;

  const subjectsDiverged =
    hasSavedPlan &&
    !planGeneratedAfterProfileUpdate &&
    (missingSubjectIds.length > 0 || extraSubjectIds.length > 0);

  return {
    hasSavedPlan,
    hasDivergence: goalDiverged || prefDiverged || subjectsDiverged,
    profileDailyGoalMinutes,
    plannedDailyMinutesToday,
    plannerPreferenceTargetMinutes,
    missingSubjectIds,
    extraSubjectIds,
  };
}
