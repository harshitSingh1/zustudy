import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  PRIMARY_GOAL_OPTIONS,
  STUDY_CHALLENGE_OPTIONS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type {
  PrimaryGoalKey,
  StudentGoalsDetails,
  StudyChallengeKey,
} from '@/types/onboarding';

const DAILY_GOAL_PRESET_MINUTES = [120, 180, 240, 360, 480] as const;

export function Step7Goals() {
  const { t } = useTranslation();
  const profile = useOnboardingStore((s) => s.profile);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const advanceStep = useOnboardingStore((s) => s.advanceStep);
  const goBackStep = useOnboardingStore((s) => s.goBackStep);

  const [stepError, setStepError] = useState<string | null>(null);

  const goals = profile.goals;
  const activeDayCount = Math.max(1, profile.availability.availableDays.length);
  const suggestedWeeklyMinutes = goals.dailyStudyMinutes * activeDayCount;

  async function updateGoals(patch: Partial<StudentGoalsDetails>) {
    setStepError(null);
    await updateProfileDraft({
      goals: {
        ...goals,
        ...patch,
      },
    });
  }

  async function handleSelectPrimaryGoal(goal: PrimaryGoalKey) {
    await updateGoals({ primaryGoal: goal });
  }

  async function handleDailyMinutesChange(minutes: number) {
    const clamped = Math.max(15, Math.min(960, minutes));
    await updateGoals({
      dailyStudyMinutes: clamped,
      weeklyStudyMinutes: clamped * activeDayCount,
    });
  }

  async function toggleChallenge(challenge: StudyChallengeKey) {
    const exists = goals.challenges.includes(challenge);
    const next = exists
      ? goals.challenges.filter((c) => c !== challenge)
      : [...goals.challenges, challenge];
    await updateGoals({ challenges: next });
  }

  async function handleContinue() {
    if (goals.dailyStudyMinutes < 15 || goals.dailyStudyMinutes > 960) {
      setStepError(t('onboarding.validation.dailyGoalRange'));
      return;
    }
    if (goals.weeklyStudyMinutes < 15 || goals.weeklyStudyMinutes > 6720) {
      setStepError(t('onboarding.validation.weeklyGoalRange'));
      return;
    }
    setStepError(null);
    await advanceStep(undefined, 'goals');
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <span>{t('onboarding.step7.navTitle')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('onboarding.nav.requiredBadge')}</span>
        </div>
        <h1 className="heading-page text-balance">{t('onboarding.step7.heading')}</h1>
        <p className="text-base text-foreground-soft">{t('onboarding.step7.subheading')}</p>
      </div>

      {/* Main Goal */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <h2 className="font-heading text-base font-bold text-foreground">
            {t('onboarding.step7.mainGoalHeading')}
          </h2>

          <div
            role="radiogroup"
            aria-label={t('onboarding.step7.mainGoalHeading')}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            {PRIMARY_GOAL_OPTIONS.map((item) => {
              const selected = goals.primaryGoal === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => void handleSelectPrimaryGoal(item.key)}
                  className={cn(
                    'flex items-start justify-between gap-3 rounded-lg border p-3.5 text-left transition-colors',
                    selected
                      ? 'border-primary bg-primary/15 text-foreground shadow-card'
                      : 'border-border bg-surface hover:bg-surface-hover text-foreground',
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <Target
                      aria-hidden="true"
                      className={cn(
                        'mt-0.5 size-4 shrink-0',
                        selected ? 'text-primary' : 'text-foreground-subtle',
                      )}
                    />
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-foreground">
                        {t(item.labelKey)}
                      </span>
                      <span className="text-xs text-foreground-soft">
                        {t(item.descriptionKey)}
                      </span>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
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

          <div className="flex flex-col gap-1.5 pt-2">
            <Label htmlFor="custom-goal-note">
              {t('onboarding.step7.customGoalLabel')}
            </Label>
            <Input
              id="custom-goal-note"
              value={goals.customGoalNote ?? ''}
              onChange={(e) => void updateGoals({ customGoalNote: e.target.value })}
              placeholder={t('onboarding.step7.customGoalPlaceholder')}
            />
          </div>
        </CardContent>
      </Card>

      {/* Daily & Weekly Study Goals */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-5">
          {/* Daily Study Goal */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-base font-bold text-foreground">
                {t('onboarding.step7.dailyGoalHeading')}
              </h2>
              <p className="text-xs text-foreground-soft">
                {t('onboarding.step7.dailyGoalDesc')}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {DAILY_GOAL_PRESET_MINUTES.map((mins) => {
                const hours = mins / 60;
                const selected = goals.dailyStudyMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => void handleDailyMinutesChange(mins)}
                    aria-pressed={selected}
                    className={cn(
                      'rounded-lg border px-3.5 py-2 text-xs font-bold numeric-tabular transition-colors',
                      selected
                        ? 'border-primary bg-primary text-background'
                        : 'border-border bg-surface text-foreground-soft hover:bg-surface-hover',
                    )}
                  >
                    {hours}h ({mins} min)
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-1.5 sm:w-64">
              <Label htmlFor="daily-study-minutes-input">
                {t('onboarding.step7.dailyGoalHeading')}
              </Label>
              <Input
                id="daily-study-minutes-input"
                type="number"
                min={15}
                max={960}
                step={15}
                value={goals.dailyStudyMinutes}
                onChange={(e) =>
                  void updateGoals({ dailyStudyMinutes: Number(e.target.value) || 0 })
                }
                className="numeric-tabular"
              />
            </div>
          </div>

          {/* Weekly Study Goal */}
          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-heading text-base font-bold text-foreground">
                  {t('onboarding.step7.weeklyGoalHeading')}
                </h2>
                <p className="text-xs text-foreground-soft">
                  {t('onboarding.step7.weeklyGoalDesc')}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() =>
                  void updateGoals({ weeklyStudyMinutes: suggestedWeeklyMinutes })
                }
              >
                {t('onboarding.step7.useSuggestedWeekly').replace(
                  '{minutes}',
                  String(suggestedWeeklyMinutes),
                )}
              </Button>
            </div>

            <div className="flex flex-col gap-1.5 sm:w-64">
              <Label htmlFor="weekly-study-minutes-input">
                {t('onboarding.step7.weeklyGoalHeading')}
              </Label>
              <Input
                id="weekly-study-minutes-input"
                type="number"
                min={15}
                max={6720}
                step={30}
                value={goals.weeklyStudyMinutes}
                onChange={(e) =>
                  void updateGoals({ weeklyStudyMinutes: Number(e.target.value) || 0 })
                }
                className="numeric-tabular"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Study Challenges */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-heading text-base font-bold text-foreground">
              {t('onboarding.step7.challengesHeading')}
            </h2>
            <p className="text-xs text-foreground-soft">
              {t('onboarding.step7.challengesDesc')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {STUDY_CHALLENGE_OPTIONS.map((ch) => {
              const selected = goals.challenges.includes(ch.key);
              return (
                <button
                  key={ch.key}
                  type="button"
                  onClick={() => void toggleChallenge(ch.key)}
                  aria-pressed={selected}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors',
                    selected
                      ? 'border-primary bg-primary/15 text-foreground'
                      : 'border-border bg-surface hover:bg-surface-hover text-foreground-soft',
                  )}
                >
                  <span>{t(ch.labelKey)}</span>
                  <span
                    className={cn(
                      'flex size-5 shrink-0 items-center justify-center rounded-sm border',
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
          {t('onboarding.nav.reviewProfile')}
        </Button>
      </div>
    </div>
  );
}
