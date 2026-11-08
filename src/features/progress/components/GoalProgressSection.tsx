import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Edit3, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import type { GoalProgressSummary } from '@/types/domain';

interface GoalProgressSectionProps {
  goalProgress: GoalProgressSummary;
}

export function GoalProgressSection({
  goalProgress,
}: GoalProgressSectionProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <section
      aria-label={t('progress.goals.title')}
      data-testid="progress-goals-section"
      className="flex flex-col gap-4"
    >
      <SectionHeading
        title={t('progress.goals.title')}
        description={t('progress.goals.subtitle')}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.goals)}
            >
              {t('consistency.dashboard.openGoalsCentre')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.consistency)}
            >
              {t('consistency.dashboard.openConsistency')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leadingIcon={<Edit3 className="size-4" />}
              onClick={() => navigate(`${ROUTES.onboarding}?mode=edit`)}
            >
              {t('progress.action.configureGoals')}
            </Button>
          </div>
        }
      />

      {!goalProgress.hasConfiguredGoals ? (
        <EmptyState
          icon={<Target className="size-6" />}
          title={t('progress.kpi.goalCompletion.unconfigured')}
          description={t('progress.kpi.goalCompletion.unconfiguredSub')}
          primaryAction={
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(`${ROUTES.onboarding}?mode=edit`)}
            >
              {t('progress.action.configureGoals')}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* 1. Today's Study Goal */}
            <Card data-testid="goal-card-daily">
              <CardContent className="flex flex-col gap-3 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground-subtle">
                    {t('progress.goals.dailyCardTitle')}
                  </span>
                  <span className="font-heading text-sm font-bold text-foreground numeric-tabular">
                    {formatDuration(goalProgress.todayActualMinutes * 60_000)} /{' '}
                    {formatDuration(goalProgress.dailyGoalMinutes * 60_000)}
                  </span>
                </div>
                <ProgressBar
                  label={t('progress.goals.dailyCardTitle')}
                  value={Math.min(
                    100,
                    goalProgress.dailyCompletionPercentage ?? 0,
                  )}
                  max={100}
                  size="sm"
                  tone={
                    (goalProgress.dailyCompletionPercentage ?? 0) >= 100
                      ? 'success'
                      : 'primary'
                  }
                  valueText={`${goalProgress.dailyCompletionPercentage ?? 0}%`}
                />
                <span className="flex items-center gap-1.5 text-xs text-foreground-soft numeric-tabular">
                  {goalProgress.dailyRemainingMinutes <= 0 ? (
                    <>
                      <CheckCircle2
                        aria-hidden="true"
                        className="size-3.5 text-success"
                      />
                      <span className="font-medium text-success">
                        {t('progress.goals.targetReached')}
                      </span>
                    </>
                  ) : (
                    t('progress.goals.remaining').replace(
                      '{min}',
                      String(goalProgress.dailyRemainingMinutes),
                    )
                  )}
                </span>
              </CardContent>
            </Card>

            {/* 2. Weekly Study Goal */}
            <Card data-testid="goal-card-weekly">
              <CardContent className="flex flex-col gap-3 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground-subtle">
                    {t('progress.goals.weeklyCardTitle')}
                  </span>
                  <span className="font-heading text-sm font-bold text-foreground numeric-tabular">
                    {formatDuration(
                      goalProgress.thisWeekActualMinutes * 60_000,
                    )}{' '}
                    / {formatDuration(goalProgress.weeklyGoalMinutes * 60_000)}
                  </span>
                </div>
                <ProgressBar
                  label={t('progress.goals.weeklyCardTitle')}
                  value={Math.min(
                    100,
                    goalProgress.weeklyCompletionPercentage ?? 0,
                  )}
                  max={100}
                  size="sm"
                  tone={
                    (goalProgress.weeklyCompletionPercentage ?? 0) >= 100
                      ? 'success'
                      : 'secondary'
                  }
                  valueText={`${goalProgress.weeklyCompletionPercentage ?? 0}%`}
                />
                <span className="flex items-center gap-1.5 text-xs text-foreground-soft numeric-tabular">
                  {goalProgress.weeklyRemainingMinutes <= 0 ? (
                    <>
                      <CheckCircle2
                        aria-hidden="true"
                        className="size-3.5 text-success"
                      />
                      <span className="font-medium text-success">
                        {t('progress.goals.targetReached')}
                      </span>
                    </>
                  ) : (
                    t('progress.goals.remaining').replace(
                      '{min}',
                      String(goalProgress.weeklyRemainingMinutes),
                    )
                  )}
                </span>
              </CardContent>
            </Card>

            {/* 3. Selected Period Target */}
            <Card data-testid="goal-card-period">
              <CardContent className="flex flex-col gap-3 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground-subtle">
                    {t('progress.goals.periodCardTitle')}
                  </span>
                  <span className="font-heading text-sm font-bold text-foreground numeric-tabular">
                    {formatDuration(goalProgress.periodActualMinutes * 60_000)}{' '}
                    / {formatDuration(goalProgress.periodTargetMinutes * 60_000)}
                  </span>
                </div>
                <ProgressBar
                  label={t('progress.goals.periodCardTitle')}
                  value={Math.min(
                    100,
                    goalProgress.periodCompletionPercentage ?? 0,
                  )}
                  max={100}
                  size="sm"
                  tone={
                    (goalProgress.periodCompletionPercentage ?? 0) >= 100
                      ? 'success'
                      : 'primary'
                  }
                  valueText={`${goalProgress.periodCompletionPercentage ?? 0}%`}
                />
                <span className="flex items-center gap-1.5 text-xs text-foreground-soft numeric-tabular">
                  {goalProgress.periodRemainingMinutes <= 0 ? (
                    <>
                      <CheckCircle2
                        aria-hidden="true"
                        className="size-3.5 text-success"
                      />
                      <span className="font-medium text-success">
                        {t('progress.goals.targetReached')}
                      </span>
                    </>
                  ) : (
                    t('progress.goals.remaining').replace(
                      '{min}',
                      String(goalProgress.periodRemainingMinutes),
                    )
                  )}
                </span>
              </CardContent>
            </Card>
          </div>

          {/* Subject Target Pace */}
          {goalProgress.subjectTargets.length > 0 ? (
            <Card data-testid="goal-subject-targets-card">
              <CardContent className="flex flex-col gap-3 p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  {t('progress.goals.subjectTargetsTitle')}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {goalProgress.subjectTargets.map((st) => (
                    <div
                      key={st.subjectId}
                      className="flex flex-col gap-1.5 rounded-xl border border-border bg-background/40 p-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-semibold text-foreground">
                          {st.subjectName}
                        </span>
                        <span className="text-foreground-soft numeric-tabular">
                          {formatDuration(st.periodActualMinutes * 60_000)} /{' '}
                          {formatDuration(st.periodTargetMinutes * 60_000)}
                        </span>
                      </div>
                      <ProgressBar
                        label={st.subjectName}
                        value={Math.min(100, st.completionPercentage ?? 0)}
                        max={100}
                        size="sm"
                        tone={
                          (st.completionPercentage ?? 0) >= 100
                            ? 'success'
                            : 'primary'
                        }
                        valueText={`${st.completionPercentage ?? 0}%`}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </section>
  );
}
