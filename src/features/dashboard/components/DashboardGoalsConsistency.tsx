import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  Flame,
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
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import type { GoalsAndConsistencySummary } from '@/types/domain';

interface DashboardGoalsConsistencyProps {
  goalsSummary: GoalsAndConsistencySummary;
}

export function DashboardGoalsConsistency({
  goalsSummary,
}: DashboardGoalsConsistencyProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const streakSummary = useConsistencyStore((s) => s.streakSummary);

  const dailyTargetFormatted = formatDuration(goalsSummary.dailyTargetMinutes * 60_000);
  const weeklyTargetFormatted = formatDuration(goalsSummary.weeklyTargetMinutes * 60_000);
  const weeklyActualFormatted = formatDuration(goalsSummary.weeklyActualMinutes * 60_000);

  const primaryGoalOption = PRIMARY_GOAL_OPTIONS.find(
    (g) => g.key === goalsSummary.primaryGoal,
  );

  return (
    <section
      id="dashboard-goals-section"
      data-testid="dashboard-weekly-progress-section"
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
              data-testid="dashboard-open-progress-analytics"
              onClick={() => navigate(ROUTES.timetable)}
            >
              {t('dashboard.goals.viewProgressCta')}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        }
      />

      <Card className="border-border bg-surface/95 shadow-card">
        <CardContent className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
          {/* Left: Streak & Weekly Goal Summary */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            {/* Current Streak */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-transparent p-4">
              <span
                className={cn(
                  'flex size-12 shrink-0 items-center justify-center rounded-2xl border shadow-sm',
                  goalsSummary.hasRecordedSessions && goalsSummary.currentStreakDays > 0
                    ? 'border-amber-500/40 bg-amber-500/20 text-amber-600 dark:text-amber-300'
                    : 'border-border bg-surface-hover text-foreground-subtle',
                )}
              >
                <Flame aria-hidden="true" className="size-6" />
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground-soft">
                  {t('dashboard.goals.streakLabel')}
                </span>
                <span className="font-heading text-base font-bold text-foreground">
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

            {/* Weekly Goal Progress Bar */}
            <div className="flex flex-col gap-2.5 rounded-2xl border border-border bg-background/50 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground-soft">
                  <Target aria-hidden="true" className="size-3.5 text-primary" />
                  {t('dashboard.goals.weeklyTarget')}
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

              <div className="flex items-center justify-between text-xs text-foreground-soft">
                <span>
                  {t('dashboard.goals.weeklyProgress')
                    .replace('{actual}', weeklyActualFormatted)
                    .replace('{target}', weeklyTargetFormatted)}
                </span>
                <span className="font-semibold text-foreground numeric-tabular">
                  {t('dashboard.goals.dailyTarget')}: {dailyTargetFormatted}
                </span>
              </div>
            </div>
          </div>

          {/* Right: 7-Day Visual Activity Chart */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-background/40 p-4 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarCheck2 aria-hidden="true" className="size-4 text-primary" />
                <h3 className="font-heading text-sm font-bold text-foreground sm:text-base">
                  {t('dashboard.goals.weeklyActivityTitle')}
                </h3>
              </div>
              <span className="text-xs font-semibold text-foreground-soft numeric-tabular">
                {weeklyActualFormatted} / {weeklyTargetFormatted}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 pt-1">
              {goalsSummary.weeklyDays.map((dayItem) => {
                const weekdayMeta = WEEKDAYS.find((w) => w.day === dayItem.dayOfWeek);
                const label = weekdayMeta ? t(weekdayMeta.shortKey) : String(dayItem.dayOfWeek);
                const fillRatio =
                  dayItem.targetMinutes > 0
                    ? Math.min(
                        100,
                        Math.round((dayItem.actualMinutes / dayItem.targetMinutes) * 100),
                      )
                    : dayItem.actualMinutes > 0
                      ? 100
                      : 0;

                return (
                  <div
                    key={dayItem.date}
                    className={cn(
                      'flex flex-col items-center gap-2 rounded-xl border p-2.5 transition-colors',
                      dayItem.hasActivity
                        ? 'border-primary/35 bg-primary/8'
                        : 'border-border bg-surface/75',
                    )}
                    title={
                      dayItem.isScheduledStudyDay
                        ? t('dashboard.goals.scheduledDay')
                        : t('dashboard.goals.restDay')
                    }
                  >
                    <span className="text-xs font-bold text-foreground-soft">
                      {label}
                    </span>

                    <div className="relative flex h-24 w-4 items-end overflow-hidden rounded-full bg-surface-hover">
                      <div
                        className={cn(
                          'w-full rounded-full transition-all duration-standard',
                          dayItem.hasActivity
                            ? 'bg-gradient-to-t from-indigo-600 to-cyan-400'
                            : dayItem.isScheduledStudyDay
                              ? 'bg-primary/25'
                              : 'bg-transparent',
                        )}
                        style={{
                          height: `${Math.max(
                            dayItem.isScheduledStudyDay ? 12 : 4,
                            fillRatio,
                          )}%`,
                        }}
                      />
                    </div>

                    <span className="text-[11px] font-semibold text-foreground-subtle numeric-tabular">
                      {dayItem.actualMinutes > 0
                        ? formatDuration(dayItem.actualMinutes * 60_000)
                        : dayItem.isScheduledStudyDay
                          ? '0m'
                          : '–'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
