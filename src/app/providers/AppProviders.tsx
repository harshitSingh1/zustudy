import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { Toaster } from '@/components/ui/toast';
import { TooltipProvider } from '@/components/ui/tooltip';
import { MobileInstallPopup } from '@/components/pwa/MobileInstallPopup';
import { PWAUpdatePrompt } from '@/components/pwa/PWAUpdatePrompt';
import { useAuthStore } from '@/store/useAuthStore';
import {
  applyThemeToDocument,
  usePreferenceStore,
} from '@/store/usePreferenceStore';
import type { ReducedMotionPreference } from '@/types/common';

type MotionReducedSetting = NonNullable<ComponentProps<typeof MotionConfig>['reducedMotion']>;

const motionSettingByPreference: Record<ReducedMotionPreference, MotionReducedSetting> = {
  system: 'user',
  on: 'always',
  off: 'never',
};

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  const interfaceLanguage = usePreferenceStore((state) => state.preference.interfaceLanguage);
  const theme = usePreferenceStore((state) => state.preference.theme);
  const reducedMotion = usePreferenceStore((state) => state.preference.reducedMotion);
  const loadPreferences = usePreferenceStore((state) => state.load);
  const initializeAuth = useAuthStore((state) => state.initialize);

  useEffect(() => {
    void loadPreferences();
    void initializeAuth();
  }, [loadPreferences, initializeAuth]);

  useEffect(() => {
    document.documentElement.lang = interfaceLanguage;
  }, [interfaceLanguage]);

  useEffect(() => {
    applyThemeToDocument(theme ?? 'light');
  }, [theme]);

  return (
    <MotionConfig reducedMotion={motionSettingByPreference[reducedMotion]}>
      <TooltipProvider delayDuration={300}>
        {children}
        <MobileInstallPopup />
        <PWAUpdatePrompt />
        <Toaster />
      </TooltipProvider>
    </MotionConfig>
  );
}
