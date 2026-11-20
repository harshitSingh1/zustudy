import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setSupabaseClientForTesting } from '@/lib/supabase/client';
import {
  authService,
  buildSafeCallbackUrl,
  clearAuthRateLimitsForTesting,
  ensureAuthenticatedProfile,
  validateInternalRedirectPath,
} from '@/services/auth/authService';
import {
  cleanupAuthSessionListener,
  initializeAuthSessionListener,
} from '@/services/auth/authSessionManager';
import { getCurrentSession } from '@/features/auth/services/session';
import { useAuthStore } from '@/store/useAuthStore';
import { syncEngine } from '@/services/sync/syncEngine';
import { applySyncOperationToSupabase } from '@/services/repositories/supabase/supabaseEntityAdapter';
import { createSyncOperation } from '@/services/sync/syncQueue';
import { scanLocalStudentData } from '@/services/migration/localDataScanner';
import {
  buildMigrationPlanPreview,
  detectLocalDataOwnershipConflict,
} from '@/services/migration/migrationPlanner';
import {
  clearMigrationCheckpoint,
  executeLocalToCloudMigration,
  saveMigrationCheckpoint,
} from '@/services/migration/migrationExecutor';
import { subjectRepository } from '@/services/repositories';

function createMockSupabaseUser(overrides?: {
  id?: string;
  email?: string;
  fullName?: string;
  confirmed?: boolean;
}) {
  const confirmedAt =
    overrides?.confirmed === false ? null : '2026-11-07T01:00:00.000Z';
  return {
    id: overrides?.id ?? 'uuid-student-a',
    email: overrides?.email ?? 'student.a@example.com',
    email_confirmed_at: confirmedAt,
    confirmed_at: confirmedAt,
    created_at: '2026-11-07T00:00:00.000Z',
    last_sign_in_at: '2026-11-07T02:00:00.000Z',
    user_metadata: {
      full_name: overrides?.fullName ?? 'Aarav Sharma',
    },
    app_metadata: {
      provider: 'email',
    },
  };
}

describe('Prompt 22 — Secure Authentication, User Ownership & API Security Tests', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    clearAuthRateLimitsForTesting();
    clearMigrationCheckpoint();
    cleanupAuthSessionListener();
    useAuthStore.getState().resetForTesting();
    setSupabaseClientForTesting(null);
    await syncEngine.clearOutbox();
    syncEngine.setActiveAuthenticatedUser(null);
  });

  describe('1. Supabase Authentication Flows (Signup, Login, OTP, OAuth, Recovery)', () => {
    it('supports signup with verification-pending state when email confirmation is enabled', async () => {
      const mockSignUp = vi.fn().mockResolvedValue({
        data: {
          user: createMockSupabaseUser({ confirmed: false }),
          session: null,
        },
        error: null,
      });

      setSupabaseClientForTesting({
        auth: { signUp: mockSignUp },
      } as never);

      const res = await useAuthStore.getState().signUpWithEmail({
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'StrongPassword123!',
      });

      expect(res.status).toBe('email_verification_required');
      expect(useAuthStore.getState().status).toBe('email_verification_required');
      expect(useAuthStore.getState().pendingVerificationEmail).toBe(
        'aarav@example.com',
      );
    });

    it('supports login success, invalid credentials handling, and unverified email handling', async () => {
      const mockSignIn = vi
        .fn()
        .mockResolvedValueOnce({
          data: { user: null, session: null },
          error: {
            code: 'invalid_credentials',
            message: 'Invalid login credentials',
          },
        })
        .mockResolvedValueOnce({
          data: { user: null, session: null },
          error: {
            code: 'email_not_confirmed',
            message: 'Email not confirmed',
          },
        })
        .mockResolvedValueOnce({
          data: {
            user: createMockSupabaseUser({ id: 'uuid-user-login-1' }),
            session: {
              access_token: 'secret-jwt-never-stored-in-ui',
              user: createMockSupabaseUser({ id: 'uuid-user-login-1' }),
            },
          },
          error: null,
        });

      setSupabaseClientForTesting({
        auth: { signInWithPassword: mockSignIn },
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: { id: 'uuid-user-login-1' }, error: null }),
            }),
          }),
        }),
      } as never);

      await expect(
        useAuthStore.getState().signInWithPassword({
          email: 'user1@example.com',
          password: 'wrong',
        }),
      ).rejects.toThrow(/Invalid email or password/i);

      clearAuthRateLimitsForTesting();
      await expect(
        useAuthStore.getState().signInWithPassword({
          email: 'unverified@example.com',
          password: 'correctPassword123',
        }),
      ).rejects.toThrow(/verify your email/i);
      expect(useAuthStore.getState().status).toBe('email_verification_required');

      clearAuthRateLimitsForTesting();
      const user = await useAuthStore.getState().signInWithPassword({
        email: 'verified@example.com',
        password: 'correctPassword123',
      });
      expect(user.id).toBe('uuid-user-login-1');
      expect(useAuthStore.getState().status).toBe('authenticated');
      // Verify raw access token is never stored in useAuthStore state
      expect(JSON.stringify(useAuthStore.getState())).not.toContain(
        'secret-jwt-never-stored-in-ui',
      );
    });

    it('verifies 6-digit OTP and enforces resend cooldown rate limiting', async () => {
      const mockVerifyOtp = vi.fn().mockResolvedValue({
        data: {
          user: createMockSupabaseUser({ id: 'uuid-otp-user' }),
          session: { user: createMockSupabaseUser({ id: 'uuid-otp-user' }) },
        },
        error: null,
      });
      const mockResend = vi.fn().mockResolvedValue({ data: {}, error: null });

      setSupabaseClientForTesting({
        auth: {
          verifyOtp: mockVerifyOtp,
          resend: mockResend,
        },
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: { id: 'uuid-otp-user' }, error: null }),
            }),
          }),
        }),
      } as never);

      // Invalid non-6-digit OTP is rejected before hitting network
      await expect(
        useAuthStore.getState().verifyEmailOtp({
          email: 'aarav@example.com',
          token: '12ab',
        }),
      ).rejects.toThrow(/6 digits/i);

      // Valid 6-digit OTP succeeds and updates store to authenticated
      const verifiedUser = await useAuthStore.getState().verifyEmailOtp({
        email: 'aarav@example.com',
        token: '482910',
        type: 'signup',
      });
      expect(verifiedUser.id).toBe('uuid-otp-user');
      expect(mockVerifyOtp).toHaveBeenCalledWith({
        email: 'aarav@example.com',
        token: '482910',
        type: 'email',
      });
      expect(useAuthStore.getState().status).toBe('authenticated');

      // Resend OTP works once, then enforces 30s cooldown on immediate retry
      const resendRes = await useAuthStore.getState().resendVerificationOtp({
        email: 'aarav@example.com',
      });
      expect(resendRes.cooldownSeconds).toBe(30);

      await expect(
        useAuthStore.getState().resendVerificationOtp({
          email: 'aarav@example.com',
        }),
      ).rejects.toThrow(/wait/i);
    });

    it('initiates Google OAuth with safe internal redirect URLs and supports password recovery/update', async () => {
      const mockSignInWithOAuth = vi.fn().mockResolvedValue({
        data: { url: 'https://accounts.google.com/o/oauth2/v2/auth' },
        error: null,
      });
      const mockResetPassword = vi.fn().mockResolvedValue({ data: {}, error: null });
      const mockUpdateUser = vi.fn().mockResolvedValue({
        data: { user: createMockSupabaseUser({ id: 'uuid-recovered-user' }) },
        error: null,
      });

      setSupabaseClientForTesting({
        auth: {
          signInWithOAuth: mockSignInWithOAuth,
          resetPasswordForEmail: mockResetPassword,
          getSession: vi.fn().mockResolvedValue({
            data: {
              session: { user: createMockSupabaseUser({ id: 'uuid-recovered-user' }) },
            },
            error: null,
          }),
          updateUser: mockUpdateUser,
        },
      } as never);

      const originalFetch = window.fetch;
      const fetchSpy = vi.fn();
      window.fetch = fetchSpy as unknown as typeof window.fetch;
      try {
        const oauthRes = await useAuthStore.getState().signInWithGoogle({
          redirectPath: 'https://evil-attacker.example.com/phish',
        });
        expect(oauthRes.provider).toBe('google');
        // Callback URL sent to Supabase stays cleanly at /auth/callback without query params
        expect(oauthRes.redirectTo).toMatch(/\/auth\/callback$/);
        expect(oauthRes.redirectTo).not.toContain('evil-attacker');
        // External intended destination must be sanitized back to /app/dashboard
        expect(oauthRes.intendedDestination).toBe('/app/dashboard');
        // Must never pre-fetch the OAuth authorize URL (avoids duplicate GoTrue redirects)
        expect(fetchSpy).not.toHaveBeenCalled();
      } finally {
        window.fetch = originalFetch;
      }

      const recoveryRes = await useAuthStore.getState().requestPasswordRecovery({
        email: 'student@example.com',
      });
      expect(recoveryRes.cooldownSeconds).toBe(30);

      const updated = await useAuthStore.getState().updatePassword({
        newPassword: 'UpdatedStrongPassword99!',
      });
      expect(updated.id).toBe('uuid-recovered-user');
    });
  });

  describe('2. Session Restoration, Expiry, Listener Deduplication & Redirect Validation', () => {
    it('restores sessions, handles session expiry, deduplicates listeners, and validates redirect paths', async () => {
      expect(validateInternalRedirectPath('/app/timetable?view=week')).toBe(
        '/app/timetable?view=week',
      );
      expect(validateInternalRedirectPath('https://malicious.site/steal')).toBe(
        '/app/dashboard',
      );
      expect(validateInternalRedirectPath('//malicious.site/steal')).toBe(
        '/app/dashboard',
      );
      expect(validateInternalRedirectPath('javascript:alert(1)')).toBe(
        '/app/dashboard',
      );
      expect(validateInternalRedirectPath('/login')).toBe('/app/dashboard');
      expect(buildSafeCallbackUrl('/app/subjects')).toContain('/app/subjects');

      const unsubscribeSpy = vi.fn();
      const onAuthStateChangeSpy = vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: unsubscribeSpy } },
      });

      setSupabaseClientForTesting({
        auth: {
          getSession: vi.fn().mockResolvedValue({
            data: {
              session: { user: createMockSupabaseUser({ id: 'uuid-restored-1' }) },
            },
            error: null,
          }),
          onAuthStateChange: onAuthStateChangeSpy,
        },
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: { id: 'uuid-restored-1' }, error: null }),
            }),
          }),
        }),
      } as never);

      // Calling initializeAuthSessionListener multiple times only subscribes once
      const unsub1 = initializeAuthSessionListener();
      const unsub2 = initializeAuthSessionListener();
      expect(onAuthStateChangeSpy).toHaveBeenCalledTimes(1);
      unsub1();
      unsub2();
      expect(unsubscribeSpy).toHaveBeenCalledTimes(1);

      await useAuthStore.getState().initialize();
      expect(useAuthStore.getState().status).toBe('authenticated');
      expect(getCurrentSession()?.mode).toBe('authenticated');
      expect(getCurrentSession()?.userId).toBe('uuid-restored-1');

      // Session expiry pauses cloud access and sets session_expired state
      useAuthStore.getState().markSessionExpired();
      expect(useAuthStore.getState().status).toBe('session_expired');
      expect(getCurrentSession()).toBeNull();

      // Student can explicitly re-enter local-only workspace to keep studying offline
      useAuthStore.getState().enterLocalWorkspace();
      expect(getCurrentSession()?.mode).toBe('demo');
    });
  });

  describe('3. Idempotent Profile Provisioning & Strict Ownership Enforcement', () => {
    it('provisions missing profile tied to user.id and never overwrites existing user-edited display names', async () => {
      const insertSpy = vi.fn().mockResolvedValue({ error: null });
      const maybeSingleSpy = vi
        .fn()
        .mockResolvedValueOnce({ data: null, error: null })
        .mockResolvedValueOnce({
          data: {
            id: 'uuid-user-prof-1',
            display_name: 'Custom Edited Student Name',
            avatar_id: 'av_1',
          },
          error: null,
        });

      setSupabaseClientForTesting({
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: maybeSingleSpy,
            }),
          }),
          insert: insertSpy,
        }),
      } as never);

      const userSummary = {
        id: 'uuid-user-prof-1',
        email: 'prof@example.com',
        fullName: 'OAuth Metadata Name',
        avatarUrl: null,
        emailVerified: true,
        provider: 'google' as const,
        createdAt: '2026-11-07T00:00:00Z',
        lastSignInAt: '2026-11-07T00:00:00Z',
      };

      // First call creates missing profile row
      await ensureAuthenticatedProfile(userSummary);
      expect(insertSpy).toHaveBeenCalledTimes(1);
      expect(insertSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'uuid-user-prof-1',
          display_name: 'OAuth Metadata Name',
        }),
      );

      // Second call sees existing profile and does NOT overwrite it
      await ensureAuthenticatedProfile(userSummary);
      expect(insertSpy).toHaveBeenCalledTimes(1);
    });

    it('enforces authenticated user_id on all outbound repository operations and rejects demo/empty IDs', async () => {
      const upsertPayloads: Array<{ table: string; row: Record<string, unknown> }> = [];

      setSupabaseClientForTesting({
        from: vi.fn((table: string) => ({
          upsert: vi.fn(async (row: Record<string, unknown>) => {
            upsertPayloads.push({ table, row });
            return { error: null };
          }),
        })),
      } as never);

      // Rejects demo-student
      await expect(
        applySyncOperationToSupabase(
          createSyncOperation({
            entityType: 'subject',
            entityId: 'subj_1',
            operationType: 'CREATE',
            payload: { id: 'subj_1', userId: 'attacker-spoofed-id', name: 'Physics' },
          }),
          'demo-student',
        ),
      ).rejects.toThrow(/authenticated user session is required/i);

      // Overwrites spoofed client userId with verified session userId ('verified-uuid-a')
      await applySyncOperationToSupabase(
        createSyncOperation({
          entityType: 'subject',
          entityId: 'subj_1',
          operationType: 'CREATE',
          payload: {
            id: 'subj_1',
            userId: 'attacker-spoofed-id',
            subjectKey: 'physics',
            name: 'Physics',
            category: 'competitive',
            iconKey: 'Atom',
            colorKey: 'sky',
            priority: 'high',
            difficulty: 'hard',
            dailyTargetMinutes: 60,
            examIds: [],
            isActive: true,
            isCustom: true,
            displayOrder: 1,
            source: 'user',
            createdAt: '2026-11-07T00:00:00Z',
            updatedAt: '2026-11-07T00:00:00Z',
          },
        }),
        'verified-uuid-a',
      );

      expect(upsertPayloads).toHaveLength(1);
      expect(upsertPayloads[0]?.table).toBe('user_subjects');
      expect(upsertPayloads[0]?.row.user_id).toBe('verified-uuid-a');
    });
  });

  describe('4. Account-Switch Outbox Quarantine & Local-to-Cloud Ownership Conflict Protection', () => {
    it('prevents User A queued outbox operations from being uploaded under User B session', async () => {
      syncEngine.setActiveAuthenticatedUser('uuid-user-a');
      await syncEngine.trackMutation('subject', 'subj_a_private', 'CREATE', {
        id: 'subj_a_private',
        name: 'User A Private Subject',
      });

      const uploadedByUserB: string[] = [];
      // Switch active session to User B
      syncEngine.setActiveAuthenticatedUser('uuid-user-b');
      await syncEngine.trackMutation('goal', 'goal_b_private', 'CREATE', {
        id: 'goal_b_private',
        title: 'User B Goal',
      });

      const res = await syncEngine.processOutbox({
        authenticatedUserId: 'uuid-user-b',
        executorOverride: async (op, uid) => {
          uploadedByUserB.push(`${uid}:${op.entityId}`);
        },
      });

      // Only User B's operation was uploaded; User A's operation was held back!
      expect(uploadedByUserB).toEqual(['uuid-user-b:goal_b_private']);
      expect(res.appliedCount).toBe(1);
      expect(res.skippedOwnershipMismatchCount).toBe(1);
      expect(res.remainingCount).toBe(1);
      expect(res.connectionStatus).toBe('conflict_attention');
    });

    it('detects local data ownership conflicts across accounts and blocks automatic migration', async () => {
      await subjectRepository.saveSubject({
        name: 'Physical Chemistry',
        category: 'competitive',
        iconKey: 'FlaskConical',
        colorKey: 'sky',
        priority: 'high',
        difficulty: 'hard',
        dailyTargetMinutes: 90,
      });

      // Simulate previous migration checkpoint belonging to User A
      saveMigrationCheckpoint({
        userId: 'uuid-owner-user-a',
        completedSteps: ['subjects'],
        migratedRecordIds: ['subjects:subj_1'],
        lastUpdatedAt: '2026-11-07T00:00:00Z',
        isComplete: true,
      });

      const scan = await scanLocalStudentData();
      const conflict = detectLocalDataOwnershipConflict(
        scan,
        'uuid-different-user-b',
        'uuid-owner-user-a',
      );
      expect(conflict.detected).toBe(true);
      expect(conflict.previousOwnerUserId).toBe('uuid-owner-user-a');

      const preview = buildMigrationPlanPreview(
        scan,
        'uuid-different-user-b',
        'uuid-owner-user-a',
      );
      expect(preview.ownershipConflict.detected).toBe(true);
      expect(preview.isReadyToExecute).toBe(false);

      // Automatic migration for User B is blocked
      const blockedMigration = await executeLocalToCloudMigration({
        authenticatedUserId: 'uuid-different-user-b',
        scanReport: scan,
      });
      expect(blockedMigration.success).toBe(false);
      expect(blockedMigration.status).toBe('ownership_conflict');
    });

    it('guards account deletion with confirmation phrase and honest server-function reporting', async () => {
      await expect(
        authService.requestAccountDeletion({
          confirmationPhrase: 'wrong phrase',
          exportLocalBackupFirst: false,
        }),
      ).rejects.toThrow(/DELETE MY ACCOUNT/i);

      const honestRes = await authService.requestAccountDeletion({
        confirmationPhrase: 'DELETE MY ACCOUNT',
        exportLocalBackupFirst: false,
      });
      expect(honestRes.status).toBe('server_function_unavailable');
      expect(honestRes.message).toContain('delete-user-account');
    });
  });

  describe('5. SQL Migration 003 RLS Audit & Secret Leakage Verification', () => {
    it('verifies SQL Migration 003 provisions profiles securely, enforces ownership immutability, and prevents self-admin promotion', () => {
      const migration003 = fs.readFileSync(
        path.resolve(
          'supabase/migrations/20261107000003_auth_profile_provisioning_and_rls_hardening.sql',
        ),
        'utf-8',
      );

      expect(migration003).toContain('CREATE OR REPLACE FUNCTION public.handle_new_auth_user()');
      expect(migration003).toContain('SECURITY DEFINER');
      expect(migration003).toContain('SET search_path = public');
      expect(migration003).toContain(
        'REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC;',
      );
      expect(migration003).toContain('ON CONFLICT (id) DO NOTHING');
      expect(migration003).toContain('CREATE OR REPLACE FUNCTION public.prevent_user_ownership_mutation()');
      expect(migration003).toContain('fk_timetable_blocks_user_subject');
      expect(migration003).toContain('fk_study_sessions_user_subject');
      expect(migration003).toContain('CREATE TABLE IF NOT EXISTS public.admin_roles');
      expect(migration003).toContain('ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;');
      expect(migration003).toContain('CREATE OR REPLACE FUNCTION public.is_trusted_admin()');
    });

    it('verifies .env.example contains only safe placeholders and no service_role secrets', () => {
      const envExample = fs.readFileSync(path.resolve('.env.example'), 'utf-8');
      expect(envExample).toContain('VITE_SUPABASE_URL=');
      expect(envExample).toContain('VITE_SUPABASE_ANON_KEY=');
      expect(envExample).not.toContain('SUPABASE_SERVICE_ROLE_KEY=');
      expect(envExample).not.toContain('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9');
    });

    it('verifies public/_headers allows Cloudflare Web Analytics safely without wildcard script-src', () => {
      const headersContent = fs.readFileSync(
        path.resolve('public/_headers'),
        'utf-8',
      );
      expect(headersContent).toContain('https://static.cloudflareinsights.com');
      expect(headersContent).toContain('https://cloudflareinsights.com');
      expect(headersContent).not.toMatch(/script-src[^;]*\*/);
    });
  });
});
