import { create } from 'zustand';
import { notify } from '@/components/ui/notify';
import { resolveEffectiveStudentUserId } from '@/services/student/localUserOwnership';
import { ROUTES } from '@/lib/constants/routes';
import {
  formatLocalDateKey,
  getIsoWeekBounds,
} from '@/services/analytics/dateRangeUtils';
import {
  buildActivatedComebackState,
  evaluateComebackModeProgress,
} from '@/services/consistency/comebackEngine';
import { buildConsistencyCalendarMonth } from '@/services/consistency/consistencyCalculator';
import {
  buildInitialGoalsFromProfile,
  computeGoalRecommendations,
  evaluateAllGoals,
} from '@/services/consistency/goalProgressEngine';
import {
  generateDailyMissionsForDate,
  generateWeeklyMissionsForWeek,
  recomputeMissionsProgress,
  resolveRealisticWeeklyChallengeMinutes,
} from '@/services/consistency/missionEngine';
import {
  aggregateDailyStudyStatsByDate,
  computeAuthoritativeStreakAndConsistency,
  resolveNormalDailyTargetMinutes,
} from '@/services/consistency/streakEngine';
import {
  consistencyRepository,
  focusSessionRepository,
  goalRepository,
  goalsStore,
  missionRepository,
  onboardingProfileStore,
  onboardingRepository,
  plannerPreferencesStore,
  quizAttemptRepository,
  revisionRepository,
  studyActivityRecordsStore,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import { synchronizeStudyTargetsInStores } from '@/services/student/canonicalStudentService';
import { recordBelongsToLocalUser } from '@/services/student/localUserOwnership';
import { buildMergedNormalizedStudySlices } from '@/services/studyTracking/studyGoalEngine';
import { syncEngine } from '@/services/sync/syncEngine';
import type { SaveGoalInput } from '@/services/repositories/interfaces/GoalRepository';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useProgressStore } from '@/store/useProgressStore';
import type {
  ComebackModeState,
  ConsistencyCalendarDay,
  ConsistencyPreferences,
  GoalEvaluatedItem,
  GoalRecommendation,
  GoalRecord,
  GoalStatus,
  MissionInstance,
  MotivationalNotificationItem,
  NormalizedStudySlice,
  StreakAndConsistencySummary,
  StudentOnboardingProfile,
  SubjectRecord,
  ThresholdQualificationMode,
  TopicRecord,
} from '@/types/domain';

interface ConsistencyStoreState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  referenceDateKey: string;
  selectedMonthKey: string;
  selectedDateKey: string;

  goals: GoalRecord[];
  evaluatedGoals: GoalEvaluatedItem[];
  recommendations: GoalRecommendation[];

  dailyMissions: MissionInstance[];
  weeklyMissions: MissionInstance[];
  allMissions: MissionInstance[];

  preferences: ConsistencyPreferences | null;
  comebackState: ComebackModeState | null;
  streakSummary: StreakAndConsistencySummary | null;

  calendarDays: ConsistencyCalendarDay[];
  calendarMonthQualifyingDays: number;
  calendarMonthEligibleDays: number;
  calendarMonthConsistencyPct: number | null;

  selectedDateSlices: NormalizedStudySlice[];
  selectedDateMissions: MissionInstance[];

  notifications: MotivationalNotificationItem[];
  subjects: SubjectRecord[];
  topics: TopicRecord[];
  profile: StudentOnboardingProfile | null;

  loadConsistencyModule: (options?: {
    referenceDateKey?: string;
    emitNotifications?: boolean;
  }) => Promise<void>;
  refreshConsistencyModule: (emitNotifications?: boolean) => Promise<void>;

  // Goal Actions
  saveGoal: (input: SaveGoalInput) => Promise<GoalRecord>;
  updateGoalStatus: (
    goalId: string,
    status: GoalStatus,
    note?: string,
  ) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;
  acceptGoalRecommendation: (rec: GoalRecommendation) => Promise<GoalRecord>;
  dismissGoalRecommendation: (recommendationId: string) => Promise<void>;

  // Mission Actions
  dismissMission: (missionId: string) => Promise<void>;
  restoreMission: (missionId: string) => Promise<void>;

  // Consistency & Threshold Actions
  acceptSuggestedThreshold: () => Promise<void>;
  updateThresholdPreferences: (params: {
    thresholdMode: ThresholdQualificationMode;
    customThresholdMinutes?: number;
    comebackTriggerMissedDays?: number;
  }) => Promise<void>;
  updateStudyAndRestDays: (preferredStudyDays: number[]) => Promise<void>;

  // Comeback Mode Actions
  activateComebackMode: (customTargetMinutes?: number) => Promise<void>;
  dismissComebackPromptForToday: () => Promise<void>;
  exitComebackMode: () => Promise<void>;

  // Calendar Selection Actions
  setSelectedMonthKey: (monthKey: string) => void;
  setSelectedDateKey: (dateKey: string) => void;

  // Notification Actions
  markAllNotificationsRead: () => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  resetConsistencyForTests: () => Promise<void>;
}

const initialTodayKey = formatLocalDateKey(new Date());

export const useConsistencyStore = create<ConsistencyStoreState>((set, get) => ({
  status: 'idle',
  referenceDateKey: initialTodayKey,
  selectedMonthKey: initialTodayKey.slice(0, 7),
  selectedDateKey: initialTodayKey,

  goals: [],
  evaluatedGoals: [],
  recommendations: [],

  dailyMissions: [],
  weeklyMissions: [],
  allMissions: [],

  preferences: null,
  comebackState: null,
  streakSummary: null,

  calendarDays: [],
  calendarMonthQualifyingDays: 0,
  calendarMonthEligibleDays: 0,
  calendarMonthConsistencyPct: null,

  selectedDateSlices: [],
  selectedDateMissions: [],

  notifications: [],
  subjects: [],
  topics: [],
  profile: null,

  loadConsistencyModule: async (options) => {
    const refKey =
      options?.referenceDateKey ||
      get().referenceDateKey ||
      formatLocalDateKey(new Date());
    const emitNotifications = Boolean(options?.emitNotifications);

    if (get().status === 'idle') {
      set({ status: 'loading' });
    }

    try {
      const [
        rawSessions,
        masterBlocks,
        subjectsWithMetrics,
        completedProfile,
        draft,
        storedGoals,
        storedMissions,
        storedPreferences,
        storedComeback,
        storedNotifications,
        quizAttempts,
        revisionSchedules,
      ] = await Promise.all([
        focusSessionRepository.getRecordedSessions(),
        timetableRepository.getMasterBlocks(),
        subjectRepository.getSubjectsWithMetrics(resolveEffectiveStudentUserId()),
        onboardingRepository.getProfile(resolveEffectiveStudentUserId()),
        onboardingRepository.getDraft(resolveEffectiveStudentUserId()),
        goalRepository.getGoals(resolveEffectiveStudentUserId()),
        missionRepository.getAllMissions(resolveEffectiveStudentUserId()),
        consistencyRepository.getPreferences(resolveEffectiveStudentUserId()),
        consistencyRepository.getComebackState(resolveEffectiveStudentUserId()),
        consistencyRepository.getNotifications(resolveEffectiveStudentUserId()),
        quizAttemptRepository.getAll(),
        revisionRepository.getSchedules(),
      ]);

      const subjects = subjectsWithMetrics.map((m) => m.subject);
      const topics = subjectsWithMetrics.flatMap((m) => m.topics);
      const profile = completedProfile ?? draft?.profile ?? null;

      // Seed initial goals from onboarding profile if the student completed onboarding and has 0 goals stored yet
      let goals = storedGoals;
      if (goals.length === 0 && profile && profile.onboardingCompleted) {
        const seeded = buildInitialGoalsFromProfile({
          userId: resolveEffectiveStudentUserId(),
          profile,
          subjects,
          referenceDateKey: refKey,
        });
        if (seeded.length > 0) {
          goals = await goalRepository.replaceAllGoals(resolveEffectiveStudentUserId(), seeded);
          for (const g of goals) {
            try {
              await syncEngine.trackMutation(
                'goal',
                g.id,
                'CREATE',
                g as unknown as Record<string, unknown>,
              );
            } catch {
              // Non-fatal
            }
          }
        }
      }

      const activityRecords = (studyActivityRecordsStore.read() ?? []).filter(
        (rec) => recordBelongsToLocalUser(rec.userId, resolveEffectiveStudentUserId()),
      );
      const allValidSlices = buildMergedNormalizedStudySlices({
        recordedSessions: rawSessions,
        activityRecords,
        subjects,
        profile,
        referenceDateKey: refKey,
        userId: resolveEffectiveStudentUserId(),
      }).combinedSlices;
      const dailyStatsMap = aggregateDailyStudyStatsByDate(
        allValidSlices,
        refKey,
      );

      // Evaluate Comeback Mode state progression
      const comebackEval = evaluateComebackModeProgress({
        comebackState: storedComeback,
        referenceDateKey: refKey,
        dailyStatsMap,
      });
      let comebackState = comebackEval.updatedState;
      if (comebackState.status !== storedComeback.status) {
        comebackState = await consistencyRepository.saveComebackState(
          resolveEffectiveStudentUserId(),
          comebackState,
        );
      }

      // Generate or load today's Daily Missions & current week's Weekly Missions
      const { weekStartDate } = getIsoWeekBounds(refKey);
      const existingDailyForToday = storedMissions.filter(
        (m) => m.horizon === 'daily' && m.periodKey === refKey,
      );
      const existingWeeklyForWeek = storedMissions.filter(
        (m) => m.horizon === 'weekly' && m.periodKey === weekStartDate,
      );

      let missionsToPersist = [...storedMissions];
      if (existingDailyForToday.length < 4) {
        const generatedDaily = generateDailyMissionsForDate({
          userId: resolveEffectiveStudentUserId(),
          referenceDateKey: refKey,
          profile,
          subjects,
          topics,
          masterBlocks,
          goals,
          preferences: storedPreferences,
          comebackState,
          revisionSchedules,
        });
        const existingIds = new Set(existingDailyForToday.map((m) => m.id));
        const existingCategories = new Set(
          existingDailyForToday.map((m) => m.category),
        );
        for (const candidate of generatedDaily) {
          if (
            existingDailyForToday.length >= 4 ||
            existingIds.has(candidate.id) ||
            existingCategories.has(candidate.category)
          ) {
            continue;
          }
          existingDailyForToday.push(candidate);
          missionsToPersist.push(candidate);
        }
      }

      const realisticWeeklyTarget = resolveRealisticWeeklyChallengeMinutes({
        goals,
        profile,
        preferences: storedPreferences,
      });

      if (existingWeeklyForWeek.length === 0) {
        const generatedWeekly = generateWeeklyMissionsForWeek({
          userId: resolveEffectiveStudentUserId(),
          referenceDateKey: refKey,
          profile,
          subjects,
          goals,
          preferences: storedPreferences,
        });
        missionsToPersist = [...missionsToPersist, ...generatedWeekly];
      } else {
        // Repair any legacy 1,440-minute weekly study-time challenge if realistic target is lower
        missionsToPersist = missionsToPersist.map((m) => {
          if (
            m.horizon === 'weekly' &&
            m.periodKey === weekStartDate &&
            m.category === 'weekly_study_time' &&
            m.targetValue === 1440 &&
            realisticWeeklyTarget < 1440
          ) {
            return {
              ...m,
              targetValue: realisticWeeklyTarget,
              params: {
                ...m.params,
                minutes: realisticWeeklyTarget,
                hours: Math.max(
                  1,
                  Math.round((realisticWeeklyTarget / 60) * 10) / 10,
                ),
              },
            };
          }
          return m;
        });
      }

      // Recompute progress for all missions
      const recomputedMissions = recomputeMissionsProgress({
        missions: missionsToPersist,
        allValidSlices,
        topics,
        goals,
        profile,
        preferences: storedPreferences,
        comebackState,
        referenceDateKey: refKey,
        quizAttempts,
        revisionSchedules,
      });

      const savedAllMissions = await missionRepository.saveMissions(
        resolveEffectiveStudentUserId(),
        recomputedMissions,
      );

      const dailyMissions = savedAllMissions.filter(
        (m) => m.horizon === 'daily' && m.periodKey === refKey,
      );
      const weeklyMissions = savedAllMissions.filter(
        (m) => m.horizon === 'weekly' && m.periodKey === weekStartDate,
      );

      // Evaluate Goals & Recommendations
      const evaluatedGoals = evaluateAllGoals({
        goals,
        allValidSlices,
        topics,
        referenceDateKey: refKey,
      });

      const recommendations = computeGoalRecommendations({
        allValidSlices,
        goals,
        subjects,
        dismissedRecommendationIds:
          storedPreferences.dismissedRecommendationIds,
        referenceDateKey: refKey,
      });

      // Authoritative Streak & Consistency Summary
      const streakSummary = computeAuthoritativeStreakAndConsistency({
        allValidSlices,
        referenceDateKey: refKey,
        preferences: storedPreferences,
        comebackState,
        goals,
        profile,
      });

      // Build Consistency Calendar for selectedMonthKey
      const currentState = get();
      const selectedMonthKey =
        currentState.status === 'idle'
          ? refKey.slice(0, 7)
          : currentState.selectedMonthKey || refKey.slice(0, 7);
      const selectedDateKey =
        currentState.status === 'idle'
          ? refKey
          : currentState.selectedDateKey || refKey;

      const calendarData = buildConsistencyCalendarMonth({
        monthKey: selectedMonthKey,
        referenceDateKey: refKey,
        allValidSlices,
        preferences: storedPreferences,
        comebackState,
        goals,
        profile,
        missions: savedAllMissions,
      });

      const selectedDateSlices = allValidSlices.filter(
        (s) => s.localDate === selectedDateKey,
      );
      const selectedDateMissions = savedAllMissions.filter(
        (m) => m.horizon === 'daily' && m.periodKey === selectedDateKey,
      );

      // Check for newly achieved motivational milestones/goals/missions without repeating past notifications
      let updatedPreferences = storedPreferences;
      let updatedNotifications = [...storedNotifications];

      if (emitNotifications) {
        const notifiedSet = new Set(storedPreferences.notifiedEventKeys);
        const newEventKeys: string[] = [];
        const newNotifItems: MotivationalNotificationItem[] = [];
        const nowIso = new Date().toISOString();

        // 1. Daily study goal completion
        const dailyGoalEval = evaluatedGoals.find(
          (eg) =>
            eg.goal.type === 'daily_study_time' &&
            eg.goal.status === 'active' &&
            eg.isCompleted,
        );
        if (dailyGoalEval) {
          const eventKey = `goal_daily_${refKey}`;
          if (!notifiedSet.has(eventKey)) {
            notifiedSet.add(eventKey);
            newEventKeys.push(eventKey);
            newNotifItems.push({
              id: `notif-${eventKey}`,
              eventKey,
              titleKey: 'consistency.notifications.dailyGoalComplete.title',
              descriptionKey:
                'consistency.notifications.dailyGoalComplete.description',
              params: { minutes: dailyGoalEval.targetValue },
              timestamp: nowIso,
              read: false,
              route: ROUTES.dashboard,
            });
            notify.success('Your daily study goal is complete!');
          }
        }

        // 2. Weekly study goal completion
        const weeklyGoalEval = evaluatedGoals.find(
          (eg) =>
            eg.goal.type === 'weekly_study_time' &&
            eg.goal.status === 'active' &&
            eg.isCompleted,
        );
        if (weeklyGoalEval) {
          const eventKey = `goal_weekly_${weekStartDate}`;
          if (!notifiedSet.has(eventKey)) {
            notifiedSet.add(eventKey);
            newEventKeys.push(eventKey);
            newNotifItems.push({
              id: `notif-${eventKey}`,
              eventKey,
              titleKey: 'consistency.notifications.weeklyGoalComplete.title',
              descriptionKey:
                'consistency.notifications.weeklyGoalComplete.description',
              params: { minutes: weeklyGoalEval.targetValue },
              timestamp: nowIso,
              read: false,
              route: ROUTES.dashboard,
            });
          }
        }

        // 3. Daily mission completion
        for (const dm of dailyMissions) {
          if (dm.status === 'completed') {
            const eventKey = `mission_completed_${dm.id}`;
            if (!notifiedSet.has(eventKey)) {
              notifiedSet.add(eventKey);
              newEventKeys.push(eventKey);
              newNotifItems.push({
                id: `notif-${eventKey}`,
                eventKey,
                titleKey: 'consistency.notifications.missionComplete.title',
                descriptionKey:
                  'consistency.notifications.missionComplete.description',
                params: {},
                timestamp: nowIso,
                read: false,
                route: ROUTES.missions,
              });
            }
          }
        }

        // 4. Streak milestone reached
        for (const ms of streakSummary.milestones) {
          if (ms.reached && streakSummary.currentStreakDays === ms.days) {
            const eventKey = `streak_milestone_${ms.days}_${refKey}`;
            if (!notifiedSet.has(eventKey)) {
              notifiedSet.add(eventKey);
              newEventKeys.push(eventKey);
              newNotifItems.push({
                id: `notif-${eventKey}`,
                eventKey,
                titleKey: 'consistency.notifications.streakMilestone.title',
                descriptionKey:
                  'consistency.notifications.streakMilestone.description',
                params: { days: ms.days },
                timestamp: nowIso,
                read: false,
                route: ROUTES.progress,
              });
            }
          }
        }

        if (newEventKeys.length > 0) {
          updatedPreferences = await consistencyRepository.savePreferences(
            resolveEffectiveStudentUserId(),
            {
              notifiedEventKeys: Array.from(notifiedSet),
            },
          );
          updatedNotifications = await consistencyRepository.saveNotifications(
            resolveEffectiveStudentUserId(),
            [...newNotifItems, ...storedNotifications],
          );
        }
      }

      set({
        status: 'ready',
        referenceDateKey: refKey,
        selectedMonthKey,
        selectedDateKey,
        goals,
        evaluatedGoals,
        recommendations,
        dailyMissions,
        weeklyMissions,
        allMissions: savedAllMissions,
        preferences: updatedPreferences,
        comebackState,
        streakSummary,
        calendarDays: calendarData.days,
        calendarMonthQualifyingDays: calendarData.monthQualifyingDays,
        calendarMonthEligibleDays: calendarData.monthEligibleDays,
        calendarMonthConsistencyPct: calendarData.monthConsistencyPercentage,
        selectedDateSlices,
        selectedDateMissions,
        notifications: updatedNotifications,
        subjects,
        topics,
        profile,
      });
    } catch {
      set({ status: 'error' });
    }
  },

  refreshConsistencyModule: async (emitNotifications = false) => {
    await get().loadConsistencyModule({
      referenceDateKey: get().referenceDateKey,
      emitNotifications,
    });
  },

  saveGoal: async (input) => {
    const saved = await goalRepository.saveGoal(resolveEffectiveStudentUserId(), input);

    // Keep onboarding profile, study goals, and planner daily/weekly targets synchronized atomically
    if (
      saved.status === 'active' &&
      (saved.type === 'daily_study_time' || saved.type === 'weekly_study_time')
    ) {
      const synced = synchronizeStudyTargetsInStores({
        userId: resolveEffectiveStudentUserId(),
        dailyStudyMinutes:
          saved.type === 'daily_study_time' ? saved.targetValue : undefined,
        weeklyStudyMinutes:
          saved.type === 'weekly_study_time' ? saved.targetValue : undefined,
        onboardingProfileStore,
        goalsStore,
        plannerPreferencesStore,
        referenceDateKey: get().referenceDateKey,
      });

      if (synced.updatedProfile) {
        useOnboardingStore.setState({
          profile: synced.updatedProfile,
          savedCompletedProfile: synced.updatedProfile.onboardingCompleted
            ? synced.updatedProfile
            : useOnboardingStore.getState().savedCompletedProfile,
        });
        try {
          await syncEngine.trackMutation(
            'profile',
            synced.updatedProfile.userId,
            'UPDATE',
            synced.updatedProfile,
          );
        } catch {
          // Non-fatal offline sync queue enqueue
        }
      }
      for (const cg of synced.updatedGoals) {
        if (cg.id !== saved.id) {
          try {
            await syncEngine.trackMutation(
              'goal',
              cg.id,
              'UPDATE',
              cg as unknown as Record<string, unknown>,
            );
          } catch {
            // Non-fatal offline sync queue enqueue
          }
        }
      }
    }

    try {
      await syncEngine.trackMutation(
        'goal',
        saved.id,
        input.id ? 'UPDATE' : 'CREATE',
        saved,
      );
    } catch {
      // Non-fatal offline sync queue enqueue
    }

    await get().refreshConsistencyModule(false);
    await Promise.all([
      useDashboardStore.getState().loadDashboard(),
      useProgressStore.getState().refreshAnalytics(),
    ]);
    return saved;
  },

  updateGoalStatus: async (goalId, status, note) => {
    const updated = await goalRepository.updateGoalStatus(
      resolveEffectiveStudentUserId(),
      goalId,
      status,
      note,
    );
    if (updated) {
      try {
        await syncEngine.trackMutation(
          'goal',
          updated.id,
          'UPDATE',
          updated as unknown as Record<string, unknown>,
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }
    }
    await get().refreshConsistencyModule(false);
    await Promise.all([
      useDashboardStore.getState().loadDashboard(),
      useProgressStore.getState().refreshAnalytics(),
    ]);
  },

  deleteGoal: async (goalId) => {
    await goalRepository.deleteGoal(resolveEffectiveStudentUserId(), goalId);
    try {
      await syncEngine.trackMutation('goal', goalId, 'DELETE', null);
    } catch {
      // Non-fatal offline sync queue enqueue
    }
    await get().refreshConsistencyModule(false);
    await Promise.all([
      useDashboardStore.getState().loadDashboard(),
      useProgressStore.getState().refreshAnalytics(),
    ]);
  },

  acceptGoalRecommendation: async (rec) => {
    const refKey = get().referenceDateKey;
    const existingGoal = get().goals.find(
      (g) =>
        g.type === rec.type &&
        g.frequency === rec.frequency &&
        g.subjectId === rec.subjectId &&
        g.status !== 'archived',
    );

    const title =
      rec.type === 'daily_study_time'
        ? 'Daily Study Time Goal'
        : rec.type === 'weekly_study_time'
          ? 'Weekly Study Time Goal'
          : rec.type === 'subject_study_time'
            ? `${rec.subjectName || 'Subject'} Study Goal`
            : 'Daily Focus Sessions Goal';

    return get().saveGoal({
      id: existingGoal?.id,
      type: rec.type,
      title,
      frequency: rec.frequency,
      targetValue: rec.suggestedValue,
      subjectId: rec.subjectId,
      subjectName: rec.subjectName,
      subjectColorKey: rec.subjectColorKey,
      status: 'active',
      startDate: existingGoal?.startDate ?? refKey,
      changeNote: 'Accepted data-driven recommendation',
    });
  },

  dismissGoalRecommendation: async (recommendationId) => {
    const prefs =
      get().preferences ??
      (await consistencyRepository.getPreferences(resolveEffectiveStudentUserId()));
    const nextDismissed = Array.from(
      new Set([...prefs.dismissedRecommendationIds, recommendationId]),
    );
    await consistencyRepository.savePreferences(resolveEffectiveStudentUserId(), {
      dismissedRecommendationIds: nextDismissed,
    });
    await get().refreshConsistencyModule(false);
  },

  dismissMission: async () => {
    // Non-deletion rule: system-generated missions cannot be deleted or dismissed by users.
  },

  restoreMission: async (missionId) => {
    await missionRepository.updateMissionStatus(
      resolveEffectiveStudentUserId(),
      missionId,
      'available',
    );
    await get().refreshConsistencyModule(false);
  },

  acceptSuggestedThreshold: async () => {
    await consistencyRepository.savePreferences(resolveEffectiveStudentUserId(), {
      thresholdMode: 'custom_minutes',
      customThresholdMinutes: 25,
    });
    await get().refreshConsistencyModule(false);
    await Promise.all([
      useDashboardStore.getState().loadDashboard(),
      useProgressStore.getState().refreshAnalytics(),
    ]);
  },

  updateThresholdPreferences: async (params) => {
    await consistencyRepository.savePreferences(resolveEffectiveStudentUserId(), {
      thresholdMode: params.thresholdMode,
      customThresholdMinutes: params.customThresholdMinutes,
      comebackTriggerMissedDays: params.comebackTriggerMissedDays,
    });
    await get().refreshConsistencyModule(false);
    await Promise.all([
      useDashboardStore.getState().loadDashboard(),
      useProgressStore.getState().refreshAnalytics(),
    ]);
  },

  updateStudyAndRestDays: async (preferredStudyDays) => {
    const safeDays =
      preferredStudyDays.length > 0 ? preferredStudyDays : [1, 2, 3, 4, 5, 6, 7];
    const restDays = [1, 2, 3, 4, 5, 6, 7].filter(
      (d) => !safeDays.includes(d),
    );
    await consistencyRepository.savePreferences(resolveEffectiveStudentUserId(), {
      preferredStudyDays: safeDays,
      restDays,
    });

    // Also keep onboarding profile availability in sync
    const currentProfile = useOnboardingStore.getState().profile;
    await useOnboardingStore.getState().updateProfileDraft({
      availability: {
        ...currentProfile.availability,
        availableDays: safeDays,
      },
    });
    const storedProfile = await onboardingRepository.getProfile(resolveEffectiveStudentUserId());
    if (storedProfile) {
      await onboardingRepository.saveProfile({
        ...storedProfile,
        availability: {
          ...storedProfile.availability,
          availableDays: safeDays,
        },
        updatedAt: new Date().toISOString(),
      });
    }

    await get().refreshConsistencyModule(false);
    await Promise.all([
      useDashboardStore.getState().loadDashboard(),
      useProgressStore.getState().refreshAnalytics(),
    ]);
  },

  activateComebackMode: async (customTargetMinutes) => {
    const state = get();
    const prefs =
      state.preferences ??
      (await consistencyRepository.getPreferences(resolveEffectiveStudentUserId()));
    const normalDailyTargetMinutes = resolveNormalDailyTargetMinutes(
      state.goals,
      state.profile,
    );

    const activated = buildActivatedComebackState({
      userId: resolveEffectiveStudentUserId(),
      referenceDateKey: state.referenceDateKey,
      normalDailyTargetMinutes,
      preferences: prefs,
      customComebackTargetMinutes: customTargetMinutes,
      durationEligibleDays: 3,
    });

    await consistencyRepository.saveComebackState(resolveEffectiveStudentUserId(), activated);
    await get().refreshConsistencyModule(false);
    await Promise.all([
      useDashboardStore.getState().loadDashboard(),
      useProgressStore.getState().refreshAnalytics(),
    ]);
  },

  dismissComebackPromptForToday: async () => {
    const state = get();
    const currentComeback =
      state.comebackState ??
      (await consistencyRepository.getComebackState(resolveEffectiveStudentUserId()));
    await consistencyRepository.saveComebackState(resolveEffectiveStudentUserId(), {
      ...currentComeback,
      status:
        currentComeback.status === 'active' ? 'active' : 'dismissed',
      dismissedForDate: state.referenceDateKey,
    });
    await get().refreshConsistencyModule(false);
  },

  exitComebackMode: async () => {
    const state = get();
    const currentComeback =
      state.comebackState ??
      (await consistencyRepository.getComebackState(resolveEffectiveStudentUserId()));
    await consistencyRepository.saveComebackState(resolveEffectiveStudentUserId(), {
      ...currentComeback,
      status: 'inactive',
      activatedAtDate: null,
      eligibleDatesInWindow: [],
    });
    await get().refreshConsistencyModule(false);
    await Promise.all([
      useDashboardStore.getState().loadDashboard(),
      useProgressStore.getState().refreshAnalytics(),
    ]);
  },

  setSelectedMonthKey: (selectedMonthKey) => {
    set({ selectedMonthKey });
    void get().refreshConsistencyModule(false);
  },

  setSelectedDateKey: (selectedDateKey) => {
    set({ selectedDateKey });
    void get().refreshConsistencyModule(false);
  },

  markAllNotificationsRead: async () => {
    const updated = get().notifications.map((n) => ({ ...n, read: true }));
    await consistencyRepository.saveNotifications(resolveEffectiveStudentUserId(), updated);
    set({ notifications: updated });
  },

  clearAllNotifications: async () => {
    await consistencyRepository.saveNotifications(resolveEffectiveStudentUserId(), []);
    set({ notifications: [] });
  },

  resetConsistencyForTests: async () => {
    const today = formatLocalDateKey(new Date());
    await goalRepository.replaceAllGoals(resolveEffectiveStudentUserId(), []);
    await missionRepository.clearMissions(resolveEffectiveStudentUserId());
    await consistencyRepository.resetAll(resolveEffectiveStudentUserId());
    set({
      status: 'idle',
      referenceDateKey: today,
      selectedMonthKey: today.slice(0, 7),
      selectedDateKey: today,
      goals: [],
      evaluatedGoals: [],
      recommendations: [],
      dailyMissions: [],
      weeklyMissions: [],
      allMissions: [],
      preferences: null,
      comebackState: null,
      streakSummary: null,
      calendarDays: [],
      calendarMonthQualifyingDays: 0,
      calendarMonthEligibleDays: 0,
      calendarMonthConsistencyPct: null,
      selectedDateSlices: [],
      selectedDateMissions: [],
      notifications: [],
    });
  },
}));
