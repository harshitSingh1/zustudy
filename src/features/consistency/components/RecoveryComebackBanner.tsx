import {
  Calendar,
  HeartHandshake,
  Play,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { notify } from '@/components/ui/notify';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useConsistencyStore } from '@/store/useConsistencyStore';

interface RecoveryComebackBannerProps {
  onAdjustGoal?: () => void;
  compact?: boolean;
}

export function RecoveryComebackBanner({
  onAdjustGoal,
  compact = false,
}: RecoveryComebackBannerProps) {
  const { t } = useTranslation();
  const streakSummary = useConsistencyStore((s) => s.streakSummary);
  const comebackState = useConsistencyStore((s) => s.comebackState);
  const calendarDays = useConsistencyStore((s) => s.calendarDays);
  const activateComebackMode = useConsistencyStore(
    (s) => s.activateComebackMode,
  );
  const dismissComebackPromptForToday = useConsistencyStore(
    (s) => s.dismissComebackPromptForToday,
  );
  const exitComebackMode = useConsistencyStore((s) => s.exitComebackMode);

  if (!streakSummary) {
    return null;
  }

  const isComebackActive = comebackState?.status === 'active';
  const needsRecovery = streakSummary.needsRecoveryPrompt;

  if (!isComebackActive && !needsRecovery) {
    return null;
  }

  const handleActivateComeback = async () => {
    await activateComebackMode();
    notify.success(t('consistency.comeback.activatedToast'));
  };

  const handleExitComeback = async () => {
    await exitComebackMode();
    notify.info(t('consistency.comeback.exitedToast'));
  };

  if (isComebackActive && comebackState) {
    const completedWindowDays = comebackState.eligibleDatesInWindow.filter(
      (dateKey) => {
        const day = calendarDays.find((d) => d.date === dateKey);
        return day
          ? day.actualMinutes >= comebackState.comebackDailyTargetMinutes
          : false;
      },
    ).length;

    return (
      <Card
        data-testid="comeback-active-banner"
        className="border-primary/35 bg-gradient-to-r from-primary/10 via-surface to-accent/10 p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <h2 className="font-display text-base font-bold text-foreground">
                {t('consistency.comeback.activeTitle')}
              </h2>
              <Badge variant="primary">
                {t('consistency.comeback.progressBadge')
                  .replace('{completed}', String(completedWindowDays))
                  .replace(
                    '{total}',
                    String(comebackState.durationEligibleDays),
                  )}
              </Badge>
            </div>
            <p className="text-sm text-foreground-soft">
              {t('consistency.comeback.activeDescription')
                .replace(
                  '{comebackTarget}',
                  String(comebackState.comebackDailyTargetMinutes),
                )
                .replace(
                  '{normalTarget}',
                  String(comebackState.normalDailyTargetSnapshotMinutes),
                )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`${ROUTES.focus}?duration=25`}
              className={buttonVariants({ variant: 'primary', size: 'sm' })}
            >
              <Play className="size-3.5" aria-hidden="true" />
              {t('consistency.recovery.startShortFocusCta')}
            </Link>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void handleExitComeback()}
            >
              {t('consistency.comeback.exitCta')}
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  const suggestedComebackTarget = Math.max(
    15,
    Math.round(streakSummary.normalTodayTargetMinutes * 0.5),
  );

  return (
    <Card
      data-testid="recovery-support-banner"
      className="border-warning/35 bg-gradient-to-r from-warning/10 via-surface to-primary/10 p-5"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning">
              <HeartHandshake className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold text-foreground">
                {t('consistency.recovery.bannerTitle')}
              </h2>
              <p className="text-sm text-foreground-soft">
                {t('consistency.recovery.bannerDescription').replace(
                  '{missedCount}',
                  String(streakSummary.consecutiveMissedEligibleDays),
                )}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={t('consistency.recovery.dismissPromptCta')}
            onClick={() => void dismissComebackPromptForToday()}
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`${ROUTES.focus}?duration=25`}
            className={buttonVariants({ variant: 'primary', size: 'sm' })}
          >
            <Play className="size-3.5" aria-hidden="true" />
            {t('consistency.recovery.startShortFocusCta')}
          </Link>

          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => void handleActivateComeback()}
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t('consistency.recovery.activateComebackCta').replace(
              '{target}',
              String(suggestedComebackTarget),
            )}
          </Button>

          {!compact && (
            <>
              <Link
                to={ROUTES.timetable}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                <Calendar className="size-3.5" aria-hidden="true" />
                {t('consistency.recovery.reviewTimetableCta')}
              </Link>

              <Link
                to={ROUTES.planner}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                {t('consistency.recovery.openPlannerCta')}
              </Link>

              {onAdjustGoal ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={onAdjustGoal}
                >
                  <Target className="size-3.5" aria-hidden="true" />
                  {t('consistency.recovery.adjustGoalCta')}
                </Button>
              ) : (
                <Link
                  to={ROUTES.goals}
                  className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                >
                  <Target className="size-3.5" aria-hidden="true" />
                  {t('consistency.recovery.adjustGoalCta')}
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
