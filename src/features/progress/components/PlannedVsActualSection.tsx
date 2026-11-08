import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Timer,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import type { PlannedVsActualSummary } from '@/types/domain';

interface PlannedVsActualSectionProps {
  plannedVsActual: PlannedVsActualSummary;
}

export function PlannedVsActualSection({
  plannedVsActual,
}: PlannedVsActualSectionProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const plannedFmt = formatDuration(plannedVsActual.plannedMinutes * 60_000);
  const actualFmt = formatDuration(plannedVsActual.actualMinutes * 60_000);
  const timerFmt = formatDuration(plannedVsActual.timerMinutes * 60_000);
  const manualFmt = formatDuration(plannedVsActual.manualMinutes * 60_000);
  const missedFmt = formatDuration(
    plannedVsActual.missedPlannedMinutes * 60_000,
  );
  const beyondFmt = formatDuration(plannedVsActual.beyondPlanMinutes * 60_000);
  const unscheduledFmt = formatDuration(
    plannedVsActual.unscheduledActualMinutes * 60_000,
  );

  return (
    <section
      aria-label={t('progress.pva.title')}
      data-testid="progress-planned-vs-actual-section"
      className="flex flex-col gap-4"
    >
      <SectionHeading
        title={t('progress.pva.title')}
        description={t('progress.pva.subtitle')}
        action={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate(ROUTES.timetable)}
          >
            {t('progress.action.openTimetable')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-5 p-5">
          {/* Primary Comparison Metrics Row */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
              <span className="text-xs text-foreground-subtle">
                {t('progress.pva.metric.planned')}
              </span>
              <span
                data-testid="pva-planned-minutes"
                className="font-heading text-lg font-extrabold text-foreground numeric-tabular"
              >
                {plannedFmt}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
              <span className="text-xs text-foreground-subtle">
                {t('progress.pva.metric.actual')}
              </span>
              <span
                data-testid="pva-actual-minutes"
                className="font-heading text-lg font-extrabold text-primary numeric-tabular"
              >
                {actualFmt}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
              <span className="flex items-center gap-1 text-xs text-foreground-subtle">
                <Timer aria-hidden="true" className="size-3 text-accent-mint" />
                {t('progress.pva.metric.timer')}
              </span>
              <span
                data-testid="pva-timer-minutes"
                className="font-heading text-lg font-extrabold text-foreground numeric-tabular"
              >
                {timerFmt}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
              <span className="flex items-center gap-1 text-xs text-foreground-subtle">
                <Clock aria-hidden="true" className="size-3 text-warning" />
                {t('progress.pva.metric.manual')}
              </span>
              <span
                data-testid="pva-manual-minutes"
                className="font-heading text-lg font-extrabold text-foreground numeric-tabular"
              >
                {manualFmt}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
              <span className="text-xs text-foreground-subtle">
                {t('progress.pva.metric.missed')}
              </span>
              <span
                data-testid="pva-missed-minutes"
                className="font-heading text-lg font-extrabold text-danger numeric-tabular"
              >
                {missedFmt}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
              <span className="text-xs text-foreground-subtle">
                {t('progress.pva.metric.beyondPlan')}
              </span>
              <span
                data-testid="pva-beyond-plan-minutes"
                className="font-heading text-lg font-extrabold text-success numeric-tabular"
              >
                {beyondFmt}
              </span>
            </div>
          </div>

          {/* Session Status Summary & Unscheduled Study */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/40 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 numeric-tabular">
              <Badge variant="success">
                {t('progress.pva.occurrences.completed').replace(
                  '{count}',
                  String(plannedVsActual.completedOccurrencesCount),
                )}
              </Badge>
              <Badge variant="warning">
                {t('progress.pva.occurrences.partial').replace(
                  '{count}',
                  String(plannedVsActual.partialOccurrencesCount),
                )}
              </Badge>
              <Badge variant="danger">
                {t('progress.pva.occurrences.missed').replace(
                  '{count}',
                  String(plannedVsActual.missedOccurrencesCount),
                )}
              </Badge>
              {plannedVsActual.pendingOccurrencesCount > 0 ? (
                <Badge variant="outline">
                  {t('progress.pva.occurrences.pending').replace(
                    '{count}',
                    String(plannedVsActual.pendingOccurrencesCount),
                  )}
                </Badge>
              ) : null}
              {plannedVsActual.skippedOccurrencesCount > 0 ? (
                <Badge variant="outline">
                  {t('progress.pva.occurrences.skipped').replace(
                    '{count}',
                    String(plannedVsActual.skippedOccurrencesCount),
                  )}
                </Badge>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-soft numeric-tabular">
              <span>
                {t('progress.pva.metric.unscheduled')}:{' '}
                <strong className="text-foreground">{unscheduledFmt}</strong>
              </span>
              {plannedVsActual.strongestAdherenceDay ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t('progress.pva.strongestDayLabel')}:{' '}
                    <strong className="text-foreground">
                      {plannedVsActual.strongestAdherenceDay.date}
                    </strong>
                  </span>
                </>
              ) : null}
            </div>
          </div>

          {/* Notice when timetable session was marked completed without a recorded timer/manual log */}
          {plannedVsActual.completedWithoutTimeLogCount > 0 ? (
            <div
              data-testid="pva-unlogged-completed-notice"
              className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-xs text-foreground"
            >
              <AlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-warning"
              />
              <span>
                {t('progress.pva.unloggedNotice').replace(
                  '{count}',
                  String(plannedVsActual.completedWithoutTimeLogCount),
                )}
              </span>
            </div>
          ) : null}

          {/* Overall Time Completion Progress Bar */}
          {plannedVsActual.plannedMinutes > 0 &&
          plannedVsActual.timeCompletionPercentage !== null ? (
            <ProgressBar
              label={t('progress.pva.metric.completionRate')}
              value={Math.min(100, plannedVsActual.timeCompletionPercentage)}
              max={100}
              size="md"
              tone={
                plannedVsActual.timeCompletionPercentage >= 80
                  ? 'success'
                  : 'primary'
              }
              valueText={`${plannedVsActual.timeCompletionPercentage}% (${actualFmt} / ${plannedFmt})`}
            />
          ) : null}

          {/* Subjects Falling Behind Plan */}
          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
              {t('progress.pva.fallingBehindTitle')}
            </h3>
            {plannedVsActual.subjectsFallingBehind.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-background/40 px-3.5 py-2.5 text-xs text-foreground-soft">
                <CheckCircle2
                  aria-hidden="true"
                  className="size-4 text-success"
                />
                <span>{t('progress.pva.fallingBehindEmpty')}</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {plannedVsActual.subjectsFallingBehind.map((gap) => {
                  const colorMeta =
                    SUBJECT_COLORS.find((c) => c.key === gap.colorKey) ??
                    SUBJECT_COLORS[0];
                  return (
                    <div
                      key={gap.subjectId}
                      data-testid={`pva-falling-behind-${gap.subjectId}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/50 p-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            'flex size-7 shrink-0 items-center justify-center rounded-lg border',
                            colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon
                            iconKey={gap.iconKey}
                            className="size-3.5"
                          />
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="truncate font-semibold text-foreground">
                            {gap.subjectName}
                          </span>
                          <span className="text-[11px] text-foreground-soft numeric-tabular">
                            {formatDuration(gap.actualMinutes * 60_000)} /{' '}
                            {formatDuration(gap.plannedMinutes * 60_000)}
                          </span>
                        </div>
                      </div>
                      <Badge variant="warning" className="numeric-tabular">
                        {t('progress.pva.deficitBadge').replace(
                          '{min}',
                          String(gap.deficitMinutes),
                        )}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Formula Note */}
          <div className="flex items-start gap-2 text-[11px] text-foreground-subtle">
            <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span>{t('progress.pva.adherenceFormulaNote')}</span>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
