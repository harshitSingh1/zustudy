import React, { useEffect } from 'react';
import { Bell, Globe, Moon, Sun, Trophy, Volume2 } from 'lucide-react';
import { AccountPrivacyAndDeletionCard } from '@/components/auth/AccountPrivacyAndDeletionCard';
import { PWAOfflineSettingsCard } from '@/components/pwa/PWAOfflineSettingsCard';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { useGamificationStore } from '@/store/useGamificationStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import type { Language, ThemeMode } from '@/types/common';

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const language = usePreferenceStore((s) => s.preference.interfaceLanguage);
  const setInterfaceLanguage = usePreferenceStore(
    (s) => s.setInterfaceLanguage,
  );
  const theme = usePreferenceStore((s) => s.preference.theme);
  const setTheme = usePreferenceStore((s) => s.setTheme);

  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const preferences = useGamificationStore((s) => s.profile.preferences);
  const updateGamificationPreferences = useGamificationStore(
    (s) => s.updateGamificationPreferences,
  );

  useEffect(() => {
    void hydrateAndSync();
  }, [hydrateAndSync]);

  const themeOptions: { value: ThemeMode; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];

  const langOptions: { value: Language; label: string }[] = [
    { value: 'en', label: 'English' },
    { value: 'hi', label: 'हिन्दी (Hindi)' },
    { value: 'hinglish', label: 'Hinglish (हिंग्लिश)' },
  ];

  return (
    <div
      data-testid="settings-page"
      className="mx-auto max-w-4xl space-y-6 pb-10"
    >
      <div
        data-testid="settings-appearance-card"
        className="rounded-2xl border border-border bg-surface p-6 text-foreground shadow-card"
      >
        <h1 className="text-xl font-bold text-foreground">
          {t('pages.settings.title')}
        </h1>
        <p className="mt-1 text-xs text-foreground-soft">
          {t('pages.settings.description')}
        </p>

        {/* Appearance & Language */}
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface-elevated/60 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              {theme === 'dark' ? (
                <Moon className="h-4 w-4 text-sky-500" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
              <span>Appearance Theme</span>
            </div>
            <div className="mt-3 flex gap-2">
              {themeOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => void setTheme(opt.value)}
                  className={cn(
                    'flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition',
                    theme === opt.value
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'border border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface-elevated/60 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Globe className="h-4 w-4 text-emerald-500" />
              <span>Language / भाषा</span>
            </div>
            <div className="mt-3 flex gap-2">
              {langOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => void setInterfaceLanguage(opt.value)}
                  className={cn(
                    'flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition',
                    language === opt.value
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'border border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Account Security, Privacy & Deletion Controls */}
      <AccountPrivacyAndDeletionCard />

      {/* PWA, Offline Storage & Backup Settings */}
      <PWAOfflineSettingsCard />

      {/* Gamification & Personalization Preferences */}
      <div
        data-testid="settings-gamification-preferences-card"
        className="rounded-2xl border border-border bg-surface p-6 text-foreground shadow-card"
      >
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          <h2 className="text-lg font-bold text-foreground">
            {t('gamification.preferences.title')}
          </h2>
        </div>

        <div className="mt-4 divide-y divide-border">
          <label className="flex cursor-pointer items-center justify-between py-3.5">
            <div>
              <p className="text-sm font-semibold text-foreground">
                {t('gamification.preferences.celebrationsEnabled')}
              </p>
              <p className="text-xs text-foreground-soft">
                {t('gamification.preferences.celebrationsDesc')}
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences.celebrationsEnabled}
              onChange={(e) =>
                void updateGamificationPreferences({
                  celebrationsEnabled: e.target.checked,
                })
              }
              className="h-4 w-4 rounded-sm accent-sky-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between py-3.5">
            <div className="flex items-start gap-2.5">
              <Bell className="mt-0.5 h-4 w-4 text-sky-500" />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {t('gamification.preferences.achievementNotificationsEnabled')}
                </p>
                <p className="text-xs text-foreground-soft">
                  {t('gamification.preferences.achievementNotificationsDesc')}
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.achievementNotificationsEnabled}
              onChange={(e) =>
                void updateGamificationPreferences({
                  achievementNotificationsEnabled: e.target.checked,
                })
              }
              className="h-4 w-4 rounded-sm accent-sky-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between py-3.5">
            <div className="flex items-start gap-2.5">
              <Volume2 className="mt-0.5 h-4 w-4 text-emerald-500" />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {t('gamification.preferences.soundEffectsEnabled')}
                </p>
                <p className="text-xs text-foreground-soft">
                  {t('gamification.preferences.soundEffectsDesc')}
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.soundEffectsEnabled}
              onChange={(e) =>
                void updateGamificationPreferences({
                  soundEffectsEnabled: e.target.checked,
                })
              }
              className="h-4 w-4 rounded-sm accent-sky-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between py-3.5">
            <div>
              <p className="text-sm font-semibold text-foreground">
                {t('gamification.preferences.showDashboardXpWidget')}
              </p>
              <p className="text-xs text-foreground-soft">
                {t('gamification.preferences.showDashboardXpWidgetDesc')}
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences.showDashboardXpWidget}
              onChange={(e) =>
                void updateGamificationPreferences({
                  showDashboardXpWidget: e.target.checked,
                })
              }
              className="h-4 w-4 rounded-sm accent-sky-600"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
