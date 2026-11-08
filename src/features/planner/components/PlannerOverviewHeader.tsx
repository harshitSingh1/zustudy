import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  Clock,
  Layers,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import type { PlannerTabKey } from '@/store/usePlannerStore';

interface PlannerOverviewHeaderProps {
  studentName: string;
  startDate: string;
  endDate: string;
  totalAvailableMinutes: number;
  totalPlannedMinutes: number;
  plannedSessionsCount: number;
  unallocatedTargetMinutes: number;
  includedSubjectsCount: number;
  activeSubjectsCount: number;
  generatedPreviewCount: number;
  warningsCount: number;
  overdueCount: number;
  dailyTargetMinutes: number;
  weeklyTargetMinutes: number;
  hasActivePreview: boolean;
  activeTab: PlannerTabKey;
  onSelectTab: (tab: PlannerTabKey) => void;
  onGeneratePlanClick: () => void;
  onOptimizeClick: () => void;
  onRecoverClick: () => void;
  onScrollToPreview: () => void;
}

export function PlannerOverviewHeader({
  studentName,
  startDate,
  endDate,
  totalAvailableMinutes,
  totalPlannedMinutes,
  plannedSessionsCount,
  unallocatedTargetMinutes,
  includedSubjectsCount,
  activeSubjectsCount,
  generatedPreviewCount,
  warningsCount,
  overdueCount,
  dailyTargetMinutes,
  weeklyTargetMinutes,
  hasActivePreview,
  activeTab,
  onSelectTab,
  onGeneratePlanClick,
  onOptimizeClick,
  onRecoverClick,
  onScrollToPreview,
}: PlannerOverviewHeaderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const greetingText = studentName.trim()
    ? t('planner.page.greeting').replace('{name}', studentName.trim())
    : t('planner.page.greetingDefault');

  return (
    <section
      aria-label={t('planner.page.heading')}
      data-testid="planner-overview-header"
      className="flex flex-col gap-4"
    >
      {/* Hero Banner Card */}
      <Card className="border-primary/25 bg-surface">
        <CardContent className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary" data-testid="planner-heading-badge">
                  {t('planner.page.heading')}
                </Badge>
                <span className="text-xs font-medium text-foreground-soft numeric-tabular">
                  {t('planner.overview.planningPeriod')}: {startDate} → {endDate}
                </span>
                {warningsCount > 0 ? (
                  <Badge variant="warning">
                    <AlertTriangle aria-hidden="true" className="size-3" />
                    {t('planner.overview.warningsBadge').replace(
                      '{count}',
                      String(warningsCount),
                    )}
                  </Badge>
                ) : null}
              </div>

              <h2 className="font-heading text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                {greetingText}
              </h2>
              <p className="text-xs text-foreground-soft sm:text-sm">
                {t('planner.overview.targetsLabel')
                  .replace('{daily}', formatDuration(dailyTargetMinutes * 60_000))
                  .replace('{weekly}', formatDuration(weeklyTargetMinutes * 60_000))}
              </p>
            </div>

            {/* Primary Planner Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                data-testid="planner-primary-generate-btn"
                leadingIcon={<Sparkles className="size-4" />}
                onClick={onGeneratePlanClick}
              >
                {t('planner.page.generateCta')}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="planner-primary-optimize-btn"
                leadingIcon={<Wand2 className="size-4" />}
                onClick={onOptimizeClick}
              >
                {t('planner.page.optimizeCta')}
              </Button>

              <Button
                type="button"
                variant={overdueCount > 0 ? 'secondary' : 'outline'}
                size="sm"
                data-testid="planner-primary-recover-btn"
                leadingIcon={<RotateCcw className="size-4" />}
                onClick={onRecoverClick}
              >
                {t('planner.page.recoverCta')}
                {overdueCount > 0 ? (
                  <Badge variant="warning" className="ml-1 px-1.5 py-0 text-[10px]">
                    {overdueCount}
                  </Badge>
                ) : null}
              </Button>

              {hasActivePreview ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="planner-primary-preview-btn"
                  onClick={onScrollToPreview}
                >
                  {t('planner.page.previewCta')}
                </Button>
              ) : null}

              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="planner-view-timetable-btn"
                leadingIcon={<Calendar className="size-4" />}
                onClick={() => navigate(ROUTES.timetable)}
              >
                {t('planner.page.viewTimetable')}
              </Button>
            </div>
          </div>

          {/* 4-Column Overview Metrics */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div
              data-testid="planner-metric-available-time"
              className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3.5"
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <Clock aria-hidden="true" className="size-3.5 text-primary" />
                {t('planner.overview.availableTime')}
              </span>
              <span className="font-heading text-xl font-extrabold text-foreground numeric-tabular">
                {formatDuration(totalAvailableMinutes * 60_000)}
              </span>
              <span className="text-[11px] text-foreground-soft">
                {t('planner.overview.availableTimeSub')}
              </span>
            </div>

            <div
              data-testid="planner-metric-planned-time"
              className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3.5"
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <CalendarCheck aria-hidden="true" className="size-3.5 text-secondary" />
                {t('planner.overview.plannedTime')}
              </span>
              <span className="font-heading text-xl font-extrabold text-foreground numeric-tabular">
                {formatDuration(totalPlannedMinutes * 60_000)}
              </span>
              <span className="text-[11px] text-foreground-soft numeric-tabular">
                {t('planner.overview.plannedTimeSub').replace(
                  '{sessions}',
                  String(plannedSessionsCount),
                )}
              </span>
            </div>

            <div
              data-testid="planner-metric-unallocated-time"
              className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3.5"
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <AlertTriangle aria-hidden="true" className="size-3.5 text-warning" />
                {t('planner.overview.unallocatedTime')}
              </span>
              <span className="font-heading text-xl font-extrabold text-foreground numeric-tabular">
                {formatDuration(unallocatedTargetMinutes * 60_000)}
              </span>
              <span className="text-[11px] text-foreground-soft">
                {t('planner.overview.unallocatedTimeSub')}
              </span>
            </div>

            <div
              data-testid="planner-metric-subjects-included"
              className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3.5"
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <Layers aria-hidden="true" className="size-3.5 text-accent-mint" />
                {t('planner.overview.subjectsIncluded')}
              </span>
              <span className="font-heading text-xl font-extrabold text-foreground numeric-tabular">
                {includedSubjectsCount} / {activeSubjectsCount}
              </span>
              <span className="text-[11px] text-foreground-soft numeric-tabular">
                {generatedPreviewCount > 0
                  ? `${generatedPreviewCount} preview session(s) ready`
                  : t('planner.overview.subjectsIncludedSub').replace(
                      '{active}',
                      String(activeSubjectsCount),
                    )}
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div
            role="tablist"
            aria-label={t('planner.page.heading')}
            className="flex flex-wrap items-center gap-1.5 border-t border-border pt-4"
          >
            {(
              [
                { key: 'generate', label: t('planner.tabs.generate') },
                { key: 'optimize', label: t('planner.tabs.optimize') },
                {
                  key: 'recovery',
                  label: t('planner.tabs.recovery'),
                  badge: overdueCount > 0 ? overdueCount : undefined,
                },
                { key: 'settings', label: t('planner.tabs.settings') },
              ] as const
            ).map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-testid={`planner-tab-${tab.key}`}
                  onClick={() => onSelectTab(tab.key)}
                  className={
                    isSelected
                      ? 'inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-background shadow-sm transition-colors'
                      : 'inline-flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3.5 py-2 text-xs font-semibold text-foreground-soft transition-colors hover:bg-surface-hover hover:text-foreground'
                  }
                >
                  <span>{tab.label}</span>
                  {'badge' in tab && tab.badge ? (
                    <span className="rounded-full bg-warning/20 px-1.5 py-0.5 text-[10px] font-bold text-warning numeric-tabular">
                      {tab.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
