import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_USER_ID } from '@/lib/constants/app';
import * as supabaseClientModule from '@/lib/supabase/client';
import {
  gamificationRepository,
  iqArenaPersonalBestsStore,
  iqArenaRepository,
  onboardingRepository,
  syncOutboxStore,
} from '@/services/repositories';
import { seedLocalProfileIdentityIfEmpty } from '@/services/auth/authService';
import { createDefaultPersonalizationProfile } from '@/services/gamification/rewardEngine';
import { isValidUuid } from '@/services/repositories/local/localIqArenaRepository';
import {
  leagueParticipationsStore,
  leagueProfilesStore,
  leagueRepository,
} from '@/services/league/leagueRepository';
import {
  applyUserStorageNamespaceAndSyncReset,
  resetAllStudentStoresForIdentityTransition,
} from '@/services/storage/userSessionReset';
import {
  buildScopedStorageKey,
  getActiveStorageUserNamespace,
  setActiveStorageUserNamespace,
} from '@/services/storage/versionedStore';
import {
  recordBelongsToLocalUser,
  resolveEffectiveStudentUserId,
} from '@/services/student/localUserOwnership';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useIqArenaStore } from '@/store/useIqArenaStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { communityRepository } from '@/features/community/repositories/communityRepository';
import type {
  StudentOnboardingProfile,
  StudentPersonalizationProfile,
  UnlockedAchievementRecord,
  XpTransactionRecord,
} from '@/types/domain';
import type { AuthenticatedUserSummary } from '@/services/auth/authService';

const ACCOUNT_A_ID = '11111111-1111-4111-8111-111111111111';
const ACCOUNT_B_ID = 'd9cf44ed-b3ca-4dd7-9b92-300b7bc76eae';

function makeAuthUser(
  id: string,
  fullName: string,
  email: string,
): AuthenticatedUserSummary {
  const now = '2026-11-20T00:00:00.000Z';
  return {
    id,
    email,
    fullName,
    avatarUrl: null,
    emailVerified: true,
    provider: 'google',
    createdAt: now,
    lastSignInAt: now,
  };
}

function makeCompletedOnboardingProfile(
  userId: string,
  fullName: string,
): StudentOnboardingProfile {
  const now = '2026-11-19T12:00:00.000Z';
  return {
    id: userId,
    userId,
    source: 'user',
    fullName,
    displayName: fullName,
    avatarKey: 'scholar_indigo',
    preferredLanguage: 'en',
    timezone: 'Asia/Kolkata',
    exploringExaminations: false,
    examinations: [
      {
        id: 'exam-upsc-cse',
        examKey: 'upsc_cse',
        name: 'UPSC CSE',
        category: 'upsc_psc',
        targetYear: 2027,
        isPrimary: true,
      },
    ],
    education: {
      type: 'college',
      educationStage: 'college',
      institutionName: 'Delhi University',
      academicSubjects: ['Polity', 'History'],
      coachingSchedule: [],
    },
    subjects: [
      {
        id: 'subj-polity',
        subjectKey: 'polity',
        name: 'Indian Polity',
        category: 'competitive',
        iconKey: 'scale',
        colorKey: 'sky',
        priority: 'high',
        difficulty: 'medium',
        examIds: ['exam-upsc-cse'],
        isCustom: false,
      },
    ],
    availability: {
      wakeUpTime: '06:00',
      sleepTime: '23:00',
      preferredPeriods: ['morning', 'evening'],
      dailyAvailableMinutes: 480,
      availableDays: [1, 2, 3, 4, 5, 6, 7],
      fixedCommitments: [],
    },
    preferences: {
      sessionDurationMinutes: 50,
      breakDurationMinutes: 10,
      learningStyles: ['practice_questions', 'books_notes'],
      studyEnvironment: 'quiet',
    },
    goals: {
      dailyStudyMinutes: 480,
      weeklyStudyMinutes: 3360,
      primaryGoal: 'crack_exam',
      personalMotivation: 'Discipline beats motivation every day.',
      challenges: ['consistency'],
    },
    onboardingCompleted: true,
    onboardingCompletedAt: now,
    createdAt: now,
    updatedAt: now,
  };
}

function setActiveAuthenticatedAccount(
  user: AuthenticatedUserSummary | null,
): void {
  useAuthStore.setState({
    user,
    status: user ? 'authenticated' : 'unauthenticated',
  });
}

describe('Account Isolation, Data Sync, Avatar Persistence & Migration Security', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveStorageUserNamespace(null);
    setActiveAuthenticatedAccount(null);
    useMembershipStore.getState().resetMembershipToGuest();
    communityRepository.resetAllForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    setActiveStorageUserNamespace(null);
    setActiveAuthenticatedAccount(null);
  });

  describe('1. Strict Account Isolation (Account A vs. Brand-New Google Account B)', () => {
    it('isolates all user-scoped localStorage, Zustand stores, League, IQ Arena, and Study Rooms across account switches', async () => {
      // Sign in as Account A and seed rich production-like student data
      const accountA = makeAuthUser(
        ACCOUNT_A_ID,
        'Harshit Singh (Primary)',
        'primary@zustudy.xyz',
      );
      setActiveAuthenticatedAccount(accountA);
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);
      await resetAllStudentStoresForIdentityTransition(ACCOUNT_A_ID);

      expect(getActiveStorageUserNamespace()).toBe(ACCOUNT_A_ID);
      expect(resolveEffectiveStudentUserId()).toBe(ACCOUNT_A_ID);

      // 1a. Onboarding profile (100% completed)
      await onboardingRepository.saveProfile(
        makeCompletedOnboardingProfile(ACCOUNT_A_ID, 'Harshit Singh (Primary)'),
      );

      // 1b. Gamification XP (1,911 XP) + 18 unlocked achievements + custom avatar
      const txList: XpTransactionRecord[] = [
        {
          id: 'tx-a-1',
          userId: ACCOUNT_A_ID,
          eventId: 'evt-a-1',
          eventType: 'focus_session_completed',
          category: 'focus',
          sourceEntityId: 'sess-a-1',
          description: 'Deep focus mastery',
          baseXp: 1200,
          bonusXp: 0,
          totalXp: 1200,
          localDateKey: '2026-11-18',
          awardedAt: '2026-11-18T10:00:00.000Z',
        },
        {
          id: 'tx-a-2',
          userId: ACCOUNT_A_ID,
          eventId: 'evt-a-2',
          eventType: 'achievement_unlocked',
          category: 'achievements',
          sourceEntityId: 'ach-pack',
          description: '18 Achievements unlocked',
          baseXp: 711,
          bonusXp: 0,
          totalXp: 711,
          localDateKey: '2026-11-19',
          awardedAt: '2026-11-19T10:00:00.000Z',
        },
      ];
      await gamificationRepository.saveLedger(txList, ACCOUNT_A_ID);

      const achievementsA: UnlockedAchievementRecord[] = Array.from(
        { length: 18 },
        (_, i) => ({
          achievementId: `ach_${i + 1}`,
          userId: ACCOUNT_A_ID,
          unlockedAt: '2026-11-19T08:00:00.000Z',
          xpAwarded: 25,
        }),
      );
      await gamificationRepository.saveUnlockedAchievements(
        achievementsA,
        ACCOUNT_A_ID,
      );

      const defaultProfileA = createDefaultPersonalizationProfile(
        'Harshit Singh (Primary)',
      );
      const customProfileA: StudentPersonalizationProfile = {
        ...defaultProfileA,
        userId: ACCOUNT_A_ID,
        avatarId: 'avatar_sage_pro',
        avatar: {
          ...defaultProfileA.avatar,
          backgroundStyle: 'cosmic_odyssey',
          hairStyle: 'pro_cyber_fade',
          accessory: 'royal_scholar_brooch',
          frameId: 'frame_cosmic_nebula',
        },
        equippedTitleId: 'title_scholar',
        updatedAt: '2026-11-19T15:00:00.000Z',
      };
      await gamificationRepository.savePersonalizationProfile(customProfileA);

      // 1c. League profile (`harshitsingh117`, rating 430, 5W/29L/0D)
      leagueProfilesStore.write([
        {
          userId: ACCOUNT_A_ID,
          studentId: 'harshitsingh117',
          rating: 430,
          tier: 'Learner',
          wins: 5,
          losses: 29,
          draws: 0,
          createdAt: '2026-11-01T00:00:00.000Z',
          updatedAt: '2026-11-19T00:00:00.000Z',
        },
      ]);

      // 1d. IQ Arena personal best
      await iqArenaRepository.evaluateAndUpsertPersonalBest(
        {
          gameKey: 'speed_math',
          modeKey: 'time_attack',
          configurationKey: '60s_standard',
          score: 48,
          streak: 14,
          accuracy: 96,
          timeMs: 1250,
        },
        ACCOUNT_A_ID,
      );

      // 1e. Community Study Room
      communityRepository.getOrCreateProfile(
        ACCOUNT_A_ID,
        'Harshit Singh (Primary)',
      );
      const createdRoomA = communityRepository.createRoom(ACCOUNT_A_ID, {
        name: 'UPSC Morning Polity Sprint',
        description: 'Daily focused polity revision room',
        subjectOrExam: 'Polity',
        visibility: 'public',
        roomType: 'public',
        accessPolicy: 'open',
        maxParticipants: 8,
        sessionDurationMinutes: 60,
        focusDurationMinutes: 50,
        breakDurationMinutes: 10,
        chatEnabled: true,
      });
      expect(isValidUuid(createdRoomA.room.id)).toBe(true);

      // 1f. Pending sync outbox item for Account A
      syncOutboxStore.write([
        {
          id: 'op-a-1',
          entityType: 'profile',
          entityId: ACCOUNT_A_ID,
          operationType: 'UPDATE',
          localVersion: 1,
          timestamp: '2026-11-19T16:00:00.000Z',
          idempotencyKey: 'idem-a-1',
          payload: { fullName: 'Harshit Singh (Primary)' },
          status: 'pending',
          retryCount: 0,
          ownerUserId: ACCOUNT_A_ID,
        },
      ]);

      // ============================================================
      // SWITCH TO BRAND-NEW GOOGLE ACCOUNT B (d9cf44ed-b3ca-4dd7-9b92-300b7bc76eae)
      // ============================================================
      const accountB = makeAuthUser(
        ACCOUNT_B_ID,
        'Harshit Singh',
        'newgoogle@gmail.com',
      );
      setActiveAuthenticatedAccount(accountB);
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_B_ID);
      await resetAllStudentStoresForIdentityTransition(ACCOUNT_B_ID);

      expect(getActiveStorageUserNamespace()).toBe(ACCOUNT_B_ID);
      expect(resolveEffectiveStudentUserId()).toBe(ACCOUNT_B_ID);

      // Strict ownership helper rejects Account A's UUID under Account B's session
      expect(recordBelongsToLocalUser(ACCOUNT_A_ID, ACCOUNT_B_ID)).toBe(false);
      expect(recordBelongsToLocalUser(ACCOUNT_A_ID, DEMO_USER_ID)).toBe(false);
      expect(recordBelongsToLocalUser(ACCOUNT_B_ID, ACCOUNT_B_ID)).toBe(true);

      // Account B sees ZERO Account A onboarding profile
      const profileB = await onboardingRepository.getProfile(ACCOUNT_B_ID);
      expect(profileB).toBeNull();

      // Account B sees ZERO Account A XP or achievements
      const ledgerB = await gamificationRepository.getLedger(ACCOUNT_B_ID);
      const achievementsB =
        await gamificationRepository.getUnlockedAchievements(ACCOUNT_B_ID);
      expect(ledgerB).toHaveLength(0);
      expect(achievementsB).toHaveLength(0);

      // Account B sees ZERO Account A avatar customization
      const personalizationB =
        await gamificationRepository.getPersonalizationProfile(ACCOUNT_B_ID);
      expect(personalizationB.avatarId).not.toBe('avatar_sage_pro');
      expect(personalizationB.avatar.backgroundStyle).not.toBe(
        'cosmic_odyssey',
      );

      // Account B sees ZERO Account A league profiles / participations
      expect(leagueProfilesStore.read() ?? []).toHaveLength(0);
      expect(leagueParticipationsStore.read() ?? []).toHaveLength(0);

      // Account B sees ZERO Account A IQ Arena personal bests
      const bestsB = await iqArenaRepository.getPersonalBests(ACCOUNT_B_ID);
      expect(bestsB).toHaveLength(0);

      // Account B sees ZERO Account A Study Rooms
      const roomsB = communityRepository.listMyRooms(ACCOUNT_B_ID);
      expect(
        [...roomsB.createdRooms, ...roomsB.joinedRooms].some(
          (r) => r.name === 'UPSC Morning Polity Sprint',
        ),
      ).toBe(false);

      // Account B sees ZERO Account A outbox operations
      expect(syncOutboxStore.read() ?? []).toHaveLength(0);

      // ============================================================
      // SWITCH BACK TO ACCOUNT A -> VERIFY ACCOUNT A DATA IS INTACT
      // ============================================================
      setActiveAuthenticatedAccount(accountA);
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);
      await resetAllStudentStoresForIdentityTransition(ACCOUNT_A_ID);

      const restoredProfileA =
        await onboardingRepository.getProfile(ACCOUNT_A_ID);
      expect(restoredProfileA?.fullName).toBe('Harshit Singh (Primary)');
      expect(restoredProfileA?.onboardingCompleted).toBe(true);

      const restoredLedgerA =
        await gamificationRepository.getLedger(ACCOUNT_A_ID);
      const totalXpA = restoredLedgerA.reduce((sum, tx) => sum + tx.totalXp, 0);
      expect(totalXpA).toBe(1911);

      const restoredAchievementsA =
        await gamificationRepository.getUnlockedAchievements(ACCOUNT_A_ID);
      expect(restoredAchievementsA).toHaveLength(18);

      const restoredPersonalizationA =
        await gamificationRepository.getPersonalizationProfile(ACCOUNT_A_ID);
      expect(restoredPersonalizationA.avatar.backgroundStyle).toBe(
        'cosmic_odyssey',
      );
      expect(restoredPersonalizationA.avatar.accessory).toBe(
        'royal_scholar_brooch',
      );

      const restoredLeagueA = leagueProfilesStore.read() ?? [];
      expect(restoredLeagueA[0]?.studentId).toBe('harshitsingh117');
      expect(restoredLeagueA[0]?.rating).toBe(430);

      const restoredBestsA =
        await iqArenaRepository.getPersonalBests(ACCOUNT_A_ID);
      expect(restoredBestsA.length).toBeGreaterThanOrEqual(1);
      expect(
        restoredBestsA.some(
          (b) =>
            b.gameKey === 'speed_math' &&
            b.configurationKey === '60s_standard' &&
            b.bestScore === 48,
        ),
      ).toBe(true);

      const restoredRoomsA = communityRepository.listMyRooms(ACCOUNT_A_ID);
      expect(
        [...restoredRoomsA.createdRooms, ...restoredRoomsA.joinedRooms].some(
          (r) => r.name === 'UPSC Morning Polity Sprint',
        ),
      ).toBe(true);
    });
  });

  describe('2. XP, Achievements & Avatar Persistence (Symptom A & Avatar Auto-Reset Fix)', () => {
    it('retains Supabase-pulled UUID XP transactions and achievements even when repositories are queried with DEMO_USER_ID', async () => {
      const accountA = makeAuthUser(
        ACCOUNT_A_ID,
        'Harshit Singh',
        'harshit@zustudy.xyz',
      );
      setActiveAuthenticatedAccount(accountA);
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);

      await gamificationRepository.saveLedger(
        [
          {
            id: 'tx-remote-1',
            userId: ACCOUNT_A_ID,
            eventId: 'evt-remote-1',
            eventType: 'focus_session_completed',
            category: 'focus',
            sourceEntityId: 'fs-1',
            description: 'Pulled from Supabase',
            baseXp: 1911,
            bonusXp: 0,
            totalXp: 1911,
            localDateKey: '2026-11-18',
            awardedAt: '2026-11-18T09:00:00.000Z',
          },
        ],
        ACCOUNT_A_ID,
      );

      await gamificationRepository.saveUnlockedAchievements(
        [
          {
            achievementId: 'first_focus_session',
            userId: ACCOUNT_A_ID,
            unlockedAt: '2026-11-18T09:00:00.000Z',
            xpAwarded: 50,
          },
        ],
        ACCOUNT_A_ID,
      );

      // Legacy callers passing DEMO_USER_ID must still receive the active user's UUID rows
      const ledgerViaAlias = await gamificationRepository.getLedger(DEMO_USER_ID);
      const achievementsViaAlias =
        await gamificationRepository.getUnlockedAchievements(DEMO_USER_ID);

      expect(ledgerViaAlias).toHaveLength(1);
      expect(ledgerViaAlias[0]?.totalXp).toBe(1911);
      expect(achievementsViaAlias).toHaveLength(1);
      expect(achievementsViaAlias[0]?.achievementId).toBe('first_focus_session');
    });

    it('seedLocalProfileIdentityIfEmpty preserves existing custom avatar and does NOT bump updatedAt', async () => {
      const accountA = makeAuthUser(
        ACCOUNT_A_ID,
        'Harshit Singh',
        'harshit@zustudy.xyz',
      );
      setActiveAuthenticatedAccount(accountA);
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);

      const originalUpdatedAt = '2026-11-10T08:00:00.000Z';
      const defaultP = createDefaultPersonalizationProfile('Student');
      const savedProfile: StudentPersonalizationProfile = {
        ...defaultP,
        userId: ACCOUNT_A_ID,
        displayName: 'Student',
        avatar: {
          ...defaultP.avatar,
          backgroundStyle: 'grandmaster_gold',
          hairStyle: 'wavy_part',
        },
        updatedAt: originalUpdatedAt,
      };
      const persistedBeforeSeed =
        await gamificationRepository.savePersonalizationProfile(savedProfile);
      const beforeUpdatedAt = persistedBeforeSeed.updatedAt;

      seedLocalProfileIdentityIfEmpty('Harshit Singh', ACCOUNT_A_ID);

      const scopedKey = buildScopedStorageKey(
        'gamification.profile',
        'user',
        ACCOUNT_A_ID,
      );
      const raw = JSON.parse(window.localStorage.getItem(scopedKey) ?? '{}') as {
        data?: StudentPersonalizationProfile;
      };

      expect(raw.data?.displayName).toBe('Harshit Singh');
      expect(raw.data?.avatar?.backgroundStyle).toBe('grandmaster_gold');
      expect(raw.data?.avatar?.hairStyle).toBe('wavy_part');
      // Critical: passive name seeding MUST NOT bump updatedAt
      expect(raw.data?.updatedAt).toBe(beforeUpdatedAt);
    });

    it('does not strip custom avatar equipment during hydrateAndSync before membership finishes hydrating', async () => {
      const accountA = makeAuthUser(
        ACCOUNT_A_ID,
        'Harshit Singh',
        'harshit@zustudy.xyz',
      );
      setActiveAuthenticatedAccount(accountA);
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);

      // Membership is explicitly NOT hydrated yet for ACCOUNT_A_ID
      useMembershipStore.setState({
        isHydrated: false,
      });

      const defaultP = createDefaultPersonalizationProfile('Harshit Singh');
      const customProfile: StudentPersonalizationProfile = {
        ...defaultP,
        userId: ACCOUNT_A_ID,
        avatar: {
          ...defaultP.avatar,
          backgroundStyle: 'cosmic_odyssey',
          accessory: 'royal_scholar_brooch',
          frameId: 'frame_cosmic_nebula',
        },
        equippedProfileThemeId: 'theme_midnight_pro',
        updatedAt: '2026-11-19T10:00:00.000Z',
      };
      await gamificationRepository.savePersonalizationProfile(customProfile);

      await useGamificationStore.getState().hydrateAndSync({
        emitNotifications: false,
      });

      const hydratedProfile = useGamificationStore.getState().profile;
      expect(hydratedProfile.avatar.backgroundStyle).toBe('cosmic_odyssey');
      expect(hydratedProfile.avatar.accessory).toBe('royal_scholar_brooch');
      expect(hydratedProfile.avatar.frameId).toBe('frame_cosmic_nebula');
      expect(hydratedProfile.equippedProfileThemeId).toBe('theme_midnight_pro');
    });
  });

  describe('3. Competitive League, IQ Arena & Study Rooms Sync (Symptom B & C)', () => {
    it('leagueRepository.ensureLeagueProfile adopts existing remote Supabase league_profiles row instead of generating a random studentId', async () => {
      const accountA = makeAuthUser(
        ACCOUNT_A_ID,
        'Harshit Singh',
        'harshit@zustudy.xyz',
      );
      setActiveAuthenticatedAccount(accountA);
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);

      // Mock Supabase client returning the canonical remote league_profiles row
      const maybeSingleMock = vi.fn().mockResolvedValue({
        data: {
          user_id: ACCOUNT_A_ID,
          student_id: 'harshitsingh117',
          rating: 430,
          tier: 'Learner',
          wins: 5,
          losses: 29,
          draws: 0,
          created_at: '2026-11-01T00:00:00.000Z',
          updated_at: '2026-11-19T12:00:00.000Z',
        },
        error: null,
      });

      const eqMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock });
      const selectMock = vi.fn().mockReturnValue({ eq: eqMock });
      const fromMock = vi.fn().mockReturnValue({ select: selectMock });

      vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(
        true,
      );
      vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue({
        from: fromMock,
      } as unknown as ReturnType<typeof supabaseClientModule.getSupabaseClient>);

      const profile = await leagueRepository.ensureLeagueProfile({
        userId: ACCOUNT_A_ID,
        displayName: 'Harshit Singh',
      });

      expect(profile.studentId).toBe('harshitsingh117');
      expect(profile.rating).toBe(430);
      expect(profile.tier).toBe('Learner');
      expect(profile.wins).toBe(5);
      expect(profile.losses).toBe(29);
      expect(profile.draws).toBe(0);
    });

    it('localIqArenaRepository generates RFC-4122 UUIDs (never iqpb_...) and tags XP with active auth UUID', async () => {
      const accountA = makeAuthUser(
        ACCOUNT_A_ID,
        'Harshit Singh',
        'harshit@zustudy.xyz',
      );
      setActiveAuthenticatedAccount(accountA);
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);

      const upsertResult = await iqArenaRepository.evaluateAndUpsertPersonalBest(
        {
          gameKey: 'sequence_rush',
          modeKey: 'standard',
          configurationKey: 'overall',
          score: 320,
          streak: 9,
          level: 11,
        },
        ACCOUNT_A_ID,
      );

      expect(upsertResult.isNewBest).toBe(true);
      expect(isValidUuid(upsertResult.record.id)).toBe(true);
      expect(upsertResult.record.id.startsWith('iqpb_')).toBe(false);
      expect(upsertResult.record.userId).toBe(ACCOUNT_A_ID);

      // Verify store-level recordCompletedRun tags XP transaction with ACCOUNT_A_ID (not DEMO_USER_ID)
      iqArenaPersonalBestsStore.write([]);
      await useIqArenaStore.getState().recordCompletedRun({
        gameKey: 'grid_recall',
        modeKey: 'standard',
        configurationKey: 'overall',
        score: 210,
        streak: 6,
        level: 7,
      });

      const ledger = await gamificationRepository.getLedger(ACCOUNT_A_ID);
      const iqTx = ledger.find(
        (tx) =>
          tx.sourceEntityId.includes('grid_recall') ||
          tx.description.toLowerCase().includes('iq') ||
          tx.eventId.includes('iq_arena'),
      );
      expect(iqTx).toBeDefined();
      expect(iqTx?.userId).toBe(ACCOUNT_A_ID);
      expect(iqTx?.userId).not.toBe(DEMO_USER_ID);
    });
  });

  describe('4. Migration 20261120000001 Static Security & Non-Destructive Safety Audit', () => {
    it('enforces admin RBAC, auth.uid() guards, SECURITY DEFINER search_path, and contains zero destructive SQL', () => {
      const migrationPath = path.resolve(
        process.cwd(),
        'supabase/migrations/20261120000001_data_sync_user_isolation_and_admin_email.sql',
      );
      const sql = fs.readFileSync(migrationPath, 'utf8');

      // Security & RBAC invariants
      expect(sql).toContain('public.get_admin_user_emails');
      expect(sql).toContain('public.is_admin()');
      expect(sql).toContain("ERRCODE = '42501'");
      expect(sql).toContain('SECURITY DEFINER');
      expect(sql).toContain('SET search_path = public, auth');
      expect(sql).toContain('public.record_knockout_match_result');
      expect(sql).toContain('v_uid <> p_participant_one_id');
      expect(sql).toContain('public.record_league_participation');
      expect(sql).toContain('v_uid <> p_user_id');

      // Non-destructive guarantees (evaluated against executable SQL, excluding `--` comments)
      const executableSql = sql
        .split('\n')
        .map((line) => line.replace(/--.*$/, ''))
        .join('\n');
      expect(executableSql).not.toMatch(/(?:^|;)\s*DROP\s+TABLE\b/im);
      expect(executableSql).not.toMatch(/(?:^|;)\s*TRUNCATE\b/im);
      expect(executableSql).not.toMatch(/(?:^|;)\s*DELETE\s+FROM\b/im);

      // Commerce kill switches must never be enabled in this migration
      expect(sql).not.toMatch(/COMMERCE_LIVE_ENABLED\s*=\s*true/i);
      expect(sql).not.toMatch(/RAZORPAY_INTERNATIONAL_ENABLED\s*=\s*true/i);
      expect(sql).not.toMatch(/ENABLE_SUBSCRIPTION_COIN_REDEMPTION\s*=\s*true/i);
    });
  });
});
