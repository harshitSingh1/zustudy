import { STORAGE_PREFIX } from '@/lib/constants/app';
import { getAuthenticatedSupabaseUserId } from '@/lib/supabase/client';
import { SupabaseBackendError, translateSupabaseError } from '@/lib/supabase/errors';
import {
  scanLocalStudentData,
  type LocalDataScanReport,
} from '@/services/migration/localDataScanner';
import {
  detectLocalDataOwnershipConflict,
  type MigrationStepKey,
} from '@/services/migration/migrationPlanner';
import { applySyncOperationToSupabase } from '@/services/repositories/supabase/supabaseEntityAdapter';
import { createSyncOperation } from '@/services/sync/syncQueue';
import type { SyncOperation } from '@/types/sync';

const MIGRATION_CHECKPOINT_KEY = `${STORAGE_PREFIX}migration.checkpoint.v1`;

export interface MigrationExecutionCheckpoint {
  userId: string;
  completedSteps: MigrationStepKey[];
  migratedRecordIds: string[];
  lastUpdatedAt: string;
  isComplete: boolean;
}

export interface MigrationExecutionResult {
  success: boolean;
  status:
    | 'completed'
    | 'partial_failure'
    | 'auth_required'
    | 'ownership_conflict'
    | 'nothing_to_migrate';
  migratedCount: number;
  skippedAlreadyMigratedCount: number;
  failedCount: number;
  completedSteps: MigrationStepKey[];
  errorMessage: string | null;
  localDataPreserved: true;
}

export function readAnyMigrationCheckpoint(): MigrationExecutionCheckpoint | null {
  try {
    const raw = window.localStorage.getItem(MIGRATION_CHECKPOINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MigrationExecutionCheckpoint;
    if (!parsed || typeof parsed.userId !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readMigrationCheckpoint(
  userId: string,
): MigrationExecutionCheckpoint | null {
  const parsed = readAnyMigrationCheckpoint();
  if (!parsed || parsed.userId !== userId) return null;
  return parsed;
}

export function saveMigrationCheckpoint(
  checkpoint: MigrationExecutionCheckpoint,
): void {
  try {
    window.localStorage.setItem(
      MIGRATION_CHECKPOINT_KEY,
      JSON.stringify(checkpoint),
    );
  } catch {
    // ignore storage errors
  }
}

export function clearMigrationCheckpoint(): void {
  try {
    window.localStorage.removeItem(MIGRATION_CHECKPOINT_KEY);
  } catch {
    // ignore
  }
}

/**
 * Executes an idempotent, resumable local-to-cloud migration.
 * - Derives or verifies owner ID from the authenticated Supabase session.
 * - Strictly refuses to upload private records if `authenticatedUserId` is missing,
 *   empty, or a placeholder (`demo-user`, `demo-student`).
 * - Blocks migration if local data belongs to another account unless
 *   `confirmCrossAccountTransfer` is explicitly true.
 * - Preserves 100% of local data on device for offline access.
 * - Supports resumable execution by skipping already-migrated record IDs.
 */
export async function executeLocalToCloudMigration(options?: {
  authenticatedUserId?: string | null;
  scanReport?: LocalDataScanReport;
  confirmCrossAccountTransfer?: boolean;
  operationUploader?: (op: SyncOperation, userId: string) => Promise<void>;
}): Promise<MigrationExecutionResult> {
  const resolvedUserId =
    options?.authenticatedUserId !== undefined
      ? options.authenticatedUserId
      : await getAuthenticatedSupabaseUserId();

  const userId = resolvedUserId?.trim() || null;

  if (!userId || userId === 'demo-user' || userId === 'demo-student') {
    return {
      success: false,
      status: 'auth_required',
      migratedCount: 0,
      skippedAlreadyMigratedCount: 0,
      failedCount: 0,
      completedSteps: [],
      errorMessage:
        'Cannot migrate private student records without a verified authenticated Supabase user session.',
      localDataPreserved: true,
    };
  }

  const scan = options?.scanReport ?? (await scanLocalStudentData());
  const rawCheckpoint = readAnyMigrationCheckpoint();
  const conflict = detectLocalDataOwnershipConflict(
    scan,
    userId,
    rawCheckpoint?.userId ?? null,
  );

  if (conflict.detected && !options?.confirmCrossAccountTransfer) {
    return {
      success: false,
      status: 'ownership_conflict',
      migratedCount: 0,
      skippedAlreadyMigratedCount: 0,
      failedCount: 0,
      completedSteps: [],
      errorMessage:
        conflict.reason ??
        'Local study data is associated with a different account. Migration was stopped to prevent mixing accounts.',
      localDataPreserved: true,
    };
  }

  if (scan.readyToMigrateCount === 0) {
    return {
      success: true,
      status: 'nothing_to_migrate',
      migratedCount: 0,
      skippedAlreadyMigratedCount: 0,
      failedCount: 0,
      completedSteps: [],
      errorMessage: null,
      localDataPreserved: true,
    };
  }

  const existingCheckpoint = readMigrationCheckpoint(userId);
  const completedSteps = new Set<MigrationStepKey>(
    existingCheckpoint?.completedSteps ?? [],
  );
  const migratedRecordIds = new Set<string>(
    existingCheckpoint?.migratedRecordIds ?? [],
  );

  const uploader =
    options?.operationUploader ??
    ((op: SyncOperation, uid: string) => applySyncOperationToSupabase(op, uid));

  let migratedCount = 0;
  let skippedAlreadyMigratedCount = 0;
  let failedCount = 0;
  let lastErrorMessage: string | null = null;

  const persistProgress = (isComplete = false) => {
    saveMigrationCheckpoint({
      userId,
      completedSteps: Array.from(completedSteps),
      migratedRecordIds: Array.from(migratedRecordIds),
      lastUpdatedAt: new Date().toISOString(),
      isComplete,
    });
  };

  const uploadBatch = async <T>(
    stepKey: MigrationStepKey,
    items: T[],
    getId: (item: T) => string,
    toOp: (item: T) => SyncOperation,
  ): Promise<boolean> => {
    for (const item of items) {
      const recordKey = `${stepKey}:${getId(item)}`;
      if (migratedRecordIds.has(recordKey)) {
        skippedAlreadyMigratedCount += 1;
        continue;
      }

      try {
        const op = toOp(item);
        await uploader(op, userId);
        migratedRecordIds.add(recordKey);
        migratedCount += 1;
        persistProgress(false);
      } catch (err) {
        const translated =
          err instanceof SupabaseBackendError
            ? err
            : translateSupabaseError(err);
        failedCount += 1;
        lastErrorMessage = translated.message;
        persistProgress(false);
        return false;
      }
    }

    completedSteps.add(stepKey);
    persistProgress(false);
    return true;
  };

  // Execute ordered batches respecting parent-child foreign key relationships
  const orderedBatches: Array<() => Promise<boolean>> = [
    () =>
      uploadBatch(
        'profile',
        scan.profile ? [scan.profile] : [],
        () => 'academic_profile',
        (profile) =>
          createSyncOperation({
            entityType: 'profile',
            entityId: userId,
            operationType: 'CREATE',
            payload: profile as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'preferences',
        scan.preferences ? [scan.preferences] : [],
        () => 'user_preferences',
        (pref) =>
          createSyncOperation({
            entityType: 'profile',
            entityId: userId,
            operationType: 'UPDATE',
            payload: pref as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'subjects',
        scan.subjects.validRecords,
        (s) => s.id,
        (s) =>
          createSyncOperation({
            entityType: 'subject',
            entityId: s.id,
            operationType: 'CREATE',
            payload: s as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'timetable',
        scan.timetableBlocks.validRecords,
        (b) => b.id,
        (b) =>
          createSyncOperation({
            entityType: 'timetable',
            entityId: b.id,
            operationType: 'CREATE',
            payload: b as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'study_sessions',
        scan.studySessions.validRecords,
        (s) => s.id,
        (s) =>
          createSyncOperation({
            entityType: 'study_session',
            entityId: s.id,
            operationType: 'CREATE',
            payload: s as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'goals',
        scan.goals.validRecords,
        (g) => g.id,
        (g) =>
          createSyncOperation({
            entityType: 'goal',
            entityId: g.id,
            operationType: 'CREATE',
            payload: g as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'missions',
        scan.missions.validRecords,
        (m) => m.id,
        (m) =>
          createSyncOperation({
            entityType: 'mission',
            entityId: m.id,
            operationType: 'CREATE',
            payload: m as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'quiz_attempts',
        scan.quizAttempts.validRecords,
        (a) => a.id,
        (a) =>
          createSyncOperation({
            entityType: 'quiz_attempt',
            entityId: a.id,
            operationType: 'CREATE',
            payload: a as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'mistakes',
        scan.mistakes.validRecords,
        (m) => m.id,
        (m) =>
          createSyncOperation({
            entityType: 'mistake',
            entityId: m.id,
            operationType: 'CREATE',
            payload: m as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'saved_questions',
        scan.savedQuestions.validRecords,
        (sq) => sq.id,
        (sq) =>
          createSyncOperation({
            entityType: 'saved_question',
            entityId: sq.id,
            operationType: 'CREATE',
            payload: sq as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'revision_schedules',
        scan.revisionSchedules.validRecords,
        (rs) => rs.id,
        (rs) =>
          createSyncOperation({
            entityType: 'revision_schedule',
            entityId: rs.id,
            operationType: 'CREATE',
            payload: rs as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'xp_transactions',
        scan.xpTransactions.validRecords,
        (tx) => tx.eventId,
        (tx) =>
          createSyncOperation({
            entityType: 'xp_transaction',
            entityId: tx.eventId,
            operationType: 'CREATE',
            payload: tx as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
    () =>
      uploadBatch(
        'gamification_profile',
        scan.gamificationBundle ? [scan.gamificationBundle] : [],
        () => 'gamification_profile',
        (bundle) =>
          createSyncOperation({
            entityType: 'gamification_profile',
            entityId: userId,
            operationType: 'UPDATE',
            payload: {
              ...bundle,
              personalization: {
                ...bundle.personalization,
                userId,
              },
              unlockedAchievements: bundle.unlockedAchievements.map((a) => ({
                ...a,
                userId,
              })),
              unlockedRewards: bundle.unlockedRewards.map((r) => ({
                ...r,
                userId,
              })),
            } as unknown as Record<string, unknown>,
            ownerUserId: userId,
          }),
      ),
  ];

  for (const runStep of orderedBatches) {
    const ok = await runStep();
    if (!ok) {
      return {
        success: false,
        status: 'partial_failure',
        migratedCount,
        skippedAlreadyMigratedCount,
        failedCount,
        completedSteps: Array.from(completedSteps),
        errorMessage: lastErrorMessage,
        localDataPreserved: true,
      };
    }
  }

  persistProgress(true);

  return {
    success: true,
    status: 'completed',
    migratedCount,
    skippedAlreadyMigratedCount,
    failedCount: 0,
    completedSteps: Array.from(completedSteps),
    errorMessage: null,
    localDataPreserved: true,
  };
}
