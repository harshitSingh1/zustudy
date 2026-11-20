import { createVersionedStore, type VersionedStore } from '@/services/storage/versionedStore';
import { createLocalPreferenceRepository } from '@/services/repositories/local/localPreferenceRepository';
import { createLocalOnboardingRepository } from '@/services/repositories/local/localOnboardingRepository';
import { createLocalDashboardRepository } from '@/services/repositories/local/localDashboardRepository';
import { createLocalSubjectRepository } from '@/services/repositories/local/localSubjectRepository';
import { createLocalTimetableRepository } from '@/services/repositories/local/localTimetableRepository';
import { createLocalPlannerRepository } from '@/services/repositories/local/localPlannerRepository';
import { createLocalFocusSessionRepository } from '@/services/repositories/local/localFocusSessionRepository';
import { createLocalGoalRepository } from '@/services/repositories/local/localGoalRepository';
import { createLocalMissionRepository } from '@/services/repositories/local/localMissionRepository';
import { createLocalConsistencyRepository } from '@/services/repositories/local/localConsistencyRepository';
import { createLocalQuestionTaxonomyRepository } from '@/services/repositories/local/localQuestionTaxonomyRepository';
import { createLocalQuestionRepository } from '@/services/repositories/local/localQuestionRepository';
import { withTopicBank } from '@/services/repositories/topicBankQuestionRepository';
import { createSupabaseHybridQuestionRepository } from '@/services/repositories/supabase/supabaseQuestionRepository';
import { createLocalQuestionImportRepository } from '@/services/repositories/local/localQuestionImportRepository';
import { createLocalQuizAttemptRepository } from '@/services/repositories/local/localQuizAttemptRepository';
import { createLocalRevisionRepository } from '@/services/repositories/local/localRevisionRepository';
import { createLocalGamificationRepository } from '@/services/repositories/local/localGamificationRepository';
import type { PreferenceRepository } from '@/services/repositories/interfaces/PreferenceRepository';
import type { OnboardingRepository } from '@/services/repositories/interfaces/OnboardingRepository';
import type { DashboardRepository } from '@/services/repositories/interfaces/DashboardRepository';
import type { SubjectRepository } from '@/services/repositories/interfaces/SubjectRepository';
import type { TimetableRepository } from '@/services/repositories/interfaces/TimetableRepository';
import type { PlannerRepository } from '@/services/repositories/interfaces/PlannerRepository';
import type { FocusSessionRepository } from '@/services/repositories/interfaces/FocusSessionRepository';
import type { GoalRepository } from '@/services/repositories/interfaces/GoalRepository';
import type { MissionRepository } from '@/services/repositories/interfaces/MissionRepository';
import type { ConsistencyRepository } from '@/services/repositories/interfaces/ConsistencyRepository';
import type { QuestionTaxonomyRepository } from '@/services/repositories/interfaces/QuestionTaxonomyRepository';
import type { QuestionRepository } from '@/services/repositories/interfaces/QuestionRepository';
import type { QuestionImportRepository } from '@/services/repositories/interfaces/QuestionImportRepository';
import type { QuizAttemptRepository } from '@/services/repositories/interfaces/QuizAttemptRepository';
import type { RevisionRepository } from '@/services/repositories/interfaces/RevisionRepository';
import type { GamificationRepository } from '@/services/repositories/interfaces/GamificationRepository';
import { userPreferenceSchema } from '@/lib/validation/preferences';
import {
  onboardingDraftRecordSchema,
  studentOnboardingProfileSchema,
} from '@/lib/validation/onboarding';
import {
  recordedStudySessionListSchema,
  timetableSessionBlockListSchema,
} from '@/lib/validation/dashboard';
import {
  subjectRecordListSchema,
  topicRecordListSchema,
} from '@/lib/validation/subjects';
import { plannerPreferencesSchema } from '@/lib/validation/planner';
import {
  focusTimerPreferencesSchema,
  nullableActiveFocusTimerRecordSchema,
} from '@/lib/validation/focus';
import {
  comebackModeStateSchema,
  consistencyPreferencesSchema,
  goalRecordListSchema,
  missionInstanceListSchema,
  motivationalNotificationListSchema,
} from '@/lib/validation/consistency';
import {
  questionRecordListSchema,
  taxonomyExamListSchema,
  taxonomySubjectListSchema,
  taxonomyTopicListSchema,
} from '@/lib/validation/question';
import { questionImportBatchListSchema } from '@/lib/validation/questionImport';
import { quizAttemptRecordListSchema } from '@/lib/validation/practice';
import {
  mistakeNotebookEntryListSchema,
  revisionPreferencesSchema,
  revisionScheduleEntryListSchema,
  savedQuestionEntryListSchema,
} from '@/lib/validation/revision';
import {
  studentPersonalizationProfileSchema,
  unlockedAchievementRecordListSchema,
  unlockedRewardRecordListSchema,
  xpTransactionRecordListSchema,
} from '@/lib/validation/gamification';
import { dailySubjectStoryRecordListSchema } from '@/lib/validation/dailyStory';
import {
  dailySubjectTargetListSchema,
  studyActivityRecordListSchema,
} from '@/lib/validation/studyTracking';
import type {
  ActiveFocusTimerRecord,
  ComebackModeState,
  ConsistencyPreferences,
  FocusTimerPreferences,
  GoalRecord,
  MissionInstance,
  MistakeNotebookEntry,
  MotivationalNotificationItem,
  OnboardingDraftRecord,
  PlannerPreferences,
  QuestionImportBatchRecord,
  QuestionRecord,
  QuizAttemptRecord,
  RecordedStudySession,
  RevisionPreferences,
  RevisionScheduleEntry,
  SavedQuestionEntry,
  StudentOnboardingProfile,
  StudentPersonalizationProfile,
  SubjectRecord,
  TaxonomyExamRecord,
  TaxonomySubjectRecord,
  TaxonomyTopicRecord,
  TimetableSessionBlock,
  TopicRecord,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  UserPreference,
  XpTransactionRecord,
  DailySubjectStoryRecord,
  DailySubjectTarget,
  StudyActivityRecord,
} from '@/types/domain';

const preferenceStore: VersionedStore<UserPreference> = createVersionedStore(
  'preferences',
  1,
  userPreferenceSchema,
);

const onboardingProfileStore: VersionedStore<StudentOnboardingProfile> = createVersionedStore(
  'onboarding.profile',
  1,
  studentOnboardingProfileSchema,
  { scope: 'user' },
);

const onboardingDraftStore: VersionedStore<OnboardingDraftRecord> = createVersionedStore(
  'onboarding.draft',
  1,
  onboardingDraftRecordSchema,
  { scope: 'user' },
);

const timetableBlocksStore: VersionedStore<TimetableSessionBlock[]> = createVersionedStore(
  'timetable.blocks',
  1,
  timetableSessionBlockListSchema,
  { scope: 'user' },
);

const recordedSessionsStore: VersionedStore<RecordedStudySession[]> = createVersionedStore(
  'study.sessions',
  1,
  recordedStudySessionListSchema,
  { scope: 'user' },
);

const subjectsStore: VersionedStore<SubjectRecord[]> = createVersionedStore(
  'subjects.collection',
  1,
  subjectRecordListSchema,
  { scope: 'user' },
);

const topicsStore: VersionedStore<TopicRecord[]> = createVersionedStore(
  'topics.collection',
  1,
  topicRecordListSchema,
  { scope: 'user' },
);

const plannerPreferencesStore: VersionedStore<PlannerPreferences> = createVersionedStore(
  'planner.preferences',
  1,
  plannerPreferencesSchema,
  { scope: 'user' },
);

const focusActiveTimerStore: VersionedStore<ActiveFocusTimerRecord | null> =
  createVersionedStore(
    'focus.active',
    1,
    nullableActiveFocusTimerRecordSchema,
    { scope: 'user' },
  );

const focusPreferencesStore: VersionedStore<FocusTimerPreferences> =
  createVersionedStore(
    'focus.preferences',
    1,
    focusTimerPreferencesSchema,
    { scope: 'user' },
  );

const goalsStore: VersionedStore<GoalRecord[]> = createVersionedStore(
  'goals.collection',
  1,
  goalRecordListSchema,
  { scope: 'user' },
);

const missionsStore: VersionedStore<MissionInstance[]> = createVersionedStore(
  'missions.collection',
  1,
  missionInstanceListSchema,
  { scope: 'user' },
);

const consistencyPreferencesStore: VersionedStore<ConsistencyPreferences> =
  createVersionedStore(
    'consistency.preferences',
    1,
    consistencyPreferencesSchema,
    { scope: 'user' },
  );

const comebackStateStore: VersionedStore<ComebackModeState> =
  createVersionedStore(
    'consistency.comeback',
    1,
    comebackModeStateSchema,
    { scope: 'user' },
  );

const motivationalNotificationsStore: VersionedStore<
  MotivationalNotificationItem[]
> = createVersionedStore(
  'consistency.notifications',
  1,
  motivationalNotificationListSchema,
  { scope: 'user' },
);

const taxonomySubjectsStore: VersionedStore<TaxonomySubjectRecord[]> =
  createVersionedStore(
    'questionBank.taxonomy.subjects',
    1,
    taxonomySubjectListSchema,
  );

const taxonomyTopicsStore: VersionedStore<TaxonomyTopicRecord[]> =
  createVersionedStore(
    'questionBank.taxonomy.topics',
    1,
    taxonomyTopicListSchema,
  );

const taxonomyExamsStore: VersionedStore<TaxonomyExamRecord[]> =
  createVersionedStore(
    'questionBank.taxonomy.exams',
    1,
    taxonomyExamListSchema,
  );

const questionBankStore: VersionedStore<QuestionRecord[]> =
  createVersionedStore(
    'questionBank.questions',
    1,
    questionRecordListSchema,
  );

const questionImportBatchesStore: VersionedStore<QuestionImportBatchRecord[]> =
  createVersionedStore(
    'questionBank.importBatches',
    1,
    questionImportBatchListSchema,
  );

const quizAttemptsStore: VersionedStore<QuizAttemptRecord[]> =
  createVersionedStore(
    'practice.attempts',
    1,
    quizAttemptRecordListSchema,
    { scope: 'user' },
  );

const revisionNotebookStore: VersionedStore<MistakeNotebookEntry[]> =
  createVersionedStore(
    'revision.notebook',
    1,
    mistakeNotebookEntryListSchema,
    { scope: 'user' },
  );

const revisionSavedStore: VersionedStore<SavedQuestionEntry[]> =
  createVersionedStore(
    'revision.saved',
    1,
    savedQuestionEntryListSchema,
    { scope: 'user' },
  );

const revisionSchedulesStore: VersionedStore<RevisionScheduleEntry[]> =
  createVersionedStore(
    'revision.schedules',
    1,
    revisionScheduleEntryListSchema,
    { scope: 'user' },
  );

const revisionPreferencesStore: VersionedStore<RevisionPreferences> =
  createVersionedStore(
    'revision.preferences',
    1,
    revisionPreferencesSchema,
    { scope: 'user' },
  );

const gamificationLedgerStore: VersionedStore<XpTransactionRecord[]> =
  createVersionedStore(
    'gamification.ledger',
    1,
    xpTransactionRecordListSchema,
    { scope: 'user' },
  );

const gamificationAchievementsStore: VersionedStore<
  UnlockedAchievementRecord[]
> = createVersionedStore(
  'gamification.achievements',
  1,
  unlockedAchievementRecordListSchema,
  { scope: 'user' },
);

const gamificationRewardsStore: VersionedStore<UnlockedRewardRecord[]> =
  createVersionedStore(
    'gamification.rewards',
    1,
    unlockedRewardRecordListSchema,
    { scope: 'user' },
  );

const gamificationProfileStore: VersionedStore<StudentPersonalizationProfile> =
  createVersionedStore(
    'gamification.profile',
    1,
    studentPersonalizationProfileSchema,
    { scope: 'user' },
  );

const dailySubjectStoriesStore: VersionedStore<DailySubjectStoryRecord[]> =
  createVersionedStore(
    'subjects.dailyStories',
    1,
    dailySubjectStoryRecordListSchema,
    { scope: 'user' },
  );

const dailySubjectTargetsStore: VersionedStore<DailySubjectTarget[]> =
  createVersionedStore(
    'study.dailySubjectTargets',
    1,
    dailySubjectTargetListSchema,
    { scope: 'user' },
  );

const studyActivityRecordsStore: VersionedStore<StudyActivityRecord[]> =
  createVersionedStore(
    'study.activityRecords',
    1,
    studyActivityRecordListSchema,
    { scope: 'user' },
  );

export {
  preferenceStore,
  onboardingProfileStore,
  recordedSessionsStore,
  goalsStore,
  plannerPreferencesStore,
  quizAttemptsStore,
  questionBankStore,
  subjectsStore,
  topicsStore,
  timetableBlocksStore,
  consistencyPreferencesStore,
  comebackStateStore,
  missionsStore as missionInstancesStore,
  revisionNotebookStore as mistakeNotebookStore,
  revisionSavedStore as savedQuestionsStore,
  revisionSchedulesStore,
  gamificationLedgerStore,
  gamificationAchievementsStore,
  gamificationRewardsStore,
  gamificationProfileStore,
  dailySubjectStoriesStore,
  dailySubjectTargetsStore,
  studyActivityRecordsStore,
};

export const preferenceRepository: PreferenceRepository =
  createLocalPreferenceRepository(preferenceStore);

export const onboardingRepository: OnboardingRepository = createLocalOnboardingRepository(
  onboardingProfileStore,
  onboardingDraftStore,
);

export const dashboardRepository: DashboardRepository = createLocalDashboardRepository(
  timetableBlocksStore,
  recordedSessionsStore,
  consistencyPreferencesStore,
  comebackStateStore,
  goalsStore,
  {
    subjectsStore,
    activityRecordsStore: studyActivityRecordsStore,
    dailySubjectTargetsStore,
    plannerPreferencesStore,
  },
);


export const subjectRepository: SubjectRepository = createLocalSubjectRepository(
  subjectsStore,
  topicsStore,
  onboardingProfileStore,
  timetableBlocksStore,
  recordedSessionsStore,
  {
    goalsStore,
    quizAttemptsStore,
    revisionNotebookStore,
    revisionSavedStore,
    focusActiveTimerStore,
    gamificationProfileStore,
    activityRecordsStore: studyActivityRecordsStore,
    dailySubjectTargetsStore,
    plannerPreferencesStore,
  },
);

export const timetableRepository: TimetableRepository = createLocalTimetableRepository(
  timetableBlocksStore,
  subjectsStore,
  topicsStore,
  {
    onboardingProfileStore,
    recordedSessionsStore,
    activityRecordsStore: studyActivityRecordsStore,
    dailySubjectTargetsStore,
  },
);

export const plannerRepository: PlannerRepository = createLocalPlannerRepository(
  plannerPreferencesStore,
  timetableBlocksStore,
  onboardingProfileStore,
);

export const focusSessionRepository: FocusSessionRepository =
  createLocalFocusSessionRepository({
    activeTimerStore: focusActiveTimerStore,
    preferencesStore: focusPreferencesStore,
    recordedSessionsStore,
    timetableBlocksStore,
    subjectsStore,
    topicsStore,
    onboardingProfileStore,
  });

export const goalRepository: GoalRepository =
  createLocalGoalRepository(goalsStore);

export const missionRepository: MissionRepository =
  createLocalMissionRepository(missionsStore);

export const consistencyRepository: ConsistencyRepository =
  createLocalConsistencyRepository({
    preferencesStore: consistencyPreferencesStore,
    comebackStore: comebackStateStore,
    notificationsStore: motivationalNotificationsStore,
    onboardingProfileStore,
  });

export const questionTaxonomyRepository: QuestionTaxonomyRepository =
  createLocalQuestionTaxonomyRepository({
    subjectsStore: taxonomySubjectsStore,
    topicsStore: taxonomyTopicsStore,
    examsStore: taxonomyExamsStore,
  });

export const questionRepository: QuestionRepository =
  withTopicBank(createSupabaseHybridQuestionRepository(createLocalQuestionRepository(questionBankStore)));

export const questionImportRepository: QuestionImportRepository =
  createLocalQuestionImportRepository(questionImportBatchesStore);

export const quizAttemptRepository: QuizAttemptRepository =
  createLocalQuizAttemptRepository(quizAttemptsStore);

export const revisionRepository: RevisionRepository =
  createLocalRevisionRepository({
    notebookStore: revisionNotebookStore,
    savedStore: revisionSavedStore,
    schedulesStore: revisionSchedulesStore,
    preferencesStore: revisionPreferencesStore,
  });

export const gamificationRepository: GamificationRepository =
  createLocalGamificationRepository({
    ledgerStore: gamificationLedgerStore,
    achievementsStore: gamificationAchievementsStore,
    rewardsStore: gamificationRewardsStore,
    profileStore: gamificationProfileStore,
    onboardingProfileStore,
  });

import {
  dailyStudyDigestRecordListSchema,
  notificationItemListSchema,
  notificationPreferencesSchema,
  studyReminderItemListSchema,
  weeklyStudyDigestRecordListSchema,
} from '@/lib/validation/notification';
import {
  createDefaultNotificationPreferences,
  createLocalNotificationRepository,
} from '@/services/repositories/local/localNotificationRepository';
export { createDefaultNotificationPreferences };
import type { NotificationRepository } from '@/services/repositories/interfaces/NotificationRepository';
import type {
  DailyStudyDigestRecord,
  NotificationItem,
  NotificationPreferences,
  StudyReminderItem,
  WeeklyStudyDigestRecord,
} from '@/types/notification';

const notificationsStore: VersionedStore<NotificationItem[]> = createVersionedStore(
  'notifications.items',
  1,
  notificationItemListSchema,
  { scope: 'user' },
);

const remindersStore: VersionedStore<StudyReminderItem[]> = createVersionedStore(
  'notifications.reminders',
  1,
  studyReminderItemListSchema,
  { scope: 'user' },
);

const dailyDigestsStore: VersionedStore<DailyStudyDigestRecord[]> = createVersionedStore(
  'notifications.dailyDigests',
  1,
  dailyStudyDigestRecordListSchema,
  { scope: 'user' },
);

const weeklyDigestsStore: VersionedStore<WeeklyStudyDigestRecord[]> = createVersionedStore(
  'notifications.weeklyDigests',
  1,
  weeklyStudyDigestRecordListSchema,
  { scope: 'user' },
);

const notificationPreferencesStore: VersionedStore<NotificationPreferences> =
  createVersionedStore(
    'notifications.preferences',
    1,
    notificationPreferencesSchema,
    { scope: 'user' },
  );

export const notificationRepository: NotificationRepository =
  createLocalNotificationRepository({
    notificationsStore,
    remindersStore,
    dailyDigestsStore,
    weeklyDigestsStore,
    preferencesStore: notificationPreferencesStore,
  });

import {
  conflictRecordListSchema,
  syncCheckpointSchema,
  syncOperationListSchema,
} from '@/lib/validation/sync';
import type { SyncRepository } from '@/services/repositories/interfaces/SyncRepository';
import {
  createDefaultSyncCheckpoint,
  createLocalSyncRepository,
} from '@/services/repositories/local/localSyncRepository';
import type { ConflictRecord, SyncCheckpoint, SyncOperation } from '@/types/sync';
export { createDefaultSyncCheckpoint };

export const syncOutboxStore: VersionedStore<SyncOperation[]> = createVersionedStore(
  'sync.outbox',
  1,
  syncOperationListSchema,
  { scope: 'user' },
);

const syncCheckpointStore: VersionedStore<SyncCheckpoint> = createVersionedStore(
  'sync.checkpoint',
  1,
  syncCheckpointSchema,
  { scope: 'user' },
);

const syncConflictsStore: VersionedStore<ConflictRecord[]> = createVersionedStore(
  'sync.conflicts',
  1,
  conflictRecordListSchema,
  { scope: 'user' },
);

export const syncRepository: SyncRepository = createLocalSyncRepository({
  outboxStore: syncOutboxStore,
  checkpointStore: syncCheckpointStore,
  conflictsStore: syncConflictsStore,
});

import { iqArenaPersonalBestRecordListSchema } from '@/lib/validation/iqArena';
import type { IqArenaRepository } from '@/services/repositories/interfaces/IqArenaRepository';
import { createLocalIqArenaRepository } from '@/services/repositories/local/localIqArenaRepository';
import type { IqArenaPersonalBestRecord } from '@/types/iqArena';

export const iqArenaPersonalBestsStore: VersionedStore<
  IqArenaPersonalBestRecord[]
> = createVersionedStore(
  'iqArena.personalBests',
  1,
  iqArenaPersonalBestRecordListSchema,
  { scope: 'user' },
);

export const iqArenaRepository: IqArenaRepository =
  createLocalIqArenaRepository(iqArenaPersonalBestsStore);

import {
  tourAnalyticsEventRecordListSchema,
  tourProgressRecordListSchema,
} from '@/lib/validation/tour';
import type { TourRepository } from '@/services/repositories/interfaces/TourRepository';
import { createLocalTourRepository } from '@/services/repositories/local/localTourRepository';
import type {
  TourAnalyticsEventRecord,
  TourProgressRecord,
} from '@/types/tour';

export const tourProgressStore: VersionedStore<TourProgressRecord[]> =
  createVersionedStore('tour.progressRecords', 1, tourProgressRecordListSchema, {
    scope: 'user',
  });

export const tourEventsStore: VersionedStore<TourAnalyticsEventRecord[]> =
  createVersionedStore(
    'tour.analyticsEvents',
    1,
    tourAnalyticsEventRecordListSchema,
    { scope: 'user' },
  );

export const tourRepository: TourRepository = createLocalTourRepository({
  progressStore: tourProgressStore,
  eventsStore: tourEventsStore,
});


