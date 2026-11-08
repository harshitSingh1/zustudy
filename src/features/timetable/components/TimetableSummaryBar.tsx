import {
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FastForward,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import type { TimetablePeriodSummary, TimetableViewMode } from '@/types/domain';

interface TimetableSummaryBarProps {
  summary: TimetablePeriodSummary;
  viewMode: TimetableViewMode;
  dailyTargetMinutes: number;
  onFilterBySubject?: (subjectId: string) => void;
}

export function TimetableSummaryBar({
  summary,
  viewMode,
  dailyTargetMinutes,
  onFilterBySubject,
}: TimetableSummaryBarProps) {
  const { t } = useTranslation();

  const totalFormatted = formatDuration(summary.totalPlannedMinutes * 60_000);
  const dailyTargetFormatted = formatDuration(dailyTargetMinutes * 60_000);

  return (
    <Card data-testid="timetable-summary-bar">
      <CardContent className="flex flex-col gap-4 p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {/* 1. Total Planned Study Time */}
          <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
              <CalendarClock aria-hidden="true" className="size-3.5 text-primary" />
              {t('timetable.summary.plannedTime')}
            </span>
            <span
              data-testid="timetable-summary-planned-minutes"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {totalFormatted}
            </span>
            <span className="text-[11px] text-foreground-soft numeric-tabular">
              {viewMode === 'day'
                ? t('timetable.summary.dailyTarget').replace(
                    '{target}',
                    dailyTargetFormatted,
                  )
                : t('timetable.summary.periodTotal')}
            </span>
          </div>

          {/* 2. Scheduled Sessions */}
          <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
              <CalendarCheck2 aria-hidden="true" className="size-3.5 text-secondary" />
              {t('timetable.summary.scheduledSessions')}
            </span>
            <span
              data-testid="timetable-summary-total-count"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {summary.totalSessionsCount}
            </span>
            <span className="text-[11px] text-foreground-soft numeric-tabular">
              {t('timetable.summary.pendingSessions')}: {summary.pendingCount}
            </span>
          </div>

          {/* 3. Completed Sessions */}
          <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
              <CheckCircle2 aria-hidden="true" className="size-3.5 text-success" />
              {t('timetable.summary.completedSessions')}
            </span>
            <span
              data-testid="timetable-summary-completed-count"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {summary.completedCount}
            </span>
            <span className="text-[11px] text-foreground-soft numeric-tabular">
              {summary.totalSessionsCount > 0
                ? `${Math.round((summary.completedCount / summary.totalSessionsCount) * 100)}%`
                : '0%'}
            </span>
          </div>

          {/* 4. Skipped / Pending */}
          <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/50 p-3">
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
              <FastForward aria-hidden="true" className="size-3.5 text-warning" />
              {t('timetable.summary.skippedSessions')}
            </span>
            <span
              data-testid="timetable-summary-skipped-count"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {summary.skippedCount}
            </span>
            <span className="text-[11px] text-foreground-soft">
              {t('timetable.summary.plannedVsRecordedNote')}
            </span>
          </div>
        </div>

        {/* Subject-wise Planned Breakdown */}
        {summary.bySubject.length > 0 ? (
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                {t('timetable.summary.subjectBreakdown')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {summary.bySubject.map((item) => {
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === item.colorKey) ??
                  SUBJECT_COLORS[0];
                const dur = formatDuration(item.plannedMinutes * 60_000);

                return (
                  <button
                    key={item.subjectId}
                    type="button"
                    onClick={() => onFilterBySubject?.(item.subjectId)}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs transition-colors hover:border-border-strong"
                  >
                    <span
                      className={cn(
                        'flex size-5 items-center justify-center rounded-md border',
                        colorMeta.badgeClass,
                      )}
                    >
                      <OnboardingIcon iconKey={item.iconKey} className="size-3" />
                    </span>
                    <span className="font-semibold text-foreground">
                      {item.subjectName}
                    </span>
                    <Badge variant="outline" className="numeric-tabular">
                      <Clock aria-hidden="true" className="mr-1 size-3" />
                      {dur}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
