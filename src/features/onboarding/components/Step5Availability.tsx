import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, Moon, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormDescription, FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { createId } from '@/lib/utils/ids';
import { cn } from '@/lib/utils/cn';
import { evaluateTimeRange, parseTimeToMinutes } from '@/lib/validation/onboarding';
import {
  COMMITMENT_CATEGORY_OPTIONS,
  DAILY_DURATION_PRESETS,
  STUDY_PERIOD_OPTIONS,
  WEEKDAYS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type {
  Commitment,
  CommitmentCategory,
  StudentAvailabilityDetails,
  StudyPeriodKey,
} from '@/types/onboarding';

export function Step5Availability() {
  const { t } = useTranslation();
  const profile = useOnboardingStore((s) => s.profile);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const advanceStep = useOnboardingStore((s) => s.advanceStep);
  const goBackStep = useOnboardingStore((s) => s.goBackStep);

  const availability = profile.availability;

  const isPresetDuration = DAILY_DURATION_PRESETS.some(
    (p) => p.minutes === availability.dailyAvailableMinutes,
  );
  const [showCustomDuration, setShowCustomDuration] = useState(!isPresetDuration);

  // Commitment editor local state
  const [commitmentTitle, setCommitmentTitle] = useState('');
  const [commitmentCategory, setCommitmentCategory] =
    useState<CommitmentCategory>('college_hours');
  const [commitmentStart, setCommitmentStart] = useState('09:00');
  const [commitmentEnd, setCommitmentEnd] = useState('14:00');
  const [commitmentDays, setCommitmentDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [commitmentError, setCommitmentError] = useState<string | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);

  async function updateAvailability(patch: Partial<StudentAvailabilityDetails>) {
    setStepError(null);
    await updateProfileDraft({
      availability: {
        ...availability,
        ...patch,
      },
    });
  }

  async function toggleStudyPeriod(period: StudyPeriodKey) {
    const exists = availability.preferredPeriods.includes(period);
    const next = exists
      ? availability.preferredPeriods.filter((p) => p !== period)
      : [...availability.preferredPeriods, period];
    await updateAvailability({ preferredPeriods: next });
  }

  async function toggleAvailableDay(day: number) {
    const exists = availability.availableDays.includes(day);
    const next = exists
      ? availability.availableDays.filter((d) => d !== day)
      : [...availability.availableDays, day].sort();
    await updateAvailability({ availableDays: next });
  }

  function toggleCommitmentDay(day: number) {
    setCommitmentDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort(),
    );
  }

  async function handleAddCommitment() {
    const trimmedTitle = commitmentTitle.trim();
    if (!trimmedTitle) {
      setCommitmentError(t('onboarding.validation.commitmentTitleRequired'));
      return;
    }
    if (commitmentDays.length === 0) {
      setCommitmentError(t('onboarding.validation.daysRequired'));
      return;
    }
    const rangeResult = evaluateTimeRange(commitmentStart, commitmentEnd);
    if (!rangeResult.valid) {
      setCommitmentError(
        t((rangeResult.errorKey ?? 'onboarding.validation.timeRangeInvalid') as never),
      );
      return;
    }

    const newCommitment: Commitment = {
      id: createId(),
      title: trimmedTitle,
      category: commitmentCategory,
      startTime: commitmentStart,
      endTime: commitmentEnd,
      days: commitmentDays,
      crossesMidnight: rangeResult.crossesMidnight,
    };

    setCommitmentTitle('');
    setCommitmentError(null);
    await updateAvailability({
      fixedCommitments: [...availability.fixedCommitments, newCommitment],
    });
  }

  async function handleRemoveCommitment(id: string) {
    await updateAvailability({
      fixedCommitments: availability.fixedCommitments.filter((c) => c.id !== id),
    });
  }

  // Check if wake/sleep crosses midnight or is identical
  const wakeMins = availability.wakeUpTime ? parseTimeToMinutes(availability.wakeUpTime) : null;
  const sleepMins = availability.sleepTime ? parseTimeToMinutes(availability.sleepTime) : null;
  const wakeSleepIdentical =
    wakeMins !== null && sleepMins !== null && wakeMins === sleepMins;
  const wakeSleepOvernight =
    wakeMins !== null && sleepMins !== null && sleepMins < wakeMins;

  async function handleContinue() {
    if (wakeSleepIdentical) {
      setStepError(t('onboarding.validation.wakeSleepIdentical'));
      return;
    }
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
    <div className="flex flex-col gap-6">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <span>{t('onboarding.step5.navTitle')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('onboarding.nav.requiredBadge')}</span>
        </div>
        <h1 className="heading-page text-balance">{t('onboarding.step5.heading')}</h1>
        <p className="text-base text-foreground-soft">{t('onboarding.step5.subheading')}</p>
      </div>

      {/* Wake-up and Sleep Time (Optional) */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-foreground">
              {t('onboarding.step5.routineHeading')}
            </h2>
            <span className="text-xs text-foreground-subtle">
              {t('onboarding.nav.optionalBadge')}
            </span>
          </div>
          <FormDescription>{t('onboarding.step5.routineDesc')}</FormDescription>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="wake-up-time">{t('onboarding.step5.wakeUpLabel')}</Label>
              <Input
                id="wake-up-time"
                type="time"
                value={availability.wakeUpTime ?? ''}
                onChange={(e) =>
                  void updateAvailability({ wakeUpTime: e.target.value || undefined })
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sleep-time">{t('onboarding.step5.sleepLabel')}</Label>
              <Input
                id="sleep-time"
                type="time"
                value={availability.sleepTime ?? ''}
                onChange={(e) =>
                  void updateAvailability({ sleepTime: e.target.value || undefined })
                }
              />
            </div>
          </div>

          {wakeSleepOvernight && (
            <div className="flex items-center gap-2 text-xs text-primary">
              <Moon aria-hidden="true" className="size-4" />
              <span>{t('onboarding.step5.overnightRoutineNote')}</span>
            </div>
          )}
          {wakeSleepIdentical && (
            <FormMessage>{t('onboarding.validation.wakeSleepIdentical')}</FormMessage>
          )}
        </CardContent>
      </Card>

      {/* Preferred Study Periods */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-heading text-base font-bold text-foreground">
              {t('onboarding.step5.periodsHeading')}
            </h2>
            <p className="text-xs text-foreground-soft">
              {t('onboarding.step5.periodsDesc')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {STUDY_PERIOD_OPTIONS.map((period) => {
              const selected = availability.preferredPeriods.includes(period.key);
              return (
                <button
                  key={period.key}
                  type="button"
                  onClick={() => void toggleStudyPeriod(period.key)}
                  aria-pressed={selected}
                  className={cn(
                    'flex flex-col items-start justify-between gap-2 rounded-lg border p-3.5 text-left transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                    selected
                      ? 'border-primary bg-primary/15 text-foreground shadow-card'
                      : 'border-border bg-surface hover:bg-surface-hover text-foreground',
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {t(period.labelKey)}
                    </span>
                    {selected && (
                      <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />
                    )}
                  </div>
                  <span className="text-xs text-foreground-soft">
                    {t(period.timeHintKey)}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Daily Study Availability & Available Days */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-base font-bold text-foreground">
                {t('onboarding.step5.durationHeading')}
              </h2>
              <p className="text-xs text-foreground-soft">
                {t('onboarding.step5.durationDesc')}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {DAILY_DURATION_PRESETS.map((preset) => {
                const selected =
                  !showCustomDuration &&
                  availability.dailyAvailableMinutes === preset.minutes;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setShowCustomDuration(false);
                      void updateAvailability({ dailyAvailableMinutes: preset.minutes });
                    }}
                    aria-pressed={selected}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-lg border px-4 py-3 text-left text-sm font-semibold transition-colors',
                      selected
                        ? 'border-primary bg-primary/15 text-foreground'
                        : 'border-border bg-surface hover:bg-surface-hover text-foreground-soft',
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Clock aria-hidden="true" className="size-4 text-primary" />
                      {t(preset.labelKey)}
                    </span>
                    {selected && <Check aria-hidden="true" className="size-4 text-primary" />}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowCustomDuration(true)}
                aria-pressed={showCustomDuration}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-lg border px-4 py-3 text-left text-sm font-semibold transition-colors',
                  showCustomDuration
                    ? 'border-primary bg-primary/15 text-foreground'
                    : 'border-border bg-surface hover:bg-surface-hover text-foreground-soft',
                )}
              >
                <span>{t('onboarding.duration.custom')}</span>
                {showCustomDuration && (
                  <Check aria-hidden="true" className="size-4 text-primary" />
                )}
              </button>
            </div>

            {showCustomDuration && (
              <div className="flex flex-col gap-1.5 pt-1 sm:w-64">
                <Label htmlFor="custom-daily-minutes">
                  {t('onboarding.step5.customHoursLabel')}
                </Label>
                <Input
                  id="custom-daily-minutes"
                  type="number"
                  min={30}
                  max={960}
                  step={15}
                  value={availability.dailyAvailableMinutes}
                  onChange={(e) =>
                    void updateAvailability({
                      dailyAvailableMinutes: Number(e.target.value) || 60,
                    })
                  }
                  className="numeric-tabular"
                />
              </div>
            )}
          </div>

          {/* Available Days */}
          <div className="flex flex-col gap-2.5 border-t border-border pt-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-base font-bold text-foreground">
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
                      'flex flex-col items-center justify-center rounded-lg border py-2.5 text-xs font-bold transition-colors',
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
          </div>
        </CardContent>
      </Card>

      {/* Fixed Commitments Editor */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-foreground">
              {t('onboarding.step5.commitmentsHeading')}
            </h2>
            <span className="text-xs text-foreground-subtle">
              {t('onboarding.nav.optionalBadge')}
            </span>
          </div>
          <p className="text-xs text-foreground-soft">
            {t('onboarding.step5.commitmentsDesc')}
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="commitment-title">
                {t('onboarding.step5.commitmentTitleLabel')}
              </Label>
              <Input
                id="commitment-title"
                value={commitmentTitle}
                onChange={(e) => {
                  setCommitmentTitle(e.target.value);
                  if (commitmentError) setCommitmentError(null);
                }}
                placeholder={t('onboarding.step5.commitmentTitlePlaceholder')}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="commitment-category">
                {t('onboarding.step5.commitmentCategoryLabel')}
              </Label>
              <select
                id="commitment-category"
                value={commitmentCategory}
                onChange={(e) => setCommitmentCategory(e.target.value as CommitmentCategory)}
                className="h-11 rounded-md border border-border-input bg-surface px-3 text-sm text-foreground sm:h-10"
              >
                {COMMITMENT_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.labelKey)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="commitment-start">{t('onboarding.step5.startTimeLabel')}</Label>
              <Input
                id="commitment-start"
                type="time"
                value={commitmentStart}
                onChange={(e) => {
                  setCommitmentStart(e.target.value);
                  if (commitmentError) setCommitmentError(null);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="commitment-end">{t('onboarding.step5.endTimeLabel')}</Label>
              <Input
                id="commitment-end"
                type="time"
                value={commitmentEnd}
                onChange={(e) => {
                  setCommitmentEnd(e.target.value);
                  if (commitmentError) setCommitmentError(null);
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((d) => {
                const active = commitmentDays.includes(d.day);
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => toggleCommitmentDay(d.day)}
                    aria-pressed={active}
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary text-background'
                        : 'border-border bg-surface text-foreground-soft',
                    )}
                  >
                    {t(d.shortKey)}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              leadingIcon={<Plus className="size-4" />}
              onClick={() => void handleAddCommitment()}
            >
              {t('onboarding.step5.addCommitmentBtn')}
            </Button>
          </div>

          {commitmentError && <FormMessage>{commitmentError}</FormMessage>}

          {availability.fixedCommitments.length === 0 ? (
            <p className="text-xs text-foreground-subtle">
              {t('onboarding.step5.noCommitments')}
            </p>
          ) : (
            <div className="flex flex-col gap-2 pt-2">
              {availability.fixedCommitments.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-elevated px-3.5 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">{item.title}</span>
                    <span aria-hidden="true">·</span>
                    <span className="numeric-tabular text-foreground-soft">
                      {item.startTime} – {item.endTime}
                    </span>
                    {item.crossesMidnight && (
                      <span className="text-primary">
                        · {t('onboarding.step5.overnightBadge')}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRemoveCommitment(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="text-foreground-subtle hover:text-danger"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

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
  );
}
