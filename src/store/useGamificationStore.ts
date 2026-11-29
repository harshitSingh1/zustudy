import { create } from 'zustand';
import { useUnreadRewardsStore } from '@/store/useUnreadRewardsStore';
import { notify } from '@/components/ui/notify';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { getAuthenticatedSupabaseUserId, getSupabaseClient } from '@/lib/supabase/client';
import { ROUTES } from '@/lib/constants/routes';
import { formatLocalDateKey } from '@/services/analytics/dateRangeUtils';
import { normalizeAndSplitSessions } from '@/services/analytics/studyTimeAggregator';
import { evaluateAllGoals } from '@/services/consistency/goalProgressEngine';
import { computeAuthoritativeStreakAndConsistency } from '@/services/consistency/streakEngine';
import { synchronizeAndProcessGamificationState } from '@/services/gamification/gamificationEventProcessor';
import { computeLevelProgressionSnapshot } from '@/services/gamification/levelEngine';
import {
  createDefaultAvatarConfig,
  createDefaultPersonalizationProfile,
  evaluateUnlockedRewards,
  hasProAvatarCosmeticsInConfig,
  isAvatarItemUnlocked,
  isEnvironmentUnlocked,
  isProExclusiveRewardId,
  sanitizePersonalizationEquipment,
  VIRTUAL_STUDY_ENVIRONMENTS,
} from '@/services/gamification/rewardEngine';
import { hasPermanentCosmeticOwnershipSync } from '@/services/commerce/commerceRepository';
import { useMembershipStore } from '@/store/useMembershipStore';
import { resolveProWelcomeProfile } from '@/services/gamification/proWelcomeFrame';
import {
  consistencyRepository,
  focusSessionRepository,
  gamificationRepository,
  goalRepository,
  missionRepository,
  onboardingRepository,
  quizAttemptRepository,
  revisionRepository,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import { resolveEffectiveStudentUserId } from '@/services/student/localUserOwnership';
import { syncEngine } from '@/services/sync/syncEngine';
import type {
  EvaluatedAchievementItem,
  EvaluatedRewardItem,
  GamificationAnalyticsSummary,
  GamificationUserPreferences,
  LevelProgressionSnapshot,
  LevelUpCelebrationPayload,
  MotivationalNotificationItem,
  StudentAvatarConfig,
  StudentPersonalizationProfile,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  VirtualStudyEnvironmentDefinition,
  VirtualStudyEnvironmentId,
  XpTransactionRecord,
} from '@/types/domain';

interface GamificationStoreState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  ledger: XpTransactionRecord[];
  unlockedAchievements: UnlockedAchievementRecord[];
  evaluatedAchievements: EvaluatedAchievementItem[];
  unlockedRewards: UnlockedRewardRecord[];
  evaluatedRewards: EvaluatedRewardItem[];
  levelSnapshot: LevelProgressionSnapshot;
  profile: StudentPersonalizationProfile;
  pendingLevelUpCelebration: LevelUpCelebrationPayload | null;
  analyticsSummary: GamificationAnalyticsSummary | null;
  error: string | null;

  hydrateAndSync: (options?: {
    referenceDateKey?: string;
    emitNotifications?: boolean;
  }) => Promise<void>;
  reconcileProWelcomeFrame: () => Promise<void>;
  acknowledgeLevelUp: () => Promise<void>;
  saveAvatarCustomization: (
    avatar: StudentAvatarConfig,
  ) => Promise<{ ok: boolean; error?: string; pendingSync?: boolean }>;
  resetAvatarToDefault: () => Promise<StudentAvatarConfig>;
  equipReward: (rewardId: string) => Promise<{ ok: boolean; error?: string }>;
  unequipReward: (rewardId: string) => Promise<void>;
  equipStudyEnvironment: (
    environmentId: VirtualStudyEnvironmentId,
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleShowcaseAchievement: (achievementId: string) => Promise<void>;
  updatePersonalizationProfile: (
    patch: Partial<
      Pick<
        StudentPersonalizationProfile,
        'displayName' | 'bioStatus' | 'academicFocus' | 'favoriteSubjectIds'
      >
    >,
  ) => Promise<StudentPersonalizationProfile>;
  updateGamificationPreferences: (
    patch: Partial<GamificationUserPreferences>,
  ) => Promise<GamificationUserPreferences>;
  getActiveEnvironment: () => VirtualStudyEnvironmentDefinition;
}

const initialProfile = createDefaultPersonalizationProfile();
const initialLevelSnapshot = computeLevelProgressionSnapshot(0);

export const useGamificationStore = create<GamificationStoreState>()(
  (set, get) => ({
    status: 'idle',
    ledger: [],
    unlockedAchievements: [],
    evaluatedAchievements: [],
    unlockedRewards: [],
    evaluatedRewards: [],
    levelSnapshot: initialLevelSnapshot,
    profile: initialProfile,
    pendingLevelUpCelebration: null,
    analyticsSummary: null,
    error: null,

    async hydrateAndSync(options) {
      const todayDateKey =
        options?.referenceDateKey || formatLocalDateKey(new Date());
      const emitNotifications = Boolean(options?.emitNotifications);

      if (get().status === 'idle') {
        set({ status: 'loading', error: null });
      }

      try {
        const activeUserId = resolveEffectiveStudentUserId();
        const [
          sessions,
          quizAttempts,
          notebookEntries,
          revisionSchedules,
          timetableBlocks,
          goals,
          missions,
          subjectsWithMetrics,
          consistencyPrefs,
          comebackState,
          onboardingProfile,
          existingLedger,
          existingUnlockedAchievements,
          existingUnlockedRewards,
          storedProfile,
          storedNotifications,
        ] = await Promise.all([
          focusSessionRepository.getRecordedSessions(),
          quizAttemptRepository.getAll(),
          revisionRepository.getNotebookEntries(),
          revisionRepository.getSchedules(),
          timetableRepository.getMasterBlocks(),
          goalRepository.getGoals(activeUserId),
          missionRepository.getAllMissions(activeUserId),
          subjectRepository.getSubjectsWithMetrics(activeUserId),
          consistencyRepository.getPreferences(activeUserId),
          consistencyRepository.getComebackState(activeUserId),
          onboardingRepository.getProfile(activeUserId),
          gamificationRepository.getLedger(activeUserId),
          gamificationRepository.getUnlockedAchievements(activeUserId),
          gamificationRepository.getUnlockedRewards(activeUserId),
          gamificationRepository.getPersonalizationProfile(activeUserId),
          consistencyRepository.getNotifications(activeUserId),
        ]);

        const subjects = subjectsWithMetrics.map((m) => m.subject);
        const topics = subjectsWithMetrics.flatMap((m) => m.topics);
        const allValidSlices = normalizeAndSplitSessions(
          sessions,
          todayDateKey,
        );

        const evaluatedGoals = evaluateAllGoals({
          goals,
          allValidSlices,
          topics,
          referenceDateKey: todayDateKey,
        });

        const streakSummary = computeAuthoritativeStreakAndConsistency({
          allValidSlices,
          referenceDateKey: todayDateKey,
          preferences: consistencyPrefs,
          comebackState,
          goals,
          profile: onboardingProfile,
        });

        const syncRes = synchronizeAndProcessGamificationState({
          sessions,
          quizAttempts,
          notebookEntries,
          revisionSchedules,
          timetableBlocks,
          goals,
          evaluatedGoals,
          missions,
          subjects,
          topics,
          streakSummary,
          comebackState,
          existingLedger,
          existingUnlockedAchievements,
          existingUnlockedRewards,
          profile: storedProfile,
          todayDateKey,
        });

        if (resolveEffectiveStudentUserId() !== activeUserId) return;
        // Persist newly added transactions, achievements, or rewards under the active user
        if (syncRes.newlyAddedTransactions.length > 0) {
          await gamificationRepository.saveLedger(syncRes.ledger, activeUserId);
        }
        if (
          syncRes.newlyUnlockedAchievements.length > 0 ||
          syncRes.unlockedAchievements.length !==
            existingUnlockedAchievements.length
        ) {
          await gamificationRepository.saveUnlockedAchievements(
            syncRes.unlockedAchievements,
            activeUserId,
          );
        }
        if (
          syncRes.newlyUnlockedRewards.length > 0 ||
          syncRes.unlockedRewards.length !== existingUnlockedRewards.length
        ) {
          await gamificationRepository.saveUnlockedRewards(
            syncRes.unlockedRewards,
            activeUserId,
          );
        }

        // Only sanitize Pro-gated cosmetics once membership status has hydrated for this user
        // so custom avatars never reset during initial login hydration!
        const membershipState = useMembershipStore.getState();
        const isMembershipReady =
          activeUserId === DEMO_USER_ID ||
          (membershipState.isHydrated &&
            membershipState.record.userId === activeUserId);

        const sanitizedProfile = isMembershipReady
          ? sanitizePersonalizationEquipment(
              storedProfile,
              syncRes.evaluatedRewards,
            )
          : storedProfile;

        try {
          for (const tx of syncRes.newlyAddedTransactions) {
            await syncEngine.trackMutation(
              'xp_transaction',
              tx.eventId,
              'CREATE',
              { ...tx, userId: activeUserId } as unknown as Record<string, unknown>,
            );
          }
          // Fresh browsers may evaluate achievements before the cloud
          // personalization profile has finished hydrating. Never publish
          // the synthetic epoch-dated starter avatar as a full profile update.
          const hasEstablishedLocalPersonalization =
            Number.isFinite(Date.parse(storedProfile.updatedAt ?? '')) &&
            Date.parse(storedProfile.updatedAt ?? '') > 0;
          if (
            hasEstablishedLocalPersonalization &&
            (
              syncRes.newlyUnlockedAchievements.length > 0 ||
              syncRes.newlyUnlockedRewards.length > 0 ||
              syncRes.unlockedAchievements.length !== existingUnlockedAchievements.length ||
              syncRes.unlockedRewards.length !== existingUnlockedRewards.length
            )
          ) {
            await syncEngine.trackMutation(
              'gamification_profile',
              activeUserId,
              'UPDATE',
              {
                personalization: { ...sanitizedProfile, userId: activeUserId },
                unlockedAchievements: syncRes.unlockedAchievements,
                unlockedRewards: syncRes.unlockedRewards,
                updatedAt:
                  sanitizedProfile.updatedAt &&
                  Date.parse(sanitizedProfile.updatedAt) > 0
                    ? sanitizedProfile.updatedAt
                    : new Date().toISOString(),
              },
            );
          }
        } catch {
          // Non-fatal offline sync queue enqueue
        }

        if (resolveEffectiveStudentUserId() !== activeUserId) return;
        const achievementKeys = syncRes.unlockedAchievements.flatMap(a => [`achievement:${a.achievementId}`, `badge:${a.achievementId}`]);
        const rewardKeys = syncRes.evaluatedRewards.filter(r => r.isUnlocked && r.definition.unlockRule.kind !== 'starter' && r.definition.category !== 'study_environment').map(r => `reward:${r.definition.id}`);
        const freshKeys = [
          ...syncRes.newlyUnlockedAchievements.flatMap(a => [`achievement:${a.definition.id}`, `badge:${a.definition.id}`]),
          ...syncRes.newlyUnlockedRewards.filter(r => r.category !== 'study_environment').map(r => `reward:${r.id}`),
        ];
        useUnreadRewardsStore.getState().reconcile(activeUserId, [...achievementKeys, ...rewardKeys], freshKeys);
        // Send newly earned achievements to the main notification inbox as well.
        if (syncRes.newlyUnlockedAchievements.length && sanitizedProfile.preferences.achievementNotificationsEnabled) {
          try {
            const { useNotificationStore } = await import('@/store/useNotificationStore');
            if (resolveEffectiveStudentUserId() !== activeUserId) return;
            await useNotificationStore.getState().addAchievementUnlocks(activeUserId, syncRes.newlyUnlockedAchievements.map(a => ({
              id: a.definition.id, name: a.definition.name, xp: a.definition.xpReward,
            })));
          } catch { /* notification failure must not discard earned progress */ }
        }
        if (resolveEffectiveStudentUserId() !== activeUserId) return;
        // Emit deduplicated notifications when enabled
        if (
          emitNotifications &&
          sanitizedProfile.preferences.achievementNotificationsEnabled
        ) {
          const existingNotifKeys = new Set(
            storedNotifications.map((n) => n.eventKey),
          );
          const newNotifications: MotivationalNotificationItem[] = [];
          const nowIso = new Date().toISOString();

          for (const ach of syncRes.newlyUnlockedAchievements) {
            const eventKey = `gamification_ach_${ach.definition.id}`;
            if (!existingNotifKeys.has(eventKey)) {
              existingNotifKeys.add(eventKey);
              newNotifications.push({
                id: `notif-ach-${ach.definition.id}`,
                eventKey,
                titleKey: 'gamification.notifications.achievementUnlockedTitle',
                descriptionKey:
                  'gamification.notifications.achievementUnlockedDesc',
                params: {
                  name: ach.definition.name,
                  xp: ach.definition.xpReward,
                },
                timestamp: nowIso,
                read: false,
                route: '/app/gamification/achievements',
              });
            }
          }

          if (syncRes.pendingLevelUpCelebration) {
            const lvl = syncRes.pendingLevelUpCelebration.newLevel;
            const eventKey = `gamification_level_${lvl}`;
            if (!existingNotifKeys.has(eventKey)) {
              existingNotifKeys.add(eventKey);
              newNotifications.push({
                id: `notif-lvl-${lvl}`,
                eventKey,
                titleKey: 'gamification.notifications.levelUpTitle',
                descriptionKey: 'gamification.notifications.levelUpDesc',
                params: {
                  level: lvl,
                  rank: syncRes.pendingLevelUpCelebration.newRank.name,
                },
                timestamp: nowIso,
                read: false,
                route: ROUTES.gamification,
              });
            }
          }

          for (const rew of syncRes.newlyUnlockedRewards) {
            const eventKey = `gamification_reward_${rew.id}`;
            if (!existingNotifKeys.has(eventKey)) {
              existingNotifKeys.add(eventKey);
              newNotifications.push({
                id: `notif-rew-${rew.id}`,
                eventKey,
                titleKey: 'gamification.notifications.rewardUnlockedTitle',
                descriptionKey: 'gamification.notifications.rewardUnlockedDesc',
                params: {
                  name: rew.name,
                },
                timestamp: nowIso,
                read: false,
                route: ROUTES.gamificationRewards,
              });
            }
          }

          if (newNotifications.length > 0) {
            const updatedNotifications = [
              ...newNotifications,
              ...storedNotifications,
            ].slice(0, 60);
            await consistencyRepository.saveNotifications(
              activeUserId,
              updatedNotifications,
            );
            if (sanitizedProfile.preferences.celebrationsEnabled) {
              const firstAch = syncRes.newlyUnlockedAchievements[0];
              if (firstAch) {
                notify.success(
                  `Achievement Unlocked: ${firstAch.definition.name} (+${firstAch.definition.xpReward} XP)`,
                );
              }
            }
          }
        }

        if (resolveEffectiveStudentUserId() !== activeUserId) return;
        set({
          status: 'ready',
          ledger: syncRes.ledger,
          unlockedAchievements: syncRes.unlockedAchievements,
          evaluatedAchievements: syncRes.evaluatedAchievements,
          unlockedRewards: syncRes.unlockedRewards,
          evaluatedRewards: syncRes.evaluatedRewards,
          levelSnapshot: syncRes.levelSnapshot,
          profile: sanitizedProfile,
          pendingLevelUpCelebration: sanitizedProfile.preferences
            .celebrationsEnabled
            ? syncRes.pendingLevelUpCelebration
            : null,
          analyticsSummary: syncRes.analyticsSummary,
          error: null,
        });
      } catch (err) {
        set({
          status: 'error',
          error:
            err instanceof Error
              ? err.message
              : 'Failed to load gamification module',
        });
      }
    },

    async reconcileProWelcomeFrame() {
      const { profile, status, unlockedAchievements, unlockedRewards, levelSnapshot } = get();
      const membership = useMembershipStore.getState();
      if (status !== 'ready' || membership.isLoading || profile.userId === DEMO_USER_ID ||
          profile.userId !== resolveEffectiveStudentUserId() ||
          !Number.isFinite(Date.parse(profile.updatedAt)) || Date.parse(profile.updatedAt) <= 0) return;
      const next = resolveProWelcomeProfile(profile, {
        userId: membership.record.userId,
        isPro: membership.entitlements.isPro && !membership.entitlements.isDevOverrideActive,
        isHydrated: membership.isHydrated,
      });
      if (next === profile) return;
      // Publish synchronously before awaiting persistence so rerenders cannot equip twice.
      const updated = { ...next, updatedAt: new Date().toISOString() };
      set({ profile: updated, evaluatedRewards: evaluateUnlockedRewards({
        totalXp: levelSnapshot.totalXp, currentLevel: levelSnapshot.currentLevel,
        unlockedAchievements, existingUnlockedRewards: unlockedRewards, profile: updated,
      }) });
      try {
        const saved = await gamificationRepository.savePersonalizationProfile(updated);
        if (resolveEffectiveStudentUserId() !== saved.userId || get().profile !== updated) return;
        await syncEngine.trackMutation('gamification_profile', saved.userId, 'UPDATE', {
          personalization: saved, unlockedAchievements, unlockedRewards, updatedAt: saved.updatedAt,
        });
      } catch {
        // Preserve the visible selection; normal profile synchronization can retry.
      }
    },

    async acknowledgeLevelUp() {
      const { profile, levelSnapshot, unlockedAchievements, unlockedRewards } = get();
      const updatedProfile: StudentPersonalizationProfile = {
        ...profile,
        acknowledgedLevelUpLevel: Math.max(
          profile.acknowledgedLevelUpLevel,
          levelSnapshot.currentLevel,
        ),
        updatedAt: new Date().toISOString(),
      };
      const saved =
        await gamificationRepository.savePersonalizationProfile(updatedProfile);
      try {
        await syncEngine.trackMutation(
          'gamification_profile',
          saved.userId || DEMO_USER_ID,
          'UPDATE',
          {
            personalization: saved,
            unlockedAchievements,
            unlockedRewards,
            updatedAt: saved.updatedAt,
          },
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }
      set({
        profile: saved,
        pendingLevelUpCelebration: null,
      });
    },

    async saveAvatarCustomization(avatar) {
      const { evaluatedRewards, profile, unlockedAchievements, unlockedRewards } = get();
      if (
        hasProAvatarCosmeticsInConfig(avatar) &&
        !useMembershipStore.getState().isPro()
      ) {
        useMembershipStore.getState().openProDialog('pro_cosmetics');
        return {
          ok: false,
          error: 'ZUSTUDY Pro is required to save Pro Collection cosmetics.',
        };
      }
      if (!isAvatarItemUnlocked(avatar.frameId, evaluatedRewards)) {
        return {
          ok: false,
          error: 'Selected avatar frame is still locked.',
        };
      }
      if (!isAvatarItemUnlocked(avatar.accessory, evaluatedRewards)) {
        return {
          ok: false,
          error: 'Selected avatar accessory is still locked.',
        };
      }

      const nextProfile: StudentPersonalizationProfile = {
        ...profile,
        avatar: { ...avatar },
        ...(useMembershipStore.getState().isPro() ? { proWelcomeFrameApplied: true } : {}),
        updatedAt: new Date().toISOString(),
      };
      const saved =
        await gamificationRepository.savePersonalizationProfile(nextProfile);
      const updatedRewards = evaluateUnlockedRewards({
        totalXp: get().levelSnapshot.totalXp,
        currentLevel: get().levelSnapshot.currentLevel,
        unlockedAchievements,
        existingUnlockedRewards: unlockedRewards,
        profile: saved,
      });

      // Keep the customized avatar visible and persisted locally even when offline.
      set({
        profile: saved,
        evaluatedRewards: updatedRewards,
      });

      let queued = false;
      try {
        await syncEngine.trackMutation(
          'gamification_profile',
          saved.userId || DEMO_USER_ID,
          'UPDATE',
          {
            personalization: saved,
            unlockedAchievements,
            unlockedRewards,
            updatedAt: saved.updatedAt,
          },
        );
        queued = true;
      } catch {
        // The local avatar is preserved; do not claim a cloud save succeeded.
      }

      const client = getSupabaseClient();
      const authenticatedUserId = client
        ? await getAuthenticatedSupabaseUserId().catch(() => null)
        : null;
      if (!client || !authenticatedUserId || saved.userId !== authenticatedUserId) {
        // Offline/demo operation: the local profile remains available.
        return { ok: true, pendingSync: Boolean(client) };
      }
      if (!queued) {
        return {
          ok: false,
          error: 'Avatar saved on this device, but cloud synchronization could not be queued. Please retry.',
        };
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return { ok: true, pendingSync: true };
      }

      try {
        await syncEngine.processOutbox({ authenticatedUserId });
        const { data, error } = await client
          .from('gamification_profiles')
          .select('personalization')
          .eq('user_id', authenticatedUserId)
          .maybeSingle();
        if (error) throw error;
        // Supabase's generated JSON column type may resolve to 'never'
        // when narrowed through a projected select; interpret the row at
        // the JSON boundary rather than accessing a 'never' property.
        const remoteRow = data as unknown as {
          personalization: { avatar?: StudentAvatarConfig } | null;
        } | null;
        const remoteAvatar = remoteRow?.personalization?.avatar;
        if (
          remoteAvatar &&
          (Object.keys(saved.avatar) as Array<keyof StudentAvatarConfig>).every(
            (key) => remoteAvatar[key] === saved.avatar[key],
          )
        ) {
          return { ok: true };
        }
      } catch {
        // Keep the local change and its queued operation for a subsequent retry.
      }
      return {
        ok: true,
        pendingSync: true,
      };
    },

    async resetAvatarToDefault() {
      const defaultAvatar = createDefaultAvatarConfig();
      const { profile, unlockedAchievements, unlockedRewards } = get();
      const nextProfile: StudentPersonalizationProfile = {
        ...profile,
        avatar: defaultAvatar,
        updatedAt: new Date().toISOString(),
      };
      const saved =
        await gamificationRepository.savePersonalizationProfile(nextProfile);
      const updatedRewards = evaluateUnlockedRewards({
        totalXp: get().levelSnapshot.totalXp,
        currentLevel: get().levelSnapshot.currentLevel,
        unlockedAchievements,
        existingUnlockedRewards: unlockedRewards,
        profile: saved,
      });

      try {
        await syncEngine.trackMutation(
          'gamification_profile',
          saved.userId || DEMO_USER_ID,
          'UPDATE',
          {
            personalization: saved,
            unlockedAchievements,
            unlockedRewards,
            updatedAt: saved.updatedAt,
          },
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }

      set({
        profile: saved,
        evaluatedRewards: updatedRewards,
      });
      return defaultAvatar;
    },

    async equipReward(rewardId) {
      const { evaluatedRewards, profile, unlockedAchievements, unlockedRewards } = get();
      const activeUserId = profile.userId || DEMO_USER_ID;
      if (
        isProExclusiveRewardId(rewardId) &&
        !useMembershipStore.getState().isPro() &&
        !hasPermanentCosmeticOwnershipSync(activeUserId, rewardId)
      ) {
        useMembershipStore.getState().openProDialog('pro_cosmetics');
        return {
          ok: false,
          error: 'ZUSTUDY Pro is required to equip Pro Collection items.',
        };
      }
      const target = evaluatedRewards.find(
        (r) => r.definition.id === rewardId,
      );
      if (!target) {
        return { ok: false, error: 'Reward not found.' };
      }
      if (!target.isUnlocked) {
        return {
          ok: false,
          error: `Locked: ${target.definition.unlockRequirementLabel}`,
        };
      }

      const def = target.definition;
      let nextProfile: StudentPersonalizationProfile = {
        ...profile,
        updatedAt: new Date().toISOString(),
      };

      if (def.category === 'profile_title') {
        nextProfile.equippedTitleId = def.id;
      } else if (def.category === 'profile_theme') {
        nextProfile.equippedProfileThemeId = def.id;
      } else if (def.category === 'study_environment') {
        nextProfile.equippedEnvironmentId =
          def.assetKey as VirtualStudyEnvironmentId;
      } else if (def.category === 'avatar_frame') {
        nextProfile = {
          ...nextProfile,
          avatar: {
            ...nextProfile.avatar,
            frameId: def.assetKey as StudentAvatarConfig['frameId'],
          },
        };
      } else if (def.category === 'avatar_accessory') {
        nextProfile = {
          ...nextProfile,
          avatar: {
            ...nextProfile.avatar,
            accessory: def.assetKey as StudentAvatarConfig['accessory'],
          },
        };
      }

      const saved =
        await gamificationRepository.savePersonalizationProfile(nextProfile);
      const refreshedRewards = evaluateUnlockedRewards({
        totalXp: get().levelSnapshot.totalXp,
        currentLevel: get().levelSnapshot.currentLevel,
        unlockedAchievements,
        existingUnlockedRewards: unlockedRewards,
        profile: saved,
      });

      try {
        await syncEngine.trackMutation(
          'gamification_profile',
          saved.userId || DEMO_USER_ID,
          'UPDATE',
          {
            personalization: saved,
            unlockedAchievements,
            unlockedRewards,
            updatedAt: saved.updatedAt,
          },
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }

      set({
        profile: saved,
        evaluatedRewards: refreshedRewards,
      });
      return { ok: true };
    },

    async unequipReward(rewardId) {
      const { evaluatedRewards, profile, unlockedAchievements, unlockedRewards } = get();
      const target = evaluatedRewards.find(
        (r) => r.definition.id === rewardId,
      );
      if (!target) return;
      const def = target.definition;
      const defaults = createDefaultPersonalizationProfile(profile.displayName);

      let nextProfile: StudentPersonalizationProfile = {
        ...profile,
        updatedAt: new Date().toISOString(),
      };
      if (
        def.category === 'profile_title' &&
        profile.equippedTitleId === def.id
      ) {
        nextProfile.equippedTitleId = defaults.equippedTitleId;
      } else if (
        def.category === 'profile_theme' &&
        profile.equippedProfileThemeId === def.id
      ) {
        nextProfile.equippedProfileThemeId = defaults.equippedProfileThemeId;
      } else if (
        def.category === 'avatar_frame' &&
        profile.avatar.frameId === def.assetKey
      ) {
        nextProfile = {
          ...nextProfile,
          avatar: { ...nextProfile.avatar, frameId: 'frame_none' },
        };
      } else if (
        def.category === 'avatar_accessory' &&
        profile.avatar.accessory === def.assetKey
      ) {
        nextProfile = {
          ...nextProfile,
          avatar: { ...nextProfile.avatar, accessory: 'none' },
        };
      }

      const saved =
        await gamificationRepository.savePersonalizationProfile(nextProfile);
      const refreshedRewards = evaluateUnlockedRewards({
        totalXp: get().levelSnapshot.totalXp,
        currentLevel: get().levelSnapshot.currentLevel,
        unlockedAchievements,
        existingUnlockedRewards: unlockedRewards,
        profile: saved,
      });

      try {
        await syncEngine.trackMutation(
          'gamification_profile',
          saved.userId || DEMO_USER_ID,
          'UPDATE',
          {
            personalization: saved,
            unlockedAchievements,
            unlockedRewards,
            updatedAt: saved.updatedAt,
          },
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }

      set({
        profile: saved,
        evaluatedRewards: refreshedRewards,
      });
    },

    async equipStudyEnvironment(environmentId) {
      const { evaluatedRewards, profile, unlockedAchievements, unlockedRewards } = get();
      if (!isEnvironmentUnlocked(environmentId, evaluatedRewards)) {
        return {
          ok: false,
          error: 'This virtual study environment is still locked.',
        };
      }

      const nextProfile: StudentPersonalizationProfile = {
        ...profile,
        equippedEnvironmentId: environmentId,
        updatedAt: new Date().toISOString(),
      };
      const saved =
        await gamificationRepository.savePersonalizationProfile(nextProfile);
      const refreshedRewards = evaluateUnlockedRewards({
        totalXp: get().levelSnapshot.totalXp,
        currentLevel: get().levelSnapshot.currentLevel,
        unlockedAchievements,
        existingUnlockedRewards: unlockedRewards,
        profile: saved,
      });

      try {
        await syncEngine.trackMutation(
          'gamification_profile',
          saved.userId || DEMO_USER_ID,
          'UPDATE',
          {
            personalization: saved,
            unlockedAchievements,
            unlockedRewards,
            updatedAt: saved.updatedAt,
          },
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }

      set({
        profile: saved,
        evaluatedRewards: refreshedRewards,
      });
      return { ok: true };
    },

    async toggleShowcaseAchievement(achievementId) {
      const {
        evaluatedAchievements,
        evaluatedRewards,
        profile,
        unlockedAchievements,
        unlockedRewards,
      } = get();
      const targetAch = evaluatedAchievements.find(
        (a) => a.definition.id === achievementId,
      );
      if (!targetAch || !targetAch.isUnlocked) {
        return;
      }

      const hasExpandedShowcase = evaluatedRewards.some(
        (r) => r.definition.id === 'reward_showcase_slot_6' && r.isUnlocked,
      );
      const maxSlots = hasExpandedShowcase ? 6 : 3;

      const currentIds = [...profile.showcaseAchievementIds];
      const existingIndex = currentIds.indexOf(achievementId);
      if (existingIndex >= 0) {
        currentIds.splice(existingIndex, 1);
      } else {
        if (currentIds.length >= maxSlots) {
          currentIds.shift();
        }
        currentIds.push(achievementId);
      }

      const nextProfile: StudentPersonalizationProfile = {
        ...profile,
        showcaseAchievementIds: currentIds,
        updatedAt: new Date().toISOString(),
      };
      const saved =
        await gamificationRepository.savePersonalizationProfile(nextProfile);

      try {
        await syncEngine.trackMutation(
          'gamification_profile',
          saved.userId || DEMO_USER_ID,
          'UPDATE',
          {
            personalization: saved,
            unlockedAchievements,
            unlockedRewards,
            updatedAt: saved.updatedAt,
          },
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }

      set({ profile: saved });
    },

    async updatePersonalizationProfile(patch) {
      const { profile } = get();
      const trimmedName =
        patch.displayName !== undefined
          ? patch.displayName.trim() || profile.displayName
          : profile.displayName;

      const nextProfile: StudentPersonalizationProfile = {
        ...profile,
        ...patch,
        displayName: trimmedName,
        updatedAt: new Date().toISOString(),
      };
      const saved =
        await gamificationRepository.savePersonalizationProfile(nextProfile);

      // Keep onboarding displayName, auth state, and latest user name in sync
      if (patch.displayName !== undefined && trimmedName) {
        try {
          if (typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.setItem(
              'zustudy.v1.auth.latest_user_name',
              trimmedName,
            );
          }
          const { useOnboardingStore } = await import(
            '@/store/useOnboardingStore'
          );
          const onboardingState = useOnboardingStore.getState();
          const onboardingUserId = onboardingState.profile.userId;
          const existingOnboarding =
            await onboardingRepository.getProfile(onboardingUserId);
          if (existingOnboarding) {
            const updatedOnboarding = await onboardingRepository.saveProfile({
              ...existingOnboarding,
              displayName: trimmedName,
              fullName:
                existingOnboarding.fullName &&
                existingOnboarding.fullName.trim().length >= 2
                  ? existingOnboarding.fullName
                  : trimmedName,
              updatedAt: new Date().toISOString(),
            });
            try {
              await syncEngine.trackMutation(
                'profile',
                updatedOnboarding.userId,
                'UPDATE',
                updatedOnboarding,
              );
            } catch {
              // Non-fatal
            }
          }
          // A user still completing onboarding has a saved *draft*, not a
          // completed profile. Persist their explicit profile-name edit there
          // too, otherwise a reload restores the previous signup name.
          const existingDraft =
            await onboardingRepository.getDraft(onboardingUserId);
          if (existingDraft) {
            await onboardingRepository.saveDraft({
              ...existingDraft,
              profile: {
                ...existingDraft.profile,
                displayName: trimmedName,
                updatedAt: new Date().toISOString(),
              },
              updatedAt: new Date().toISOString(),
            });
          } else if (!onboardingState.profile.onboardingCompleted) {
            // Profile settings may be used before the first onboarding draft
            // exists. Create one so subsequent hydration keeps this edit.
            await onboardingState.updateProfileDraft({
              displayName: trimmedName,
            });
          }
          useOnboardingStore.setState({
            profile: {
              ...onboardingState.profile,
              displayName: trimmedName,
              fullName:
                onboardingState.profile.fullName.trim().length >= 2
                  ? onboardingState.profile.fullName
                  : trimmedName,
            },
            savedCompletedProfile: onboardingState.savedCompletedProfile
              ? {
                  ...onboardingState.savedCompletedProfile,
                  displayName: trimmedName,
                }
              : null,
          });
          const { useAuthStore } = await import('@/store/useAuthStore');
          const authUser = useAuthStore.getState().user;
          if (authUser) {
            useAuthStore.setState({
              user: { ...authUser, fullName: trimmedName },
            });
          }
        } catch {
          // Non-fatal cross-store identity sync
        }
      }

      try {
        await syncEngine.trackMutation(
          'gamification_profile',
          saved.userId || DEMO_USER_ID,
          'UPDATE',
          {
            personalization: saved,
            unlockedAchievements: get().unlockedAchievements,
            unlockedRewards: get().unlockedRewards,
            updatedAt: saved.updatedAt,
          },
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }

      set({ profile: saved });
      return saved;
    },

    async updateGamificationPreferences(patch) {
      const { profile, unlockedAchievements, unlockedRewards } = get();
      const nextPreferences: GamificationUserPreferences = {
        ...profile.preferences,
        ...patch,
      };
      const nextProfile: StudentPersonalizationProfile = {
        ...profile,
        preferences: nextPreferences,
        updatedAt: new Date().toISOString(),
      };
      const saved =
        await gamificationRepository.savePersonalizationProfile(nextProfile);

      try {
        await syncEngine.trackMutation(
          'gamification_profile',
          saved.userId || DEMO_USER_ID,
          'UPDATE',
          {
            personalization: saved,
            unlockedAchievements,
            unlockedRewards,
            updatedAt: saved.updatedAt,
          },
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }

      set({
        profile: saved,
        pendingLevelUpCelebration: nextPreferences.celebrationsEnabled
          ? get().pendingLevelUpCelebration
          : null,
      });
      return saved.preferences;
    },

    getActiveEnvironment() {
      const envId = get().profile.equippedEnvironmentId;
      return (
        VIRTUAL_STUDY_ENVIRONMENTS.find((e) => e.id === envId) ??
        VIRTUAL_STUDY_ENVIRONMENTS[0]!
      );
    },
  }),
);
