import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkSupabaseHealth,
  setSupabaseClientForTesting,
} from '@/lib/supabase/client';
import { readSupabaseConfig } from '@/lib/supabase/config';
import {
  SupabaseBackendError,
  translateSupabaseError,
} from '@/lib/supabase/errors';
import {
  mapGoalToRow,
  mapPreferenceToRow,
  mapRowToGoal,
  mapRowToPreference,
  mapRowToSubject,
  mapRowToXpTransaction,
  mapSubjectToRow,
  mapXpTransactionToRow,
} from '@/services/repositories/supabase/mappers';
import {
  fetchPublishedQuestionsFromSupabase,
  mergeRemotePublishedQuestions,
} from '@/services/repositories/supabase/supabaseQuestionRepository';
import {
  computeRetryBackoffMs,
  createSyncOperation,
  orderSyncOperationsByDependency,
} from '@/services/sync/syncQueue';
import { syncEngine } from '@/services/sync/syncEngine';
import { scanLocalStudentData } from '@/services/migration/localDataScanner';
import { buildMigrationPlanPreview } from '@/services/migration/migrationPlanner';
import {
  clearMigrationCheckpoint,
  executeLocalToCloudMigration,
} from '@/services/migration/migrationExecutor';
import { goalRepository, subjectRepository } from '@/services/repositories';
import type { QuestionRecord } from '@/types/domain';

describe('Prompt 21 — Supabase Backend, Database Architecture & Data Migration Tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    clearMigrationCheckpoint();
    setSupabaseClientForTesting(null);
  });

  describe('1. Supabase Configuration & Health Classification', () => {
    it('classifies missing environment variables as not configured', () => {
      const config = readSupabaseConfig({});
      expect(config.isConfigured).toBe(false);
      expect(config.validationIssue).toContain('not set');
    });

    it('rejects placeholder URLs and keys', () => {
      const config = readSupabaseConfig({
        VITE_SUPABASE_URL: 'https://your-project-id.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'your-public-anon-key-here',
      });
      expect(config.isConfigured).toBe(false);
      expect(config.validationIssue).toContain('placeholder');
    });

    it('rejects service_role keys to protect browser security', () => {
      const config = readSupabaseConfig({
        VITE_SUPABASE_URL: 'https://valid-proj.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.service_role_secret',
      });
      expect(config.isConfigured).toBe(false);
      expect(config.validationIssue).toContain('SECURITY VIOLATION');
    });

    it('validates a properly formatted HTTPS Supabase configuration', () => {
      const config = readSupabaseConfig({
        VITE_SUPABASE_URL: 'https://valid-proj.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'public-anon-jwt-token-12345',
      });
      expect(config.isConfigured).toBe(true);
      expect(config.validationIssue).toBeNull();
    });

    it('performs health check and classifies connected vs permission_denied', async () => {
      const notConfiguredHealth = await checkSupabaseHealth({});
      expect(notConfiguredHealth.status).toBe('not_configured');

      // Inject mock connected client
      const mockClient = {
        auth: {
          getSession: vi.fn().mockResolvedValue({
            data: { session: { user: { id: 'uuid-auth-user-1' } } },
          }),
        },
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      };

      setSupabaseClientForTesting(mockClient as never);
      const connectedHealth = await checkSupabaseHealth({
        VITE_SUPABASE_URL: 'https://valid-proj.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'public-anon-jwt-token-12345',
      });
      expect(connectedHealth.status).toBe('connected');
      expect(connectedHealth.authenticatedUserId).toBe('uuid-auth-user-1');
    });
  });

  describe('2. Row Mappers & Error Translation', () => {
    it('round-trips UserPreference, SubjectRecord, GoalRecord, and XpTransactionRecord cleanly', () => {
      const pref = {
        userId: 'user-uuid-1',
        interfaceLanguage: 'hinglish' as const,
        practiceLanguage: 'en' as const,
        theme: 'dark' as const,
        reducedMotion: 'system' as const,
        sidebarCollapsed: false,
        dataSaver: true,
        updatedAt: '2026-11-07T00:00:00.000Z',
      };
      const prefRow = mapPreferenceToRow('user-uuid-1', pref);
      const restoredPref = mapRowToPreference(prefRow as never);
      expect(restoredPref).toEqual(pref);

      const subject = {
        id: 'subj_physics',
        userId: 'user-uuid-1',
        subjectKey: 'physics',
        name: 'Physics',
        category: 'competitive' as const,
        iconKey: 'Atom',
        colorKey: 'sky' as const,
        priority: 'high' as const,
        difficulty: 'hard' as const,
        dailyTargetMinutes: 90,
        examIds: ['jee_main'],
        isActive: true,
        isCustom: true,
        displayOrder: 1,
        source: 'user' as const,
        createdAt: '2026-11-07T00:00:00.000Z',
        updatedAt: '2026-11-07T00:00:00.000Z',
      };
      const subjRow = mapSubjectToRow('user-uuid-1', subject);
      expect(mapRowToSubject(subjRow as never).name).toBe('Physics');

      const goal = {
        id: 'goal_1',
        userId: 'user-uuid-1',
        type: 'weekly_study_time' as const,
        title: 'Complete Mechanics',
        frequency: 'weekly' as const,
        targetValue: 300,
        status: 'active' as const,
        source: 'user' as const,
        startDate: '2026-11-01',
        history: [],
        createdAt: '2026-11-07T00:00:00.000Z',
        updatedAt: '2026-11-07T00:00:00.000Z',
      };
      const goalRow = mapGoalToRow('user-uuid-1', goal);
      expect(mapRowToGoal(goalRow as never).targetValue).toBe(300);

      const xpTx = {
        id: 'xp_tx_1',
        eventId: 'evt_focus_1',
        userId: 'user-uuid-1',
        eventType: 'focus_session_completed' as const,
        category: 'focus' as const,
        sourceEntityId: 'sess_1',
        description: 'Completed 45m Focus Session',
        baseXp: 50,
        bonusXp: 0,
        totalXp: 50,
        localDateKey: '2026-11-07',
        awardedAt: '2026-11-07T01:00:00.000Z',
      };
      const xpRow = mapXpTransactionToRow('user-uuid-1', xpTx);
      expect(mapRowToXpTransaction(xpRow as never).totalXp).toBe(50);
    });

    it('translates PostgreSQL & PostgREST error codes into typed categories', () => {
      const rlsErr = translateSupabaseError({
        code: '42501',
        message: 'new row violates row-level security policy',
      });
      expect(rlsErr.category).toBe('PERMISSION_DENIED');
      expect(rlsErr.isRetryable).toBe(false);

      const uniqueErr = translateSupabaseError({
        code: '23505',
        message: 'duplicate key value violates unique constraint',
      });
      expect(uniqueErr.category).toBe('UNIQUE_VIOLATION');
      expect(uniqueErr.isRetryable).toBe(false);

      const rateLimitErr = translateSupabaseError({
        status: 429,
        message: 'Too Many Requests',
      });
      expect(rateLimitErr.category).toBe('RATE_LIMITED');
      expect(rateLimitErr.isRetryable).toBe(true);
    });
  });

  describe('3. Synchronization Outbox, Dependency Ordering & Retry Preservation', () => {
    it('orders operations so parent entities precede child entities', () => {
      const xpOp = createSyncOperation({
        entityType: 'xp_transaction',
        entityId: 'evt_1',
        operationType: 'CREATE',
      });
      const sessionOp = createSyncOperation({
        entityType: 'study_session',
        entityId: 'sess_1',
        operationType: 'CREATE',
      });
      const subjectOp = createSyncOperation({
        entityType: 'subject',
        entityId: 'subj_1',
        operationType: 'CREATE',
      });
      const profileOp = createSyncOperation({
        entityType: 'profile',
        entityId: 'prof_1',
        operationType: 'CREATE',
      });

      const ordered = orderSyncOperationsByDependency([
        xpOp,
        sessionOp,
        subjectOp,
        profileOp,
      ]);

      expect(ordered.map((o) => o.entityType)).toEqual([
        'profile',
        'subject',
        'study_session',
        'xp_transaction',
      ]);
      expect(computeRetryBackoffMs(2, 1000, 30000)).toBe(4000);
    });

    it('processes outbox with authenticated user and preserves failed items on error', async () => {
      await syncEngine.clearOutbox();
      await syncEngine.trackMutation('subject', 'subj_1', 'CREATE', {
        id: 'subj_1',
        name: 'Math',
      });
      await syncEngine.trackMutation('goal', 'goal_1', 'CREATE', {
        id: 'goal_1',
        title: 'Daily Math',
      });

      // Without auth, refuses to upload and stays waiting_for_auth
      const unauthResult = await syncEngine.processOutbox({
        authenticatedUserId: null,
        executorOverride: vi.fn(),
      });
      expect(unauthResult.connectionStatus).toBe('waiting_for_auth');
      expect(unauthResult.remainingCount).toBe(2);

      // Simulate transient failure on second item: first succeeds, second stays in outbox
      const executedIds: string[] = [];
      const partialFailResult = await syncEngine.processOutbox({
        authenticatedUserId: 'auth-uuid-123',
        executorOverride: async (op) => {
          if (op.entityType === 'goal') {
            throw new SupabaseBackendError({
              message: 'Temporary network timeout',
              category: 'TIMEOUT',
              isRetryable: true,
            });
          }
          executedIds.push(op.entityId);
        },
      });

      expect(executedIds).toEqual(['subj_1']);
      expect(partialFailResult.appliedCount).toBe(1);
      expect(partialFailResult.failedCount).toBe(1);
      expect(partialFailResult.remainingCount).toBe(1);
      expect(partialFailResult.connectionStatus).toBe('sync_failed');

      // Retry succeeds and clears outbox
      const retrySuccess = await syncEngine.processOutbox({
        authenticatedUserId: 'auth-uuid-123',
        executorOverride: async (op) => {
          executedIds.push(op.entityId);
        },
      });
      expect(retrySuccess.appliedCount).toBe(1);
      expect(retrySuccess.remainingCount).toBe(0);
      expect(retrySuccess.connectionStatus).toBe('synced');
    });
  });

  describe('4. Safe Local-to-Cloud Data Migration Framework', () => {
    it('scans local data, refuses unauthenticated migration, and executes resumable batches while preserving local data', async () => {
      await subjectRepository.saveSubject({
        name: 'Organic Chemistry',
        category: 'competitive',
        iconKey: 'FlaskConical',
        colorKey: 'mint',
        priority: 'high',
        difficulty: 'hard',
        dailyTargetMinutes: 60,
      });
      await goalRepository.saveGoal('demo-student', {
        type: 'weekly_study_time',
        title: 'Master Reactions',
        frequency: 'weekly',
        targetValue: 180,
        startDate: '2026-11-01',
      });

      const scan = await scanLocalStudentData();
      expect(scan.subjects.validRecords.length).toBe(1);
      expect(scan.goals.validRecords.length).toBe(1);
      expect(scan.readyToMigrateCount).toBeGreaterThanOrEqual(2);

      // Unauthenticated preview marks requiresAuthentication = true
      const unauthPreview = buildMigrationPlanPreview(scan, null);
      expect(unauthPreview.requiresAuthentication).toBe(true);
      expect(unauthPreview.isReadyToExecute).toBe(false);

      // Refuses execution when unauthenticated or using demo-student
      const refusedRes = await executeLocalToCloudMigration({
        authenticatedUserId: 'demo-student',
        scanReport: scan,
      });
      expect(refusedRes.success).toBe(false);
      expect(refusedRes.status).toBe('auth_required');

      // Executes with verified auth identity and supports resumable checkpointing
      const uploadedOps: string[] = [];
      const migrationRes = await executeLocalToCloudMigration({
        authenticatedUserId: 'real-supabase-uuid-999',
        scanReport: scan,
        operationUploader: async (op) => {
          uploadedOps.push(`${op.entityType}:${op.entityId}`);
        },
      });

      expect(migrationRes.success).toBe(true);
      expect(migrationRes.status).toBe('completed');
      expect(migrationRes.migratedCount).toBe(scan.readyToMigrateCount);
      expect(migrationRes.localDataPreserved).toBe(true);

      // Re-running skips already-migrated records idempotently
      const secondRun = await executeLocalToCloudMigration({
        authenticatedUserId: 'real-supabase-uuid-999',
        scanReport: scan,
        operationUploader: async () => {
          throw new Error('Should not re-upload already migrated records');
        },
      });
      expect(secondRun.success).toBe(true);
      expect(secondRun.skippedAlreadyMigratedCount).toBe(scan.readyToMigrateCount);

      // Verify local data was never deleted
      const localSubjectsAfter = await subjectRepository.getSubjects('demo-student');
      expect(localSubjectsAfter.length).toBe(1);
    });
  });

  describe('5. Question Bank Published-Only Backend & Draft Protection', () => {
    it('excludes non-published questions and never overwrites local drafts during merge', async () => {
      const localDraft: QuestionRecord = {
        id: 'q_shared_1',
        type: 'single_choice',
        status: 'draft',
        difficulty: 'medium',
        subjectId: 'subj_1',
        topicId: 'top_1',
        examCategoryIds: ['exam_1'],
        language: 'en',
        statement: 'Local author draft version',
        explanation: 'Draft explanation',
        options: [],
        answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
        marks: 4,
        negativeMarks: 1,
        estimatedSeconds: 60,
        tags: [],
        source: {
          sourceType: 'original',
          sourceName: 'ZuStudy',
          licenseType: 'original_zustudy',
          isSampleData: false,
          redistributable: true,
        },
        review: {},
        version: 1,
        versionHistory: [],
        authorName: 'Admin',
        createdAt: '2026-11-07T00:00:00Z',
        updatedAt: '2026-11-07T00:00:00Z',
      };

      const remotePublishedSameId: QuestionRecord = {
        ...localDraft,
        status: 'published',
        statement: 'Remote published version',
        explanation: 'Remote explanation',
        updatedAt: '2026-11-07T05:00:00Z',
      };

      const remoteNewPublished: QuestionRecord = {
        ...remotePublishedSameId,
        id: 'q_remote_2',
      };

      const merged = mergeRemotePublishedQuestions(
        [localDraft],
        [remotePublishedSameId, remoteNewPublished],
      );

      const preservedDraft = merged.find((q) => q.id === 'q_shared_1');
      expect(preservedDraft?.status).toBe('draft');
      expect(preservedDraft?.statement).toBe('Local author draft version');
      expect(merged.some((q) => q.id === 'q_remote_2')).toBe(true);

      // Test fetchPublishedQuestionsFromSupabase filters strictly by status = 'published'
      const mockQueryChain = {
        eq: vi.fn().mockReturnThis(),
        abortSignal: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockResolvedValue({
          data: [
            {
              id: 'q_pub_1',
              type: 'single_choice',
              status: 'published',
              difficulty: 'easy',
              subject_id: 'subj_1',
              topic_id: 'top_1',
              subtopic: null,
              exam_ids: ['exam_1'],
              language_mode: 'en',
              marks: 4,
              negative_marks: 1,
              tags: [],
              is_sample: false,
              version: 1,
              payload: remoteNewPublished,
              published_at: '2026-11-07T00:00:00Z',
              created_at: '2026-11-07T00:00:00Z',
              updated_at: '2026-11-07T00:00:00Z',
            },
          ],
          error: null,
          count: 1,
        }),
      };

      setSupabaseClientForTesting({
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue(mockQueryChain),
        }),
      } as never);

      const page = await fetchPublishedQuestionsFromSupabase({ page: 1, pageSize: 10 });
      expect(mockQueryChain.eq).toHaveBeenCalledWith('status', 'published');
      expect(mockQueryChain.abortSignal).toHaveBeenCalledWith(expect.any(AbortSignal));
      expect(page.items.length).toBe(1);
      expect(page.items[0].status).toBe('published');
    });
  });

  describe('6. PostgreSQL Migrations & Row Level Security Verification', () => {
    it('defines normalized schema and enables RLS with auth.uid() ownership across all tables', () => {
      const schemaSql = fs.readFileSync(
        path.resolve('supabase/migrations/20261107000001_initial_zustudy_schema.sql'),
        'utf-8',
      );
      const rlsSql = fs.readFileSync(
        path.resolve('supabase/migrations/20261107000002_rls_and_security_policies.sql'),
        'utf-8',
      );

      const expectedTables = [
        'profiles',
        'academic_profiles',
        'user_preferences',
        'user_subjects',
        'user_subject_topics',
        'timetable_blocks',
        'study_sessions',
        'study_goals',
        'mission_instances',
        'quiz_attempts',
        'mistake_notebook_entries',
        'saved_questions',
        'revision_schedules',
        'xp_transactions',
        'gamification_profiles',
        'notification_records',
        'taxonomy_exams',
        'taxonomy_subjects',
        'taxonomy_topics',
        'questions',
      ];

      for (const table of expectedTables) {
        expect(schemaSql).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`);
        expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
      }

      expect(rlsSql).toContain('auth.uid() = user_id');
      expect(rlsSql).toContain("USING (status = 'published')");
      expect(rlsSql).not.toContain('USING (true)');
    });
  });
});
