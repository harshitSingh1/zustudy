import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  RefreshCw,
  RotateCcw,
  Settings2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { parseLocalDateKey } from '@/services/timetable/recurrenceEngine';
import type { PlannerTabKey } from '@/store/usePlannerStore';

interface PlannerOverviewHeaderProps {
  studentName?: string;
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
  onScrollToPreview?: () => void;
}

function formatShortDate(dateKey: string): string {
  try {
    const d = parseLocalDateKey(dateKey);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return dateKey;
  }
}

export function PlannerOverviewHeader({
  studentName,
  startDate,
  endDate,
  plannedSessionsCount,
  overdueCount,
  hasActivePreview,
  activeTab,
  onSelectTab,
  onGeneratePlanClick,
  onRecoverClick,
  onScrollToPreview,
}: PlannerOverviewHeaderProps) {
  const { t } = useTranslation();

  const greetingText = studentName
    ? t('planner.page.greeting').replace('{name}', studentName)
    : t('planner.page.greetingDefault');

  const dateRangeLabel =
    startDate === endDate
      ? formatShortDate(startDate)
      : `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;

  const hasSavedSessions = plannedSessionsCount > 0;

  return (
    <div className="flex flex-col gap-4" data-testid="planner-overview-header">
      {/* Compact Gaming-Inspired Banner */}
      <div className="relative overflow-hidden rounded-3xl border-2 border-border bg-surface p-5 shadow-card sm:p-6">
        {/* Subtle Cyber/Gaming Ambient Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -left-16 size-64 rounded-full bg-cyan-500/10 blur-3xl dark:bg-cyan-500/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-20 size-64 rounded-full bg-violet-500/10 blur-3xl dark:bg-violet-500/15"
        />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          {/* Left: Geometric Calendar HUD Graphic + Title & Tagline */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {/* Abstract Geometric Weekly Calendar Illustration */}
            <div
              aria-hidden="true"
              className="relative flex h-20 w-24 shrink-0 items-center justify-center rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-cyan-500/10 via-violet-500/10 to-pink-500/10 p-2.5 shadow-inner"
            >
              {/* HUD Corner Accents */}
              <span className="absolute top-1.5 left-1.5 size-2 border-t-2 border-l-2 border-cyan-400" />
              <span className="absolute top-1.5 right-1.5 size-2 border-t-2 border-r-2 border-violet-400" />
              <span className="absolute bottom-1.5 left-1.5 size-2 border-b-2 border-l-2 border-violet-400" />
              <span className="absolute right-1.5 bottom-1.5 size-2 border-r-2 border-b-2 border-pink-400" />

              {/* Layered Weekly Schedule Blocks */}
              <div className="flex w-full flex-col gap-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="h-2 w-5 rounded-sm bg-cyan-400/90 shadow-[0_0_8px_rgba(34,211,238,0.5)]" />
                  <span className="h-2 w-3 rounded-sm bg-violet-400/80" />
                  <span className="h-2 w-6 rounded-sm bg-pink-400/85" />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="h-2 w-7 rounded-sm bg-violet-500/90 shadow-[0_0_8px_rgba(139,92,246,0.45)]" />
                  <span className="h-2 w-4 rounded-sm bg-emerald-400/85" />
                  <span className="h-2 w-3 rounded-sm bg-cyan-400/75" />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="h-2 w-4 rounded-sm bg-amber-400/85" />
                  <span className="h-2 w-8 rounded-sm bg-cyan-400/90" />
                </div>
                {/* Glowing Progress Path */}
                <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-border/60">
                  <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-pink-500" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="primary"
                  data-testid="planner-heading-badge"
                  className="font-heading text-xs font-extrabold tracking-wide"
                >
                  <Sparkles aria-hidden="true" className="mr-1 size-3" />
                  {t('planner.page.heading')}
                </Badge>

                <span
                  data-testid="planner-period-badge"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-3 py-1 text-xs font-bold text-foreground numeric-tabular"
                >
                  <Calendar aria-hidden="true" className="size-3.5 text-primary" />
                  {dateRangeLabel}
                </span>
              </div>

              <h1 className="font-heading text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                {t('planner.page.subtitle')}
              </h1>
              <p className="text-xs font-medium text-foreground-soft sm:text-sm">
                {greetingText}
              </p>
            </div>
          </div>

          {/* Right: Primary Action & View Timetable */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              size="md"
              data-testid="planner-primary-generate-btn"
              leadingIcon={
                hasSavedSessions ? (
                  <RefreshCw className="size-4" />
                ) : (
                  <Sparkles className="size-4" />
                )
              }
              onClick={onGeneratePlanClick}
              className="shadow-card"
            >
              {hasSavedSessions
                ? t('planner.page.refreshCta')
                : t('planner.page.generateCta')}
            </Button>

            {hasActivePreview && onScrollToPreview ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                data-testid="planner-scroll-preview-btn"
                onClick={onScrollToPreview}
              >
                {t('planner.page.previewCta')}
              </Button>
            ) : null}

            <Link
              to={ROUTES.timetable}
              data-testid="planner-view-timetable-link"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-border bg-background px-3.5 text-xs font-bold text-foreground transition-colors hover:border-primary/45 hover:bg-surface-elevated"
            >
              <CalendarDays aria-hidden="true" className="size-3.5 text-primary" />
              <span>{t('planner.page.viewTimetable')}</span>
            </Link>
          </div>
        </div>

        {/* Navigation Strip */}
        <div
          role="tablist"
          aria-label={t('planner.page.heading')}
          className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'generate'}
              data-testid="planner-tab-generate"
              onClick={() => onSelectTab('generate')}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all',
                activeTab === 'generate'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-foreground-soft hover:bg-background/80 hover:text-foreground',
              )}
            >
              <Sparkles aria-hidden="true" className="size-3.5" />
              <span>{t('planner.tabs.generate')}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'optimize'}
              data-testid="planner-tab-optimize"
              onClick={() => onSelectTab('optimize')}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all',
                activeTab === 'optimize'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-foreground-soft hover:bg-background/80 hover:text-foreground',
              )}
            >
              <Wand2 aria-hidden="true" className="size-3.5" />
              <span>{t('planner.tabs.optimize')}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'recovery'}
              data-testid="planner-tab-recovery"
              onClick={() => onSelectTab('recovery')}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all',
                activeTab === 'recovery'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-foreground-soft hover:bg-background/80 hover:text-foreground',
              )}
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              <span>{t('planner.tabs.recovery')}</span>
              {overdueCount > 0 ? (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[10px] font-extrabold numeric-tabular',
                    activeTab === 'recovery'
                      ? 'bg-white/20 text-white'
                      : 'bg-warning/20 text-warning',
                  )}
                >
                  {overdueCount}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'settings'}
              data-testid="planner-tab-settings"
              onClick={() => onSelectTab('settings')}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all',
                activeTab === 'settings'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-foreground-soft hover:bg-background/80 hover:text-foreground',
              )}
            >
              <Settings2 aria-hidden="true" className="size-3.5" />
              <span>{t('planner.tabs.settings')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Conditional Missed-Session Banner (Only shown when missed sessions exist) */}
      {overdueCount > 0 && activeTab !== 'recovery' ? (
        <div
          data-testid="planner-missed-sessions-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-warning/40 bg-warning/10 px-4 py-3 shadow-xs"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-warning/20 text-warning">
              <AlertCircle className="size-4" />
            </span>
            <p className="text-xs font-bold text-foreground sm:text-sm">
              {t('planner.missedBanner.message').replace(
                '{count}',
                String(overdueCount),
              )}
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            data-testid="planner-primary-recover-btn"
            leadingIcon={<RotateCcw className="size-3.5" />}
            onClick={onRecoverClick}
            className="border-warning/50 bg-surface text-foreground hover:bg-warning/15"
          >
            {t('planner.missedBanner.action')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
