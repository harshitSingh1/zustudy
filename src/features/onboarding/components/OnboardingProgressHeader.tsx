import { useEffect } from 'react';
import { Check, LogOut, Save, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { LanguageSelector } from '@/components/layout/LanguageSelector';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { notify } from '@/components/ui/notify';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import {
  ONBOARDING_STEP_META,
  ONBOARDING_STEPS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { resolveStudentDisplayName } from '@/services/profile/profileCompletion';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import {
  calculateOnboardingCompletionPercent,
  useOnboardingStore,
} from '@/store/useOnboardingStore';

export function OnboardingProgressHeader() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();

  const currentStepIndex = useOnboardingStore((s) => s.currentStepIndex);
  const completedSteps = useOnboardingStore((s) => s.completedSteps);
  const profile = useOnboardingStore((s) => s.profile);
  const status = useOnboardingStore((s) => s.status);
  const setStepIndex = useOnboardingStore((s) => s.setStepIndex);
  const saveDraftNow = useOnboardingStore((s) => s.saveDraftNow);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);

  const authUser = useAuthStore((s) => s.user);
  const personalizationName = useGamificationStore((s) => s.profile.displayName);

  const resolvedAccountName = resolveStudentDisplayName({
    onboardingDisplayName: profile.displayName,
    onboardingFullName: profile.fullName,
    personalizationDisplayName: personalizationName,
    authFullName: authUser?.fullName,
    authEmail: authUser?.email,
    fallback: '',
  });

  const totalSteps = ONBOARDING_STEPS.length;
  const currentStepNumber = Math.min(totalSteps, currentStepIndex + 1);
  const completedCount = ONBOARDING_STEPS.filter((stepId) =>
    completedSteps.includes(stepId),
  ).length;
  const remainingCount = Math.max(0, totalSteps - completedCount);
  const completionPercent = calculateOnboardingCompletionPercent(
    profile,
    completedSteps,
  );

  useEffect(() => {
    if (status === 'ready' && profile.preferredLanguage !== language) {
      void updateProfileDraft(
        { preferredLanguage: language },
        { persistDraft: false },
      );
    }
  }, [language, profile.preferredLanguage, status, updateProfileDraft]);

  async function handleSaveProgress() {
    const ok = await saveDraftNow();
    if (ok) {
      notify.success(t('onboarding.header.savedToast'));
    }
  }

  const stepMeta =
    ONBOARDING_STEP_META[currentStepIndex] ?? ONBOARDING_STEP_META[0];

  const stepCounterText = t('onboarding.header.stepCounter')
    .replace('{current}', String(currentStepNumber))
    .replace('{total}', String(totalSteps));

  const completedCountText = t('onboarding.header.completedCount')
    .replace('{completed}', String(completedCount))
    .replace('{remaining}', String(remainingCount));

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-3 py-2 sm:px-5 lg:px-6">
        {/* Top Row: Brand, Signup Account Pill, Theme Toggle, Language Switch, Save & Exit */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo to={ROUTES.dashboard} />
            {resolvedAccountName && resolvedAccountName !== 'Student' && (
              <div
                data-testid="onboarding-signup-identity-pill"
                className="hidden items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-medium text-foreground sm:inline-flex"
              >
                <UserCheck aria-hidden="true" className="size-3.5 text-primary" />
                <span className="font-semibold">{resolvedAccountName}</span>
                {authUser?.email && authUser.email !== 'demo@zustudy.app' && (
                  <span className="text-foreground-soft">· {authUser.email}</span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSelector />

            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={status === 'saving'}
              leadingIcon={<Save className="size-4" />}
              onClick={() => void handleSaveProgress()}
            >
              <span className="hidden sm:inline">
                {t('onboarding.header.saveProgress')}
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              leadingIcon={<LogOut className="size-4" />}
              onClick={() => navigate(ROUTES.dashboard)}
            >
              <span className="hidden sm:inline">{t('onboarding.header.exit')}</span>
            </Button>
          </div>
        </div>

        {/* Progress Bar & Metrics */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-soft">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <span className="numeric-tabular">{stepCounterText}</span>
              <span aria-hidden="true">·</span>
              <span>{t(stepMeta.titleKey)}</span>
            </div>
            <span className="numeric-tabular">{completedCountText}</span>
          </div>

          <ProgressBar
            label={t('onboarding.header.completionLabel')}
            value={completionPercent}
            max={100}
            size="sm"
            tone="primary"
          />
        </div>

        {/* 4-Step Navigation Stepper */}
        <nav aria-label="Onboarding steps">
          <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {ONBOARDING_STEP_META.map((step, index) => {
              const isCurrent = index === currentStepIndex;
              const isCompleted = completedSteps.includes(step.id);
              const isReachable = isCompleted || index <= currentStepIndex;

              return (
                <li key={step.id}>
                  <button
                    type="button"
                    disabled={!isReachable}
                    onClick={() => void setStepIndex(index)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      isCurrent &&
                        'border-primary bg-primary/15 text-foreground shadow-card',
                      !isCurrent &&
                        isCompleted &&
                        'border-success/35 bg-success/10 text-foreground hover:bg-success/15',
                      !isCurrent &&
                        !isCompleted &&
                        'border-border bg-surface text-foreground-subtle',
                      !isReachable && 'cursor-not-allowed opacity-50',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold numeric-tabular',
                        isCurrent && 'bg-primary text-background',
                        !isCurrent && isCompleted && 'bg-success text-background',
                        !isCurrent &&
                          !isCompleted &&
                          'bg-surface-hover text-foreground-soft',
                      )}
                    >
                      {isCompleted && !isCurrent ? (
                        <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                      ) : (
                        step.stepNumber
                      )}
                    </span>
                    <span className="truncate">{t(step.shortTitleKey)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </header>
  );
}
