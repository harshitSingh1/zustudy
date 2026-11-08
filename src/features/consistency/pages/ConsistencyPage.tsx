import {
  Award,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Flame,
  Info,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { notify } from '@/components/ui/notify';
import { Progress } from '@/components/ui/progress';
import { RecoveryComebackBanner } from '@/features/consistency/components/RecoveryComebackBanner';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { formatStudyDuration } from '@/services/analytics/studyTimeAggregator';
import { shiftMonthKey } from '@/services/consistency/consistencyCalculator';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import type {
  ConsistencyDayStatus,
  ThresholdQualificationMode,
} from '@/types/domain';

const WEEKDAYS = [
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' },
  { day: 7, short: 'Sun' },
];

const LEGEND_STATUSES: ConsistencyDayStatus[] = [
  'qualifying',
  'partial_activity',
  'rest_day',
  'comeback_day',
  'today_pending',
  'missed_eligible',
  'future',
  'unavailable',
];

function getStatusClasses(status: ConsistencyDayStatus, isSelected: boolean): string {
  const baseRing = isSelected
    ? 'ring-2 ring-primary ring-offset-2 ring-offset-background'
    : '';

  switch (status) {
    case 'qualifying':
      return cn(
        'border-success/45 bg-success/15 text-foreground hover:bg-success/25',
        baseRing,
      );
    case 'comeback_day':
      return cn(
        'border-primary/45 bg-primary/15 text-foreground hover:bg-primary/25',
        baseRing,
      );
    case 'partial_activity':
      return cn(
        'border-warning/45 bg-warning/15 text-foreground hover:bg-warning/25',
        baseRing,
      );
    case 'rest_day':
      return cn(
        'border-info/35 bg-info/10 text-foreground-soft hover:bg-info/20',
        baseRing,
      );
    case 'today_pending':
      return cn(
        'border-primary border-dashed bg-surface-elevated text-foreground hover:bg-surface-hover',
        baseRing,
      );
    case 'missed_eligible':
      return cn(
        'border-danger/30 bg-danger/8 text-foreground-soft hover:bg-danger/15',
        baseRing,
      );
    case 'future':
      return cn(
        'border-border/50 bg-surface/30 text-foreground-subtle opacity-65',
        baseRing,
      );
    case 'unavailable':
    default:
      return cn(
        'border-border/40 bg-surface/20 text-foreground-subtle opacity-50',
        baseRing,
      );
  }
}

function getLegendSwatchClasses(status: ConsistencyDayStatus): string {
  switch (status) {
    case 'qualifying':
      return 'border-success/60 bg-success/30';
    case 'comeback_day':
      return 'border-primary/60 bg-primary/30';
    case 'partial_activity':
      return 'border-warning/60 bg-warning/30';
    case 'rest_day':
      return 'border-info/50 bg-info/25';
    case 'today_pending':
      return 'border-primary border-dashed bg-surface-elevated';
    case 'missed_eligible':
      return 'border-danger/50 bg-danger/20';
    case 'future':
      return 'border-border bg-surface/40';
    case 'unavailable':
    default:
      return 'border-border/40 bg-surface/20';
  }
}

function formatMonthTitle(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function ConsistencyPage() {
  const { t } = useTranslation();

  const selectedMonthKey = useConsistencyStore((s) => s.selectedMonthKey);
  const selectedDateKey = useConsistencyStore((s) => s.selectedDateKey);
  const streakSummary = useConsistencyStore((s) => s.streakSummary);
  const preferences = useConsistencyStore((s) => s.preferences);
  const calendarDays = useConsistencyStore((s) => s.calendarDays);
  const calendarMonthQualifyingDays = useConsistencyStore(
    (s) => s.calendarMonthQualifyingDays,
  );
  const calendarMonthEligibleDays = useConsistencyStore(
    (s) => s.calendarMonthEligibleDays,
  );
  const selectedDateSlices = useConsistencyStore((s) => s.selectedDateSlices);

  const loadConsistencyModule = useConsistencyStore(
    (s) => s.loadConsistencyModule,
  );
  const acceptSuggestedThreshold = useConsistencyStore(
    (s) => s.acceptSuggestedThreshold,
  );
  const updateThresholdPreferences = useConsistencyStore(
    (s) => s.updateThresholdPreferences,
  );
  const updateStudyAndRestDays = useConsistencyStore(
    (s) => s.updateStudyAndRestDays,
  );
  const setSelectedMonthKey = useConsistencyStore((s) => s.setSelectedMonthKey);
  const setSelectedDateKey = useConsistencyStore((s) => s.setSelectedDateKey);

  const [thresholdModeInput, setThresholdModeInput] =
    useState<ThresholdQualificationMode>('custom_minutes');
  const [customMinutesInput, setCustomMinutesInput] = useState<number>(25);

  useEffect(() => {
    void loadConsistencyModule();
  }, [loadConsistencyModule]);

  useEffect(() => {
    if (preferences) {
      setThresholdModeInput(preferences.thresholdMode);
      setCustomMinutesInput(preferences.customThresholdMinutes || 25);
    }
  }, [preferences]);

  const selectedDayRecord = useMemo(
    () => calendarDays.find((d) => d.date === selectedDateKey) ?? null,
    [calendarDays, selectedDateKey],
  );

  const leadingEmptyCount = useMemo(() => {
    if (calendarDays.length === 0) return 0;
    return Math.max(0, calendarDays[0].dayOfWeek - 1);
  }, [calendarDays]);

  const handleSaveRules = async () => {
    await updateThresholdPreferences({
      thresholdMode: thresholdModeInput,
      customThresholdMinutes: Math.max(1, Math.round(customMinutesInput || 25)),
    });
    notify.success(t('consistency.threshold.savedToast'));
  };

  const handleToggleStudyDay = async (dayOfWeek: number) => {
    if (!preferences) return;
    const currentStudyDays = preferences.preferredStudyDays;
    const isCurrentlyStudyDay = currentStudyDays.includes(dayOfWeek);

    let nextStudyDays: number[];
    if (isCurrentlyStudyDay) {
      if (currentStudyDays.length <= 1) {
        return; // Require at least 1 study day per week
      }
      nextStudyDays = currentStudyDays.filter((d) => d !== dayOfWeek);
    } else {
      nextStudyDays = [...currentStudyDays, dayOfWeek].sort((a, b) => a - b);
    }

    await updateStudyAndRestDays(nextStudyDays);
    notify.success(t('consistency.threshold.savedToast'));
  };

  return (
    <PageContainer>
      <div className="space-y-8 pb-12" data-testid="consistency-page">
        <PageHeader
          title={t('consistency.calendar.pageTitle')}
          description={t('consistency.calendar.pageSubtitle')}
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={ROUTES.goals}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                <Target className="size-4" aria-hidden="true" />
                {t('consistency.dashboard.openGoalsCentre')}
              </Link>
              <Link
                to={ROUTES.missions}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                <Sparkles className="size-4" aria-hidden="true" />
                {t('consistency.goals.openMissionsCta')}
              </Link>
            </div>
          }
        />

        <RecoveryComebackBanner />

        {/* Unconfigured Threshold Callout Banner */}
        {streakSummary && !streakSummary.isThresholdConfigured && (
          <Card
            data-testid="unconfigured-threshold-banner"
            className="border-info/35 bg-info/10 p-5"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-info/20 text-info">
                  <Info className="size-5" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <h2 className="font-display text-base font-bold text-foreground">
                    {t('consistency.threshold.unconfiguredTitle')}
                  </h2>
                  <p className="text-sm text-foreground-soft">
                    {t(
                      'consistency.threshold.unconfiguredDescription',
                    ).replace(
                      '{suggested}',
                      String(streakSummary.suggestedThresholdMinutes),
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => void acceptSuggestedThreshold()}
                >
                  {t('consistency.threshold.acceptSuggestedCta').replace(
                    '{suggested}',
                    String(streakSummary.suggestedThresholdMinutes),
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void updateThresholdPreferences({
                      thresholdMode: 'daily_goal',
                    })
                  }
                >
                  {t('consistency.threshold.useDailyGoalCta')}
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* 4 Authoritative Streak & Consistency KPI Cards */}
        <section
          aria-label="Streak and consistency metrics"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <Card className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                {t('consistency.streak.currentLabel')}
              </p>
              <p
                data-testid="consistency-current-streak"
                className="mt-1 font-display text-2xl font-bold text-foreground"
              >
                {streakSummary?.currentStreakDays === 1
                  ? t('consistency.streak.singleDay')
                  : t('consistency.streak.daysCount').replace(
                      '{count}',
                      String(streakSummary?.currentStreakDays ?? 0),
                    )}
              </p>
            </div>
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-warning/15 text-warning">
              <Flame className="size-5" aria-hidden="true" />
            </span>
          </Card>

          <Card className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                {t('consistency.streak.longestLabel')}
              </p>
              <p
                data-testid="consistency-longest-streak"
                className="mt-1 font-display text-2xl font-bold text-foreground"
              >
                {streakSummary?.longestStreakDays === 1
                  ? t('consistency.streak.singleDay')
                  : t('consistency.streak.daysCount').replace(
                      '{count}',
                      String(streakSummary?.longestStreakDays ?? 0),
                    )}
              </p>
            </div>
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Award className="size-5" aria-hidden="true" />
            </span>
          </Card>

          <Card className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                {t('consistency.streak.qualifyingMonthLabel')}
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-foreground">
                {calendarMonthQualifyingDays} / {calendarMonthEligibleDays}
              </p>
            </div>
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-success/15 text-success">
              <CalendarIcon className="size-5" aria-hidden="true" />
            </span>
          </Card>

          <Card className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                {t('consistency.streak.consistencyPctLabel')}
              </p>
              <p
                data-testid="consistency-rate-value"
                className="mt-1 font-display text-2xl font-bold text-foreground"
              >
                {streakSummary?.consistencyPercentage !== null &&
                streakSummary?.consistencyPercentage !== undefined
                  ? `${streakSummary.consistencyPercentage}%`
                  : '—'}
              </p>
            </div>
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-secondary/15 text-secondary">
              <TrendingUp className="size-5" aria-hidden="true" />
            </span>
          </Card>
        </section>

        {/* Calendar + Selected Day Detail Grid */}
        <section className="grid gap-6 lg:grid-cols-3">
          {/* Monthly Consistency Calendar (2 cols) */}
          <Card className="space-y-5 p-6 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">
                  {formatMonthTitle(selectedMonthKey)}
                </h2>
                {streakSummary && (
                  <p className="text-xs text-foreground-soft">
                    {t('consistency.threshold.configuredLabel').replace(
                      '{minutes}',
                      String(streakSummary.effectiveThresholdMinutes),
                    )}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Previous month"
                  onClick={() =>
                    setSelectedMonthKey(shiftMonthKey(selectedMonthKey, -1))
                  }
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Next month"
                  onClick={() =>
                    setSelectedMonthKey(shiftMonthKey(selectedMonthKey, 1))
                  }
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-2 text-center">
              {WEEKDAYS.map((w) => (
                <div
                  key={w.day}
                  className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle"
                >
                  {w.short}
                </div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div
              data-testid="consistency-calendar-grid"
              className="grid grid-cols-7 gap-2"
            >
              {Array.from({ length: leadingEmptyCount }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-16" aria-hidden="true" />
              ))}

              {calendarDays.map((day) => {
                const dayNum = Number(day.date.slice(-2));
                const isSelected = day.date === selectedDateKey;
                const statusLabel = t(
                  `consistency.calendar.legend.${day.status}` as const,
                );

                return (
                  <button
                    key={day.date}
                    type="button"
                    data-testid={`calendar-day-${day.date}`}
                    data-status={day.status}
                    aria-label={`${day.date}: ${statusLabel}, ${day.actualMinutes}m`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDateKey(day.date)}
                    className={cn(
                      'flex h-16 flex-col items-start justify-between rounded-xl border p-2 text-left transition-all',
                      getStatusClasses(day.status, isSelected),
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-xs font-bold">{dayNum}</span>
                      {day.isQualifyingDay && (
                        <CheckCircle2
                          className="size-3.5 text-success"
                          aria-hidden="true"
                        />
                      )}
                      {!day.isQualifyingDay && day.isRestDay && (
                        <Coffee
                          className="size-3.5 text-info"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="w-full truncate text-[11px] font-medium">
                      {day.actualMinutes > 0
                        ? `${day.actualMinutes}m`
                        : day.isRestDay
                          ? 'Rest'
                          : ''}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Calendar Legend */}
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              {LEGEND_STATUSES.map((status) => (
                <div
                  key={status}
                  className="flex items-center gap-1.5 text-xs text-foreground-soft"
                >
                  <span
                    className={cn(
                      'inline-block size-3 rounded-xs border',
                      getLegendSwatchClasses(status),
                    )}
                    aria-hidden="true"
                  />
                  <span>
                    {t(`consistency.calendar.legend.${status}` as const)}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Selected Date Detail Panel (1 col) */}
          <Card
            data-testid="consistency-day-detail-panel"
            className="flex flex-col justify-between gap-5 p-6"
          >
            {selectedDayRecord ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <Badge variant="default">
                    {t(
                      `consistency.calendar.legend.${selectedDayRecord.status}` as const,
                    )}
                  </Badge>
                  <h3 className="font-display text-lg font-bold text-foreground">
                    {t('consistency.calendar.dayDetail.title').replace(
                      '{date}',
                      selectedDayRecord.date,
                    )}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface/60 p-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
                      {t('consistency.calendar.dayDetail.actualStudy')}
                    </p>
                    <p className="mt-0.5 font-display text-base font-bold text-foreground">
                      {formatStudyDuration(
                        selectedDayRecord.actualMinutes * 60_000,
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
                      {t('consistency.calendar.dayDetail.thresholdRequired')}
                    </p>
                    <p className="mt-0.5 font-display text-base font-bold text-foreground">
                      {selectedDayRecord.isRestDay
                        ? t('consistency.schedule.restDayBadge')
                        : `${selectedDayRecord.requiredThresholdMinutes}m`}
                    </p>
                  </div>
                </div>

                {selectedDayRecord.totalMissionsCount > 0 && (
                  <p className="text-xs font-medium text-foreground-soft">
                    {t('consistency.calendar.dayDetail.missionsCompleted')
                      .replace(
                        '{completed}',
                        String(selectedDayRecord.completedMissionsCount),
                      )
                      .replace(
                        '{total}',
                        String(selectedDayRecord.totalMissionsCount),
                      )}
                  </p>
                )}

                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                    {t('consistency.calendar.dayDetail.sessionsTitle')}
                  </h4>

                  {selectedDayRecord.status === 'unavailable' ? (
                    <p className="text-xs text-foreground-soft">
                      {t('consistency.calendar.dayDetail.unavailableNotice')}
                    </p>
                  ) : selectedDayRecord.status === 'future' ? (
                    <p className="text-xs text-foreground-soft">
                      {t('consistency.calendar.dayDetail.futureNotice')}
                    </p>
                  ) : selectedDateSlices.length === 0 ? (
                    <p className="text-xs text-foreground-soft">
                      {t('consistency.calendar.dayDetail.noSessions')}
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {selectedDateSlices.map((slice) => (
                        <li
                          key={slice.sliceId}
                          className="flex items-center justify-between rounded-lg border border-border bg-surface/50 px-3 py-2 text-xs"
                        >
                          <div className="truncate pr-2">
                            <p className="truncate font-semibold text-foreground">
                              {slice.sessionTitle ||
                                slice.subjectName ||
                                'Study Session'}
                            </p>
                            {slice.topicTitle && (
                              <p className="truncate text-foreground-soft">
                                {slice.topicTitle}
                              </p>
                            )}
                          </div>
                          <Badge variant="default">
                            <Clock className="mr-1 size-3" aria-hidden="true" />
                            {formatStudyDuration(slice.activeMs)}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : null}
          </Card>
        </section>

        {/* Streak Milestones Section */}
        {streakSummary && (
          <section
            aria-label={t('consistency.milestones.title')}
            className="space-y-4"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                {t('consistency.milestones.title')}
              </h2>
              <p className="text-sm text-foreground-soft">
                {t('consistency.milestones.subtitle')}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {streakSummary.milestones.map((ms) => (
                <Card
                  key={ms.days}
                  data-testid={`streak-milestone-${ms.days}`}
                  className={cn(
                    'space-y-3 p-5',
                    ms.reached && 'border-success/40 bg-success/5',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-foreground">
                      {t('consistency.milestones.daysLabel').replace(
                        '{days}',
                        String(ms.days),
                      )}
                    </span>

                    {ms.reached ? (
                      <Badge variant="success">
                        {t('consistency.milestones.reachedBadge')}
                      </Badge>
                    ) : ms.achievedEver ? (
                      <Badge variant="primary">
                        {t('consistency.milestones.achievedEverBadge')}
                      </Badge>
                    ) : (
                      <Badge variant="default">
                        {t('consistency.milestones.remainingDays').replace(
                          '{remaining}',
                          String(ms.remainingDays),
                        )}
                      </Badge>
                    )}
                  </div>

                  <Progress
                    value={ms.progressPercentage}
                    tone={ms.reached ? 'success' : 'primary'}
                    label={t('consistency.milestones.daysLabel').replace(
                      '{days}',
                      String(ms.days),
                    )}
                  />
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Threshold Rule & Preferred Study / Rest Days Configuration */}
        <section className="grid gap-6 lg:grid-cols-2">
          {/* Qualification Rule Card */}
          <Card className="space-y-4 p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-foreground">
                {t('consistency.threshold.modeLabel')}
              </h2>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="threshold-mode-select">
                  {t('consistency.threshold.modeLabel')}
                </Label>
                <select
                  id="threshold-mode-select"
                  value={thresholdModeInput}
                  onChange={(e) =>
                    setThresholdModeInput(
                      e.target.value as ThresholdQualificationMode,
                    )
                  }
                  className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="custom_minutes">
                    {t('consistency.threshold.mode.custom_minutes')}
                  </option>
                  <option value="daily_goal">
                    {t('consistency.threshold.mode.daily_goal')}
                  </option>
                  <option value="unconfigured">
                    {t('consistency.threshold.mode.unconfigured')}
                  </option>
                </select>
              </div>

              {thresholdModeInput === 'custom_minutes' && (
                <div className="space-y-1.5">
                  <Label htmlFor="custom-threshold-minutes">
                    {t('consistency.threshold.customMinutesLabel')}
                  </Label>
                  <Input
                    id="custom-threshold-minutes"
                    type="number"
                    min={1}
                    max={720}
                    value={customMinutesInput}
                    onChange={(e) =>
                      setCustomMinutesInput(Number(e.target.value))
                    }
                  />
                </div>
              )}

              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => void handleSaveRules()}
              >
                {t('consistency.threshold.saveButton')}
              </Button>
            </div>
          </Card>

          {/* Preferred Study Days & Rest Days Card */}
          <Card className="space-y-4 p-6">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                {t('consistency.schedule.title')}
              </h2>
              <p className="text-sm text-foreground-soft">
                {t('consistency.schedule.subtitle')}
              </p>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {WEEKDAYS.map((w) => {
                const isStudyDay =
                  preferences?.preferredStudyDays.includes(w.day) ?? true;
                return (
                  <button
                    key={w.day}
                    type="button"
                    data-testid={`schedule-day-toggle-${w.day}`}
                    aria-pressed={isStudyDay}
                    onClick={() => void handleToggleStudyDay(w.day)}
                    className={cn(
                      'flex flex-col items-center justify-center gap-1 rounded-xl border p-2.5 text-center transition-colors',
                      isStudyDay
                        ? 'border-primary/45 bg-primary/15 text-foreground'
                        : 'border-info/40 bg-info/10 text-foreground-soft',
                    )}
                  >
                    <span className="text-xs font-bold">{w.short}</span>
                    <span className="text-[10px] font-medium">
                      {isStudyDay
                        ? t('consistency.schedule.studyDayBadge')
                        : t('consistency.schedule.restDayBadge')}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-xs leading-relaxed text-foreground-soft">
              {t('consistency.schedule.restDayExplanation')}
            </p>
          </Card>
        </section>
      </div>
    </PageContainer>
  );
}
