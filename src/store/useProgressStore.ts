import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { computeProgressAnalyticsSnapshot } from '@/services/analytics/analyticsEngine';
import {
  addDaysToDateKey,
  formatLocalDateKey,
  getMonthBounds,
} from '@/services/analytics/dateRangeUtils';
import {
  buildTwelveMonthActivitySummary,
  filterSlicesForDateRange,
  type TwelveMonthActivitySummary,
} from '@/services/analytics/studyTimeAggregator';
import { computeSubjectAnalytics } from '@/services/analytics/subjectAnalytics';
import {
  consistencyRepository,
  focusSessionRepository,
  goalRepository,
  onboardingRepository,
  studyActivityRecordsStore,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import { recordBelongsToLocalUser } from '@/services/student/localUserOwnership';
import { buildMergedNormalizedStudySlices } from '@/services/studyTracking/studyGoalEngine';
import type {
  AnalyticsPeriodPreset,
  AnalyticsReportTab,
  ComebackModeState,
  ConsistencyPreferences,
  GoalRecord,
  ProgressAnalyticsSnapshot,
  RecordedStudySession,
  StudentOnboardingProfile,
  StudyActivityRecord,
  SubjectAnalyticsItem,
  SubjectAnalyticsSortKey,
  SubjectCategoryKey,
  SubjectRecord,
  TimetableSessionBlock,
  TopicRecord,
} from '@/types/domain';

interface ProgressStoreState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  activeTab: AnalyticsReportTab;
  periodPreset: AnalyticsPeriodPreset;
  customStartDate: string;
  customEndDate: string;
  referenceDateKey: string;
  reportDateKey: string;
  reportWeekDateKey: string;
  reportMonthKey: string;
  subjectSortBy: SubjectAnalyticsSortKey;
  subjectSearchQuery: string;
  subjectCategoryFilter: SubjectCategoryKey | 'all';
  selectedSubjectIdFilter: string | 'all';
  rawSessions: RecordedStudySession[];
  rawActivityRecords: StudyActivityRecord[];
  rawMasterBlocks: TimetableSessionBlock[];
  rawSubjects: SubjectRecord[];
  rawTopics: TopicRecord[];
  rawProfile: StudentOnboardingProfile | null;
  rawConsistencyPreferences: ConsistencyPreferences | null;
  rawComebackState: ComebackModeState | null;
  rawGoals: GoalRecord[];
  snapshot: ProgressAnalyticsSnapshot | null;
  twelveMonthSummary: TwelveMonthActivitySummary | null;
  thisMonthSubjectAnalytics: SubjectAnalyticsItem[];

  loadProgressAnalytics: (referenceDateKey?: string) => Promise<void>;
  refreshAnalytics: () => Promise<void>;
  setActiveTab: (tab: AnalyticsReportTab) => void;
  setPeriodPreset: (preset: AnalyticsPeriodPreset) => void;
  setCustomDateRange: (startDate: string, endDate: string) => void;
  setReportDateKey: (dateKey: string) => void;
  setReportWeekDateKey: (dateKey: string) => void;
  setReportMonthKey: (monthKey: string) => void;
  setSubjectSortBy: (sortBy: SubjectAnalyticsSortKey) => void;
  setSubjectSearchQuery: (query: string) => void;
  setSubjectCategoryFilter: (category: SubjectCategoryKey | 'all') => void;
  setSelectedSubjectIdFilter: (subjectId: string | 'all') => void;
}

function buildSnapshotFromState(
  state: Pick<
    ProgressStoreState,
    | 'periodPreset'
    | 'customStartDate'
    | 'customEndDate'
    | 'referenceDateKey'
    | 'reportDateKey'
    | 'reportWeekDateKey'
    | 'reportMonthKey'
    | 'rawSessions'
    | 'rawActivityRecords'
    | 'rawMasterBlocks'
    | 'rawSubjects'
    | 'rawTopics'
    | 'rawProfile'
    | 'rawConsistencyPreferences'
    | 'rawComebackState'
    | 'rawGoals'
  >,
): ProgressAnalyticsSnapshot {
  return computeProgressAnalyticsSnapshot({
    preset: state.periodPreset,
    customStartDate: state.customStartDate,
    customEndDate: state.customEndDate,
    referenceDateKey: state.referenceDateKey,
    reportDateKey: state.reportDateKey,
    reportWeekDateKey: state.reportWeekDateKey,
    reportMonthKey: state.reportMonthKey,
    sessions: state.rawSessions,
    activityRecords: state.rawActivityRecords,
    masterBlocks: state.rawMasterBlocks,
    subjects: state.rawSubjects,
    topics: state.rawTopics,
    profile: state.rawProfile,
    consistencyPreferences: state.rawConsistencyPreferences,
    comebackState: state.rawComebackState,
    goals: state.rawGoals,
  });
}

const initialTodayKey = formatLocalDateKey(new Date());
const initialSevenDaysAgoKey = addDaysToDateKey(initialTodayKey, -6);

export const useProgressStore = create<ProgressStoreState>((set, get) => ({
  status: 'idle',
  activeTab: 'overview',
  periodPreset: 'last_7_days',
  customStartDate: initialSevenDaysAgoKey,
  customEndDate: initialTodayKey,
  referenceDateKey: initialTodayKey,
  reportDateKey: initialTodayKey,
  reportWeekDateKey: initialTodayKey,
  reportMonthKey: initialTodayKey.slice(0, 7),
  subjectSortBy: 'study_time',
  subjectSearchQuery: '',
  subjectCategoryFilter: 'all',
  selectedSubjectIdFilter: 'all',
  rawSessions: [],
  rawActivityRecords: [],
  rawMasterBlocks: [],
  rawSubjects: [],
  rawTopics: [],
  rawProfile: null,
  rawConsistencyPreferences: null,
  rawComebackState: null,
  rawGoals: [],
  snapshot: null,
  twelveMonthSummary: null,
  thisMonthSubjectAnalytics: [],

  loadProgressAnalytics: async (referenceDateKey) => {
    const refKey = referenceDateKey || formatLocalDateKey(new Date());
    set({ status: 'loading' });
    try {
      const [
        sessions,
        masterBlocks,
        subjectsWithMetrics,
        completedProfile,
        draft,
        consistencyPreferences,
        comebackState,
        goals,
      ] = await Promise.all([
        focusSessionRepository.getRecordedSessions(),
        timetableRepository.getMasterBlocks(),
        subjectRepository.getSubjectsWithMetrics(DEMO_USER_ID),
        onboardingRepository.getProfile(DEMO_USER_ID),
        onboardingRepository.getDraft(DEMO_USER_ID),
        consistencyRepository.getPreferences(DEMO_USER_ID),
        consistencyRepository.getComebackState(DEMO_USER_ID),
        goalRepository.getGoals(DEMO_USER_ID),
      ]);

      const activityRecords = (studyActivityRecordsStore.read() ?? []).filter(
        (rec) => recordBelongsToLocalUser(rec.userId, DEMO_USER_ID),
      );
      const subjects = subjectsWithMetrics.map((m) => m.subject);
      const topics = subjectsWithMetrics.flatMap((m) => m.topics);
      const profile = completedProfile ?? draft?.profile ?? null;
      const current = get();
      const nextState = {
        ...current,
        referenceDateKey: refKey,
        reportDateKey:
          current.status === 'idle' ? refKey : current.reportDateKey,
        reportWeekDateKey:
          current.status === 'idle' ? refKey : current.reportWeekDateKey,
        reportMonthKey:
          current.status === 'idle'
            ? refKey.slice(0, 7)
            : current.reportMonthKey,
        rawSessions: sessions,
        rawActivityRecords: activityRecords,
        rawMasterBlocks: masterBlocks,
        rawSubjects: subjects,
        rawTopics: topics,
        rawProfile: profile,
        rawConsistencyPreferences: consistencyPreferences,
        rawComebackState: comebackState,
        rawGoals: goals,
      };

      const snapshot = buildSnapshotFromState(nextState);
      const allValidSlices = buildMergedNormalizedStudySlices({
        recordedSessions: sessions,
        activityRecords,
        subjects,
        profile,
        referenceDateKey: refKey,
        userId: DEMO_USER_ID,
      }).combinedSlices;

      const twelveMonthSummary = buildTwelveMonthActivitySummary({
        allValidSlices,
        referenceDateKey: refKey,
        dailyTargetMinutes: profile?.goals?.dailyStudyMinutes ?? 120,
        preferences: consistencyPreferences,
        comebackState,
        goals,
        profile,
      });

      const currentMonthKey = refKey.slice(0, 7);
      const monthBounds = getMonthBounds(currentMonthKey);
      const effectiveMonthEnd =
        monthBounds.endDate > refKey ? refKey : monthBounds.endDate;
      const thisMonthSlices = filterSlicesForDateRange(
        allValidSlices,
        monthBounds.startDate,
        effectiveMonthEnd,
      );
      const prevMonthSlices = filterSlicesForDateRange(
        allValidSlices,
        monthBounds.previousStartDate,
        monthBounds.previousEndDate,
      );

      const thisMonthSubjectAnalytics = computeSubjectAnalytics({
        subjects,
        onboardingSubjects: profile?.subjects ?? [],
        topics,
        periodSlices: thisMonthSlices,
        previousPeriodSlices: prevMonthSlices,
        allHistoricalSlices: allValidSlices,
        occurrenceEvaluations: [],
        elapsedCalendarDays: Math.max(1, Number(refKey.slice(8, 10)) || 1),
      });

      set({
        status: 'ready',
        referenceDateKey: nextState.referenceDateKey,
        reportDateKey: nextState.reportDateKey,
        reportWeekDateKey: nextState.reportWeekDateKey,
        reportMonthKey: nextState.reportMonthKey,
        rawSessions: sessions,
        rawActivityRecords: activityRecords,
        rawMasterBlocks: masterBlocks,
        rawSubjects: subjects,
        rawTopics: topics,
        rawProfile: profile,
        rawConsistencyPreferences: consistencyPreferences,
        rawComebackState: comebackState,
        rawGoals: goals,
        snapshot,
        twelveMonthSummary,
        thisMonthSubjectAnalytics,
      });
    } catch {
      set({ status: 'error' });
    }
  },


  refreshAnalytics: async () => {
    await get().loadProgressAnalytics(get().referenceDateKey);
  },

  setActiveTab: (activeTab) => set({ activeTab }),

  setPeriodPreset: (periodPreset) => {
    const current = get();
    const nextState = { ...current, periodPreset };
    const snapshot = buildSnapshotFromState(nextState);
    set({ periodPreset, snapshot });
  },

  setCustomDateRange: (customStartDate, customEndDate) => {
    const current = get();
    const nextState = {
      ...current,
      periodPreset: 'custom' as const,
      customStartDate,
      customEndDate,
    };
    const snapshot = buildSnapshotFromState(nextState);
    set({
      periodPreset: 'custom',
      customStartDate,
      customEndDate,
      snapshot,
    });
  },

  setReportDateKey: (reportDateKey) => {
    const current = get();
    const nextState = { ...current, reportDateKey };
    const snapshot = buildSnapshotFromState(nextState);
    set({ reportDateKey, snapshot });
  },

  setReportWeekDateKey: (reportWeekDateKey) => {
    const current = get();
    const nextState = { ...current, reportWeekDateKey };
    const snapshot = buildSnapshotFromState(nextState);
    set({ reportWeekDateKey, snapshot });
  },

  setReportMonthKey: (reportMonthKey) => {
    const current = get();
    const nextState = { ...current, reportMonthKey };
    const snapshot = buildSnapshotFromState(nextState);
    set({ reportMonthKey, snapshot });
  },

  setSubjectSortBy: (subjectSortBy) => set({ subjectSortBy }),
  setSubjectSearchQuery: (subjectSearchQuery) => set({ subjectSearchQuery }),
  setSubjectCategoryFilter: (subjectCategoryFilter) =>
    set({ subjectCategoryFilter }),
  setSelectedSubjectIdFilter: (selectedSubjectIdFilter) =>
    set({ selectedSubjectIdFilter }),
}));
