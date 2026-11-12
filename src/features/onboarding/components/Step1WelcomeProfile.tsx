import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Globe2, Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormDescription, FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { getInitials } from '@/lib/utils/initials';
import { cn } from '@/lib/utils/cn';
import {
  step1WelcomeSchema,
  type Step1WelcomeValues,
} from '@/lib/validation/onboarding';
import {
  AVATAR_OPTIONS,
  COMMON_TIMEZONES,
  LANGUAGE_PREFERENCE_OPTIONS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type { OnboardingLanguagePreference } from '@/types/onboarding';

export function Step1WelcomeProfile() {
  const { t } = useTranslation();
  const profile = useOnboardingStore((s) => s.profile);
  const advanceStep = useOnboardingStore((s) => s.advanceStep);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const setPreferredLanguage = useOnboardingStore((s) => s.setPreferredLanguage);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<Step1WelcomeValues>({
    resolver: zodResolver(step1WelcomeSchema),
    defaultValues: {
      fullName: profile.fullName,
      displayName: profile.displayName,
      avatarKey: profile.avatarKey,
      preferredLanguage: profile.preferredLanguage,
      timezone: profile.timezone,
    },
    mode: 'onBlur',
  });

  useEffect(() => {
    setValue('fullName', profile.fullName);
    setValue('displayName', profile.displayName);
    setValue('avatarKey', profile.avatarKey);
    setValue('preferredLanguage', profile.preferredLanguage);
    setValue('timezone', profile.timezone);
  }, [
    profile.fullName,
    profile.displayName,
    profile.avatarKey,
    profile.preferredLanguage,
    profile.timezone,
    setValue,
  ]);

  const watchedFullName = watch('fullName') ?? '';
  const watchedDisplayName = watch('displayName') ?? '';
  const watchedAvatarKey = watch('avatarKey') ?? 'initials';
  const watchedLanguage = watch('preferredLanguage') ?? 'en';
  const watchedTimezone = watch('timezone') ?? profile.timezone;

  const effectiveDisplayName = watchedDisplayName.trim() || watchedFullName.trim().split(' ')[0] || '';
  const greetingText = effectiveDisplayName
    ? t('onboarding.step1.greetingNamed').replace('{name}', effectiveDisplayName)
    : t('onboarding.step1.greetingDefault');

  const timezoneList = COMMON_TIMEZONES.includes(watchedTimezone)
    ? COMMON_TIMEZONES
    : [watchedTimezone, ...COMMON_TIMEZONES];

  function handleFullNameBlur(e: React.FocusEvent<HTMLInputElement>) {
    const val = e.target.value.trim();
    if (val && !watchedDisplayName.trim()) {
      const firstToken = val.split(/\s+/)[0] ?? val;
      setValue('displayName', firstToken, { shouldValidate: true });
      void updateProfileDraft({ fullName: val, displayName: firstToken });
    } else {
      void updateProfileDraft({ fullName: val });
    }
  }

  async function handleLanguageSelect(lang: OnboardingLanguagePreference) {
    setValue('preferredLanguage', lang, { shouldValidate: true });
    await setPreferredLanguage(lang);
  }

  async function onSubmit(values: Step1WelcomeValues) {
    await advanceStep(
      {
        fullName: values.fullName.trim(),
        displayName: values.displayName.trim(),
        avatarKey: values.avatarKey,
        preferredLanguage: values.preferredLanguage,
        timezone: values.timezone,
      },
      'welcome',
    );
  }

  const activeAvatarOption =
    AVATAR_OPTIONS.find((item) => item.key === watchedAvatarKey) ?? AVATAR_OPTIONS[0];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate>
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <span>{t('onboarding.step1.navTitle')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('onboarding.nav.requiredBadge')}</span>
        </div>
        <h1 className="heading-page text-balance">{t('onboarding.step1.heading')}</h1>
        <p className="text-base text-foreground-soft">{t('onboarding.step1.subheading')}</p>
      </div>

      {/* Live Friendly Greeting Card */}
      <Card variant="highlighted" className="border-primary/35 bg-surface-elevated">
        <CardContent className="flex items-center gap-4 p-4 sm:p-5">
          <div
            className={cn(
              'flex size-14 shrink-0 items-center justify-center rounded-xl border text-lg font-bold shadow-card',
              activeAvatarOption.accentClass,
            )}
          >
            {watchedAvatarKey === 'initials' ? (
              <span>{getInitials(effectiveDisplayName || 'ZU')}</span>
            ) : (
              <OnboardingIcon iconKey={watchedAvatarKey} className="size-6" />
            )}
          </div>
          <div className="flex flex-col gap-1">
            <p className="font-heading text-base font-bold text-foreground sm:text-lg">
              {greetingText}
            </p>
            <p className="text-xs text-foreground-soft">
              {t('onboarding.step1.displayNameHint')}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Main Identity Fields */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="onboarding-full-name">{t('onboarding.step1.fullNameLabel')}</Label>
                <span className="text-xs font-medium text-primary">
                  {t('onboarding.nav.requiredBadge')}
                </span>
              </div>
              <Input
                id="onboarding-full-name"
                autoComplete="name"
                placeholder={t('onboarding.step1.fullNamePlaceholder')}
                invalid={!!errors.fullName}
                aria-describedby={
                  errors.fullName ? 'onboarding-full-name-error' : 'onboarding-full-name-hint'
                }
                {...register('fullName', {
                  onBlur: handleFullNameBlur,
                })}
              />
              {errors.fullName ? (
                <FormMessage id="onboarding-full-name-error">
                  {t(errors.fullName.message as never)}
                </FormMessage>
              ) : (
                <FormDescription id="onboarding-full-name-hint">
                  {t('onboarding.step1.fullNameHint')}
                </FormDescription>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="onboarding-display-name">
                  {t('onboarding.step1.displayNameLabel')}
                </Label>
                <span className="text-xs font-medium text-primary">
                  {t('onboarding.nav.requiredBadge')}
                </span>
              </div>
              <Input
                id="onboarding-display-name"
                autoComplete="nickname"
                placeholder={t('onboarding.step1.displayNamePlaceholder')}
                invalid={!!errors.displayName}
                aria-describedby={
                  errors.displayName
                    ? 'onboarding-display-name-error'
                    : 'onboarding-display-name-hint'
                }
                {...register('displayName', {
                  onBlur: (e) => void updateProfileDraft({ displayName: e.target.value.trim() }),
                })}
              />
              {errors.displayName ? (
                <FormMessage id="onboarding-display-name-error">
                  {t(errors.displayName.message as never)}
                </FormMessage>
              ) : (
                <FormDescription id="onboarding-display-name-hint">
                  {t('onboarding.step1.displayNameHint')}
                </FormDescription>
              )}
            </div>
          </div>

          {/* Optional Avatar Selection */}
          <div className="flex flex-col gap-2.5 pt-2">
            <div className="flex items-center justify-between gap-2">
              <Label>{t('onboarding.step1.avatarLabel')}</Label>
              <span className="text-xs text-foreground-subtle">
                {t('onboarding.nav.optionalBadge')}
              </span>
            </div>
            <FormDescription>{t('onboarding.step1.avatarHint')}</FormDescription>
            <div
              role="radiogroup"
              aria-label={t('onboarding.step1.avatarLabel')}
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6"
            >
              {AVATAR_OPTIONS.map((avatar) => {
                const isSelected = watchedAvatarKey === avatar.key;
                return (
                  <button
                    key={avatar.key}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setValue('avatarKey', avatar.key, { shouldValidate: true });
                      void updateProfileDraft({ avatarKey: avatar.key });
                    }}
                    className={cn(
                      'flex flex-col items-center gap-2 rounded-lg border p-3 text-center transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      isSelected
                        ? 'border-primary bg-primary/15 text-foreground'
                        : 'border-border bg-surface hover:bg-surface-hover text-foreground-soft',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-10 items-center justify-center rounded-lg border text-sm font-bold',
                        avatar.accentClass,
                      )}
                    >
                      {avatar.key === 'initials' ? (
                        getInitials(effectiveDisplayName || 'ZU')
                      ) : (
                        <OnboardingIcon iconKey={avatar.key} className="size-5" />
                      )}
                    </span>
                    <span className="text-xs font-medium">{t(avatar.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Preferred Language */}
          <div className="flex flex-col gap-2.5 pt-2">
            <div className="flex items-center justify-between gap-2">
              <Label>{t('onboarding.step1.languageLabel')}</Label>
              <span className="text-xs text-foreground-subtle">
                {t('onboarding.nav.optionalBadge')}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label={t('onboarding.step1.languageLabel')}
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
            >
              {LANGUAGE_PREFERENCE_OPTIONS.map((option) => {
                const isSelected = watchedLanguage === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => void handleLanguageSelect(option.key)}
                    className={cn(
                      'flex flex-col items-start gap-1 rounded-lg border p-3.5 text-left transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      isSelected
                        ? 'border-primary bg-primary/15 text-foreground'
                        : 'border-border bg-surface hover:bg-surface-hover text-foreground-soft',
                    )}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Languages aria-hidden="true" className="size-4 text-primary" />
                      {t(option.labelKey)}
                    </span>
                    <span className="text-xs text-foreground-soft">
                      {t(option.descriptionKey)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Timezone Selection */}
          <div className="flex flex-col gap-2 pt-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="onboarding-timezone">{t('onboarding.step1.timezoneLabel')}</Label>
              <span className="text-xs text-foreground-subtle">
                {t('onboarding.nav.optionalBadge')}
              </span>
            </div>
            <div className="relative flex items-center">
              <Globe2
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 size-4 text-foreground-subtle"
              />
              <select
                id="onboarding-timezone"
                className="h-11 w-full rounded-md border border-border-input bg-surface pl-10 pr-4 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:h-10"
                {...register('timezone', {
                  onChange: (e) => void updateProfileDraft({ timezone: e.target.value }),
                })}
              >
                {timezoneList.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
            <FormDescription>{t('onboarding.step1.timezoneHint')}</FormDescription>
          </div>
        </CardContent>
      </Card>

      {/* Step Footer */}
      <div className="flex items-center justify-end gap-3">
        <Button
          type="submit"
          size="lg"
          trailingIcon={<ArrowRight className="size-4" />}
        >
          {t('onboarding.nav.continue')}
        </Button>
      </div>
    </form>
  );
}
