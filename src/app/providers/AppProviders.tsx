import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { Toaster } from '@/components/ui/toast';
import { TooltipProvider } from '@/components/ui/tooltip';
import { usePreferenceStore } from '@/store/usePreferenceStore';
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
  const reducedMotion = usePreferenceStore((state) => state.preference.reducedMotion);
  const loadPreferences = usePreferenceStore((state) => state.load);

  useEffect(() => {
    void loadPreferences();
  }, [loadPreferences]);

  useEffect(() => {
    document.documentElement.lang = interfaceLanguage;
  }, [interfaceLanguage]);

  return (
    <MotionConfig reducedMotion={motionSettingByPreference[reducedMotion]}>
      <TooltipProvider delayDuration={300}>
        {children}
        <Toaster />
      </TooltipProvider>
    </MotionConfig>
  );
}
