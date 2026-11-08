import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { onboardingRepository, subjectRepository } from '@/services/repositories';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import {
  createDefaultOnboardingProfile,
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

export function calculateOnboardingCompletionPercent(
  profile: StudentOnboardingProfile,
  completedSteps: readonly OnboardingStepId[],
): number {
  if (profile.onboardingCompleted) {
    return 100;
  }

  let points = 0;
  const maxPoints = 7;

  // 1. Welcome profile
  if (profile.fullName.trim().length >= 2 && profile.displayName.trim().length >= 2) {
    points += 1;
  }
  // 2. Examinations
  if (
    profile.examinations.length > 0 ||
    profile.exploringExaminations ||
    completedSteps.includes('examinations')
  ) {
    points += 1;
  }
  // 3. Education
  if (completedSteps.includes('education')) {
    points += 1;
  }
  // 4. Subjects
  if (profile.subjects.length > 0) {
    points += 1;
  }
  // 5. Availability
  if (
    completedSteps.includes('availability') ||
    (profile.availability.availableDays.length > 0 &&
      profile.availability.dailyAvailableMinutes >= 30 &&
      completedSteps.includes('subjects'))
  ) {
    points += 1;
  }
  // 6. Preferences
  if (completedSteps.includes('preferences')) {
    points += 1;
  }
  // 7. Goals
  if (completedSteps.includes('goals')) {
    points += 1;
  }

  return Math.min(100, Math.round((points / maxPoints) * 100));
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
      const [completedProfile, draftRecord] = await Promise.all([
        onboardingRepository.getProfile(DEMO_USER_ID),
        onboardingRepository.getDraft(DEMO_USER_ID),
      ]);

      if (completedProfile && completedProfile.onboardingCompleted) {
        if (options?.forceEdit) {
          set({
            status: 'ready',
            profile: completedProfile,
            savedCompletedProfile: completedProfile,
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
            lastSavedAt: completedProfile.updatedAt,
            error: null,
          });
          return;
        }

        // Do not overwrite an existing completed profile with a fresh draft
        set({
          status: 'ready',
          profile: completedProfile,
          savedCompletedProfile: completedProfile,
          isEditingCompleted: false,
          currentStepIndex: ONBOARDING_STEPS.length - 1,
          completedSteps: [...ONBOARDING_STEPS],
          lastSavedAt: completedProfile.updatedAt,
          error: null,
        });
        return;
      }

      if (draftRecord) {
        set({
          status: 'ready',
          profile: draftRecord.profile,
          savedCompletedProfile: null,
          isEditingCompleted: false,
          currentStepIndex: clampStepIndex(draftRecord.currentStepIndex),
          completedSteps: draftRecord.completedSteps,
          lastSavedAt: draftRecord.updatedAt,
          error: null,
        });
        return;
      }

      const currentInterfaceLang = usePreferenceStore.getState().preference.interfaceLanguage;
      const freshProfile = createDefaultOnboardingProfile(DEMO_USER_ID);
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
    const updatedProfile: StudentOnboardingProfile =
      typeof updater === 'function'
        ? { ...updater(state.profile), updatedAt: now }
        : { ...state.profile, ...updater, updatedAt: now };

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
          set({ lastSavedAt: now });
        } catch {
          set({ error: 'errors.storage' });
        }
      };
      activeSavePromise = (activeSavePromise ?? Promise.resolve()).then(saveTask);
      await activeSavePromise;
    }
  },

  async advanceStep(updater, markStepCompleted) {
    const state = get();
    const currentStepId = ONBOARDING_STEPS[state.currentStepIndex];
    const stepToMark = markStepCompleted ?? currentStepId;
    const now = new Date().toISOString();

    const updatedProfile: StudentOnboardingProfile = updater
      ? typeof updater === 'function'
        ? { ...updater(state.profile), updatedAt: now }
        : { ...state.profile, ...updater, updatedAt: now }
      : { ...state.profile, updatedAt: now };

    const nextCompleted = Array.from(new Set([...state.completedSteps, stepToMark]));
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
    const interfaceLang = lang === 'hi' ? 'hi' : 'en';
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

    const candidate: StudentOnboardingProfile = {
      ...state.profile,
      fullName: state.profile.fullName.trim(),
      displayName: state.profile.displayName.trim(),
    };

    if (candidate.fullName.length < 2) {
      set({ error: 'onboarding.validation.fullNameMin' });
      return { success: false, errorKey: 'onboarding.validation.fullNameMin' };
    }

    if (candidate.displayName.length < 2) {
      set({ error: 'onboarding.validation.displayNameMin' });
      return { success: false, errorKey: 'onboarding.validation.displayNameMin' };
    }

    if (candidate.subjects.length === 0) {
      set({ error: 'onboarding.validation.atLeastOneSubject' });
      return { success: false, errorKey: 'onboarding.validation.atLeastOneSubject' };
    }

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
    try {
      const saved = await onboardingRepository.completeOnboarding(candidate, {
        allowOverwriteCompleted: state.isEditingCompleted,
      });

      const dailyTarget =
        saved.goals.dailyStudyMinutes > 0
          ? saved.goals.dailyStudyMinutes
          : saved.availability.dailyAvailableMinutes || 240;
      const defaultPerSubjectTarget = Math.max(
        30,
        Math.round(dailyTarget / Math.max(1, saved.subjects.length)),
      );
      await subjectRepository.syncFromOnboardingSubjects(
        saved.userId,
        saved.subjects,
        defaultPerSubjectTarget,
      );

      const interfaceLang = saved.preferredLanguage === 'hi' ? 'hi' : 'en';
      await usePreferenceStore.getState().setInterfaceLanguage(interfaceLang);

      set({
        status: 'completed',
        profile: saved,
        savedCompletedProfile: saved,
        isEditingCompleted: false,
        completedSteps: [...ONBOARDING_STEPS],
        lastSavedAt: saved.updatedAt,
        error: null,
      });
      return { success: true };
    } catch {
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
