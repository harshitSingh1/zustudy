import type { LocalDataScanReport } from '@/services/migration/localDataScanner';

export type MigrationStepKey =
  | 'profile'
  | 'preferences'
  | 'subjects'
  | 'timetable'
  | 'study_sessions'
  | 'goals'
  | 'missions'
  | 'quiz_attempts'
  | 'mistakes'
  | 'saved_questions'
  | 'revision_schedules'
  | 'xp_transactions'
  | 'gamification_profile';

export interface MigrationBatchStep {
  stepKey: MigrationStepKey;
  label: string;
  orderIndex: number;
  readyCount: number;
  duplicateCount: number;
  invalidCount: number;
}

export interface MigrationOwnershipConflict {
  detected: boolean;
  previousOwnerUserId: string | null;
  reason: string | null;
}

export interface MigrationPlanPreview {
  planId: string;
  createdAt: string;
  isReadyToExecute: boolean;
  requiresAuthentication: boolean;
  authenticatedUserId: string | null;
  ownershipConflict: MigrationOwnershipConflict;
  totalReadyRecords: number;
  totalDuplicatesSkipped: number;
  totalInvalidSkipped: number;
  estimatedSizeFormatted: string;
  steps: MigrationBatchStep[];
  warnings: string[];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isPlaceholderOwner(id: string | null | undefined): boolean {
  if (!id) return true;
  const trimmed = id.trim();
  return !trimmed || trimmed === 'demo-user' || trimmed === 'demo-student';
}

/**
 * Inspects scanned local records and any prior migration checkpoint to detect
 * whether local data is already associated with a different authenticated account.
 */
export function detectLocalDataOwnershipConflict(
  scan: LocalDataScanReport,
  targetAuthenticatedUserId: string | null,
  previousCheckpointUserId?: string | null,
): MigrationOwnershipConflict {
  if (isPlaceholderOwner(targetAuthenticatedUserId)) {
    return {
      detected: false,
      previousOwnerUserId: null,
      reason: null,
    };
  }

  const targetId = targetAuthenticatedUserId!.trim();

  if (
    previousCheckpointUserId &&
    !isPlaceholderOwner(previousCheckpointUserId) &&
    previousCheckpointUserId.trim() !== targetId
  ) {
    return {
      detected: true,
      previousOwnerUserId: previousCheckpointUserId.trim(),
      reason: `Local study records were previously associated with account ${previousCheckpointUserId.trim()}. Automatic merging into account ${targetId} is blocked to prevent cross-account data contamination.`,
    };
  }

  const recordOwners = new Set<string>();
  for (const subj of scan.subjects.validRecords) {
    if (subj.userId && !isPlaceholderOwner(subj.userId)) {
      recordOwners.add(subj.userId.trim());
    }
  }
  for (const goal of scan.goals.validRecords) {
    if (goal.userId && !isPlaceholderOwner(goal.userId)) {
      recordOwners.add(goal.userId.trim());
    }
  }
  for (const tx of scan.xpTransactions.validRecords) {
    if (tx.userId && !isPlaceholderOwner(tx.userId)) {
      recordOwners.add(tx.userId.trim());
    }
  }

  for (const owner of recordOwners) {
    if (owner !== targetId) {
      return {
        detected: true,
        previousOwnerUserId: owner,
        reason: `Local records contain ownership markers for account ${owner}, which differs from the currently signed-in account (${targetId}).`,
      };
    }
  }

  return {
    detected: false,
    previousOwnerUserId: null,
    reason: null,
  };
}

/**
 * Builds an ordered, dependency-safe migration plan preview from a local scan report.
 * Marks `isReadyToExecute` true only when valid records exist, a verified
 * authenticated Supabase user identity is present, AND no ownership conflict exists.
 */
export function buildMigrationPlanPreview(
  scan: LocalDataScanReport,
  authenticatedUserId: string | null,
  previousCheckpointUserId?: string | null,
): MigrationPlanPreview {
  const hasValidAuth = !isPlaceholderOwner(authenticatedUserId);
  const ownershipConflict = detectLocalDataOwnershipConflict(
    scan,
    authenticatedUserId,
    previousCheckpointUserId,
  );

  const steps: MigrationBatchStep[] = [
    {
      stepKey: 'profile',
      label: 'Academic Profile & Onboarding',
      orderIndex: 1,
      readyCount: scan.hasProfile ? 1 : 0,
      duplicateCount: 0,
      invalidCount: 0,
    },
    {
      stepKey: 'preferences',
      label: 'Interface & Study Preferences',
      orderIndex: 2,
      readyCount: scan.hasPreferences ? 1 : 0,
      duplicateCount: 0,
      invalidCount: 0,
    },
    {
      stepKey: 'subjects',
      label: 'Subjects & Syllabus Configuration',
      orderIndex: 3,
      readyCount: scan.subjects.validRecords.length,
      duplicateCount: scan.subjects.duplicateIds.length,
      invalidCount: scan.subjects.invalidCount,
    },
    {
      stepKey: 'timetable',
      label: 'Timetable Blocks & Recurrence Rules',
      orderIndex: 4,
      readyCount: scan.timetableBlocks.validRecords.length,
      duplicateCount: scan.timetableBlocks.duplicateIds.length,
      invalidCount: scan.timetableBlocks.invalidCount,
    },
    {
      stepKey: 'study_sessions',
      label: 'Focus Timer & Study Session Logs',
      orderIndex: 5,
      readyCount: scan.studySessions.validRecords.length,
      duplicateCount: scan.studySessions.duplicateIds.length,
      invalidCount: scan.studySessions.invalidCount,
    },
    {
      stepKey: 'goals',
      label: 'Study Goals & Milestones',
      orderIndex: 6,
      readyCount: scan.goals.validRecords.length,
      duplicateCount: scan.goals.duplicateIds.length,
      invalidCount: scan.goals.invalidCount,
    },
    {
      stepKey: 'missions',
      label: 'Daily & Weekly Missions',
      orderIndex: 7,
      readyCount: scan.missions.validRecords.length,
      duplicateCount: scan.missions.duplicateIds.length,
      invalidCount: scan.missions.invalidCount,
    },
    {
      stepKey: 'quiz_attempts',
      label: 'Practice Quiz Attempts & Snapshots',
      orderIndex: 8,
      readyCount: scan.quizAttempts.validRecords.length,
      duplicateCount: scan.quizAttempts.duplicateIds.length,
      invalidCount: scan.quizAttempts.invalidCount,
    },
    {
      stepKey: 'mistakes',
      label: 'Mistake Notebook Entries',
      orderIndex: 9,
      readyCount: scan.mistakes.validRecords.length,
      duplicateCount: scan.mistakes.duplicateIds.length,
      invalidCount: scan.mistakes.invalidCount,
    },
    {
      stepKey: 'saved_questions',
      label: 'Saved Questions & Bookmarks',
      orderIndex: 10,
      readyCount: scan.savedQuestions.validRecords.length,
      duplicateCount: scan.savedQuestions.duplicateIds.length,
      invalidCount: scan.savedQuestions.invalidCount,
    },
    {
      stepKey: 'revision_schedules',
      label: 'Spaced Repetition Schedules',
      orderIndex: 11,
      readyCount: scan.revisionSchedules.validRecords.length,
      duplicateCount: scan.revisionSchedules.duplicateIds.length,
      invalidCount: scan.revisionSchedules.invalidCount,
    },
    {
      stepKey: 'xp_transactions',
      label: 'Gamification XP Ledger',
      orderIndex: 12,
      readyCount: scan.xpTransactions.validRecords.length,
      duplicateCount: scan.xpTransactions.duplicateIds.length,
      invalidCount: scan.xpTransactions.invalidCount,
    },
    {
      stepKey: 'gamification_profile',
      label: 'Achievements, Badges & Showcase Personalization',
      orderIndex: 13,
      readyCount: scan.gamificationBundle ? 1 : 0,
      duplicateCount: 0,
      invalidCount: 0,
    },
  ];

  const warnings: string[] = [];
  if (!hasValidAuth) {
    warnings.push(
      'Sign in with a verified Supabase account before uploading private study records to the cloud.',
    );
  }
  if (ownershipConflict.detected && ownershipConflict.reason) {
    warnings.push(ownershipConflict.reason);
  }
  if (scan.duplicateCount > 0) {
    warnings.push(
      `${scan.duplicateCount} duplicate record(s) were detected and will be automatically deduplicated.`,
    );
  }
  if (scan.invalidCount > 0) {
    warnings.push(
      `${scan.invalidCount} malformed record(s) were skipped to protect database integrity.`,
    );
  }

  return {
    planId: `mig_plan_${Date.now()}`,
    createdAt: new Date().toISOString(),
    isReadyToExecute:
      hasValidAuth && !ownershipConflict.detected && scan.readyToMigrateCount > 0,
    requiresAuthentication: !hasValidAuth,
    authenticatedUserId: hasValidAuth ? authenticatedUserId!.trim() : null,
    ownershipConflict,
    totalReadyRecords: scan.readyToMigrateCount,
    totalDuplicatesSkipped: scan.duplicateCount,
    totalInvalidSkipped: scan.invalidCount,
    estimatedSizeFormatted: formatBytes(scan.estimatedBytes),
    steps,
    warnings,
  };
}
