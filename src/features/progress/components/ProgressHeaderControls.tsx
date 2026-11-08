import {
  AlertCircle,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarDays,
  CalendarRange,
  Flame,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import type {
  AnalyticsPeriodPreset,
  AnalyticsReportTab,
  ResolvedDateRange,
} from '@/types/domain';

interface ProgressHeaderControlsProps {
  activeTab: AnalyticsReportTab;
  periodPreset: AnalyticsPeriodPreset;
  customStartDate: string;
  customEndDate: string;
  resolvedRange: ResolvedDateRange;
  onSelectTab: (tab: AnalyticsReportTab) => void;
  onSelectPreset: (preset: AnalyticsPeriodPreset) => void;
  onChangeCustomRange: (startDate: string, endDate: string) => void;
  onRefresh: () => void;
  onStartFocus: () => void;
}

const PRESET_OPTIONS: AnalyticsPeriodPreset[] = [
  'today',
  'yesterday',
  'last_7_days',
  'last_30_days',
  'this_week',
  'last_week',
  'this_month',
  'last_month',
  'custom',
];

const TAB_OPTIONS: Array<{
  key: AnalyticsReportTab;
  icon: typeof BarChart3;
}> = [
  { key: 'overview', icon: BarChart3 },
  { key: 'daily', icon: Calendar },
  { key: 'weekly', icon: CalendarDays },
  { key: 'monthly', icon: CalendarRange },
  { key: 'subjects', icon: BookOpen },
  { key: 'reports', icon: SlidersHorizontal },
];

export function ProgressHeaderControls({
  activeTab,
  periodPreset,
  customStartDate,
  customEndDate,
  resolvedRange,
  onSelectTab,
  onSelectPreset,
  onChangeCustomRange,
  onRefresh,
  onStartFocus,
}: ProgressHeaderControlsProps) {
  const { t } = useTranslation();

  return (
    <header
      data-testid="progress-header-controls"
      className="flex flex-col gap-4"
    >
      {/* Title Row & Primary Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <h1
            data-testid="progress-page-title"
            className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
          >
            {t('progress.page.title')}
          </h1>
          <p className="text-sm text-foreground-soft">
            {t('progress.page.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="progress-refresh-button"
            leadingIcon={<RefreshCw className="size-4" />}
            onClick={onRefresh}
          >
            {t('progress.action.refresh')}
          </Button>
          <Button
            type="button"
            size="sm"
            data-testid="progress-start-focus-button"
            leadingIcon={<Flame className="size-4" />}
            onClick={onStartFocus}
          >
            {t('progress.action.startFocus')}
          </Button>
        </div>
      </div>

      {/* Report Navigation Tabs */}
      <nav
        aria-label={t('progress.page.title')}
        data-testid="progress-report-tabs"
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-1.5"
      >
        {TAB_OPTIONS.map(({ key, icon: Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              data-testid={`progress-tab-${key}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(key)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
              )}
            >
              <Icon aria-hidden="true" className="size-3.5" />
              <span>
                {t(`progress.tab.${key}` as Parameters<typeof t>[0])}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Reporting Period Selector Bar */}
      <Card data-testid="progress-period-selector-card">
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                {t('progress.period.label')}:
              </span>
              {PRESET_OPTIONS.map((preset) => {
                const isSelected = periodPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`progress-preset-${preset}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectPreset(preset)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors',
                      isSelected
                        ? 'border-primary bg-primary/10 font-semibold text-primary'
                        : 'border-border bg-background/50 text-foreground-soft hover:border-border-strong hover:text-foreground',
                    )}
                  >
                    {t(
                      `progress.period.${preset}` as Parameters<typeof t>[0],
                    )}
                  </button>
                );
              })}
            </div>

            <span
              data-testid="progress-resolved-range-label"
              className="text-xs font-medium text-foreground-soft numeric-tabular"
            >
              {t('progress.period.showingRange')
                .replace('{start}', resolvedRange.startDate)
                .replace('{end}', resolvedRange.endDate)
                .replace('{days}', String(resolvedRange.totalCalendarDays))}
            </span>
          </div>

          {/* Custom Date Range Inputs */}
          {(periodPreset === 'custom' || activeTab === 'reports') && (
            <div
              data-testid="progress-custom-range-controls"
              className="flex flex-wrap items-end gap-3 border-t border-border pt-3"
            >
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="progress-custom-start-date"
                  className="text-xs font-medium text-foreground-soft"
                >
                  {t('progress.period.customStart')}
                </label>
                <Input
                  id="progress-custom-start-date"
                  data-testid="progress-custom-start-input"
                  type="date"
                  value={customStartDate}
                  onChange={(e) =>
                    onChangeCustomRange(e.target.value, customEndDate)
                  }
                  className="h-8 w-40 text-xs numeric-tabular"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="progress-custom-end-date"
                  className="text-xs font-medium text-foreground-soft"
                >
                  {t('progress.period.customEnd')}
                </label>
                <Input
                  id="progress-custom-end-date"
                  data-testid="progress-custom-end-input"
                  type="date"
                  value={customEndDate}
                  onChange={(e) =>
                    onChangeCustomRange(customStartDate, e.target.value)
                  }
                  className="h-8 w-40 text-xs numeric-tabular"
                />
              </div>

              {!resolvedRange.isValid && resolvedRange.validationError ? (
                <div
                  role="alert"
                  data-testid="progress-custom-range-error"
                  className="flex items-center gap-1.5 rounded-lg border border-danger/30 bg-danger/10 px-3 py-1.5 text-xs font-medium text-danger"
                >
                  <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
                  <span>
                    {t(
                      `progress.period.error.${resolvedRange.validationError}` as Parameters<
                        typeof t
                      >[0],
                    )}
                  </span>
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </header>
  );
}
