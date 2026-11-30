import { describe, expect, it, beforeEach, vi } from 'vitest';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';

// Legacy Admin Center fixtures exercise the local-development demo pathway.
// Do not leak these synthetic users into a configured Supabase project.
// Authoritative RPC authorization is tested separately with a mocked server.
vi.mock('@/lib/supabase/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/supabase/client')>();
  return {
    ...actual,
    isSupabaseConfigured: vi.fn(() => false),
    getSupabaseClient: vi.fn(() => null),
  };
});
import {
  ALLOWLISTED_ADMIN_EMAILS,
  isAllowlistedAdminEmail,
  normalizeEmail,
  verifyAdminStatus,
} from '@/services/admin/adminAuthService';
import {
  fetchAdminAuditLogs,
  logAdminAction,
} from '@/services/admin/adminAuditService';
import {
  fetchAdminStudentDetail,
  fetchAdminStudents,
  updateStudentAcademicProfile,
} from '@/services/admin/adminUserRepository';
import {
  mobileMoreNavItems,
  secondaryNavItems,
} from '@/app/navigation';
import { ROUTES } from '@/lib/constants/routes';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';

describe('ZUSTUDY Admin Center & Security Authorization', () => {
  beforeEach(() => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(false);
    vi.mocked(getSupabaseClient).mockReturnValue(null);
    useAdminStore.setState({
      isAdmin: false,
      adminRole: null,
      adminEmail: null,
      adminUserId: null,
      isCheckingAuth: false,
      error: null,
    });
    useAuthStore.setState({
      status: 'local_only',
      user: null,
    });
  });

  describe('Part 1: Remove Question Bank Studio from Student Navigation', () => {
    it('does not include Question Bank Studio in student secondary navigation', () => {
      const qbItem = secondaryNavItems.find(
        (item) =>
          item.route === ROUTES.adminQuestionBank ||
          item.route.includes('question-bank') ||
          (item.labelKey as string) === 'nav.questionBank',
      );
      expect(qbItem).toBeUndefined();
    });

    it('does not include Question Bank Studio in mobile more drawer navigation', () => {
      const qbItem = mobileMoreNavItems.find(
        (item) =>
          item.route === ROUTES.adminQuestionBank ||
          item.route.includes('question-bank') ||
          (item.labelKey as string) === 'nav.questionBank',
      );
      expect(qbItem).toBeUndefined();
    });
  });

  describe('Part 2: Authoritative Allowlisted Administrator Verification', () => {
    it('contains strictly the single authorized super-admin email address', () => {
      expect(ALLOWLISTED_ADMIN_EMAILS).toEqual([
        'sharshitsingh007@gmail.com',
      ]);
    });

    it('normalizes emails with whitespace trimming and lowercasing', () => {
      expect(normalizeEmail('  SharshitSingh007@GMAIL.COM  ')).toBe(
        'sharshitsingh007@gmail.com',
      );
      expect(isAllowlistedAdminEmail('  sharshitsingh007@gmail.com ')).toBe(true);
      expect(isAllowlistedAdminEmail('  sharshitsingh015@gmail.com ')).toBe(false);
      expect(isAllowlistedAdminEmail('random.student@example.com')).toBe(false);
      expect(isAllowlistedAdminEmail('')).toBe(false);
      expect(isAllowlistedAdminEmail(null)).toBe(false);
    });

    it('grants local development admin status to a verified allowlisted demo user', async () => {
      useAuthStore.setState({
        status: 'authenticated',
        user: {
          id: 'admin-uuid-007',
          email: 'sharshitsingh007@gmail.com',
          fullName: 'Harshit Singh',
          avatarUrl: null,
          emailVerified: true,
          provider: 'email',
          createdAt: new Date().toISOString(),
          lastSignInAt: new Date().toISOString(),
        },
      });

      const res = await verifyAdminStatus();
      expect(res.isAdmin).toBe(true);
      expect(res.role).toBe('super_admin');
      expect(res.email).toBe('sharshitsingh007@gmail.com');
    });

    it('rejects unverified allowlisted email accounts', async () => {
      useAuthStore.setState({
        status: 'authenticated',
        user: {
          id: 'admin-uuid-unverified',
          email: 'sharshitsingh007@gmail.com',
          fullName: 'Harshit Singh',
          avatarUrl: null,
          emailVerified: false,
          provider: 'email',
          createdAt: new Date().toISOString(),
          lastSignInAt: new Date().toISOString(),
        },
      });

      const res = await verifyAdminStatus();
      expect(res.isAdmin).toBe(false);
      expect(res.role).toBeNull();
    });

    it('rejects non-allowlisted email accounts even if verified', async () => {
      useAuthStore.setState({
        status: 'authenticated',
        user: {
          id: 'student-uuid-999',
          email: 'hacker@malicious.com',
          fullName: 'Normal Student',
          avatarUrl: null,
          emailVerified: true,
          provider: 'email',
          createdAt: new Date().toISOString(),
          lastSignInAt: new Date().toISOString(),
        },
      });

      const res = await verifyAdminStatus();
      expect(res.isAdmin).toBe(false);
      expect(res.role).toBeNull();
    });
  });

  describe('Server-authoritative administrator authorization', () => {
    function simulateSupabaseUser(email: string, confirmed: boolean, rpcAdmin: boolean) {
      vi.mocked(isSupabaseConfigured).mockReturnValue(true);
      const user = {
        id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
        email,
        email_confirmed_at: confirmed ? new Date().toISOString() : null,
      };
      const client = {
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }) },
        rpc: vi.fn((name: string) => Promise.resolve({
          data: name === 'is_admin' ? rpcAdmin : 'super_admin',
          error: null,
        })),
      };
      vi.mocked(getSupabaseClient).mockReturnValue(
        client as unknown as NonNullable<ReturnType<typeof getSupabaseClient>>,
      );
      return client;
    }

    it('authorizes only a confirmed allowlisted user with a positive server RPC', async () => {
      const client = simulateSupabaseUser('sharshitsingh007@gmail.com', true, true);
      const res = await verifyAdminStatus({ force: true });
      expect(res).toMatchObject({ isAdmin: true, role: 'super_admin', status: 'authorized' });
      expect(client.rpc).toHaveBeenCalledWith('is_admin');
      expect(client.rpc).toHaveBeenCalledWith('get_my_admin_role');
    });

    it('denies non-allowlisted email even when server RPC would grant admin', async () => {
      const client = simulateSupabaseUser('someone-else@example.com', true, true);
      const res = await verifyAdminStatus({ force: true });
      expect(res.isAdmin).toBe(false);
      expect(res.status).toBe('unauthorized');
      expect(client.rpc).not.toHaveBeenCalled();
    });

    it('denies allowlisted but unverified email before checking server role', async () => {
      const client = simulateSupabaseUser('sharshitsingh007@gmail.com', false, true);
      const res = await verifyAdminStatus({ force: true });
      expect(res.isAdmin).toBe(false);
      expect(client.rpc).not.toHaveBeenCalled();
    });

    it('denies allowlisted confirmed email if server RPC returns false', async () => {
      simulateSupabaseUser('sharshitsingh007@gmail.com', true, false);
      const res = await verifyAdminStatus({ force: true });
      expect(res.isAdmin).toBe(false);
      expect(res.status).toBe('unauthorized');
    });
  });

  describe('Part 3 & 4: Admin Center Overview & Real Statistics', () => {
    it('loads local development overview metrics and recent activity', async () => {
      useAuthStore.setState({
        status: 'authenticated',
        user: {
          id: 'a4f8892c-0218-4bef-bbb1-431f963fbbdc',
          email: 'sharshitsingh007@gmail.com',
          fullName: 'Harshit Singh',
          avatarUrl: null,
          emailVerified: true,
          provider: 'email',
          createdAt: new Date().toISOString(),
          lastSignInAt: new Date().toISOString(),
        },
      });

      await useAdminStore.getState().loadAdminOverview();
      const state = useAdminStore.getState();

      expect(state.isAdmin).toBe(true);
      expect(state.metrics.totalStudents).toBeGreaterThanOrEqual(1);
      expect(state.metrics.publishedQuestions).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Part 5: Student Directory & Detailed 4-Tab Management', () => {
    it('fetches paginated local demo student list and supports filtering', async () => {
      const res = await fetchAdminStudents({ page: 1, pageSize: 10 });
      expect(res.students.length).toBeGreaterThanOrEqual(1);
      expect(res.students[0]).toHaveProperty('name');
      expect(res.students[0]).toHaveProperty('targetExam');
      expect(res.students[0]).toHaveProperty('profileCompletion');
    });

    it('fetches complete student detail with 4 distinct tabs data', async () => {
      const detail = await fetchAdminStudentDetail('usr-student-001');
      expect(detail).not.toBeNull();
      if (!detail) return;

      // 1. Overview data
      expect(detail.student.name).toBeTruthy();
      expect(detail.student.profileCompletion).toBeGreaterThanOrEqual(0);

      // 2. Academic profile
      expect(detail.academicProfile.educationLevel).toBeTruthy();
      expect(detail.academicProfile.targetExams.length).toBeGreaterThanOrEqual(1);

      // 3. Genuine activity timeline
      expect(Array.isArray(detail.activityTimeline)).toBe(true);
      if (detail.activityTimeline.length > 0) {
        expect(['focus_session', 'manual_session', 'quiz_attempt', 'goal_completed', 'onboarding']).toContain(
          detail.activityTimeline[0].type,
        );
      }

      // 4. Goals and progress
      expect(detail.goalsAndProgress.dailyTargetHours).toBeGreaterThan(0);
    });

    it('enforces mandatory administrative reason when editing academic profile', async () => {
      await expect(
        updateStudentAcademicProfile({
          studentId: 'usr-student-001',
          adminId: 'admin-001',
          adminEmail: 'sharshitsingh007@gmail.com',
          reason: '', // Empty reason should fail
          updates: { studyHoursTarget: 5 },
        }),
      ).rejects.toThrow(/reason is strictly required/i);
    });

    it('successfully updates student academic profile and logs audit event', async () => {
      const beforeLogs = await fetchAdminAuditLogs();
      const initialCount = beforeLogs.length;

      await updateStudentAcademicProfile({
        studentId: 'usr-student-001',
        adminId: 'admin-001',
        adminEmail: 'sharshitsingh007@gmail.com',
        reason: 'Student requested syllabus stream update via support ticket #44',
        updates: { stream: 'Engineering Sciences & Aptitude', studyHoursTarget: 5 },
      });

      const afterLogs = await fetchAdminAuditLogs();
      expect(afterLogs.length).toBeGreaterThan(initialCount);

      const latest = afterLogs[0];
      expect(latest.actionType).toBe('student_profile_update');
      expect(latest.adminEmail).toBe('sharshitsingh007@gmail.com');
      expect(latest.reason).toContain('ticket #44');
    });
  });

  describe('Part 6: Immutable Admin Audit Logging', () => {
    it('creates append-only audit records for privileged actions', async () => {
      const record = await logAdminAction({
        adminId: 'admin-015',
        adminEmail: 'sharshitsingh015@gmail.com',
        actionType: 'question_publish',
        targetType: 'question',
        targetId: 'qst-test-001',
        details: { subject: 'Mathematics', title: 'Calculus Limit Problem' },
        reason: 'Verified mathematical explanation and LaTeX syntax',
      });

      expect(record.id).toBeTruthy();
      expect(record.actionType).toBe('question_publish');
      expect(record.adminEmail).toBe('sharshitsingh015@gmail.com');

      const logs = await fetchAdminAuditLogs({ actionType: 'question_publish' });
      expect(logs.some((l) => l.targetId === 'qst-test-001')).toBe(true);
    });
  });

  describe('Part 7: Question Bank Preservation & Practice Availability', () => {
    it('preserves existing question bank and starter questions for student practice', async () => {
      const qbStore = useQuestionBankStore.getState();
      await qbStore.loadQuestionBank();
      if (qbStore.questions.length === 0) {
        await qbStore.seedSampleQuestions('published');
      }

      const state = useQuestionBankStore.getState();
      expect(state.questions.length).toBeGreaterThanOrEqual(24);
      expect(state.analytics.publishedCount).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Part 8: Admin Authorization Lifecycle, Error Recovery & Migration Chain Integrity', () => {
    it('classifies missing migration (PGRST205 / PGRST202), permission denied (42501), and timeout errors', async () => {
      const { classifySupabaseAdminError } = await import('@/services/admin/adminAuthService');

      const missingTable = classifySupabaseAdminError({
        code: 'PGRST205',
        message: "Could not find the table 'public.admin_roles' in the schema cache",
      });
      expect(missingTable.code).toBe('migration_missing');

      const missingFn = classifySupabaseAdminError({
        code: 'PGRST202',
        message: 'Could not find the function public.is_admin without parameters in the schema cache',
      });
      expect(missingFn.code).toBe('migration_missing');

      const rlsDenied = classifySupabaseAdminError({
        code: '42501',
        message: 'new row violates row-level security policy',
      });
      expect(rlsDenied.code).toBe('permission_denied');

      const timedOut = classifySupabaseAdminError(new Error('Verification timed out'));
      expect(timedOut.code).toBe('timeout');
    });

    it('prevents infinite mount/unmount verification loop when loadAdminOverview runs after authorization', async () => {
      useAuthStore.setState({
        status: 'authenticated',
        user: {
          id: 'admin-uuid-007',
          email: 'sharshitsingh007@gmail.com',
          fullName: 'Harshit Singh',
          avatarUrl: null,
          emailVerified: true,
          provider: 'email',
          createdAt: new Date().toISOString(),
          lastSignInAt: new Date().toISOString(),
        },
      });

      // Step 1: Initial guard check
      const isAllowed = await useAdminStore.getState().checkAdminStatus();
      expect(isAllowed).toBe(true);
      expect(useAdminStore.getState().authCheckStatus).toBe('authorized');
      expect(useAdminStore.getState().isCheckingAuth).toBe(false);

      // Track if isCheckingAuth ever flips back to true during loadAdminOverview()
      let toggledCheckingAuthTrue = false;
      const unsubscribe = useAdminStore.subscribe((state) => {
        if (state.isCheckingAuth) {
          toggledCheckingAuthTrue = true;
        }
      });

      await useAdminStore.getState().loadAdminOverview();
      unsubscribe();

      expect(toggledCheckingAuthTrue).toBe(false);
      expect(useAdminStore.getState().isAdmin).toBe(true);
      expect(useAdminStore.getState().authCheckStatus).toBe('authorized');
    });

    it('denies ordinary student sharsendra@gmail.com and sets status to unauthorized', async () => {
      useAuthStore.setState({
        status: 'authenticated',
        user: {
          id: 'student-sharsendra',
          email: 'sharsendra@gmail.com',
          fullName: 'Sharsendra Student',
          avatarUrl: null,
          emailVerified: true,
          provider: 'email',
          createdAt: new Date().toISOString(),
          lastSignInAt: new Date().toISOString(),
        },
      });

      const isAllowed = await useAdminStore.getState().checkAdminStatus();
      expect(isAllowed).toBe(false);
      expect(useAdminStore.getState().isAdmin).toBe(false);
      expect(useAdminStore.getState().authCheckStatus).toBe('unauthorized');
    });

    it('verifies all 74 chronological Supabase migrations, 97 public tables, and dependency order', async () => {
      const fs = await import('node:fs');
      const path = await import('node:path');

      const configPath = path.resolve(process.cwd(), 'supabase/config.toml');
      expect(fs.existsSync(configPath)).toBe(true);
      const configToml = fs.readFileSync(configPath, 'utf-8');
      expect(configToml).toContain('project_id = "ytdkzdjlpnqzkaafeaqi"');

      const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
      const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
      expect(files).toEqual([
        '20261107000001_initial_zustudy_schema.sql',
        '20261107000002_rls_and_security_policies.sql',
        '20261107000003_auth_profile_provisioning_and_rls_hardening.sql',
        '20261107000004_community_circles_and_rooms_schema.sql',
        '20261107000005_community_rls_and_realtime.sql',
        '20261107000006_security_and_rls_audit_fixes.sql',
        '20261109000001_secure_admin_center_and_user_roles.sql',
        '20261113000001_mcq_bank_admin_import.sql',
        '20261113000002_subject_deduplication_and_daily_stories.sql',
        '20261114000001_zustudy_league_and_1v1_knockout.sql',
        '20261114000002_league_question_banks_and_match_lifecycle.sql',
        '20261115000001_unified_study_tracking_and_planner.sql',
        '20261116000001_iq_arena_personal_bests.sql',
        '20261118000001_user_tour_progress.sql',
        '20261119000001_user_membership_entitlements.sql',
        '20261119000002_commerce_monetization_and_zcoins.sql',
        '20261119000003_enable_zcoin_pro_redemption_and_admin_controls.sql',
        '20261119000004_production_security_hardening.sql',
        '20261120000001_data_sync_user_isolation_and_admin_email.sql',
        '20261120000002_production_persistence_tour_league_and_admin_reconciliation.sql',
        '20261120000003_full_backend_recovery_security_matchmaking_community.sql',
        '20261121000001_expire_orphaned_knockout_matches.sql',
        '20261121000002_server_authoritative_knockout.sql',
        '20261121000003_seed_missing_knockout_questions.sql',
        '20261121000004_keep_real_expired_matches_for_scoring.sql',
        '20261121000005_require_complete_server_knockout_questions.sql',
        '20261121000006_do_not_rate_unanswered_knockout_matches.sql',
        '20261121000007_fix_knockout_questions_uuid_nil.sql',
        '20261121000008_fix_knockout_answer_uuid_nil.sql',
        '20261121000009_balance_seeded_knockout_answer_positions.sql',
        '20261121000010_global_student_ids_and_friend_cards.sql',
        '20261121000011_durable_study_room_invitations.sql',
        '20261121000012_shared_season_standings.sql',
        '20261121000013_privacy_aware_global_online_presence.sql',
        '20261121000014_recipient_social_inbox_notifications.sql',
        '20261121000015_room_membership_heartbeats.sql',
        '20261121000016_server_virtual_knockout_scoring.sql',
        '20261121000017_server_verified_season_scoring.sql',
        '20261121000018_secure_knockout_answer_table.sql',
        '20261121000019_seed_seasonal_starter_banks.sql',
        '20261121000020_tier_calibrated_virtual_opponents.sql',
        '20261121000021_expand_bot_identity_pool.sql',
        '20261121000022_user_consistency_snapshots.sql',
        '20261124000001_restore_production_role_privileges.sql',
        '20261124000002_restore_financial_read_privileges.sql',
        '20261124000003_restrict_league_season_activation.sql',
        '20261124000004_restore_league_question_service_grants.sql',
        '20261124000005_name_based_student_ids.sql',
        '20261124000006_seed_120_bilingual_practice_drafts.sql',
        '20261124000007_publish_120_bilingual_practice_AFTER_REVIEW.sql',
        '20261124000008_seed_100_five_subject_practice_DRAFT.sql',
        '20261124000009_publish_100_five_subjects_AFTER_REVIEW.sql',
        '20261124000010_backfill_five_subject_publication_timestamps.sql',
        '20261124000011_dynamic_knockout_generators.sql',
        '20261124000012_dynamic_knockout_match_integration.sql',
        '20261124000013_expand_dynamic_knockout_to_150.sql',
        '20261124000014_dynamic_knockout_admin_and_bot_calibration.sql',
        '20261124000015_dynamic_knockout_versioned_archive.sql',
        '20261125000001_enforce_study_room_membership_at_write_boundary.sql',
        '20261125000002_secure_ranked_league_exams.sql',
        '20261126000001_reconcile_ranked_league_attempts.sql',
        '20261126000002_resumable_ranked_league.sql',
        '20261126000003_publish_weekly_season_47.sql',
        '20261126000004_admin_league_activity.sql',
        '20261126000005_league_early_submit_and_reset.sql',
        '20261126000006_knockout_friend_challenges.sql',
        '20261126000007_verified_email_league_rewards.sql',
        '20261126000008_knockout_matchmaking_rating_band_and_random_window.sql',
        '20261128000001_support_requests.sql',
        '20261128000002_support_account_identity.sql',
        '20261129000001_atomic_razorpay_capture.sql',
        '20261129000002_restore_membership_checkout_privileges.sql',
        '20261130000001_generate_knockout_opponents_per_match.sql',
        '20261130000002_admin_student_workspace.sql',
      ]);

      const migrationVersions = files.map((file) => file.split('_')[0]);
      expect(new Set(migrationVersions).size).toBe(files.length);

      // Track tables created in chronological order and ensure no policy/RLS references a table before creation
      const createdTables = new Set<string>();
      for (const file of files) {
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');

        const createTableRegex = /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.([a-z0-9_]+)/gi;
        let match: RegExpExecArray | null;
        while ((match = createTableRegex.exec(sql)) !== null) {
          createdTables.add(match[1]);
        }

        const enableRlsRegex = /ALTER\s+TABLE\s+public\.([a-z0-9_]+)\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/gi;
        while ((match = enableRlsRegex.exec(sql)) !== null) {
          expect(createdTables.has(match[1])).toBe(true);
        }
      }

      // Exact 97 public tables across all 74 chronological migrations.
      expect(createdTables.size).toBe(97);
      expect(Array.from(createdTables).sort()).toEqual([
        'academic_profiles',
        'admin_audit_logs',
        'admin_roles',
        'coin_ledger',
        'coin_reward_configurations',
        'coin_wallets',
        'commerce_settings',
        'community_moderation_actions',
        'community_profiles',
        'community_reports',
        'coupon_campaigns',
        'coupon_codes',
        'coupon_redemptions',
        'coupon_reservation_holds',
        'daily_subject_stories',
        'daily_subject_targets',
        'friend_requests',
        'friendships',
        'gamification_profiles',
        'iq_arena_personal_bests',
        'knockout_friend_invites',
        'knockout_v2_config',
        'knockout_v2_match_sets',
        'league_attempt_reset_audit',
        'league_match_answers',
        'league_match_participants',
        'league_match_results',
        'league_matches',
        'league_opponent_response_events',
        'league_participations',
        'league_profiles',
        'league_question_banks',
        'league_question_options',
        'league_question_translations',
        'league_questions',
        'league_rating_history',
        'league_scheduled_batches',
        'league_season_leaderboard',
        'league_season_questions',
        'league_season_reward_snapshots',
        'league_seasons',
        'league_secure_exam_sessions',
        'league_upload_batches',
        'matchmaking_queue',
        'membership_payment_records',
        'membership_periods',
        'membership_plans',
        'membership_price_history',
        'membership_prices',
        'membership_promotions',
        'membership_purchase_orders',
        'mission_instances',
        'mistake_notebook_entries',
        'notification_records',
        'payment_webhook_events',
        'profiles',
        'questions',
        'quiz_attempts',
        'referral_attributions',
        'referral_rewards',
        'revision_schedules',
        'reward_redemption_transactions',
        'saved_questions',
        'social_inbox_notifications',
        'study_activity_records',
        'study_circle_goals',
        'study_circle_invitations',
        'study_circle_join_requests',
        'study_circle_members',
        'study_circle_messages',
        'study_circles',
        'study_goals',
        'study_room_invitations',
        'study_room_member_heartbeats',
        'study_room_members',
        'study_room_messages',
        'study_room_sessions',
        'study_rooms',
        'study_sessions',
        'support_requests',
        'taxonomy_exams',
        'taxonomy_subjects',
        'taxonomy_topics',
        'timetable_blocks',
        'user_blocks',
        'user_membership_entitlements',
        'user_module_snapshots',
        'user_preferences',
        'user_referral_codes',
        'user_reward_inventory',
        'user_subject_topics',
        'user_subjects',
        'user_tour_progress',
        'virtual_opponents',
        'xp_transactions',
        'zcoin_reward_catalog',
        'zustudy_user_presence',
      ]);
    });

    it('detects zero self-recursive RLS policies and verifies SECURITY DEFINER membership helpers', async () => {
      const fs = await import('node:fs');
      const path = await import('node:path');
      const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
      const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

      for (const file of files) {
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
        const policyRegex = /CREATE\s+POLICY\s+([a-z0-9_]+)\s+ON\s+public\.([a-z0-9_]+)([\s\S]*?);/gi;
        let match: RegExpExecArray | null;
        while ((match = policyRegex.exec(sql)) !== null) {
          const policyName = match[1];
          const tableName = match[2];
          const policyBody = match[3];
          const selfSelectRegex = new RegExp(`FROM\\s+public\\.${tableName}\\b`, 'i');
          expect(
            selfSelectRegex.test(policyBody),
            `Policy ${policyName} on public.${tableName} in ${file} must not recursively query public.${tableName}`,
          ).toBe(false);
        }
      }

      const mig005 = fs.readFileSync(
        path.join(migrationsDir, '20261107000005_community_rls_and_realtime.sql'),
        'utf-8',
      );
      expect(mig005).toContain(
        'CREATE OR REPLACE FUNCTION public.current_user_is_room_member(p_room_id UUID)',
      );
      expect(mig005).toContain(
        'CREATE OR REPLACE FUNCTION public.current_user_is_joined_room_member(p_room_id UUID)',
      );
      expect(mig005).not.toContain('CREATE OR REPLACE FUNCTION public.is_room_member(');
      expect(mig005).not.toContain('CREATE OR REPLACE FUNCTION public.is_joined_room_member(');

      const mig006 = fs.readFileSync(
        path.join(migrationsDir, '20261107000006_security_and_rls_audit_fixes.sql'),
        'utf-8',
      );
      expect(mig006).toContain(
        'CREATE OR REPLACE FUNCTION public.current_user_has_restricted_circle_membership(p_circle_id UUID)',
      );
      expect(mig006).toContain(
        'CREATE OR REPLACE FUNCTION public.current_user_has_removed_room_membership(p_room_id UUID)',
      );
      expect(mig006).toContain('NOT public.current_user_has_restricted_circle_membership(circle_id)');
      expect(mig006).toContain('NOT public.current_user_has_removed_room_membership(room_id)');
    });

    it('ensures every CREATE POLICY across all migrations is guarded by DROP POLICY IF EXISTS', async () => {
      const fs = await import('node:fs');
      const path = await import('node:path');
      const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
      const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

      for (const file of files) {
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
        const createPolicyRegex = /CREATE\s+POLICY\s+([a-z0-9_]+)\s+ON\s+public\.([a-z0-9_]+)/gi;
        let match: RegExpExecArray | null;
        while ((match = createPolicyRegex.exec(sql)) !== null) {
          const policyName = match[1];
          const tableName = match[2];
          const dropStatement = `DROP POLICY IF EXISTS ${policyName} ON public.${tableName};`;
          expect(
            sql.includes(dropStatement),
            `Missing "${dropStatement}" before CREATE POLICY in ${file}`,
          ).toBe(true);
        }
      }
    });

    it('verifies obsolete trigger wrapper is removed and consolidated bundle matches the migrations exactly', async () => {
      const fs = await import('node:fs');
      const path = await import('node:path');
      const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
      const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

      const adminMigration = fs.readFileSync(
        path.join(migrationsDir, '20261109000001_secure_admin_center_and_user_roles.sql'),
        'utf-8',
      );
      expect(adminMigration).not.toContain(
        'CREATE OR REPLACE FUNCTION public.handle_allowlisted_admin_provisioning()',
      );
      expect(adminMigration).toContain(
        'CREATE OR REPLACE FUNCTION public.handle_new_user_admin_check()',
      );
      expect(adminMigration).toContain('EXECUTE FUNCTION public.handle_new_user_admin_check()');
      expect(adminMigration).toContain('sharshitsingh007@gmail.com');
      expect(adminMigration).toContain('sharshitsingh015@gmail.com');

      const concatenated = files
        .map((file) => fs.readFileSync(path.join(migrationsDir, file), 'utf-8'))
        .join('');
      const bundlePath = path.resolve(
        process.cwd(),
        'docs/deployment/supabase_full_migration_bundle.sql',
      );
      expect(fs.existsSync(bundlePath)).toBe(true);
      const bundleContent = fs.readFileSync(bundlePath, 'utf-8');
      expect(bundleContent).toBe(concatenated);

      const verifyPath = path.resolve(
        process.cwd(),
        'docs/deployment/supabase_post_migration_verification.sql',
      );
      expect(fs.existsSync(verifyPath)).toBe(true);
      const verifyContent = fs.readFileSync(verifyPath, 'utf-8');
      expect(verifyContent).toContain('current_user_has_restricted_circle_membership');
      expect(verifyContent).toContain('current_user_has_removed_room_membership');
    });
  });
});


