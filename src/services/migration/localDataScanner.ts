import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  dashboardRepository,
  gamificationProfileStore,
  gamificationRepository,
  goalRepository,
  missionRepository,
  notificationRepository,
  onboardingRepository,
  preferenceRepository,
  quizAttemptRepository,
  revisionRepository,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import type {
  GoalRecord,
  MissionInstance,
  MistakeNotebookEntry,
  QuizAttemptRecord,
  RecordedStudySession,
  RevisionScheduleEntry,
  SavedQuestionEntry,
  StudentOnboardingProfile,
  StudentPersonalizationProfile,
  SubjectRecord,
  TimetableSessionBlock,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  UserPreference,
  XpTransactionRecord,
} from '@/types/domain';

export interface LocalEntityInventory<T> {
  entityName: string;
  totalCount: number;
  validRecords: T[];
  duplicateIds: string[];
  invalidCount: number;
}

export interface LocalDataScanReport {
  scannedAt: string;
  schemaVersion: number;
  totalRecordsCount: number;
  readyToMigrateCount: number;
  duplicateCount: number;
  invalidCount: number;
  estimatedBytes: number;
  hasProfile: boolean;
  hasPreferences: boolean;
  profile: StudentOnboardingProfile | null;
  preferences: UserPreference | null;
  subjects: LocalEntityInventory<SubjectRecord>;
  timetableBlocks: LocalEntityInventory<TimetableSessionBlock>;
  studySessions: LocalEntityInventory<RecordedStudySession>;
  goals: LocalEntityInventory<GoalRecord>;
  missions: LocalEntityInventory<MissionInstance>;
  quizAttempts: LocalEntityInventory<QuizAttemptRecord>;
  mistakes: LocalEntityInventory<MistakeNotebookEntry>;
  savedQuestions: LocalEntityInventory<SavedQuestionEntry>;
  revisionSchedules: LocalEntityInventory<RevisionScheduleEntry>;
  xpTransactions: LocalEntityInventory<XpTransactionRecord>;
  gamificationBundle?: {
    personalization: StudentPersonalizationProfile;
    unlockedAchievements: UnlockedAchievementRecord[];
    unlockedRewards: UnlockedRewardRecord[];
  } | null;
  notificationsCount: number;
}

function deduplicateAndValidate<T>(
  entityName: string,
  items: T[],
  getId: (item: T) => string | undefined,
  isValid: (item: T) => boolean = () => true,
): LocalEntityInventory<T> {
  const seen = new Set<string>();
  const validRecords: T[] = [];
  const duplicateIds: string[] = [];
  let invalidCount = 0;

  for (const item of items) {
    if (!item || typeof item !== 'object') {
      invalidCount += 1;
      continue;
    }
    const id = getId(item);
    if (!id || typeof id !== 'string' || !isValid(item)) {
      invalidCount += 1;
      continue;
    }
    if (seen.has(id)) {
      duplicateIds.push(id);
      continue;
    }
    seen.add(id);
    validRecords.push(item);
  }

  return {
    entityName,
    totalCount: items.length,
    validRecords,
    duplicateIds,
    invalidCount,
  };
}

/**
 * Read-only scanner that inspects all local ZUSTUDY repositories and produces
 * a validated inventory without modifying or exposing sensitive student content.
 */
export async function scanLocalStudentData(
  userId = DEMO_USER_ID,
): Promise<LocalDataScanReport> {
  const [
    profile,
    preferences,
    rawSubjects,
    rawTimetable,
    rawSessions,
    rawGoals,
    rawMissions,
    rawAttempts,
    rawMistakes,
    rawSaved,
    rawSchedules,
    rawLedger,
    rawNotifications,
    rawGamProfile,
    rawUnlockedAchievements,
    rawUnlockedRewards,
  ] = await Promise.all([
    onboardingRepository.getProfile(userId),
    preferenceRepository.get(userId),
    subjectRepository.getSubjects(userId),
    timetableRepository.getMasterBlocks(userId),
    dashboardRepository.getRecordedSessions(userId),
    goalRepository.getGoals(userId),
    missionRepository.getAllMissions(userId),
    quizAttemptRepository.getAll(),
    revisionRepository.getNotebookEntries(),
    revisionRepository.getSavedQuestions(),
    revisionRepository.getSchedules(),
    gamificationRepository.getLedger(userId),
    notificationRepository.getNotifications(userId),
    Promise.resolve(gamificationProfileStore?.read?.() ?? null).then((prof) => {
      if (!prof) return null;
      if (
        userId &&
        prof.userId &&
        prof.userId !== userId &&
        userId !== DEMO_USER_ID
      ) {
        return null;
      }
      return prof;
    }),
    gamificationRepository.getUnlockedAchievements(userId),
    gamificationRepository.getUnlockedRewards(userId),
  ]);

  const subjects = deduplicateAndValidate(
    'subjects',
    rawSubjects,
    (s) => s.id,
    (s) => Boolean(s.name && s.name.trim().length > 0),
  );

  const timetableBlocks = deduplicateAndValidate(
    'timetableBlocks',
    rawTimetable,
    (b) => b.id,
    (b) => Boolean(b.subjectId && b.plannedMinutes > 0),
  );

  const studySessions = deduplicateAndValidate(
    'studySessions',
    rawSessions,
    (s) => s.id,
    (s) => Boolean(s.subjectId && s.activeMs > 0),
  );

  const goals = deduplicateAndValidate(
    'goals',
    rawGoals,
    (g) => g.id,
    (g) => Boolean(g.title && g.targetValue > 0),
  );

  const missions = deduplicateAndValidate(
    'missions',
    rawMissions,
    (m) => m.id,
  );

  const quizAttempts = deduplicateAndValidate(
    'quizAttempts',
    rawAttempts,
    (a) => a.id,
    (a) => Boolean(Array.isArray(a.questionIds) && a.questionIds.length > 0),
  );

  const mistakes = deduplicateAndValidate(
    'mistakes',
    rawMistakes,
    (m) => m.id,
    (m) => Boolean(m.sourceQuestionId && m.questionSnapshot),
  );

  const savedQuestions = deduplicateAndValidate(
    'savedQuestions',
    rawSaved,
    (sq) => sq.id,
    (sq) => Boolean(sq.sourceQuestionId && sq.questionSnapshot),
  );

  const revisionSchedules = deduplicateAndValidate(
    'revisionSchedules',
    rawSchedules,
    (rs) => rs.id,
    (rs) => Boolean(rs.sourceQuestionId && rs.dueDate),
  );

  const xpTransactions = deduplicateAndValidate(
    'xpTransactions',
    rawLedger,
    (tx) => tx.eventId,
    (tx) => Boolean(tx.totalXp > 0),
  );

  const inventories = [
    subjects,
    timetableBlocks,
    studySessions,
    goals,
    missions,
    quizAttempts,
    mistakes,
    savedQuestions,
    revisionSchedules,
    xpTransactions,
  ];

  const hasGamificationBundle = Boolean(
    rawGamProfile ||
      rawUnlockedAchievements.length > 0 ||
      rawUnlockedRewards.length > 0,
  );
  const gamificationBundle = hasGamificationBundle && rawGamProfile
    ? {
        personalization: rawGamProfile,
        unlockedAchievements: rawUnlockedAchievements,
        unlockedRewards: rawUnlockedRewards,
      }
    : null;

  const profileCount = profile ? 1 : 0;
  const prefCount = preferences ? 1 : 0;
  const gamProfileCount = gamificationBundle ? 1 : 0;

  const readyToMigrateCount =
    profileCount +
    prefCount +
    gamProfileCount +
    inventories.reduce((acc, inv) => acc + inv.validRecords.length, 0);

  const duplicateCount = inventories.reduce(
    (acc, inv) => acc + inv.duplicateIds.length,
    0,
  );

  const invalidCount = inventories.reduce(
    (acc, inv) => acc + inv.invalidCount,
    0,
  );

  const totalRecordsCount =
    profileCount +
    prefCount +
    gamProfileCount +
    inventories.reduce((acc, inv) => acc + inv.totalCount, 0);

  const estimatedBytes = JSON.stringify({
    profile,
    preferences,
    subjects: subjects.validRecords,
    timetableBlocks: timetableBlocks.validRecords,
    studySessions: studySessions.validRecords,
    goals: goals.validRecords,
    quizAttempts: quizAttempts.validRecords,
    mistakes: mistakes.validRecords,
    savedQuestions: savedQuestions.validRecords,
    revisionSchedules: revisionSchedules.validRecords,
    xpTransactions: xpTransactions.validRecords,
    gamificationBundle,
  }).length;

  return {
    scannedAt: new Date().toISOString(),
    schemaVersion: 1,
    totalRecordsCount,
    readyToMigrateCount,
    duplicateCount,
    invalidCount,
    estimatedBytes,
    hasProfile: Boolean(profile),
    hasPreferences: Boolean(preferences),
    profile,
    preferences,
    subjects,
    timetableBlocks,
    studySessions,
    goals,
    missions,
    quizAttempts,
    mistakes,
    savedQuestions,
    revisionSchedules,
    xpTransactions,
    gamificationBundle,
    notificationsCount: rawNotifications.length,
  };
}
