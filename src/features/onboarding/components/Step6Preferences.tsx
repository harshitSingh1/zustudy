import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Coffee, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormDescription, FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  BREAK_DURATION_PRESETS,
  LANGUAGE_PREFERENCE_OPTIONS,
  LEARNING_STYLE_OPTIONS,
  SESSION_DURATION_PRESETS,
  STUDY_ENVIRONMENT_OPTIONS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type {
  LearningStyleKey,
  StudentPreferencesDetails,
  StudyEnvironmentKey,
} from '@/types/onboarding';

export function Step6Preferences() {
  const { t } = useTranslation();
  const profile = useOnboardingStore((s) => s.profile);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const setPreferredLanguage = useOnboardingStore((s) => s.setPreferredLanguage);
  const advanceStep = useOnboardingStore((s) => s.advanceStep);
  const goBackStep = useOnboardingStore((s) => s.goBackStep);
  const skipCurrentStep = useOnboardingStore((s) => s.skipCurrentStep);

  const preferences = profile.preferences;

  const isSessionPreset = SESSION_DURATION_PRESETS.includes(
    preferences.sessionDurationMinutes,
  );
  const isBreakPreset = BREAK_DURATION_PRESETS.includes(
    preferences.breakDurationMinutes,
  );

  const [customSessionMode, setCustomSessionMode] = useState(!isSessionPreset);
  const [customBreakMode, setCustomBreakMode] = useState(!isBreakPreset);
  const [stepError, setStepError] = useState<string | null>(null);

  async function updatePreferences(patch: Partial<StudentPreferencesDetails>) {
    setStepError(null);
    await updateProfileDraft({
      preferences: {
        ...preferences,
        ...patch,
      },
    });
  }

  async function toggleLearningStyle(style: LearningStyleKey) {
    const exists = preferences.learningStyles.includes(style);
    const next = exists
      ? preferences.learningStyles.filter((s) => s !== style)
      : [...preferences.learningStyles, style];
    await updatePreferences({ learningStyles: next });
  }

  async function handleSelectEnvironment(env: StudyEnvironmentKey) {
    await updatePreferences({ studyEnvironment: env });
  }

  async function handleContinue() {
    if (
      preferences.sessionDurationMinutes < 10 ||
      preferences.sessionDurationMinutes > 180
    ) {
      setStepError(t('onboarding.validation.sessionDurationRange'));
      return;
    }
    if (
      preferences.breakDurationMinutes < 1 ||
      preferences.breakDurationMinutes > 60
    ) {
      setStepError(t('onboarding.validation.breakDurationRange'));
      return;
    }
    setStepError(null);
    await advanceStep(undefined, 'preferences');
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <span>{t('onboarding.step6.navTitle')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('onboarding.nav.optionalBadge')}</span>
        </div>
        <h1 className="heading-page text-balance">{t('onboarding.step6.heading')}</h1>
        <p className="text-base text-foreground-soft">{t('onboarding.step6.subheading')}</p>
      </div>

      {/* Session & Break Duration */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-5">
          {/* Session Duration */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-base font-bold text-foreground">
                {t('onboarding.step6.sessionDurationHeading')}
              </h2>
              <p className="text-xs text-foreground-soft">
                {t('onboarding.step6.sessionDurationDesc')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {SESSION_DURATION_PRESETS.map((mins) => {
                const selected =
                  !customSessionMode && preferences.sessionDurationMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      setCustomSessionMode(false);
                      void updatePreferences({ sessionDurationMinutes: mins });
                    }}
                    aria-pressed={selected}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg border py-3 text-sm font-bold numeric-tabular transition-colors',
                      selected
                        ? 'border-primary bg-primary text-background'
                        : 'border-border bg-surface hover:bg-surface-hover text-foreground',
                    )}
                  >
                    <Timer aria-hidden="true" className="size-4" />
                    <span>
                      {t('onboarding.step6.minutesUnit').replace('{minutes}', String(mins))}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setCustomSessionMode(true)}
                aria-pressed={customSessionMode}
                className={cn(
                  'flex items-center justify-center rounded-lg border py-3 text-sm font-bold transition-colors',
                  customSessionMode
                    ? 'border-primary bg-primary text-background'
                    : 'border-border bg-surface hover:bg-surface-hover text-foreground-soft',
                )}
              >
                {t('onboarding.duration.custom')}
              </button>
            </div>

            {customSessionMode && (
              <div className="flex flex-col gap-1.5 pt-1 sm:w-64">
                <Label htmlFor="custom-session-duration">
                  {t('onboarding.step6.customSessionLabel')}
                </Label>
                <Input
                  id="custom-session-duration"
                  type="number"
                  min={10}
                  max={180}
                  value={preferences.sessionDurationMinutes}
                  onChange={(e) =>
                    void updatePreferences({
                      sessionDurationMinutes: Number(e.target.value) || 25,
                    })
                  }
                  className="numeric-tabular"
                />
              </div>
            )}
          </div>

          {/* Break Duration */}
          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-base font-bold text-foreground">
                {t('onboarding.step6.breakDurationHeading')}
              </h2>
              <p className="text-xs text-foreground-soft">
                {t('onboarding.step6.breakDurationDesc')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {BREAK_DURATION_PRESETS.map((mins) => {
                const selected =
                  !customBreakMode && preferences.breakDurationMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      setCustomBreakMode(false);
                      void updatePreferences({ breakDurationMinutes: mins });
                    }}
                    aria-pressed={selected}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg border py-2.5 text-sm font-bold numeric-tabular transition-colors',
                      selected
                        ? 'border-primary bg-primary text-background'
                        : 'border-border bg-surface hover:bg-surface-hover text-foreground',
                    )}
                  >
                    <Coffee aria-hidden="true" className="size-4" />
                    <span>
                      {t('onboarding.step6.minutesUnit').replace('{minutes}', String(mins))}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setCustomBreakMode(true)}
                aria-pressed={customBreakMode}
                className={cn(
                  'flex items-center justify-center rounded-lg border py-2.5 text-sm font-bold transition-colors',
                  customBreakMode
                    ? 'border-primary bg-primary text-background'
                    : 'border-border bg-surface hover:bg-surface-hover text-foreground-soft',
                )}
              >
                {t('onboarding.duration.custom')}
              </button>
            </div>

            {customBreakMode && (
              <div className="flex flex-col gap-1.5 pt-1 sm:w-64">
                <Label htmlFor="custom-break-duration">
                  {t('onboarding.step6.customBreakLabel')}
                </Label>
                <Input
                  id="custom-break-duration"
                  type="number"
                  min={1}
                  max={60}
                  value={preferences.breakDurationMinutes}
                  onChange={(e) =>
                    void updatePreferences({
                      breakDurationMinutes: Number(e.target.value) || 5,
                    })
                  }
                  className="numeric-tabular"
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Learning Style & Study Environment */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-base font-bold text-foreground">
                {t('onboarding.step6.learningStyleHeading')}
              </h2>
              <p className="text-xs text-foreground-soft">
                {t('onboarding.step6.learningStyleDesc')}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {LEARNING_STYLE_OPTIONS.map((style) => {
                const selected = preferences.learningStyles.includes(style.key);
                return (
                  <button
                    key={style.key}
                    type="button"
                    onClick={() => void toggleLearningStyle(style.key)}
                    aria-pressed={selected}
                    className={cn(
                      'flex items-start justify-between gap-3 rounded-lg border p-3.5 text-left transition-colors',
                      selected
                        ? 'border-primary bg-primary/15 text-foreground shadow-card'
                        : 'border-border bg-surface hover:bg-surface-hover text-foreground',
                    )}
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-foreground">
                        {t(style.labelKey)}
                      </span>
                      <span className="text-xs text-foreground-soft">
                        {t(style.descriptionKey)}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-sm border',
                        selected
                          ? 'border-primary bg-primary text-background'
                          : 'border-border-input bg-surface',
                      )}
                    >
                      {selected && <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Study Environment */}
          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <h2 className="font-heading text-base font-bold text-foreground">
              {t('onboarding.step6.environmentHeading')}
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {STUDY_ENVIRONMENT_OPTIONS.map((env) => {
                const selected = preferences.studyEnvironment === env.key;
                return (
                  <button
                    key={env.key}
                    type="button"
                    onClick={() => void handleSelectEnvironment(env.key)}
                    aria-pressed={selected}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition-colors',
                      selected
                        ? 'border-primary bg-primary/15 text-foreground'
                        : 'border-border bg-surface hover:bg-surface-hover text-foreground-soft',
                    )}
                  >
                    <span>{t(env.labelKey)}</span>
                    {selected && <Check aria-hidden="true" className="size-3.5 text-primary" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language Preference */}
          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <h2 className="font-heading text-base font-bold text-foreground">
              {t('onboarding.step6.languageHeading')}
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {LANGUAGE_PREFERENCE_OPTIONS.map((lang) => {
                const selected = profile.preferredLanguage === lang.key;
                return (
                  <button
                    key={lang.key}
                    type="button"
                    onClick={() => void setPreferredLanguage(lang.key)}
                    aria-pressed={selected}
                    className={cn(
                      'flex flex-col items-start gap-1 rounded-lg border p-3.5 text-left transition-colors',
                      selected
                        ? 'border-primary bg-primary/15 text-foreground'
                        : 'border-border bg-surface hover:bg-surface-hover text-foreground-soft',
                    )}
                  >
                    <span className="text-sm font-semibold text-foreground">
                      {t(lang.labelKey)}
                    </span>
                    <span className="text-xs text-foreground-soft">
                      {t(lang.descriptionKey)}
                    </span>
                  </button>
                );
              })}
            </div>
            <FormDescription>{t('onboarding.step6.languageDisclaimer')}</FormDescription>
          </div>

          {stepError && <FormMessage>{stepError}</FormMessage>}
        </CardContent>
      </Card>

      {/* Step Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          leadingIcon={<ArrowLeft className="size-4" />}
          onClick={() => void goBackStep()}
        >
          {t('onboarding.nav.back')}
        </Button>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            onClick={() => void skipCurrentStep()}
          >
            {t('onboarding.nav.skipStep')}
          </Button>
          <Button
            type="button"
            size="lg"
            trailingIcon={<ArrowRight className="size-4" />}
            onClick={() => void handleContinue()}
          >
            {t('onboarding.nav.continue')}
          </Button>
        </div>
      </div>
    </div>
  );
}
