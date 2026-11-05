import { create } from 'zustand';
import { DEFAULT_LANGUAGE, DEMO_USER_ID } from '@/lib/constants/app';
import { preferenceRepository } from '@/services/repositories';
import type { Language } from '@/types/common';
import type { UserPreference } from '@/types/domain';

type PreferenceLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

interface PreferenceState {
  preference: UserPreference;
  status: PreferenceLoadStatus;
  load: () => Promise<void>;
  setInterfaceLanguage: (language: Language) => Promise<void>;
  setSidebarCollapsed: (collapsed: boolean) => Promise<void>;
}

function createDefaultPreference(): UserPreference {
  return {
    userId: DEMO_USER_ID,
    interfaceLanguage: DEFAULT_LANGUAGE,
    practiceLanguage: DEFAULT_LANGUAGE,
    reducedMotion: 'system',
    sidebarCollapsed: false,
    updatedAt: new Date(0).toISOString(),
  };
}

export const usePreferenceStore = create<PreferenceState>()((set, get) => ({
  preference: createDefaultPreference(),
  status: 'idle',

  async load() {
    set({ status: 'loading' });
    try {
      const stored = await preferenceRepository.get(DEMO_USER_ID);
      set({ preference: stored ?? createDefaultPreference(), status: 'ready' });
    } catch {
      set({ status: 'error' });
    }
  },

  async setInterfaceLanguage(language) {
    const next: UserPreference = {
      ...get().preference,
      interfaceLanguage: language,
      updatedAt: new Date().toISOString(),
    };
    const saved = await preferenceRepository.save(next);
    set({ preference: saved });
  },

  async setSidebarCollapsed(collapsed) {
    const next: UserPreference = {
      ...get().preference,
      sidebarCollapsed: collapsed,
      updatedAt: new Date().toISOString(),
    };
    const saved = await preferenceRepository.save(next);
    set({ preference: saved });
  },
}));
