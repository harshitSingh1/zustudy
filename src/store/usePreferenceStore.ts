import { create } from 'zustand';
import {
  DEFAULT_LANGUAGE,
  DEFAULT_THEME,
  DEMO_USER_ID,
} from '@/lib/constants/app';
import { preferenceRepository } from '@/services/repositories';
import { syncEngine } from '@/services/sync/syncEngine';
import type { Language, ThemeMode } from '@/types/common';
import type { UserPreference } from '@/types/domain';

type PreferenceLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

interface PreferenceState {
  preference: UserPreference;
  status: PreferenceLoadStatus;
  load: () => Promise<void>;
  setInterfaceLanguage: (language: Language) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
  setSidebarCollapsed: (collapsed: boolean) => Promise<void>;
  setDataSaver: (enabled: boolean) => Promise<void>;
}

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
  root.style.colorScheme = theme;
}

export function createDefaultPreference(): UserPreference {
  return {
    userId: DEMO_USER_ID,
    interfaceLanguage: DEFAULT_LANGUAGE,
    practiceLanguage: DEFAULT_LANGUAGE,
    theme: DEFAULT_THEME,
    reducedMotion: 'system',
    sidebarCollapsed: false,
    dataSaver: false,
    updatedAt: new Date(0).toISOString(),
  };
}

async function trackPreferenceSave(saved: UserPreference): Promise<void> {
  try {
    await syncEngine.trackMutation(
      'profile',
      saved.userId,
      'UPDATE',
      saved as unknown as Record<string, unknown>,
    );
  } catch {
    // Non-fatal offline sync queue enqueue
  }
}

export const usePreferenceStore = create<PreferenceState>()((set, get) => {
  const initialPreference = createDefaultPreference();
  applyThemeToDocument(initialPreference.theme);

  return {
    preference: initialPreference,
    status: 'idle',

    async load() {
      set({ status: 'loading' });
      try {
        const stored = await preferenceRepository.get(DEMO_USER_ID);
        const resolved = stored
          ? {
              ...createDefaultPreference(),
              ...stored,
              theme: stored.theme ?? DEFAULT_THEME,
            }
          : createDefaultPreference();
        applyThemeToDocument(resolved.theme);
        set({ preference: resolved, status: 'ready' });
      } catch {
        const fallback = createDefaultPreference();
        applyThemeToDocument(fallback.theme);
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
      await trackPreferenceSave(saved);
    },

    async setTheme(theme) {
      applyThemeToDocument(theme);
      const next: UserPreference = {
        ...get().preference,
        theme,
        updatedAt: new Date().toISOString(),
      };
      const saved = await preferenceRepository.save(next);
      set({ preference: saved });
      await trackPreferenceSave(saved);
    },

    async toggleTheme() {
      const current = get().preference.theme ?? DEFAULT_THEME;
      const nextTheme: ThemeMode = current === 'dark' ? 'light' : 'dark';
      await get().setTheme(nextTheme);
    },

    async setSidebarCollapsed(collapsed) {
      const next: UserPreference = {
        ...get().preference,
        sidebarCollapsed: collapsed,
        updatedAt: new Date().toISOString(),
      };
      const saved = await preferenceRepository.save(next);
      set({ preference: saved });
      await trackPreferenceSave(saved);
    },

    async setDataSaver(enabled) {
      const next: UserPreference = {
        ...get().preference,
        dataSaver: enabled,
        updatedAt: new Date().toISOString(),
      };
      const saved = await preferenceRepository.save(next);
      set({ preference: saved });
      await trackPreferenceSave(saved);
    },
  };
});
