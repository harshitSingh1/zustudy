import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Hourglass,
  ListTodo,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import type { DailyStudyOverview } from '@/types/domain';

interface DashboardStudyOverviewProps {
  overview: DailyStudyOverview;
}

export function DashboardStudyOverview({ overview }: DashboardStudyOverviewProps) {
  const { t } = useTranslation();

  const dailyGoalText = formatDuration(overview.dailyTargetMinutes * 60_000);
  const plannedText = formatDuration(overview.plannedStudyMinutes * 60_000);
  const actualText = formatDuration(overview.actualStudyMinutes * 60_000);
  const timerText = formatDuration(overview.timerStudyMinutes * 60_000);
  const manualText = formatDuration(overview.manualStudyMinutes * 60_000);
  const remainingText = formatDuration(overview.remainingTargetMinutes * 60_000);

  return (
    <section aria-label={t('dashboard.overview.title')} className="flex flex-col gap-4">
      <SectionHeading
        title={t('dashboard.overview.title')}
        description={t('dashboard.overview.subtitle')}
        action={
          <Badge variant="primary" icon={<ShieldCheck className="size-3.5" />}>
            {t('dashboard.overview.honestyBadge')}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {/* 1. Planned Study Duration */}
        <Card>
          <CardContent className="flex flex-col justify-between gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-soft">
                {t('dashboard.overview.plannedDuration')}
              </span>
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <CalendarClock aria-hidden="true" className="size-4" />
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="metric text-2xl text-foreground">{plannedText}</span>
              <span className="text-xs text-foreground-subtle">
                {t('dashboard.overview.plannedHint').replace('{goal}', dailyGoalText)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 2. Actual Recorded Study Duration (Timer + Manual Split) */}
        <Card>
          <CardContent className="flex flex-col justify-between gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-soft">
                {t('dashboard.overview.actualDuration')}
              </span>
              <span className="flex size-8 items-center justify-center rounded-lg bg-success/15 text-success">
                <Timer aria-hidden="true" className="size-4" />
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="metric text-2xl text-foreground">{actualText}</span>
              <span className="text-xs text-foreground-subtle numeric-tabular">
                {t('dashboard.overview.actualSplit')
                  .replace('{timer}', timerText)
                  .replace('{manual}', manualText)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 3. Remaining Study Time */}
        <Card>
          <CardContent className="flex flex-col justify-between gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-soft">
                {t('dashboard.overview.remainingTime')}
              </span>
              <span className="flex size-8 items-center justify-center rounded-lg bg-warning/15 text-warning">
                <Hourglass aria-hidden="true" className="size-4" />
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="metric text-2xl text-foreground">{remainingText}</span>
              <span className="text-xs text-foreground-subtle">
                {overview.remainingTargetMinutes > 0
                  ? t('dashboard.overview.remainingHint').replace('{goal}', dailyGoalText)
                  : t('dashboard.overview.goalReached')}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 4. Completed Sessions */}
        <Card>
          <CardContent className="flex flex-col justify-between gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-soft">
                {t('dashboard.overview.completedSessions')}
              </span>
              <span className="flex size-8 items-center justify-center rounded-lg bg-success/15 text-success">
                <CheckCircle2 aria-hidden="true" className="size-4" />
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="metric text-2xl text-foreground">
                {overview.completedSessionsCount}
              </span>
              <span className="text-xs text-foreground-subtle">
                {t('dashboard.overview.completedSessionsHint')}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 5. Pending Sessions */}
        <Card>
          <CardContent className="flex flex-col justify-between gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-soft">
                {t('dashboard.overview.pendingSessions')}
              </span>
              <span className="flex size-8 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                <ListTodo aria-hidden="true" className="size-4" />
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="metric text-2xl text-foreground">
                {overview.pendingSessionsCount}
              </span>
              <span className="text-xs text-foreground-subtle">
                {t('dashboard.overview.pendingSessionsHint')}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 6. Daily Target Completion Percentage */}
        <Card>
          <CardContent className="flex flex-col justify-between gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-soft">
                {t('dashboard.overview.targetCompletion')}
              </span>
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Clock aria-hidden="true" className="size-4" />
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <ProgressBar
                label={t('dashboard.overview.targetCompletion')}
                value={overview.completionPercentage}
                max={100}
                size="sm"
                tone={overview.completionPercentage >= 100 ? 'success' : 'primary'}
              />
              <span className="text-xs text-foreground-subtle">
                {t('dashboard.overview.targetCompletionHint')
                  .replace('{actual}', actualText)
                  .replace('{target}', dailyGoalText)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
