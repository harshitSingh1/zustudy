import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  getLatestAuthenticatedUserName,
  LATEST_AUTH_USER_NAME_KEY,
} from '@/services/auth/authService';
import {
  calculateAcademicProfileCompletion,
  isValidRealName,
} from '@/services/profile/profileCompletion';
import {
  gamificationRepository,
  goalsStore,
  onboardingProfileStore,
  onboardingRepository,
  plannerPreferencesStore,
  subjectRepository,
} from '@/services/repositories';
import {
  computeCanonicalWeeklyGoalMinutes,
  PROVISIONAL_SUBJECT_TARGET_MINUTES,
  resolveAvailabilityMinutesRange,
} from '@/services/student/availabilityGoalCalculator';
import {
  resolveAuthoritativeStudyTargets,
  synchronizeStudyTargetsInStores,
} from '@/services/student/canonicalStudentService';
import { syncEngine } from '@/services/sync/syncEngine';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import {
  createDefaultOnboardingProfile,
  getDefaultGoalNoteForExam,
  getSuggestedSubjectsForExam,
  mergeSuggestedSubjectsForExams,
  ONBOARDING_STEPS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { studentOnboardingProfileSchema } from '@/lib/validation/onboarding';
import type {
  OnboardingLanguagePreference,
  OnboardingStepId,
  StudentOnboardingProfile,
} from '@/types/onboarding';

export type OnboardingStoreStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'saving'
  | 'completed'
  | 'error';

interface OnboardingState {
  status: OnboardingStoreStatus;
  currentStepIndex: number;
  completedSteps: OnboardingStepId[];
  profile: StudentOnboardingProfile;
  savedCompletedProfile: StudentOnboardingProfile | null;
  isEditingCompleted: boolean;
  lastSavedAt: string | null;
  error: string | null;
  load: (options?: { forceEdit?: boolean }) => Promise<void>;
  setStepIndex: (stepIndex: number) => Promise<void>;
  updateProfileDraft: (
    updater:
      | Partial<StudentOnboardingProfile>
      | ((prev: StudentOnboardingProfile) => StudentOnboardingProfile),
    options?: { markStepCompleted?: OnboardingStepId; persistDraft?: boolean },
  ) => Promise<void>;
  saveProfileDraft: (
    updater:
      | Partial<StudentOnboardingProfile>
      | ((prev: StudentOnboardingProfile) => StudentOnboardingProfile),
  ) => Promise<void>;
  advanceStep: (
    updater?:
      | Partial<StudentOnboardingProfile>
      | ((prev: StudentOnboardingProfile) => StudentOnboardingProfile),
    markStepCompleted?: OnboardingStepId,
  ) => Promise<void>;
  goBackStep: () => Promise<void>;
  skipCurrentStep: () => Promise<void>;
  saveDraftNow: () => Promise<boolean>;
  setPreferredLanguage: (lang: OnboardingLanguagePreference) => Promise<void>;
  startEditingCompletedProfile: () => Promise<void>;
  completeOnboarding: () => Promise<{ success: boolean; errorKey?: string }>;
  resetStoreForTests: () => void;
}

function clampStepIndex(index: number): number {
  return Math.max(0, Math.min(ONBOARDING_STEPS.length - 1, index));
}

function resolveActiveOnboardingUserId(fallbackUserId?: string): string {
  const authUserId = useAuthStore.getState().user?.id?.trim();
  if (authUserId && authUserId !== DEMO_USER_ID && authUserId !== 'demo-user') {
    return authUserId;
  }
  if (fallbackUserId && fallbackUserId.trim()) {
    return fallbackUserId.trim();
  }
  return DEMO_USER_ID;
}

function hydrateProfileWithAuthIdentity(
  profile: StudentOnboardingProfile,
): StudentOnboardingProfile {
  const authUser = useAuthStore.getState().user;
  const resolvedUserId = resolveActiveOnboardingUserId(profile.userId);
  const authName =
    authUser?.fullName || getLatestAuthenticatedUserName();

  const nextBase: StudentOnboardingProfile =
    profile.userId !== resolvedUserId
      ? { ...profile, userId: resolvedUserId }
      : profile;

  if (!isValidRealName(authName)) {
    return nextBase;
  }

  const cleanAuthName = authName.trim();
  const hasRealFull = isValidRealName(nextBase.fullName);
  const hasRealDisplay = isValidRealName(nextBase.displayName);

  if (hasRealFull && hasRealDisplay) {
    return nextBase;
  }

  return {
    ...nextBase,
    fullName: hasRealFull ? nextBase.fullName : cleanAuthName,
    displayName: hasRealDisplay ? nextBase.displayName : cleanAuthName,
  };
}

export function calculateOnboardingCompletionPercent(
  profile: StudentOnboardingProfile,
  completedSteps: readonly OnboardingStepId[] = [],
): number {
  return calculateAcademicProfileCompletion(profile, completedSteps).percent;
}

let activeSavePromise: Promise<void> | null = null;

export const useOnboardingStore = create<OnboardingState>()((set, get) => ({
  status: 'idle',
  currentStepIndex: 0,
  completedSteps: [],
  profile: createDefaultOnboardingProfile(DEMO_USER_ID),
  savedCompletedProfile: null,
  isEditingCompleted: false,
  lastSavedAt: null,
  error: null,

  async load(options) {
    set({ status: 'loading', error: null });
    try {
      const activeUserId = resolveActiveOnboardingUserId();
      const [completedProfile, draftRecord] = await Promise.all([
        onboardingRepository.getProfile(activeUserId),
        onboardingRepository.getDraft(activeUserId),
      ]);

      if (completedProfile && completedProfile.onboardingCompleted) {
        const hydratedCompleted =
          hydrateProfileWithAuthIdentity(completedProfile);
        if (options?.forceEdit) {
          set({
            status: 'ready',
            profile: hydratedCompleted,
            savedCompletedProfile: hydratedCompleted,
            isEditingCompleted: true,
            currentStepIndex: 0,
            completedSteps: [
              'welcome',
              'examinations',
              'education',
              'subjects',
              'availability',
              'preferences',
              'goals',
            ],
            lastSavedAt: hydratedCompleted.updatedAt,
            error: null,
          });
          return;
        }

        // Do not overwrite an existing completed profile with a fresh draft
        set({
          status: 'ready',
          profile: hydratedCompleted,
          savedCompletedProfile: hydratedCompleted,
          isEditingCompleted: false,
          currentStepIndex: ONBOARDING_STEPS.length - 1,
          completedSteps: [
            'welcome',
            'examinations',
            'education',
            'subjects',
            'availability',
            'preferences',
            'goals',
            'review',
          ],
          lastSavedAt: hydratedCompleted.updatedAt,
          error: null,
        });
        return;
      }

      if (draftRecord) {
        const hydratedDraft = hydrateProfileWithAuthIdentity(
          draftRecord.profile,
        );
        set({
          status: 'ready',
          profile: hydratedDraft,
          savedCompletedProfile: null,
          isEditingCompleted: false,
          currentStepIndex: clampStepIndex(draftRecord.currentStepIndex),
          completedSteps: draftRecord.completedSteps,
          lastSavedAt: draftRecord.updatedAt,
          error: null,
        });
        return;
      }

      const currentInterfaceLang =
        usePreferenceStore.getState().preference.interfaceLanguage;
      const freshProfile = hydrateProfileWithAuthIdentity(
        createDefaultOnboardingProfile(DEMO_USER_ID),
      );
      freshProfile.preferredLanguage = currentInterfaceLang;

      set({
        status: 'ready',
        profile: freshProfile,
        savedCompletedProfile: null,
        isEditingCompleted: false,
        currentStepIndex: 0,
        completedSteps: [],
        lastSavedAt: null,
        error: null,
      });
    } catch {
      set({ status: 'error', error: 'errors.storage' });
    }
  },

  async setStepIndex(stepIndex) {
    const nextIndex = clampStepIndex(stepIndex);
    set({ currentStepIndex: nextIndex, error: null });
    const state = get();
    if (!state.profile.onboardingCompleted || state.isEditingCompleted) {
      try {
        const now = new Date().toISOString();
        await onboardingRepository.saveDraft({
          userId: state.profile.userId,
          currentStepIndex: nextIndex,
          completedSteps: state.completedSteps,
          profile: { ...state.profile, updatedAt: now },
          updatedAt: now,
        });
        set({ lastSavedAt: now });
      } catch {
        // Non-blocking step switch
      }
    }
  },

  async updateProfileDraft(updater, options) {
    const state = get();
    const now = new Date().toISOString();
    const activeUserId = resolveActiveOnboardingUserId(state.profile.userId);
    const updatedProfile: StudentOnboardingProfile =
      typeof updater === 'function'
        ? { ...updater(state.profile), userId: activeUserId, updatedAt: now }
        : { ...state.profile, ...updater, userId: activeUserId, updatedAt: now };

    const nextCompleted = options?.markStepCompleted
      ? Array.from(new Set([...state.completedSteps, options.markStepCompleted]))
      : state.completedSteps;

    set({
      profile: updatedProfile,
      completedSteps: nextCompleted,
      error: null,
    });

    if (options?.persistDraft !== false) {
      const saveTask = async () => {
        try {
          await onboardingRepository.saveDraft({
            userId: updatedProfile.userId,
            currentStepIndex: get().currentStepIndex,
            completedSteps: get().completedSteps,
            profile: get().profile,
            updatedAt: now,
          });
          if (
            updatedProfile.onboardingCompleted &&
            !get().isEditingCompleted &&
            studentOnboardingProfileSchema.safeParse(updatedProfile).success
          ) {
            const savedProfile = await onboardingRepository.saveProfile(updatedProfile);
            set({ savedCompletedProfile: savedProfile });
            try {
              await syncEngine.trackMutation(
                'profile',
                savedProfile.userId,
                'UPDATE',
                savedProfile,
              );
              const syncedTargets = resolveAuthoritativeStudyTargets({
                profile: savedProfile,
              });
              synchronizeStudyTargetsInStores({
                userId: savedProfile.userId,
                dailyStudyMinutes: syncedTargets.dailyTargetMinutes,
                weeklyStudyMinutes: syncedTargets.weeklyTargetMinutes,
                onboardingProfileStore,
                goalsStore,
                plannerPreferencesStore,
              });
              const updatedGoals = goalsStore.read() ?? [];
              for (const g of updatedGoals) {
                if (g.id) {
                  await syncEngine.trackMutation(
                    'goal',
                    g.id,
                    'UPDATE',
                    g as unknown as Record<string, unknown>,
                  );
                }
              }
            } catch {
              // Non-fatal offline sync queue enqueue
            }
          }
          set({ lastSavedAt: now });
        } catch {
          set({ error: 'errors.storage' });
        }
      };
      activeSavePromise = (activeSavePromise ?? Promise.resolve()).then(saveTask);
      await activeSavePromise;
    }
  },

  async saveProfileDraft(updater) {
    await get().updateProfileDraft(updater);
  },

  async advanceStep(updater, markStepCompleted) {
    const state = get();
    const currentStepId = ONBOARDING_STEPS[state.currentStepIndex];
    const stepToMark = markStepCompleted ?? currentStepId;
    const now = new Date().toISOString();

    let updatedProfile: StudentOnboardingProfile = updater
      ? typeof updater === 'function'
        ? { ...updater(state.profile), updatedAt: now }
        : { ...state.profile, ...updater, updatedAt: now }
      : { ...state.profile, updatedAt: now };

    const stepsToRecord: OnboardingStepId[] = [stepToMark];

    if (stepToMark === 'education') {
      if (isValidRealName(updatedProfile.displayName) || isValidRealName(updatedProfile.fullName)) {
        stepsToRecord.push('welcome');
      }
    } else if (stepToMark === 'examinations') {
      if (updatedProfile.examinations.length > 0) {
        updatedProfile = {
          ...updatedProfile,
          subjects: mergeSuggestedSubjectsForExams(
            updatedProfile.subjects,
            updatedProfile.examinations,
          ),
          goals: {
            ...updatedProfile.goals,
            primaryGoal: 'crack_exam',
            customGoalNote:
              updatedProfile.goals.customGoalNote?.trim() ||
              getDefaultGoalNoteForExam(updatedProfile.examinations[0].name),
          },
        };
      } else if (updatedProfile.subjects.length === 0) {
        updatedProfile = {
          ...updatedProfile,
          subjects: getSuggestedSubjectsForExam('ssc_cgl', 'ssc'),
        };
      }
      stepsToRecord.push('subjects', 'goals');
    } else if (stepToMark === 'availability') {
      const resolvedRange = resolveAvailabilityMinutesRange(updatedProfile.availability);
      const weeklyMins = computeCanonicalWeeklyGoalMinutes(
        resolvedRange.canonicalDailyGoalMinutes,
        updatedProfile.availability.availableDays,
      );
      updatedProfile = {
        ...updatedProfile,
        availability: {
          ...updatedProfile.availability,
          dailyAvailableMinMinutes: resolvedRange.minMinutes,
          dailyAvailableMaxMinutes: resolvedRange.maxMinutes,
          dailyAvailableMinutes: resolvedRange.canonicalDailyGoalMinutes,
        },
        goals: {
          ...updatedProfile.goals,
          dailyStudyMinutes: resolvedRange.canonicalDailyGoalMinutes,
          weeklyStudyMinutes: weeklyMins,
        },
      };
      stepsToRecord.push('preferences', 'goals');
    }

    const nextCompleted = Array.from(
      new Set([...state.completedSteps, ...stepsToRecord]),
    );
    const nextIndex = clampStepIndex(state.currentStepIndex + 1);

    set({
      profile: updatedProfile,
      completedSteps: nextCompleted,
      currentStepIndex: nextIndex,
      error: null,
    });

    try {
      await onboardingRepository.saveDraft({
        userId: updatedProfile.userId,
        currentStepIndex: nextIndex,
        completedSteps: nextCompleted,
        profile: updatedProfile,
        updatedAt: now,
      });
      set({ lastSavedAt: now });
    } catch {
      set({ error: 'errors.storage' });
    }
  },

  async goBackStep() {
    const state = get();
    const prevIndex = clampStepIndex(state.currentStepIndex - 1);
    await get().setStepIndex(prevIndex);
  },

  async skipCurrentStep() {
    const state = get();
    const currentStepId = ONBOARDING_STEPS[state.currentStepIndex];
    await get().advanceStep(undefined, currentStepId);
  },

  async saveDraftNow() {
    const state = get();
    const now = new Date().toISOString();
    set({ status: 'saving', error: null });
    try {
      await onboardingRepository.saveDraft({
        userId: state.profile.userId,
        currentStepIndex: state.currentStepIndex,
        completedSteps: state.completedSteps,
        profile: { ...state.profile, updatedAt: now },
        updatedAt: now,
      });
      set({ status: 'ready', lastSavedAt: now });
      return true;
    } catch {
      set({ status: 'ready', error: 'errors.storage' });
      return false;
    }
  },

  async setPreferredLanguage(lang) {
    const interfaceLang =
      lang === 'hi' ? 'hi' : lang === 'hinglish' ? 'hinglish' : 'en';
    try {
      await usePreferenceStore.getState().setInterfaceLanguage(interfaceLang);
    } catch {
      // Ignore preference write errors
    }
    await get().updateProfileDraft({ preferredLanguage: lang });
  },

  async startEditingCompletedProfile() {
    const state = get();
    const baseProfile = state.savedCompletedProfile ?? state.profile;
    set({
      isEditingCompleted: true,
      currentStepIndex: 0,
      profile: { ...baseProfile },
      completedSteps: [
        'welcome',
        'examinations',
        'education',
        'subjects',
        'availability',
        'preferences',
        'goals',
      ],
      error: null,
    });
  },

  async completeOnboarding() {
    const state = get();
    if (state.status === 'saving') {
      return { success: false };
    }

    const hydrated = hydrateProfileWithAuthIdentity(state.profile);
    const resolvedFullName = hydrated.fullName.trim() || 'Student';
    const resolvedDisplayName =
      hydrated.displayName.trim() || resolvedFullName.split(/\s+/)[0] || 'Student';
    const resolvedSubjects =
      hydrated.subjects.length > 0
        ? hydrated.subjects
        : hydrated.examinations.length > 0
          ? mergeSuggestedSubjectsForExams([], hydrated.examinations)
          : getSuggestedSubjectsForExam('ssc_cgl', 'ssc');

    const candidate: StudentOnboardingProfile = {
      ...hydrated,
      fullName: resolvedFullName,
      displayName: resolvedDisplayName,
      subjects: resolvedSubjects,
    };

    const validation = studentOnboardingProfileSchema.safeParse({
      ...candidate,
      onboardingCompleted: true,
      onboardingCompletedAt: candidate.onboardingCompletedAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    if (!validation.success) {
      const errorKey =
        validation.error.issues[0]?.message ?? 'onboarding.validation.profileInvalid';
      set({ error: errorKey });
      return { success: false, errorKey };
    }

    set({ status: 'saving', error: null });
    let completionStage = 'profile';
    try {
      // Drain outstanding draft writes before committing the completed profile.
      await activeSavePromise;
      const saved = await onboardingRepository.completeOnboarding(candidate, {
        allowOverwriteCompleted: state.isEditingCompleted,
      });

      const resolvedName = saved.displayName.trim() || saved.fullName.trim();
      if (isValidRealName(resolvedName)) {
        try {
          if (typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.setItem(LATEST_AUTH_USER_NAME_KEY, resolvedName);
          }
          const existingPersonalization =
            await gamificationRepository.getPersonalizationProfile(saved.userId);
          await gamificationRepository.savePersonalizationProfile({
            ...existingPersonalization,
            displayName: resolvedName,
            updatedAt: new Date().toISOString(),
          });
        } catch {
          // Non-fatal personalization sync
        }
      }

      completionStage = 'study targets';
      const resolvedTargets = resolveAuthoritativeStudyTargets({
        profile: saved,
      });
      const dailyTarget = resolvedTargets.dailyTargetMinutes;

      synchronizeStudyTargetsInStores({
        userId: saved.userId,
        dailyStudyMinutes: dailyTarget,
        weeklyStudyMinutes: resolvedTargets.weeklyTargetMinutes,
        onboardingProfileStore,
        goalsStore,
        plannerPreferencesStore,
      });

      // Provisional subject targets default to 45m until the student generates a Study Plan
      // or explicitly sets a manual per-subject override. Never equal-split or sum provisional targets.
      completionStage = 'subjects';
      const syncedSubjects = await subjectRepository.syncFromOnboardingSubjects(
        saved.userId,
        saved.subjects,
        PROVISIONAL_SUBJECT_TARGET_MINUTES,
      );

      const interfaceLang =
        saved.preferredLanguage === 'hi'
          ? 'hi'
          : saved.preferredLanguage === 'hinglish'
            ? 'hinglish'
            : 'en';
      // Language is already persisted in the academic profile. Do not block
      // completion on a redundant or unsuccessful interface preference write.
      if (usePreferenceStore.getState().preference.interfaceLanguage !== interfaceLang) {
        try {
          await usePreferenceStore.getState().setInterfaceLanguage(interfaceLang);
        } catch {
          console.warn('[onboarding] Interface preference update failed; profile language retained.');
        }
      }

      const finalSaved = onboardingProfileStore.read() ?? saved;
      try {
        await syncEngine.trackMutation(
          'profile',
          finalSaved.userId,
          'UPDATE',
          finalSaved,
        );
        for (const subj of syncedSubjects) {
          await syncEngine.trackMutation(
            'subject',
            subj.id,
            'UPDATE',
            subj as unknown as Record<string, unknown>,
          );
        }
        const syncedGoals = goalsStore.read() ?? [];
        for (const g of syncedGoals) {
          if (g.id) {
            await syncEngine.trackMutation(
              'goal',
              g.id,
              'UPDATE',
              g as unknown as Record<string, unknown>,
            );
          }
        }
      } catch {
        // Non-fatal offline sync queue enqueue
      }

      set({
        status: 'completed',
        profile: finalSaved,
        savedCompletedProfile: finalSaved,
        isEditingCompleted: false,
        completedSteps: [...ONBOARDING_STEPS],
        lastSavedAt: finalSaved.updatedAt,
        error: null,
      });
      return { success: true };
    } catch (error) {
      // Do not log student data or storage keys containing user identifiers.
      console.warn('[onboarding] Completion failed at stage:', completionStage,
        error instanceof Error ? error.message : 'UnknownError');
      set({ status: 'ready', error: 'errors.storage' });
      return { success: false, errorKey: 'errors.storage' };
    }
  },

  resetStoreForTests() {
    set({
      status: 'idle',
      currentStepIndex: 0,
      completedSteps: [],
      profile: createDefaultOnboardingProfile(DEMO_USER_ID),
      savedCompletedProfile: null,
      isEditingCompleted: false,
      lastSavedAt: null,
      error: null,
    });
  },
}));
