import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  TrendingUp,
} from 'lucide-react';
import { ProBadge } from '@/components/membership/ProBadge';
import { ProFeatureCard } from '@/components/membership/ProFeatureCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';
import { canAccessAdvancedProgressAnalytics } from '@/services/membership/membershipGates';
import { useMembershipStore } from '@/store/useMembershipStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import type { TwelveMonthActivitySummary } from '@/services/analytics/studyTimeAggregator';
import type { ExpandedTimetableOccurrence } from '@/types/domain';

export interface AdvancedProgressAnalyticsSectionProps {
  occurrences: ExpandedTimetableOccurrence[];
  subjects: ReadonlyArray<{
    id: string;
    name: string;
    color?: string;
    isActive?: boolean;
    dailyTargetMinutes?: number;
  }>;
  twelveMonthSummary: TwelveMonthActivitySummary | null;
}

function formatDurationHours(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export const AdvancedProgressAnalyticsSection: React.FC<
  AdvancedProgressAnalyticsSectionProps
> = ({ occurrences, subjects, twelveMonthSummary }) => {
  const { t } = useTranslation();
  const effectiveTier = useMembershipStore((s) => s.entitlements.effectiveTier);
  const isProAllowed = canAccessAdvancedProgressAnalytics(effectiveTier);
  const attempts = usePracticeStore((s) => s.attempts);
  const [reportDownloaded, setReportDownloaded] = useState(false);

  const analytics = useMemo(() => {
    const now = new Date();
    const todayMs = now.getTime();
    const dayMs = 24 * 60 * 60 * 1000;

    let currentWeekMinutes = 0;
    let previousWeekMinutes = 0;
    let currentMonthMinutes = 0;
    let previousMonthMinutes = 0;

    const subjectMinutesMap = new Map<string, number>();

    for (const occ of occurrences) {
      if (occ.status === 'skipped') continue;
      const dateMs = Date.parse(`${occ.date}T00:00:00Z`);
      if (Number.isNaN(dateMs)) continue;
      const diffDays = Math.floor((todayMs - dateMs) / dayMs);
      const mins =
        occ.status === 'completed'
          ? occ.manualCompletionCreditMinutes || occ.plannedMinutes
          : occ.plannedMinutes;

      if (diffDays >= 0 && diffDays < 7) {
        currentWeekMinutes += mins;
      } else if (diffDays >= 7 && diffDays < 14) {
        previousWeekMinutes += mins;
      }

      if (diffDays >= 0 && diffDays < 30) {
        currentMonthMinutes += mins;
        subjectMinutesMap.set(
          occ.subjectId,
          (subjectMinutesMap.get(occ.subjectId) ?? 0) + mins,
        );
      } else if (diffDays >= 30 && diffDays < 60) {
        previousMonthMinutes += mins;
      }
    }

    const weekDeltaPct =
      previousWeekMinutes > 0
        ? Math.round(
            ((currentWeekMinutes - previousWeekMinutes) / previousWeekMinutes) *
              100,
          )
        : currentWeekMinutes > 0
          ? 100
          : 0;

    const monthDeltaPct =
      previousMonthMinutes > 0
        ? Math.round(
            ((currentMonthMinutes - previousMonthMinutes) /
              previousMonthMinutes) *
              100,
          )
        : currentMonthMinutes > 0
          ? 100
          : 0;

    // Accuracy progression from submitted quiz attempts
    const submittedAttempts = attempts.filter(
      (a) => a.status === 'completed' || a.status === 'expired',
    );
    const recentAttempts = submittedAttempts.slice(0, 5);
    const olderAttempts = submittedAttempts.slice(5, 10);

    const calcAvgAcc = (list: typeof submittedAttempts) => {
      if (list.length === 0) return 0;
      let correct = 0;
      let total = 0;
      for (const att of list) {
        for (const item of Object.values(att.itemStates)) {
          if (item.evaluation?.status === 'correct') {
            correct += 1;
            total += 1;
          } else if (item.evaluation?.status === 'incorrect') {
            total += 1;
          }
        }
      }
      return total > 0 ? Math.round((correct / total) * 100) : 0;
    };

    const recentAccuracy = calcAvgAcc(recentAttempts);
    const previousAccuracy = calcAvgAcc(olderAttempts);
    const accuracyDelta = recentAccuracy - previousAccuracy;

    const totalSubjectMinutes =
      Array.from(subjectMinutesMap.values()).reduce((a, b) => a + b, 0) || 1;

    const subjectDistribution = subjects
      .filter((s) => s.isActive !== false)
      .map((s) => {
        const mins = subjectMinutesMap.get(s.id) ?? 0;
        const sharePct = Math.round((mins / totalSubjectMinutes) * 100);
        return {
          id: s.id,
          name: s.name,
          minutes: mins,
          sharePct,
          dailyTargetMinutes: s.dailyTargetMinutes ?? 0,
        };
      })
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 6);

    const activeDaysCount = twelveMonthSummary?.qualifyingStudyDaysCount ?? 0;
    const consistencyScore = Math.min(
      100,
      Math.round((activeDaysCount / Math.max(1, 30)) * 100),
    );

    return {
      currentWeekMinutes,
      previousWeekMinutes,
      weekDeltaPct,
      currentMonthMinutes,
      previousMonthMinutes,
      monthDeltaPct,
      recentAccuracy,
      accuracyDelta,
      subjectDistribution,
      consistencyScore,
      activeDaysCount,
    };
  }, [occurrences, subjects, attempts, twelveMonthSummary]);

  const handleDownloadReport = () => {
    const reportPayload = {
      generatedAt: new Date().toISOString(),
      platform: 'ZUSTUDY Pro Performance Analytics',
      weeklyComparison: {
        currentWeekMinutes: analytics.currentWeekMinutes,
        previousWeekMinutes: analytics.previousWeekMinutes,
        growthPercentage: analytics.weekDeltaPct,
      },
      monthlyComparison: {
        currentMonthMinutes: analytics.currentMonthMinutes,
        previousMonthMinutes: analytics.previousMonthMinutes,
        growthPercentage: analytics.monthDeltaPct,
      },
      accuracyProgression: {
        recentAccuracyPercentage: analytics.recentAccuracy,
        deltaPercentagePoints: analytics.accuracyDelta,
      },
      subjectDistribution: analytics.subjectDistribution,
    };

    if (typeof window !== 'undefined' && typeof Blob !== 'undefined') {
      try {
        const blob = new Blob([JSON.stringify(reportPayload, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `zustudy-pro-analytics-${new Date().toISOString().slice(0, 10)}.json`;
        anchor.click();
        URL.revokeObjectURL(url);
      } catch {
        // Ignore download error in headless test environments
      }
    }
    setReportDownloaded(true);
  };

  if (!isProAllowed) {
    return (
      <section data-testid="advanced-analytics-locked-section">
        <ProFeatureCard
          featureKey="advanced_analytics"
          title={t('membership.prompt.analytics.title')}
          description={t('membership.prompt.analytics.description')}
          highlights={[
            t('membership.feature.advanced_analytics.point1'),
            t('membership.feature.advanced_analytics.point2'),
            t('membership.feature.advanced_analytics.point3'),
          ]}
        />
      </section>
    );
  }

  return (
    <Card
      data-testid="advanced-analytics-pro-section"
      className="border-2 border-amber-500/35 bg-gradient-to-br from-surface via-surface to-amber-500/[0.04]"
    >
      <CardContent className="flex flex-col gap-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <BarChart3 className="size-5 text-amber-500" />
              <h2 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
                {t('membership.prompt.analytics.title')}
              </h2>
              <ProBadge variant="active" size="xs" />
            </div>
            <p className="text-xs text-foreground-soft">
              {t('membership.prompt.analytics.description')}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="download-pro-analytics-report-btn"
            leadingIcon={
              reportDownloaded ? (
                <CheckCircle2 className="size-4 text-emerald-500" />
              ) : (
                <Download className="size-4" />
              )
            }
            onClick={handleDownloadReport}
          >
            {reportDownloaded ? 'Report Exported' : 'Download Progress Report'}
          </Button>
        </div>

        {/* 1. Longitudinal Comparison Cards (WoW, MoM, Accuracy Progression, Consistency Rhythm) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div
            data-testid="pro-analytics-wow-card"
            className="rounded-2xl border border-border bg-background/70 p-4"
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-foreground-subtle">
              <span>Week-over-Week Study</span>
              <TrendingUp className="size-4 text-sky-500" />
            </div>
            <div className="mt-2 font-heading text-2xl font-extrabold text-foreground numeric-tabular">
              {formatDurationHours(analytics.currentWeekMinutes)}
            </div>
            <p className="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 numeric-tabular">
              {analytics.weekDeltaPct >= 0 ? '+' : ''}
              {analytics.weekDeltaPct}% vs previous 7 days (
              {formatDurationHours(analytics.previousWeekMinutes)})
            </p>
          </div>

          <div
            data-testid="pro-analytics-mom-card"
            className="rounded-2xl border border-border bg-background/70 p-4"
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-foreground-subtle">
              <span>Month-over-Month Trend</span>
              <Calendar className="size-4 text-violet-500" />
            </div>
            <div className="mt-2 font-heading text-2xl font-extrabold text-foreground numeric-tabular">
              {formatDurationHours(analytics.currentMonthMinutes)}
            </div>
            <p className="mt-1 text-xs font-semibold text-violet-600 dark:text-violet-400 numeric-tabular">
              {analytics.monthDeltaPct >= 0 ? '+' : ''}
              {analytics.monthDeltaPct}% vs previous 30 days (
              {formatDurationHours(analytics.previousMonthMinutes)})
            </p>
          </div>

          <div
            data-testid="pro-analytics-accuracy-card"
            className="rounded-2xl border border-border bg-background/70 p-4"
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-foreground-subtle">
              <span>Accuracy Progression</span>
              <Activity className="size-4 text-emerald-500" />
            </div>
            <div className="mt-2 font-heading text-2xl font-extrabold text-foreground numeric-tabular">
              {analytics.recentAccuracy}%
            </div>
            <p className="mt-1 text-xs font-semibold text-foreground-soft numeric-tabular">
              {analytics.accuracyDelta >= 0 ? '+' : ''}
              {analytics.accuracyDelta} pts across recent practice sets
            </p>
          </div>

          <div
            data-testid="pro-analytics-consistency-card"
            className="rounded-2xl border border-border bg-background/70 p-4"
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-foreground-subtle">
              <span>30-Day Consistency Index</span>
              <CheckCircle2 className="size-4 text-amber-500" />
            </div>
            <div className="mt-2 font-heading text-2xl font-extrabold text-foreground numeric-tabular">
              {analytics.consistencyScore}%
            </div>
            <p className="mt-1 text-xs font-semibold text-foreground-soft numeric-tabular">
              {analytics.activeDaysCount} active study days recorded
            </p>
          </div>
        </div>

        {/* 2. Subject-Wise Time Distribution Trends */}
        <div className="space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground-subtle">
            Subject-Wise 30-Day Time Distribution & Target Balance
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {analytics.subjectDistribution.map((subj) => (
              <div
                key={subj.id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-background/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-foreground">
                  <span className="truncate">{subj.name}</span>
                  <span className="font-mono text-primary numeric-tabular">
                    {formatDurationHours(subj.minutes)} ({subj.sharePct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500"
                    style={{ width: `${Math.max(6, subj.sharePct)}%` }}
                  />
                </div>
                <span className="text-[11px] text-foreground-soft">
                  Daily goal: {subj.dailyTargetMinutes} mins/day
                </span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
