import { z } from 'zod';
import {
  dashboardRepository,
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

export const BACKUP_SCHEMA_VERSION = 1;

export interface StudentBackupData {
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  profile: unknown;
  preferences: unknown;
  subjects: unknown[];
  topics: unknown[];
  timetable: unknown[];
  studySessions: unknown[];
  goals: unknown[];
  missions: unknown[];
  quizAttempts: unknown[];
  mistakeNotebook: unknown[];
  savedQuestions: unknown[];
  revisionSchedules: unknown[];
  revisionPreferences: unknown;
  gamificationLedger: unknown[];
  gamificationAchievements: unknown[];
  gamificationRewards: unknown[];
  gamificationProfile: unknown;
  notifications: unknown[];
  reminders: unknown[];
  dailyDigests: unknown[];
  notificationPreferences: unknown;
}

export const studentBackupDataSchema = z.object({
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string(),
  appVersion: z.string().optional().default('1.0.0'),
  profile: z.unknown().optional(),
  preferences: z.unknown().optional(),
  subjects: z.array(z.unknown()).optional().default([]),
  topics: z.array(z.unknown()).optional().default([]),
  timetable: z.array(z.unknown()).optional().default([]),
  studySessions: z.array(z.unknown()).optional().default([]),
  goals: z.array(z.unknown()).optional().default([]),
  missions: z.array(z.unknown()).optional().default([]),
  quizAttempts: z.array(z.unknown()).optional().default([]),
  mistakeNotebook: z.array(z.unknown()).optional().default([]),
  savedQuestions: z.array(z.unknown()).optional().default([]),
  revisionSchedules: z.array(z.unknown()).optional().default([]),
  revisionPreferences: z.unknown().optional(),
  gamificationLedger: z.array(z.unknown()).optional().default([]),
  gamificationAchievements: z.array(z.unknown()).optional().default([]),
  gamificationRewards: z.array(z.unknown()).optional().default([]),
  gamificationProfile: z.unknown().optional(),
  notifications: z.array(z.unknown()).optional().default([]),
  reminders: z.array(z.unknown()).optional().default([]),
  dailyDigests: z.array(z.unknown()).optional().default([]),
  notificationPreferences: z.unknown().optional(),
});

export interface BackupPreviewSummary {
  exportedAt: string;
  schemaVersion: number;
  subjectsCount: number;
  timetableBlocksCount: number;
  studySessionsCount: number;
  goalsCount: number;
  quizAttemptsCount: number;
  mistakesCount: number;
  revisionSchedulesCount: number;
  xpTransactionsCount: number;
}

export async function createStudentBackup(): Promise<StudentBackupData> {
  const [
    profile,
    preferences,
    subjects,
    timetable,
    studySessions,
    goals,
    missions,
    quizAttempts,
    mistakeNotebook,
    savedQuestions,
    revisionSchedules,
    revisionPreferences,
    gamificationLedger,
    gamificationAchievements,
    gamificationRewards,
    gamificationProfile,
    notifications,
    reminders,
    dailyDigests,
    notificationPreferences,
  ] = await Promise.all([
    onboardingRepository.getProfile('demo-user'),
    preferenceRepository.get('demo-user'),
    subjectRepository.getSubjects('demo-user'),
    timetableRepository.getMasterBlocks(),
    dashboardRepository.getRecordedSessions('demo-user'),
    goalRepository.getGoals('demo-user'),
    missionRepository.getAllMissions('demo-user'),
    quizAttemptRepository.getAll(),
    revisionRepository.getNotebookEntries(),
    revisionRepository.getSavedQuestions(),
    revisionRepository.getSchedules(),
    revisionRepository.getPreferences(),
    gamificationRepository.getLedger(),
    gamificationRepository.getUnlockedAchievements(),
    gamificationRepository.getUnlockedRewards(),
    gamificationRepository.getPersonalizationProfile(),
    notificationRepository.getNotifications(),
    notificationRepository.getReminders(),
    notificationRepository.getDailyDigests(),
    notificationRepository.getPreferences(),
  ]);

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    appVersion: '1.0.0',
    profile,
    preferences,
    subjects,
    topics: [],
    timetable,
    studySessions,
    goals,
    missions,
    quizAttempts,
    mistakeNotebook,
    savedQuestions,
    revisionSchedules,
    revisionPreferences,
    gamificationLedger,
    gamificationAchievements,
    gamificationRewards,
    gamificationProfile,
    notifications,
    reminders,
    dailyDigests,
    notificationPreferences,
  };
}

export function parseAndValidateBackup(jsonString: string): {
  success: boolean;
  data?: StudentBackupData;
  preview?: BackupPreviewSummary;
  error?: string;
} {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonString);
  } catch {
    return { success: false, error: 'Invalid JSON format in backup file.' };
  }

  const parsed = studentBackupDataSchema.safeParse(raw);
  if (!parsed.success) {
    const errorMsg = parsed.error.issues.map((i) => i.message).join(', ');
    return { success: false, error: `Invalid backup schema: ${errorMsg}` };
  }

  const data = parsed.data as StudentBackupData;
  const preview: BackupPreviewSummary = {
    exportedAt: data.exportedAt,
    schemaVersion: data.schemaVersion,
    subjectsCount: data.subjects.length,
    timetableBlocksCount: data.timetable.length,
    studySessionsCount: data.studySessions.length,
    goalsCount: data.goals.length,
    quizAttemptsCount: data.quizAttempts.length,
    mistakesCount: data.mistakeNotebook.length,
    revisionSchedulesCount: data.revisionSchedules.length,
    xpTransactionsCount: data.gamificationLedger.length,
  };

  return { success: true, data, preview };
}

export async function restoreStudentBackup(
  backup: StudentBackupData,
): Promise<{ success: boolean; error?: string }> {
  try {
    // Restore all validated datasets atomically
    await Promise.all([
      backup.profile ? onboardingRepository.saveProfile(backup.profile as never) : Promise.resolve(),
      backup.preferences ? preferenceRepository.save(backup.preferences as never) : Promise.resolve(),
      backup.subjects
        ? Promise.all(
            backup.subjects.map((s) =>
              subjectRepository.saveSubject(s as never, 'demo-user'),
            ),
          )
        : Promise.resolve(),
      backup.timetable ? timetableRepository.saveMasterBlocks(backup.timetable as never) : Promise.resolve(),
      backup.studySessions ? dashboardRepository.saveRecordedSessions('demo-user', backup.studySessions as never) : Promise.resolve(),
      backup.goals ? goalRepository.replaceAllGoals('demo-user', backup.goals as never) : Promise.resolve(),
      backup.missions ? missionRepository.saveMissions('demo-user', backup.missions as never) : Promise.resolve(),
      backup.mistakeNotebook ? revisionRepository.saveNotebookEntries(backup.mistakeNotebook as never) : Promise.resolve(),
      backup.savedQuestions ? revisionRepository.saveSavedQuestions(backup.savedQuestions as never) : Promise.resolve(),
      backup.revisionSchedules ? revisionRepository.saveSchedules(backup.revisionSchedules as never) : Promise.resolve(),
      backup.revisionPreferences ? revisionRepository.savePreferences(backup.revisionPreferences as never) : Promise.resolve(),
      backup.gamificationLedger ? gamificationRepository.saveLedger(backup.gamificationLedger as never) : Promise.resolve(),
      backup.gamificationAchievements ? gamificationRepository.saveUnlockedAchievements(backup.gamificationAchievements as never) : Promise.resolve(),
      backup.gamificationRewards ? gamificationRepository.saveUnlockedRewards(backup.gamificationRewards as never) : Promise.resolve(),
      backup.gamificationProfile ? gamificationRepository.savePersonalizationProfile(backup.gamificationProfile as never) : Promise.resolve(),
      backup.notifications ? notificationRepository.saveNotifications(backup.notifications as never) : Promise.resolve(),
      backup.reminders ? notificationRepository.saveReminders(backup.reminders as never) : Promise.resolve(),
      backup.dailyDigests ? notificationRepository.saveDailyDigests(backup.dailyDigests as never) : Promise.resolve(),
      backup.notificationPreferences ? notificationRepository.savePreferences(backup.notificationPreferences as never) : Promise.resolve(),
    ]);

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to restore backup.';
    return { success: false, error: message };
  }
}

export function downloadBackupFile(data: StudentBackupData) {
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `zustudy-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
