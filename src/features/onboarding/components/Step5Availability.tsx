import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, Flame, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  DAILY_DURATION_PRESETS,
  WEEKDAYS,
} from '@/features/onboarding/constants/onboardingCatalog';
import {
  computeCanonicalWeeklyGoalMinutes,
  matchAvailabilityPresetKey,
  resolveAvailabilityMinutesRange,
} from '@/services/student/availabilityGoalCalculator';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type { StudentAvailabilityDetails } from '@/types/onboarding';

const CARD_TONE_CLASSES: readonly string[] = [
  'border-sky-500/30 bg-sky-500/8 hover:bg-sky-500/12',
  'border-primary/35 bg-primary/8 hover:bg-primary/14',
  'border-violet-500/35 bg-violet-500/8 hover:bg-violet-500/14',
  'border-amber-500/35 bg-amber-500/8 hover:bg-amber-500/14',
  'border-rose-500/35 bg-rose-500/8 hover:bg-rose-500/14',
];

export function Step5Availability() {
  const { t } = useTranslation();
  const profile = useOnboardingStore((s) => s.profile);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const advanceStep = useOnboardingStore((s) => s.advanceStep);
  const goBackStep = useOnboardingStore((s) => s.goBackStep);

  const availability = profile.availability;

  const matchedPresetKey = matchAvailabilityPresetKey(availability);
  const isPresetDuration =
    matchedPresetKey !== 'custom' &&
    DAILY_DURATION_PRESETS.some((p) => p.id === matchedPresetKey);
  const [showCustomDuration, setShowCustomDuration] = useState(!isPresetDuration);
  const [stepError, setStepError] = useState<string | null>(null);

  async function selectPresetRange(presetId: string) {
    setStepError(null);
    const resolved = resolveAvailabilityMinutesRange(presetId);
    const weekly = computeCanonicalWeeklyGoalMinutes(
      resolved.canonicalDailyGoalMinutes,
      availability.availableDays,
    );
    await updateProfileDraft({
      availability: {
        ...availability,
        dailyAvailableMinMinutes: resolved.minMinutes,
        dailyAvailableMaxMinutes: resolved.maxMinutes,
        dailyAvailableMinutes: resolved.canonicalDailyGoalMinutes,
      },
      goals: {
        ...profile.goals,
        dailyStudyMinutes: resolved.canonicalDailyGoalMinutes,
        weeklyStudyMinutes: weekly,
      },
    });
  }

  async function updateDailyMinutes(minutes: number) {
    setStepError(null);
    const resolved = resolveAvailabilityMinutesRange({ exactMinutes: minutes });
    const weekly = computeCanonicalWeeklyGoalMinutes(
      resolved.canonicalDailyGoalMinutes,
      availability.availableDays,
    );
    await updateProfileDraft({
      availability: {
        ...availability,
        dailyAvailableMinMinutes: resolved.minMinutes,
        dailyAvailableMaxMinutes: resolved.maxMinutes,
        dailyAvailableMinutes: resolved.canonicalDailyGoalMinutes,
      },
      goals: {
        ...profile.goals,
        dailyStudyMinutes: resolved.canonicalDailyGoalMinutes,
        weeklyStudyMinutes: weekly,
      },
    });
  }

  async function updateAvailability(patch: Partial<StudentAvailabilityDetails>) {
    setStepError(null);
    const nextAvail = {
      ...availability,
      ...patch,
    };
    const resolved = resolveAvailabilityMinutesRange(nextAvail);
    const weekly = computeCanonicalWeeklyGoalMinutes(
      resolved.canonicalDailyGoalMinutes,
      nextAvail.availableDays,
    );
    await updateProfileDraft({
      availability: nextAvail,
      goals: {
        ...profile.goals,
        dailyStudyMinutes: resolved.canonicalDailyGoalMinutes,
        weeklyStudyMinutes: weekly,
      },
    });
  }

  async function toggleAvailableDay(day: number) {
    const exists = availability.availableDays.includes(day);
    const next = exists
      ? availability.availableDays.filter((d) => d !== day)
      : [...availability.availableDays, day].sort();
    await updateAvailability({ availableDays: next });
  }

  async function handleContinue() {
    if (availability.availableDays.length === 0) {
      setStepError(t('onboarding.validation.daysRequired'));
      return;
    }
    if (
      availability.dailyAvailableMinutes < 30 ||
      availability.dailyAvailableMinutes > 960
    ) {
      setStepError(t('onboarding.validation.dailyMinutesMin'));
      return;
    }
    setStepError(null);
    await advanceStep(undefined, 'availability');
  }

  return (
    <div className="flex flex-col gap-3" data-testid="onboarding-step-availability">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <span>Step 3 · {t('onboarding.step5.navTitle')}</span>
        </div>
        <h1 className="font-heading text-xl font-extrabold tracking-tight text-balance sm:text-2xl">{t('onboarding.step5.heading')}</h1>
        <p className="text-sm text-foreground-soft">
          {t('onboarding.step5.subheading')}
        </p>
      </div>

      {/* 5 Large Visual Daily Study Hours Cards */}
      <div
        role="radiogroup"
        aria-label={t('onboarding.step5.heading')}
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
      >
        {DAILY_DURATION_PRESETS.map((preset, index) => {
          const selected =
            !showCustomDuration && matchedPresetKey === preset.id;
          const toneClass = CARD_TONE_CLASSES[index % CARD_TONE_CLASSES.length];

          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={selected}
              data-testid={`daily-hours-card-${preset.id}`}
              onClick={() => {
                setShowCustomDuration(false);
                void selectPresetRange(preset.id);
              }}
              className={cn(
                'flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                selected
                  ? 'border-primary bg-primary/15 text-foreground shadow-card ring-1 ring-primary/40'
                  : cn('bg-surface text-foreground', toneClass),
              )}
            >
              <div className="flex items-start justify-between gap-1.5">
                <span
                  className={cn(
                    'flex size-8 shrink-0 items-center justify-center rounded-xl border',
                    selected
                      ? 'border-primary bg-primary text-background'
                      : 'border-border bg-surface-elevated text-primary',
                  )}
                >
                  {index >= 3 ? (
                    <Flame aria-hidden="true" className="size-5" />
                  ) : index >= 1 ? (
                    <Zap aria-hidden="true" className="size-5" />
                  ) : (
                    <Clock aria-hidden="true" className="size-5" />
                  )}
                </span>

                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[11px] font-bold numeric-tabular',
                    selected
                      ? 'border-primary bg-primary text-background'
                      : 'border-border bg-surface-elevated text-foreground',
                  )}
                >
                  {preset.targetHoursLabel}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading text-sm font-extrabold text-foreground">
                    {t(preset.labelKey)}
                  </span>
                  {selected && (
                    <Check
                      aria-hidden="true"
                      className="size-5 text-primary"
                      strokeWidth={3}
                    />
                  )}
                </div>
                <span className="text-xs leading-relaxed text-foreground-soft">
                  {t(preset.descKey)}
                </span>
              </div>
            </button>
          );
        })}

        {/* Custom Hours Card */}
        <button
          type="button"
          role="radio"
          aria-checked={showCustomDuration}
          onClick={() => setShowCustomDuration(true)}
          className={cn(
            'flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-all',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
            showCustomDuration
              ? 'border-primary bg-primary/15 text-foreground shadow-card ring-1 ring-primary/40'
              : 'border-border bg-surface hover:bg-surface-hover text-foreground',
          )}
        >
          <div className="flex items-start justify-between gap-1.5">
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-xl border',
                showCustomDuration
                  ? 'border-primary bg-primary text-background'
                  : 'border-border bg-surface-elevated text-primary',
              )}
            >
              <Clock aria-hidden="true" className="size-5" />
            </span>
            <span className="rounded-md border border-border bg-surface-elevated px-1.5 py-1 text-[11px] font-bold text-foreground numeric-tabular">
              {availability.dailyAvailableMinutes} min
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-sm font-extrabold text-foreground">
                {t('onboarding.duration.custom')}
              </span>
              {showCustomDuration && (
                <Check
                  aria-hidden="true"
                  className="size-5 text-primary"
                  strokeWidth={3}
                />
              )}
            </div>
            <span className="text-xs text-foreground-soft">
              Set an exact daily study target in minutes.
            </span>
          </div>
        </button>
      </div>

      {/* Custom Minutes Input */}
      {showCustomDuration && (
        <Card>
          <CardContent className="flex flex-col gap-2 p-3 sm:max-w-sm">
            <Label htmlFor="custom-daily-minutes">
              {t('onboarding.step5.customHoursLabel')}
            </Label>
            <Input
              id="custom-daily-minutes"
              type="number"
              min={30}
              max={960}
              step={1}
              value={availability.dailyAvailableMinutes}
              onChange={(e) =>
                void updateDailyMinutes(Number(e.target.value) || 60)
              }
              className="numeric-tabular"
            />
          </CardContent>
        </Card>
      )}

      {/* Study Days Strip */}
      <Card>
        <CardContent className="flex flex-col gap-2 p-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-heading text-sm font-bold text-foreground">
              {t('onboarding.step5.daysHeading')}
            </h2>
            <p className="text-xs text-foreground-soft">
              {t('onboarding.step5.daysDesc')}
            </p>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {WEEKDAYS.map((dayItem) => {
              const selected = availability.availableDays.includes(dayItem.day);
              return (
                <button
                  key={dayItem.day}
                  type="button"
                  onClick={() => void toggleAvailableDay(dayItem.day)}
                  aria-pressed={selected}
                  aria-label={t(dayItem.fullKey)}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-xl border py-2.5 text-xs font-bold transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                    selected
                      ? 'border-primary bg-primary text-background'
                      : 'border-border bg-surface text-foreground-soft hover:bg-surface-hover',
                  )}
                >
                  <span>{t(dayItem.shortKey)}</span>
                </button>
              );
            })}
          </div>

          {stepError && <FormMessage>{stepError}</FormMessage>}
        </CardContent>
      </Card>

      {/* Step Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          leadingIcon={<ArrowLeft className="size-4" />}
          onClick={() => void goBackStep()}
        >
          {t('onboarding.nav.back')}
        </Button>

        <Button
          type="button"
          size="default"
          trailingIcon={<ArrowRight className="size-4" />}
          onClick={() => void handleContinue()}
        >
          {t('onboarding.nav.continue')}
        </Button>
      </div>
    </div>
  );
}
