import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CircularProgress } from '@/components/ui/circular-progress';
import { Progress } from '@/components/ui/progress';
import { RecoveryComebackBanner } from '@/features/consistency/components/RecoveryComebackBanner';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import type { MissionInstance, MissionUnit } from '@/types/domain';

function interpolate(
  template: string,
  params: Record<string, string | number>,
): string {
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function formatMissionProgressValue(value: number, unit: MissionUnit): string {
  if (unit === 'minutes') return `${value}m`;
  return String(value);
}

export function MissionsPage() {
  const { t } = useTranslation();

  const dailyMissions = useConsistencyStore((s) => s.dailyMissions);
  const weeklyMissions = useConsistencyStore((s) => s.weeklyMissions);
  const loadConsistencyModule = useConsistencyStore(
    (s) => s.loadConsistencyModule,
  );
  const dismissMission = useConsistencyStore((s) => s.dismissMission);
  const restoreMission = useConsistencyStore((s) => s.restoreMission);

  const [showDismissed, setShowDismissed] = useState(false);

  useEffect(() => {
    void loadConsistencyModule();
  }, [loadConsistencyModule]);

  const activeDailyMissions = useMemo(
    () => dailyMissions.filter((m) => m.status !== 'dismissed'),
    [dailyMissions],
  );
  const dismissedDailyMissions = useMemo(
    () => dailyMissions.filter((m) => m.status === 'dismissed'),
    [dailyMissions],
  );

  const completedDailyCount = useMemo(
    () => activeDailyMissions.filter((m) => m.status === 'completed').length,
    [activeDailyMissions],
  );
  const totalDailyCount = activeDailyMissions.length;
  const remainingDailyCount = Math.max(
    0,
    totalDailyCount - completedDailyCount,
  );
  const dailySummaryPct =
    totalDailyCount > 0
      ? Math.round((completedDailyCount / totalDailyCount) * 100)
      : 0;

  const recommendedNextMission = useMemo(
    () =>
      activeDailyMissions.find((m) => m.status !== 'completed') ??
      weeklyMissions.find(
        (m) => m.status !== 'completed' && m.status !== 'dismissed',
      ) ??
      null,
    [activeDailyMissions, weeklyMissions],
  );

  const visibleDailyMissions = showDismissed
    ? dailyMissions
    : activeDailyMissions;

  const activeWeeklyMissions = useMemo(
    () => weeklyMissions.filter((m) => m.status !== 'dismissed'),
    [weeklyMissions],
  );

  const renderMissionCard = (mission: MissionInstance) => {
    const isCompleted = mission.status === 'completed';
    const isDismissed = mission.status === 'dismissed';
    const title = interpolate(
      t(mission.titleKey as TranslationKey),
      mission.params,
    );
    const description = interpolate(
      t(mission.descriptionKey as TranslationKey),
      mission.params,
    );

    const statusBadgeVariant =
      mission.status === 'completed'
        ? 'success'
        : mission.status === 'in_progress'
          ? 'primary'
          : 'default';

    return (
      <Card
        key={mission.id}
        data-testid={`mission-card-${mission.id}`}
        className={cn(
          'flex flex-col justify-between gap-4 p-5 transition-colors',
          isCompleted && 'border-success/35 bg-success/5',
          isDismissed && 'opacity-65',
        )}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={statusBadgeVariant}>
                {isCompleted && (
                  <CheckCircle2 className="mr-1 size-3" aria-hidden="true" />
                )}
                {t(`consistency.missions.status.${mission.status}` as const)}
              </Badge>
              {mission.subjectName && (
                <Badge variant="secondary">{mission.subjectName}</Badge>
              )}
            </div>

            {!isCompleted &&
              (isDismissed ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  aria-label={`${t('consistency.missions.action.restore')} ${title}`}
                  onClick={() => void restoreMission(mission.id)}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  {t('consistency.missions.action.restore')}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  aria-label={`${t('consistency.missions.action.dismiss')} ${title}`}
                  onClick={() => void dismissMission(mission.id)}
                >
                  <X className="size-3.5" aria-hidden="true" />
                </Button>
              ))}
          </div>

          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-foreground">
              {title}
            </h3>
            <p className="text-sm text-foreground-soft">{description}</p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">
                {formatMissionProgressValue(mission.currentValue, mission.unit)}{' '}
                /{' '}
                {formatMissionProgressValue(mission.targetValue, mission.unit)}
              </span>
              <span className="font-semibold text-foreground-soft">
                {mission.progressPercentage}%
              </span>
            </div>
            <Progress
              value={mission.progressPercentage}
              tone={isCompleted ? 'success' : 'primary'}
              label={title}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <Link
            to={mission.actionRoute}
            className={buttonVariants({
              variant: isCompleted ? 'outline' : 'primary',
              size: 'sm',
            })}
          >
            {t(mission.actionLabelKey as TranslationKey)}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>

          {mission.secondaryRoute && mission.secondaryLabelKey && (
            <Link
              to={mission.secondaryRoute}
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              {t(mission.secondaryLabelKey as TranslationKey)}
            </Link>
          )}
        </div>
      </Card>
    );
  };

  return (
    <PageContainer>
      <div className="space-y-8 pb-12" data-testid="missions-page">
        <PageHeader
          title={t('consistency.missions.pageTitle')}
          description={t('consistency.missions.pageSubtitle')}
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={ROUTES.goals}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                <Target className="size-4" aria-hidden="true" />
                {t('consistency.missions.action.viewGoals')}
              </Link>
              <Link
                to={ROUTES.consistency}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                <Calendar className="size-4" aria-hidden="true" />
                {t('consistency.missions.action.openConsistency')}
              </Link>
            </div>
          }
        />

        <RecoveryComebackBanner />

        {/* Daily Missions Summary Banner */}
        <Card className="border-primary/25 bg-gradient-to-r from-primary/10 via-surface to-secondary/10 p-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-5">
              <CircularProgress
                value={dailySummaryPct}
                size={84}
                strokeWidth={8}
                tone={dailySummaryPct >= 100 ? 'success' : 'primary'}
                label={t('consistency.missions.summary.dailyTitle')}
              />
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-foreground">
                    {t('consistency.missions.summary.dailyTitle')}
                  </h2>
                  <Badge variant="primary">
                    {t('consistency.missions.summary.completedCount')
                      .replace('{completed}', String(completedDailyCount))
                      .replace('{total}', String(totalDailyCount))}
                  </Badge>
                  {remainingDailyCount > 0 && (
                    <Badge variant="default">
                      {t('consistency.missions.summary.remainingCount').replace(
                        '{remaining}',
                        String(remainingDailyCount),
                      )}
                    </Badge>
                  )}
                </div>

                <p className="text-sm text-foreground-soft">
                  {totalDailyCount > 0 &&
                  completedDailyCount === totalDailyCount
                    ? t('consistency.missions.summary.allCompletedMessage')
                    : t('consistency.missions.summary.encouragementMessage')}
                </p>
              </div>
            </div>

            {recommendedNextMission && (
              <div className="flex flex-col items-start gap-1.5 md:items-end">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
                  {t('consistency.missions.summary.nextActionLabel')}
                </span>
                <Link
                  to={recommendedNextMission.actionRoute}
                  className={buttonVariants({ variant: 'primary', size: 'sm' })}
                >
                  <Sparkles className="size-4" aria-hidden="true" />
                  {t(recommendedNextMission.actionLabelKey as TranslationKey)}
                </Link>
              </div>
            )}
          </div>
        </Card>

        {/* Daily Missions Grid */}
        <section
          aria-label={t('consistency.missions.summary.dailyTitle')}
          className="space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              {t('consistency.missions.summary.dailyTitle')}
            </h2>

            {dismissedDailyMissions.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setShowDismissed((prev) => !prev)}
              >
                {showDismissed ? (
                  <>
                    <EyeOff className="size-3.5" aria-hidden="true" />
                    {t('consistency.missions.hideDismissed')}
                  </>
                ) : (
                  <>
                    <Eye className="size-3.5" aria-hidden="true" />
                    {t('consistency.missions.showDismissed').replace(
                      '{count}',
                      String(dismissedDailyMissions.length),
                    )}
                  </>
                )}
              </Button>
            )}
          </div>

          <div
            data-testid="daily-missions-grid"
            className="grid gap-4 md:grid-cols-2"
          >
            {visibleDailyMissions.map((mission) => renderMissionCard(mission))}
          </div>
        </section>

        {/* Weekly Challenges Section */}
        <section
          aria-label={t('consistency.missions.summary.weeklyTitle')}
          className="space-y-4"
        >
          <div className="flex items-center gap-2">
            <Trophy className="size-5 text-warning" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-foreground">
              {t('consistency.missions.summary.weeklyTitle')}
            </h2>
          </div>

          <div
            data-testid="weekly-missions-grid"
            className="grid gap-4 md:grid-cols-2"
          >
            {activeWeeklyMissions.map((mission) => renderMissionCard(mission))}
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
