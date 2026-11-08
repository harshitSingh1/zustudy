import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Timer,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SectionHeading } from '@/components/ui/section-heading';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { addDaysToDateKey } from '@/services/analytics/dateRangeUtils';
import type { DailyReportData } from '@/types/domain';

interface DailyReportSectionProps {
  report: DailyReportData;
  referenceDateKey: string;
  onChangeDate: (dateKey: string) => void;
}

export function DailyReportSection({
  report,
  referenceDateKey,
  onChangeDate,
}: DailyReportSectionProps) {
  const { t } = useTranslation();

  return (
    <section
      aria-label={t('progress.daily.title')}
      data-testid="progress-daily-report-section"
      className="flex flex-col gap-5"
    >
      {/* Header & Date Selector */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <SectionHeading
          title={t('progress.daily.title')}
          description={t('progress.daily.subtitle')}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="xs"
            data-testid="daily-report-prev-day"
            onClick={() => onChangeDate(addDaysToDateKey(report.date, -1))}
          >
            <ChevronLeft aria-hidden="true" className="size-3.5" />
            {t('progress.daily.prevDay')}
          </Button>

          <Input
            type="date"
            data-testid="daily-report-date-input"
            aria-label={t('progress.daily.selectDate')}
            value={report.date}
            onChange={(e) => onChangeDate(e.target.value)}
            className="h-8 w-40 text-xs numeric-tabular"
          />

          <Button
            type="button"
            variant="outline"
            size="xs"
            data-testid="daily-report-next-day"
            onClick={() => onChangeDate(addDaysToDateKey(report.date, 1))}
          >
            {t('progress.daily.nextDay')}
            <ChevronRight aria-hidden="true" className="size-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="xs"
            data-testid="daily-report-today-button"
            onClick={() => onChangeDate(referenceDateKey)}
          >
            {t('progress.daily.todayBtn')}
          </Button>
        </div>
      </div>

      {/* Daily Summary Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.pva.metric.actual')}
            </span>
            <span
              data-testid="daily-report-actual-minutes"
              className="font-heading text-xl font-extrabold text-primary numeric-tabular"
            >
              {formatDuration(report.actualMinutes * 60_000)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.pva.metric.planned')}
            </span>
            <span
              data-testid="daily-report-planned-minutes"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {formatDuration(report.plannedMinutes * 60_000)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.pva.metric.timer')}
            </span>
            <span
              data-testid="daily-report-timer-minutes"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {formatDuration(report.timerMinutes * 60_000)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.pva.metric.manual')}
            </span>
            <span
              data-testid="daily-report-manual-minutes"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {formatDuration(report.manualMinutes * 60_000)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.kpi.studySessions.title')}
            </span>
            <span
              data-testid="daily-report-sessions-count"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {report.sessionsCompletedCount}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.kpi.goalCompletion.title')}
            </span>
            <span
              data-testid="daily-report-goal-completion"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {report.goalCompletionPercentage !== null
                ? `${report.goalCompletionPercentage}%`
                : t('progress.kpi.goalCompletion.unconfigured')}
            </span>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Chronological Study Activity Timeline */}
        <Card className="lg:col-span-7" data-testid="daily-report-timeline-card">
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-foreground">
                {t('progress.daily.timelineTitle')}
              </h3>
              {report.strongestStudyPeriod ? (
                <Badge variant="primary">
                  {t(
                    `progress.studyPeriod.${report.strongestStudyPeriod.period}` as Parameters<
                      typeof t
                    >[0],
                  )}
                </Badge>
              ) : null}
            </div>

            {report.timeline.length === 0 ? (
              <p className="py-6 text-center text-xs text-foreground-soft">
                {t('progress.daily.timelineEmpty')}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {report.timeline.map((entry) => {
                  const colorMeta =
                    SUBJECT_COLORS.find((c) => c.key === entry.colorKey) ??
                    SUBJECT_COLORS[0];
                  return (
                    <div
                      key={entry.id}
                      data-testid={`daily-timeline-entry-${entry.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/50 p-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            'flex size-8 shrink-0 items-center justify-center rounded-lg border',
                            colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon
                            iconKey={entry.iconKey}
                            className="size-4"
                          />
                        </span>
                        <div className="flex flex-col min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate font-semibold text-foreground">
                              {entry.title}
                            </span>
                            <Badge
                              variant={
                                entry.kind === 'recorded_session'
                                  ? 'primary'
                                  : 'outline'
                              }
                            >
                              {entry.kind === 'recorded_session'
                                ? entry.recordingMethod === 'timer'
                                  ? t('subjects.workspace.sessionSource.timer')
                                  : t('subjects.workspace.sessionSource.manual')
                                : t('progress.daily.plannedBadge')}
                            </Badge>
                          </div>
                          <span className="text-[11px] text-foreground-soft numeric-tabular">
                            {entry.subjectName} · {entry.startTimeLabel} –{' '}
                            {entry.endTimeLabel}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 font-semibold text-foreground numeric-tabular">
                        {entry.kind === 'recorded_session' ? (
                          entry.recordingMethod === 'timer' ? (
                            <Timer
                              aria-hidden="true"
                              className="size-3.5 text-accent-mint"
                            />
                          ) : (
                            <Clock
                              aria-hidden="true"
                              className="size-3.5 text-warning"
                            />
                          )
                        ) : null}
                        <span>
                          {formatDuration(
                            (entry.kind === 'recorded_session'
                              ? entry.durationMinutes
                              : entry.plannedMinutes ?? entry.durationMinutes) *
                              60_000,
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Subject Distribution & Missed/Partial Sessions */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Subject Breakdown for Day */}
          <Card data-testid="daily-report-subjects-card">
            <CardContent className="flex flex-col gap-3 p-5">
              <h3 className="font-heading text-base font-bold text-foreground">
                {t('progress.charts.subjectDist.title')}
              </h3>
              {report.subjectBreakdown.length === 0 ? (
                <p className="py-4 text-xs text-foreground-soft">
                  {t('progress.subjects.metric.neverStudied')}
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {report.subjectBreakdown.map((subj) => (
                    <div
                      key={subj.subjectId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/40 px-3 py-2 text-xs"
                    >
                      <span className="truncate font-semibold text-foreground">
                        {subj.subjectName}
                      </span>
                      <span className="text-foreground-soft numeric-tabular">
                        {formatDuration(subj.actualMinutes * 60_000)} /{' '}
                        {formatDuration(subj.plannedMinutes * 60_000)} (
                        {subj.percentage}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Missed or Partially Completed Sessions */}
          <Card data-testid="daily-report-missed-card">
            <CardContent className="flex flex-col gap-3 p-5">
              <h3 className="font-heading text-base font-bold text-foreground">
                {t('progress.daily.missedSectionTitle')}
              </h3>
              {report.missedOrPartialOccurrences.length === 0 ? (
                <p className="py-4 text-xs text-foreground-soft">
                  {t('progress.daily.missedSectionEmpty')}
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {report.missedOrPartialOccurrences.map((occ) => (
                    <div
                      key={occ.occurrenceId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/40 px-3 py-2 text-xs"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="truncate font-semibold text-foreground">
                          {occ.title}
                        </span>
                        <span className="text-[11px] text-foreground-soft numeric-tabular">
                          {occ.startTime} – {occ.endTime}
                        </span>
                      </div>
                      <Badge
                        variant={
                          occ.status === 'missed' ? 'danger' : 'warning'
                        }
                        className="numeric-tabular"
                      >
                        {occ.status === 'missed'
                          ? t('progress.daily.status.missed')
                          : occ.status === 'partial'
                            ? t('progress.daily.status.partial')
                                .replace('{actual}', String(occ.actualMinutes))
                                .replace(
                                  '{planned}',
                                  String(occ.plannedMinutes),
                                )
                            : t('progress.daily.status.completed_unlogged')}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
