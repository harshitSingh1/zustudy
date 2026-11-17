import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SectionHeading } from '@/components/ui/section-heading';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import type {
  DashboardSnapshot,
  SubjectWithMetrics,
  TimetableSessionBlock,
} from '@/types/domain';

interface DashboardPlannerOverviewProps {
  snapshot: DashboardSnapshot;
  masterBlocks: TimetableSessionBlock[];
  subjectsWithMetrics: SubjectWithMetrics[];
}

export function DashboardPlannerOverview({
  snapshot,
}: DashboardPlannerOverviewProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const unallocatedTodayMinutes = Math.max(
    0,
    snapshot.overview.dailyTargetMinutes - snapshot.overview.plannedStudyMinutes,
  );

  const nextUpcomingBlock =
    snapshot.todayTimetableBlocks.find(
      (b) => b.status === 'planned' || b.status === 'in_progress',
    ) ?? null;

  return (
    <section
      aria-label={t('planner.dashboard.cardTitle')}
      data-testid="dashboard-planner-overview"
      className="flex flex-col gap-4"
    >
      <SectionHeading
        title={t('planner.dashboard.cardTitle')}
        description={t('planner.dashboard.cardSubtitle')}
        action={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="dashboard-open-planner-link"
            onClick={() => navigate(ROUTES.planner)}
          >
            {t('planner.dashboard.openPlannerCta')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        }
      />

      <Card className="border-primary/30 bg-surface/90">
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* 1. Next Recommended Session */}
            <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-background/60 p-3.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground-subtle">
                <CalendarCheck aria-hidden="true" className="size-3.5 text-primary" />
                {t('planner.dashboard.nextRecommended')}
              </span>
              {nextUpcomingBlock ? (
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-heading text-sm font-bold text-foreground">
                      {nextUpcomingBlock.title || nextUpcomingBlock.subjectName}
                    </span>
                    {nextUpcomingBlock.generationSource &&
                    nextUpcomingBlock.generationSource !== 'manual' ? (
                      <Badge variant="primary" className="text-[10px]">
                        {t(
                          `planner.source.${nextUpcomingBlock.generationSource}` as Parameters<
                            typeof t
                          >[0],
                        )}
                      </Badge>
                    ) : null}
                  </div>
                  <span className="text-xs text-foreground-soft numeric-tabular">
                    {nextUpcomingBlock.startTime} – {nextUpcomingBlock.endTime} ·{' '}
                    {formatDuration(nextUpcomingBlock.plannedMinutes * 60_000)}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-foreground-soft">
                  {t('planner.dashboard.noUpcomingRecommended')}
                </span>
              )}
            </div>

            {/* 2. Unallocated Target Time Today */}
            <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-background/60 p-3.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground-subtle">
                <Clock aria-hidden="true" className="size-3.5 text-warning" />
                {t('planner.dashboard.unallocatedToday')}
              </span>
              <span
                data-testid="dashboard-unallocated-today"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {formatDuration(unallocatedTodayMinutes * 60_000)}
              </span>
              <span className="text-xs text-foreground-soft numeric-tabular">
                {formatDuration(snapshot.overview.plannedStudyMinutes * 60_000)} /{' '}
                {formatDuration(snapshot.overview.dailyTargetMinutes * 60_000)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                data-testid="dashboard-generate-plan-cta"
                leadingIcon={<CalendarCheck className="size-4" />}
                onClick={() => navigate(`${ROUTES.planner}?tab=generate`)}
              >
                {t('planner.dashboard.generateQuickCta')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
