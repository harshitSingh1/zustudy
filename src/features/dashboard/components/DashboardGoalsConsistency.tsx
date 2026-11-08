import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Edit3,
  Flame,
  ListChecks,
  Target,
  Trophy,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import {
  PRIMARY_GOAL_OPTIONS,
  WEEKDAYS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import type { GoalsAndConsistencySummary } from '@/types/domain';

interface DashboardGoalsConsistencyProps {
  goalsSummary: GoalsAndConsistencySummary;
}

function interpolate(
  template: string,
  params: Record<string, string | number>,
): string {
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

export function DashboardGoalsConsistency({
  goalsSummary,
}: DashboardGoalsConsistencyProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const dailyMissions = useConsistencyStore((s) => s.dailyMissions);
  const streakSummary = useConsistencyStore((s) => s.streakSummary);

  const activeDailyMissions = dailyMissions.filter(
    (m) => m.status !== 'dismissed',
  );

  const dailyTargetFormatted = formatDuration(goalsSummary.dailyTargetMinutes * 60_000);
  const weeklyTargetFormatted = formatDuration(goalsSummary.weeklyTargetMinutes * 60_000);
  const weeklyActualFormatted = formatDuration(goalsSummary.weeklyActualMinutes * 60_000);

  const primaryGoalOption = PRIMARY_GOAL_OPTIONS.find(
    (g) => g.key === goalsSummary.primaryGoal,
  );

  return (
    <section
      id="dashboard-goals-section"
      aria-label={t('dashboard.goals.title')}
      className="flex flex-col gap-4"
    >
      <SectionHeading
        title={t('dashboard.goals.title')}
        description={t('dashboard.goals.subtitle')}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="dashboard-open-goals-centre"
              onClick={() => navigate(ROUTES.goals)}
            >
              <Target className="size-4" aria-hidden="true" />
              {t('consistency.dashboard.openGoalsCentre')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="dashboard-open-consistency-calendar"
              onClick={() => navigate(ROUTES.consistency)}
            >
              <Flame className="size-4" aria-hidden="true" />
              {t('consistency.dashboard.openConsistency')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leadingIcon={<Edit3 className="size-4" />}
              onClick={() => navigate(`${ROUTES.onboarding}?mode=edit`)}
            >
              {t('dashboard.goals.editGoalsCta')}
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Targets, Primary Goal & Real Streak */}
        <Card className="lg:col-span-5">
          <CardContent className="flex flex-col gap-4 p-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
                <span className="text-xs text-foreground-soft">
                  {t('dashboard.goals.dailyTarget')}
                </span>
                <span className="metric text-xl text-foreground">
                  {dailyTargetFormatted}
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
                <span className="text-xs text-foreground-soft">
                  {t('dashboard.goals.weeklyTarget')}
                </span>
                <span className="metric text-xl text-foreground">
                  {weeklyTargetFormatted}
                </span>
              </div>
            </div>

            {/* Real Session Streak */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/50 p-3.5">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-xl',
                    goalsSummary.hasRecordedSessions && goalsSummary.currentStreakDays > 0
                      ? 'bg-achievement/20 text-achievement'
                      : 'bg-surface-hover text-foreground-subtle',
                  )}
                >
                  <Flame aria-hidden="true" className="size-5" />
                </span>
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-foreground-soft">
                    {t('dashboard.goals.streakLabel')}
                  </span>
                  <span className="font-heading text-sm font-bold text-foreground">
                    {goalsSummary.hasRecordedSessions && goalsSummary.currentStreakDays > 0
                      ? t('dashboard.goals.streakCount').replace(
                          '{count}',
                          String(goalsSummary.currentStreakDays),
                        )
                      : t('dashboard.goals.streakEmpty')}
                  </span>
                  {streakSummary?.nextMilestone && (
                    <span className="text-[11px] text-foreground-subtle">
                      {t('consistency.dashboard.nextMilestoneLabel')
                        .replace(
                          '{days}',
                          String(streakSummary.nextMilestone.days),
                        )
                        .replace(
                          '{remaining}',
                          String(streakSummary.nextMilestone.remainingDays),
                        )}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Main Academic Goal */}
            <div className="flex flex-col gap-2 rounded-xl border border-border bg-background/50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-soft">
                  <Target aria-hidden="true" className="size-3.5 text-primary" />
                  {t('dashboard.goals.primaryGoalLabel')}
                </span>
                <Badge variant="primary" icon={<Trophy className="size-3" />}>
                  {primaryGoalOption ? t(primaryGoalOption.labelKey) : goalsSummary.primaryGoal}
                </Badge>
              </div>

              <ProgressBar
                label={t('dashboard.goals.weeklyTarget')}
                value={goalsSummary.weeklyCompletionPercentage}
                max={100}
                size="sm"
                tone="secondary"
              />
              <span className="text-xs text-foreground-subtle">
                {t('dashboard.goals.weeklyProgress')
                  .replace('{actual}', weeklyActualFormatted)
                  .replace('{target}', weeklyTargetFormatted)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Right: Compact 7-Day Weekly Activity Visualization */}
        <Card className="lg:col-span-7">
          <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarCheck2 aria-hidden="true" className="size-4 text-primary" />
                <h3 className="font-heading text-base font-bold text-foreground">
                  {t('dashboard.goals.weeklyActivityTitle')}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-foreground-soft numeric-tabular">
                  {weeklyActualFormatted} / {weeklyTargetFormatted}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  data-testid="dashboard-open-progress-analytics"
                  onClick={() => navigate(ROUTES.progress)}
                >
                  {t('nav.progress')}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 pt-2">
              {goalsSummary.weeklyDays.map((dayItem) => {
                const weekdayMeta = WEEKDAYS.find((w) => w.day === dayItem.dayOfWeek);
                const label = weekdayMeta ? t(weekdayMeta.shortKey) : String(dayItem.dayOfWeek);
                const fillRatio =
                  dayItem.targetMinutes > 0
                    ? Math.min(100, Math.round((dayItem.actualMinutes / dayItem.targetMinutes) * 100))
                    : dayItem.actualMinutes > 0
                      ? 100
                      : 0;

                return (
                  <div
                    key={dayItem.date}
                    className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background/45 p-2.5"
                    title={
                      dayItem.isScheduledStudyDay
                        ? t('dashboard.goals.scheduledDay')
                        : t('dashboard.goals.restDay')
                    }
                  >
                    <span className="text-xs font-semibold text-foreground-soft">
                      {label}
                    </span>

                    <div className="relative flex h-24 w-3.5 items-end overflow-hidden rounded-full bg-surface-hover">
                      <div
                        className={cn(
                          'w-full rounded-full transition-all duration-standard',
                          dayItem.hasActivity
                            ? 'bg-primary'
                            : dayItem.isScheduledStudyDay
                              ? 'bg-primary/25'
                              : 'bg-transparent',
                        )}
                        style={{ height: `${Math.max(dayItem.isScheduledStudyDay ? 12 : 4, fillRatio)}%` }}
                      />
                    </div>

                    <span className="text-[11px] font-medium text-foreground-subtle numeric-tabular">
                      {dayItem.actualMinutes > 0
                        ? formatDuration(dayItem.actualMinutes * 60_000)
                        : dayItem.isScheduledStudyDay
                          ? '0m'
                          : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Today's Daily Missions Preview */}
      {activeDailyMissions.length > 0 && (
        <Card data-testid="dashboard-daily-missions-preview">
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListChecks
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <h3 className="font-heading text-base font-bold text-foreground">
                  {t('consistency.dashboard.missionsPreviewTitle')}
                </h3>
                <Badge variant="primary">
                  {t('consistency.missions.summary.completedCount')
                    .replace(
                      '{completed}',
                      String(
                        activeDailyMissions.filter(
                          (m) => m.status === 'completed',
                        ).length,
                      ),
                    )
                    .replace('{total}', String(activeDailyMissions.length))}
                </Badge>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="xs"
                data-testid="dashboard-view-all-missions"
                onClick={() => navigate(ROUTES.missions)}
              >
                {t('consistency.dashboard.viewAllMissions')}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {activeDailyMissions.slice(0, 4).map((mission) => {
                const isCompleted = mission.status === 'completed';
                return (
                  <Link
                    key={mission.id}
                    to={mission.actionRoute}
                    className={cn(
                      'flex flex-col justify-between gap-2 rounded-xl border p-3 transition-colors hover:border-border-strong',
                      isCompleted
                        ? 'border-success/35 bg-success/10'
                        : 'border-border bg-background/50',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {interpolate(
                          t(mission.titleKey as TranslationKey),
                          mission.params,
                        )}
                      </span>
                      {isCompleted && (
                        <CheckCircle2
                          className="size-4 shrink-0 text-success"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-foreground-soft">
                      {mission.progressPercentage}% ·{' '}
                      {t(`consistency.missions.status.${mission.status}` as const)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
