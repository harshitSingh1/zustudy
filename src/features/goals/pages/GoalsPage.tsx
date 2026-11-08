import {
  Archive,
  Calendar,
  CheckCircle2,
  Edit3,
  Flame,
  History,
  Pause,
  Play,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CircularProgress } from '@/components/ui/circular-progress';
import { EmptyState } from '@/components/ui/empty-state';
import { notify } from '@/components/ui/notify';
import { Progress } from '@/components/ui/progress';
import { RecoveryComebackBanner } from '@/features/consistency/components/RecoveryComebackBanner';
import { GoalFormDialog } from '@/features/goals/components/GoalFormDialog';
import { GoalHistoryDialog } from '@/features/goals/components/GoalHistoryDialog';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { formatStudyDuration } from '@/services/analytics/studyTimeAggregator';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import type {
  GoalEvaluatedItem,
  GoalRecommendation,
  GoalRecord,
  GoalStatus,
} from '@/types/domain';

type GoalFilterTab = 'all' | 'active' | 'paused' | 'archived';

function interpolate(
  template: string,
  params: Record<string, string | number>,
): string {
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function formatGoalMetric(
  value: number,
  unit: 'minutes' | 'sessions' | 'topics',
): string {
  if (unit === 'minutes') return formatStudyDuration(value * 60_000);
  return String(value);
}

export function GoalsPage() {
  const { t } = useTranslation();

  const status = useConsistencyStore((s) => s.status);
  const referenceDateKey = useConsistencyStore((s) => s.referenceDateKey);
  const evaluatedGoals = useConsistencyStore((s) => s.evaluatedGoals);
  const recommendations = useConsistencyStore((s) => s.recommendations);
  const streakSummary = useConsistencyStore((s) => s.streakSummary);
  const subjects = useConsistencyStore((s) => s.subjects);

  const loadConsistencyModule = useConsistencyStore(
    (s) => s.loadConsistencyModule,
  );
  const saveGoal = useConsistencyStore((s) => s.saveGoal);
  const updateGoalStatus = useConsistencyStore((s) => s.updateGoalStatus);
  const deleteGoal = useConsistencyStore((s) => s.deleteGoal);
  const acceptGoalRecommendation = useConsistencyStore(
    (s) => s.acceptGoalRecommendation,
  );
  const dismissGoalRecommendation = useConsistencyStore(
    (s) => s.dismissGoalRecommendation,
  );

  const [filterTab, setFilterTab] = useState<GoalFilterTab>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalRecord | null>(null);
  const [prefillRec, setPrefillRec] = useState<GoalRecommendation | null>(null);
  const [historyGoalItem, setHistoryGoalItem] =
    useState<GoalEvaluatedItem | null>(null);

  useEffect(() => {
    void loadConsistencyModule();
  }, [loadConsistencyModule]);

  const dailyPrimaryGoal = useMemo(
    () =>
      evaluatedGoals.find(
        (eg) =>
          eg.goal.type === 'daily_study_time' && eg.goal.status === 'active',
      ) ?? null,
    [evaluatedGoals],
  );

  const weeklyPrimaryGoal = useMemo(
    () =>
      evaluatedGoals.find(
        (eg) =>
          eg.goal.type === 'weekly_study_time' && eg.goal.status === 'active',
      ) ?? null,
    [evaluatedGoals],
  );

  const filteredEvaluatedGoals = useMemo(() => {
    if (filterTab === 'all') return evaluatedGoals;
    return evaluatedGoals.filter((eg) => eg.goal.status === filterTab);
  }, [evaluatedGoals, filterTab]);

  const handleOpenCreate = () => {
    setEditingGoal(null);
    setPrefillRec(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (goal: GoalRecord) => {
    setEditingGoal(goal);
    setPrefillRec(null);
    setFormOpen(true);
  };

  const handleCustomizeRec = (rec: GoalRecommendation) => {
    const existing = evaluatedGoals.find(
      (eg) =>
        eg.goal.type === rec.type &&
        eg.goal.frequency === rec.frequency &&
        eg.goal.subjectId === rec.subjectId &&
        eg.goal.status !== 'archived',
    );
    setEditingGoal(existing ? existing.goal : null);
    setPrefillRec(rec);
    setFormOpen(true);
  };

  const handleAcceptRec = async (rec: GoalRecommendation) => {
    await acceptGoalRecommendation(rec);
    notify.success(t('consistency.goals.recommendations.acceptedToast'));
  };

  const handleStatusChange = async (goalId: string, nextStatus: GoalStatus) => {
    await updateGoalStatus(goalId, nextStatus);
    notify.info(t('consistency.goals.form.statusUpdatedToast'));
  };

  const todayTargetMin =
    streakSummary?.effectiveTodayTargetMinutes ??
    dailyPrimaryGoal?.targetValue ??
    0;
  const todayActualMin =
    streakSummary?.todayActualMinutes ?? dailyPrimaryGoal?.currentValue ?? 0;
  const todayRemainingMin = Math.max(0, todayTargetMin - todayActualMin);
  const todayCompletionPct =
    todayTargetMin > 0
      ? Math.min(100, Math.round((todayActualMin / todayTargetMin) * 100))
      : 0;

  const weeklyTargetMin = weeklyPrimaryGoal?.targetValue ?? 0;
  const weeklyActualMin = weeklyPrimaryGoal?.currentValue ?? 0;
  const weeklyRemainingMin = Math.max(0, weeklyTargetMin - weeklyActualMin);
  const weeklyCompletionPct = weeklyPrimaryGoal?.completionPercentage ?? 0;

  return (
    <PageContainer>
      <div className="space-y-8 pb-12" data-testid="goals-page">
        <PageHeader
          title={t('consistency.goals.pageTitle')}
          description={t('consistency.goals.pageSubtitle')}
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={ROUTES.missions}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                <Sparkles className="size-4" aria-hidden="true" />
                {t('consistency.goals.openMissionsCta')}
              </Link>
              <Link
                to={ROUTES.consistency}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                <Calendar className="size-4" aria-hidden="true" />
                {t('consistency.goals.openConsistencyCta')}
              </Link>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleOpenCreate}
              >
                <Plus className="size-4" aria-hidden="true" />
                {t('consistency.goals.createGoalCta')}
              </Button>
            </div>
          }
        />

        <RecoveryComebackBanner
          onAdjustGoal={() => {
            if (dailyPrimaryGoal) {
              handleOpenEdit(dailyPrimaryGoal.goal);
            } else {
              handleOpenCreate();
            }
          }}
        />

        {/* Goals Overview Section */}
        <section
          aria-label={t('consistency.goals.overview.title')}
          className="grid gap-4 md:grid-cols-3"
        >
          {/* Today's Goal Card */}
          <Card className="flex items-center justify-between gap-4 p-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  {t('consistency.goals.overview.todayGoal')}
                </p>
                {todayTargetMin > 0 && todayActualMin >= todayTargetMin && (
                  <Badge variant="success">
                    {t('consistency.goals.overview.completedBadge')}
                  </Badge>
                )}
              </div>
              <p className="font-display text-2xl font-bold text-foreground">
                {todayTargetMin > 0
                  ? `${formatStudyDuration(todayActualMin * 60_000)} / ${formatStudyDuration(todayTargetMin * 60_000)}`
                  : t('consistency.goals.overview.unconfigured')}
              </p>
              <p className="text-xs text-foreground-soft">
                {todayTargetMin > 0
                  ? `${t('consistency.goals.overview.todayRemaining')}: ${formatStudyDuration(todayRemainingMin * 60_000)}`
                  : t('consistency.goals.empty.description')}
              </p>
            </div>
            <CircularProgress
              value={todayCompletionPct}
              size={76}
              strokeWidth={7}
              tone={todayCompletionPct >= 100 ? 'success' : 'primary'}
              label={t('consistency.goals.overview.todayGoal')}
            />
          </Card>

          {/* Weekly Goal Card */}
          <Card className="flex items-center justify-between gap-4 p-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  {t('consistency.goals.overview.weeklyGoal')}
                </p>
                {weeklyTargetMin > 0 && weeklyActualMin >= weeklyTargetMin && (
                  <Badge variant="success">
                    {t('consistency.goals.overview.completedBadge')}
                  </Badge>
                )}
              </div>
              <p className="font-display text-2xl font-bold text-foreground">
                {weeklyTargetMin > 0
                  ? `${formatStudyDuration(weeklyActualMin * 60_000)} / ${formatStudyDuration(weeklyTargetMin * 60_000)}`
                  : t('consistency.goals.overview.unconfigured')}
              </p>
              <p className="text-xs text-foreground-soft">
                {weeklyTargetMin > 0
                  ? `${t('consistency.goals.overview.weeklyRemaining')}: ${formatStudyDuration(weeklyRemainingMin * 60_000)}`
                  : t('consistency.goals.empty.description')}
              </p>
            </div>
            <CircularProgress
              value={weeklyCompletionPct}
              size={76}
              strokeWidth={7}
              tone={weeklyCompletionPct >= 100 ? 'success' : 'secondary'}
              label={t('consistency.goals.overview.weeklyGoal')}
            />
          </Card>

          {/* Consistency & Streak Status Card */}
          <Card className="flex flex-col justify-between gap-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  {t('consistency.goals.overview.consistencyStatus')}
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-foreground">
                  {streakSummary?.currentStreakDays === 1
                    ? t('consistency.streak.singleDay')
                    : t('consistency.streak.daysCount').replace(
                        '{count}',
                        String(streakSummary?.currentStreakDays ?? 0),
                      )}
                </p>
              </div>
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-warning/15 text-warning">
                <Flame className="size-5" aria-hidden="true" />
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-soft">
              <span>
                {t('consistency.streak.longestLabel')}:{' '}
                <strong className="text-foreground">
                  {streakSummary?.longestStreakDays ?? 0}d
                </strong>
              </span>
              {streakSummary?.consistencyPercentage !== null &&
                streakSummary?.consistencyPercentage !== undefined && (
                  <span>
                    {t('consistency.streak.consistencyPctLabel')}:{' '}
                    <strong className="text-foreground">
                      {streakSummary.consistencyPercentage}%
                    </strong>
                  </span>
                )}
            </div>

            <Link
              to={ROUTES.consistency}
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'xs' }),
                'self-start px-0 text-primary',
              )}
            >
              {t('consistency.goals.openConsistencyCta')}
            </Link>
          </Card>
        </section>

        {/* Data-Driven Goal Recommendations */}
        {recommendations.length > 0 && (
          <section
            aria-label={t('consistency.goals.recommendations.sectionTitle')}
            data-testid="goal-recommendations-section"
            className="space-y-4"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                {t('consistency.goals.recommendations.sectionTitle')}
              </h2>
              <p className="text-sm text-foreground-soft">
                {t('consistency.goals.recommendations.sectionSubtitle')}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {recommendations.map((rec) => (
                <Card
                  key={rec.id}
                  data-testid={`goal-recommendation-${rec.id}`}
                  className="flex flex-col justify-between gap-4 border-primary/25 bg-primary/5 p-5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="primary">
                        <Sparkles className="mr-1 size-3" aria-hidden="true" />
                        {t(`consistency.goals.type.${rec.type}` as const)}
                      </Badge>
                      {rec.subjectName && (
                        <Badge variant="default">{rec.subjectName}</Badge>
                      )}
                    </div>

                    <h3 className="font-display text-base font-bold text-foreground">
                      {interpolate(
                        t(rec.titleKey as TranslationKey),
                        rec.params,
                      )}
                    </h3>

                    <p className="text-sm text-foreground-soft">
                      {interpolate(
                        t(rec.reasonKey as TranslationKey),
                        rec.params,
                      )}
                    </p>

                    <p className="text-xs font-medium text-foreground-subtle">
                      {interpolate(
                        t(rec.basisKey as TranslationKey),
                        rec.params,
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant="primary"
                      onClick={() => void handleAcceptRec(rec)}
                    >
                      {t('consistency.goals.recommendations.acceptCta')}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => handleCustomizeRec(rec)}
                    >
                      {t('consistency.goals.recommendations.customizeCta')}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      onClick={() => void dismissGoalRecommendation(rec.id)}
                    >
                      {t('consistency.goals.recommendations.dismissCta')}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Filter Tabs & Goal Cards */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter goals by status"
              className="inline-flex rounded-xl border border-border bg-surface p-1"
            >
              {(
                ['all', 'active', 'paused', 'archived'] as GoalFilterTab[]
              ).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={filterTab === tab}
                  onClick={() => setFilterTab(tab)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                    filterTab === tab
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground-soft hover:text-foreground',
                  )}
                >
                  {t(`consistency.goals.filter.${tab}` as const)}
                </button>
              ))}
            </div>
          </div>

          {status !== 'loading' && filteredEvaluatedGoals.length === 0 ? (
            <EmptyState
              icon={<Target className="size-8 text-primary" />}
              title={t('consistency.goals.empty.title')}
              description={t('consistency.goals.empty.description')}
              primaryAction={
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleOpenCreate}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {t('consistency.goals.createGoalCta')}
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredEvaluatedGoals.map((item) => {
                const {
                  goal,
                  currentValue,
                  targetValue,
                  remainingValue,
                  completionPercentage,
                  isCompleted,
                  unit,
                  recentPerformance,
                } = item;

                const remainingText = isCompleted
                  ? t('consistency.goals.card.completed')
                  : unit === 'minutes'
                    ? t('consistency.goals.card.remainingMinutes').replace(
                        '{min}',
                        String(remainingValue),
                      )
                    : unit === 'sessions'
                      ? t('consistency.goals.card.remainingSessions').replace(
                          '{count}',
                          String(remainingValue),
                        )
                      : t('consistency.goals.card.remainingTopics').replace(
                          '{count}',
                          String(remainingValue),
                        );

                return (
                  <Card
                    key={goal.id}
                    data-testid={`goal-card-${goal.id}`}
                    className="flex flex-col justify-between gap-4 p-5"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="primary">
                              {t(`consistency.goals.type.${goal.type}` as const)}
                            </Badge>
                            <Badge variant="default">
                              {t(
                                `consistency.goals.frequency.${goal.frequency}` as const,
                              )}
                            </Badge>
                            {goal.subjectName && (
                              <Badge variant="secondary">{goal.subjectName}</Badge>
                            )}
                            {goal.timerOnly && (
                              <Badge variant="warning">
                                {t('consistency.goals.card.timerOnlyBadge')}
                              </Badge>
                            )}
                          </div>
                          <h3 className="font-display text-base font-bold text-foreground">
                            {goal.title}
                          </h3>
                          {goal.description && (
                            <p className="text-xs text-foreground-soft">
                              {goal.description}
                            </p>
                          )}
                        </div>

                        <Badge
                          variant={
                            isCompleted
                              ? 'success'
                              : goal.status === 'active'
                                ? 'primary'
                                : 'default'
                          }
                        >
                          {isCompleted
                            ? t('consistency.goals.status.completed')
                            : t(
                                `consistency.goals.status.${goal.status}` as const,
                              )}
                        </Badge>
                      </div>

                      {/* Progress Bar & Numbers */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-foreground">
                            {t('consistency.goals.card.progressLabel')
                              .replace(
                                '{current}',
                                formatGoalMetric(currentValue, unit),
                              )
                              .replace(
                                '{target}',
                                formatGoalMetric(targetValue, unit),
                              )}
                          </span>
                          <span className="font-semibold text-foreground-soft">
                            {completionPercentage}% • {remainingText}
                          </span>
                        </div>
                        <Progress
                          value={completionPercentage}
                          tone={isCompleted ? 'success' : 'primary'}
                          label={goal.title}
                        />
                      </div>

                      {/* Mini Recent Performance */}
                      {recentPerformance.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
                            {t('consistency.goals.card.recentHistoryLabel')}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {recentPerformance.slice(-5).map((pt) => (
                              <span
                                key={pt.periodKey}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium',
                                  pt.met
                                    ? 'border-success/35 bg-success/10 text-success'
                                    : 'border-border bg-surface/60 text-foreground-soft',
                                )}
                              >
                                {pt.met && (
                                  <CheckCircle2
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                )}
                                {pt.label}:{' '}
                                {formatGoalMetric(pt.actualValue, unit)}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Goal Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => handleOpenEdit(goal)}
                        >
                          <Edit3 className="size-3.5" aria-hidden="true" />
                          {t('consistency.goals.card.edit')}
                        </Button>

                        {goal.status === 'active' ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() =>
                              void handleStatusChange(goal.id, 'paused')
                            }
                          >
                            <Pause className="size-3.5" aria-hidden="true" />
                            {t('consistency.goals.card.pause')}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() =>
                              void handleStatusChange(goal.id, 'active')
                            }
                          >
                            <Play className="size-3.5" aria-hidden="true" />
                            {t('consistency.goals.card.resume')}
                          </Button>
                        )}

                        {goal.status !== 'archived' && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() =>
                              void handleStatusChange(goal.id, 'archived')
                            }
                          >
                            <Archive className="size-3.5" aria-hidden="true" />
                            {t('consistency.goals.card.archive')}
                          </Button>
                        )}

                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => setHistoryGoalItem(item)}
                        >
                          <History className="size-3.5" aria-hidden="true" />
                          {t('consistency.goals.card.history')}
                        </Button>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        className="text-danger hover:bg-danger/10 hover:text-danger"
                        aria-label={`${t('consistency.goals.card.delete')} ${goal.title}`}
                        onClick={() => void deleteGoal(goal.id)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <GoalFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          editingGoal={editingGoal}
          prefillRecommendation={prefillRec}
          subjects={subjects}
          referenceDateKey={referenceDateKey}
          onSave={saveGoal}
        />

        <GoalHistoryDialog
          open={Boolean(historyGoalItem)}
          onOpenChange={(open) => {
            if (!open) setHistoryGoalItem(null);
          }}
          evaluatedGoal={historyGoalItem}
        />
      </div>
    </PageContainer>
  );
}
