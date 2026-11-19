import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Crown,
  Globe,
  Moon,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
} from 'lucide-react';
import { AccountPrivacyAndDeletionCard } from '@/components/auth/AccountPrivacyAndDeletionCard';
import { ProBadge } from '@/components/membership/ProBadge';
import { PWAOfflineSettingsCard } from '@/components/pwa/PWAOfflineSettingsCard';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils';
import { isDevMembershipOverrideAllowed } from '@/services/membership/entitlementService';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useMembershipStore } from '@/store/useMembershipStore';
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

  const effectiveTier = useMembershipStore((s) => s.effectiveTier);
  const devOverrideTier = useMembershipStore((s) => s.devOverrideTier);
  const setDevOverrideTier = useMembershipStore((s) => s.setDevOverrideTier);
  const openProDialog = useMembershipStore((s) => s.openProDialog);
  const isProUser = effectiveTier === 'pro';
  const showDevSwitcher = isDevMembershipOverrideAllowed();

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
        data-tour-target="settings.appearance"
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

      {/* Membership & Plan Access Card */}
      <div
        data-testid="settings-membership-card"
        className="rounded-2xl border border-border bg-surface p-6 text-foreground shadow-card"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-500" />
              <h2 className="text-lg font-bold text-foreground">
                {t('membership.settings.cardTitle')}
              </h2>
              {isProUser && <ProBadge size="sm" />}
            </div>
            <p className="text-xs text-foreground-soft">
              {t('membership.settings.cardSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Link
              to={ROUTES.membership}
              data-testid="settings-manage-membership-link"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              <Crown className="h-3.5 w-3.5" />
              <span>{t('commerce.membership.eyebrow')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              data-testid="settings-compare-plans-btn"
              onClick={() => openProDialog()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-800 dark:text-amber-200 hover:bg-amber-500/25 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              <span>{t('membership.cta.compareFreeVsPro')}</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-border bg-surface-elevated/60 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-foreground-soft">
              {t('membership.settings.currentPlanLabel')}
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <span
                data-testid="settings-current-plan-value"
                className="text-base font-black text-foreground"
              >
                {isProUser
                  ? t('membership.tier.pro')
                  : t('membership.tier.free')}
              </span>
              {isProUser && <ProBadge size="sm" />}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface-elevated/60 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-foreground-soft">
              {t('membership.settings.statusLabel')}
            </p>
            <p className="mt-1.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
              {isProUser
                ? t('membership.settings.statusActivePro')
                : t('membership.settings.statusActiveFree')}
            </p>
          </div>
        </div>

        {showDevSwitcher && (
          <div
            data-testid="settings-dev-membership-switcher"
            className="mt-4 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-4"
          >
            <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
              {t('membership.settings.devOverrideLabel')}
            </p>
            <p className="mt-0.5 text-[11px] text-foreground-soft">
              {t('membership.settings.devOverrideDesc')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="dev-tier-override-default"
                onClick={() => {
                  setDevOverrideTier(null);
                  void hydrateAndSync();
                }}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                  devOverrideTier === null
                    ? 'bg-sky-600 text-white'
                    : 'border border-border bg-surface text-foreground-soft hover:text-foreground',
                )}
              >
                {t('membership.settings.devUseBackendDefault')}
              </button>
              <button
                type="button"
                data-testid="dev-tier-override-free"
                onClick={() => {
                  setDevOverrideTier('free');
                  void hydrateAndSync();
                }}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                  devOverrideTier === 'free'
                    ? 'bg-sky-600 text-white'
                    : 'border border-border bg-surface text-foreground-soft hover:text-foreground',
                )}
              >
                {t('membership.settings.devForceFree')}
              </button>
              <button
                type="button"
                data-testid="dev-tier-override-pro"
                onClick={() => {
                  setDevOverrideTier('pro');
                  void hydrateAndSync();
                }}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                  devOverrideTier === 'pro'
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-border bg-surface text-foreground-soft hover:text-foreground',
                )}
              >
                {t('membership.settings.devForcePro')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Account Security, Privacy & Deletion Controls */}
      <AccountPrivacyAndDeletionCard />

      {/* PWA, Offline Storage & Backup Settings */}
      <div data-tour-target="settings.offline">
        <PWAOfflineSettingsCard />
      </div>

      {/* Gamification & Personalization Preferences */}
      <div
        data-testid="settings-gamification-preferences-card"
        data-tour-target="settings.preferences"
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
