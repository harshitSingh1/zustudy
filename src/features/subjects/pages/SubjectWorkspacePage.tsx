import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Pencil,
  Plus,
  Repeat,
  Sparkles,
  Timer,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import { Skeleton } from '@/components/ui/skeleton';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { SubjectFormDialog } from '@/features/subjects/components/SubjectFormDialog';
import { SubjectWorkspacePracticeSection } from '@/features/subjects/components/SubjectWorkspacePracticeSection';
import { SubjectWorkspaceRevisionSection } from '@/features/revision/components/SubjectWorkspaceRevisionSection';
import { TopicFormDialog } from '@/features/subjects/components/TopicFormDialog';
import { TopicListSection } from '@/features/subjects/components/TopicListSection';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { computeSubjectWorkspacePlannerInsight } from '@/services/planner/topicAllocator';
import {
  addDaysToDateKey,
  expandBlocksForDateRange,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePlannerStore } from '@/store/usePlannerStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type { TranslationKey } from '@/i18n';
import type {
  SubjectCategoryKey,
  SubjectPriority,
  TopicRecord,
} from '@/types/domain';

export function SubjectWorkspacePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { subjectId } = useParams<{ subjectId: string }>();

  const status = useSubjectStore((s) => s.status);
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);
  const saveSubject = useSubjectStore((s) => s.saveSubject);

  const masterBlocks = useTimetableStore((s) => s.masterBlocks);
  const loadTimetable = useTimetableStore((s) => s.loadTimetable);

  const profile = useOnboardingStore((s) => s.profile);
  const plannerPreferences = usePlannerStore((s) => s.preferences);
  const loadPlanner = usePlannerStore((s) => s.loadPlanner);
  const toggleSubjectInNextPlan = usePlannerStore(
    (s) => s.toggleSubjectInNextPlan,
  );

  const evaluatedGoals = useConsistencyStore((s) => s.evaluatedGoals);
  const dailyMissions = useConsistencyStore((s) => s.dailyMissions);
  const weeklyMissions = useConsistencyStore((s) => s.weeklyMissions);
  const loadConsistencyModule = useConsistencyStore(
    (s) => s.loadConsistencyModule,
  );

  const [editSubjectOpen, setEditSubjectOpen] = useState(false);
  const [topicDialogOpen, setTopicDialogOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<TopicRecord | null>(null);
  const [editingTargetOpen, setEditingTargetOpen] = useState(false);
  const [targetMinutesDraft, setTargetMinutesDraft] = useState(60);

  useEffect(() => {
    void loadSubjects();
    void loadTimetable();
    void loadPlanner();
    void loadConsistencyModule();
  }, [loadSubjects, loadTimetable, loadPlanner, loadConsistencyModule]);

  const currentItem =
    subjectsWithMetrics.find((item) => item.subject.id === subjectId) ?? null;

  const allHorizonOccurrences = useMemo(() => {
    const todayKey = formatLocalDateKey(new Date());
    const startKey = addDaysToDateKey(todayKey, -7);
    const horizonKey = addDaysToDateKey(todayKey, 14);
    return expandBlocksForDateRange(masterBlocks, startKey, horizonKey);
  }, [masterBlocks]);

  const upcomingSubjectOccurrences = useMemo(() => {
    if (!subjectId) return [];
    const todayKey = formatLocalDateKey(new Date());
    return allHorizonOccurrences.filter(
      (occ) =>
        occ.subjectId === subjectId &&
        occ.date >= todayKey &&
        occ.status !== 'skipped',
    );
  }, [allHorizonOccurrences, subjectId]);

  const plannerInsight = useMemo(() => {
    if (!currentItem) return null;
    return computeSubjectWorkspacePlannerInsight(
      currentItem,
      profile,
      allHorizonOccurrences,
      plannerPreferences?.excludedSubjectIds ?? [],
    );
  }, [
    currentItem,
    profile,
    allHorizonOccurrences,
    plannerPreferences?.excludedSubjectIds,
  ]);

  useEffect(() => {
    if (currentItem) {
      setTargetMinutesDraft(currentItem.subject.dailyTargetMinutes);
    }
  }, [currentItem]);

  if (status === 'loading' && subjectsWithMetrics.length === 0) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      </PageContainer>
    );
  }

  if (!currentItem) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={ROUTES.subjects}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t('subjects.workspace.backToSubjects')}
          </Link>
          {subjectId ? (
            <Badge variant="outline" className="font-mono text-xs">
              {subjectId}
            </Badge>
          ) : null}
        </div>

        <EmptyState
          icon={<BookOpen className="size-6" />}
          title={t('subjects.workspace.notFoundTitle')}
          description={t('subjects.workspace.notFoundDescription')}
          primaryAction={
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(ROUTES.subjects)}
            >
              {t('subjects.workspace.backToSubjects')}
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const {
    subject,
    topics,
    topicProgress,
    plannedMinutesToday,
    timerMinutesToday,
    manualMinutesToday,
    totalTimerMinutes,
    totalManualMinutes,
    storyProgressPercentage,
    recentSessions,
  } = currentItem;

  const colorMeta =
    SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ?? SUBJECT_COLORS[0];

  function getCategoryLabel(cat: SubjectCategoryKey): string {
    switch (cat) {
      case 'college':
        return t('subjects.filter.category.college');
      case 'school':
        return t('subjects.filter.category.school');
      case 'custom':
      case 'personal':
        return t('subjects.filter.category.custom');
      case 'competitive':
      default:
        return t('subjects.filter.category.competitive');
    }
  }

  function getPriorityLabel(priority: SubjectPriority): string {
    switch (priority) {
      case 'high':
        return t('subjects.filter.priority.high');
      case 'low':
        return t('subjects.filter.priority.low');
      case 'medium':
      default:
        return t('subjects.filter.priority.medium');
    }
  }

  async function handleSaveQuickDailyTarget(e: React.FormEvent) {
    e.preventDefault();
    const clamped = Math.max(10, Math.min(600, Math.round(targetMinutesDraft)));
    try {
      await saveSubject({
        id: subject.id,
        name: subject.name,
        description: subject.description,
        category: subject.category,
        iconKey: subject.iconKey,
        colorKey: subject.colorKey,
        priority: subject.priority,
        difficulty: subject.difficulty,
        dailyTargetMinutes: clamped,
        examIds: subject.examIds,
        targetCompletionDate: subject.targetCompletionDate,
        isActive: subject.isActive,
      });
      setEditingTargetOpen(false);
      notify.success(t('subjects.workspace.dailyTargetSavedToast'));
    } catch {
      notify.error(t('errors.storage'));
    }
  }

  function handleOpenAddTopic() {
    setEditingTopic(null);
    setTopicDialogOpen(true);
  }

  function handleOpenEditTopic(topic: TopicRecord) {
    setEditingTopic(topic);
    setTopicDialogOpen(true);
  }

  return (
    <PageContainer className="flex flex-col gap-8">
      {/* Top Back Navigation */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to={ROUTES.subjects}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t('subjects.workspace.backToSubjects')}
        </Link>
      </div>

      {/* 1. Workspace Hero Header */}
      <Card data-testid="subject-workspace-header">
        <CardContent className="flex flex-col gap-6 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="flex items-start gap-4">
              <span
                className={cn(
                  'flex size-14 shrink-0 items-center justify-center rounded-2xl border shadow-sm',
                  colorMeta.badgeClass,
                )}
              >
                <OnboardingIcon iconKey={subject.iconKey} className="size-7" />
              </span>

              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                    {subject.name}
                  </h1>
                  <Badge
                    variant={
                      subject.priority === 'high'
                        ? 'primary'
                        : subject.priority === 'medium'
                          ? 'default'
                          : 'outline'
                    }
                  >
                    {getPriorityLabel(subject.priority)}
                  </Badge>
                  {!subject.isActive ? (
                    <Badge variant="warning">{t('subjects.card.inactiveBadge')}</Badge>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-soft">
                  <span>{getCategoryLabel(subject.category)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="numeric-tabular">
                    {t('subjects.card.dailyTarget').replace(
                      '{min}',
                      String(subject.dailyTargetMinutes),
                    )}
                  </span>
                  {subject.targetCompletionDate ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="numeric-tabular">
                        {t('subjects.topics.targetDate').replace(
                          '{date}',
                          subject.targetCompletionDate,
                        )}
                      </span>
                    </>
                  ) : null}
                </div>

                {subject.description ? (
                  <p className="mt-1 max-w-2xl text-sm text-foreground-soft">
                    {subject.description}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Subject Quick Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                data-testid="workspace-start-focus-button"
                leadingIcon={<Flame className="size-4" />}
                onClick={() =>
                  navigate(
                    `${ROUTES.focus}?subjectId=${encodeURIComponent(
                      subject.id,
                    )}`,
                  )
                }
              >
                {t('subjects.workspace.startFocus')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                leadingIcon={<Plus className="size-4" />}
                onClick={handleOpenAddTopic}
              >
                {t('subjects.workspace.addTopic')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                leadingIcon={<Pencil className="size-4" />}
                onClick={() => setEditSubjectOpen(true)}
              >
                {t('subjects.workspace.editSubject')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leadingIcon={<Clock className="size-4" />}
                onClick={() => setEditingTargetOpen((prev) => !prev)}
              >
                {t('subjects.workspace.updateDailyTarget')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leadingIcon={<Calendar className="size-4" />}
                onClick={() =>
                  navigate(
                    `${ROUTES.timetable}?subjectId=${encodeURIComponent(
                      subject.id,
                    )}`,
                  )
                }
              >
                {t('subjects.workspace.openTimetable')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="workspace-view-progress-button"
                leadingIcon={<BarChart3 className="size-4" />}
                onClick={() =>
                  navigate(
                    `${ROUTES.progressSubjects}?subjectId=${encodeURIComponent(
                      subject.id,
                    )}`,
                  )
                }
              >
                {t('subjects.workspace.viewProgress')}
              </Button>
            </div>
          </div>

          {/* Inline Daily Target Updater */}
          {editingTargetOpen ? (
            <form
              onSubmit={(e) => void handleSaveQuickDailyTarget(e)}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background/60 p-3"
            >
              <label
                htmlFor="workspace-daily-target-input"
                className="text-xs font-semibold text-foreground"
              >
                {t('subjects.form.dailyTargetLabel')}:
              </label>
              <Input
                id="workspace-daily-target-input"
                type="number"
                min={10}
                max={600}
                step={5}
                value={targetMinutesDraft}
                onChange={(e) => setTargetMinutesDraft(Number(e.target.value) || 0)}
                className="h-8 w-28"
              />
              <Button type="submit" size="xs">
                {t('subjects.form.saveUpdate')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setEditingTargetOpen(false)}
              >
                {t('subjects.form.cancel')}
              </Button>
            </form>
          ) : null}

          {/* Overall Progress Bar */}
          <ProgressBar
            label={t('subjects.card.progressLabel')}
            value={storyProgressPercentage}
            max={100}
            size="md"
            tone={storyProgressPercentage >= 100 ? 'success' : 'primary'}
            valueText={`${storyProgressPercentage}%`}
          />
        </CardContent>
      </Card>

      {/* 2. Workspace Overview (Separating Planned vs Timer vs Manual Study Time + Topic Completion) */}
      <section
        aria-label={t('subjects.workspace.overviewTitle')}
        data-testid="subject-workspace-overview"
        className="flex flex-col gap-4"
      >
        <SectionHeading
          title={t('subjects.workspace.overviewTitle')}
          description={t('subjects.workspace.overviewSubtitle')}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Metric 1: Topic Completion */}
          <Card>
            <CardContent className="flex flex-col gap-1.5 p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <Layers aria-hidden="true" className="size-4 text-primary" />
                {t('subjects.workspace.metric.topicCompletion')}
              </span>
              <span className="font-heading text-2xl font-extrabold text-foreground numeric-tabular">
                {topicProgress.completionPercentage}%
              </span>
              <span className="text-xs text-foreground-soft numeric-tabular">
                {t('subjects.workspace.metric.topicCompletionSub')
                  .replace('{completed}', String(topicProgress.completedTopics))
                  .replace('{total}', String(topicProgress.totalTopics))}
              </span>
            </CardContent>
          </Card>

          {/* Metric 2: Planned Study Time */}
          <Card>
            <CardContent className="flex flex-col gap-1.5 p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <CalendarClock aria-hidden="true" className="size-4 text-secondary" />
                {t('subjects.workspace.metric.plannedTime')}
              </span>
              <span
                data-testid="workspace-planned-minutes"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {t('subjects.storyViewer.minutesUnit').replace(
                  '{min}',
                  String(plannedMinutesToday),
                )}
              </span>
              <span className="text-xs text-foreground-soft numeric-tabular">
                {t('subjects.workspace.metric.plannedTimeSub').replace(
                  '{target}',
                  String(subject.dailyTargetMinutes),
                )}
              </span>
            </CardContent>
          </Card>

          {/* Metric 3: Timer-Recorded Study Time */}
          <Card>
            <CardContent className="flex flex-col gap-1.5 p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <Timer aria-hidden="true" className="size-4 text-accent-mint" />
                {t('subjects.workspace.metric.timerTime')}
              </span>
              <span
                data-testid="workspace-timer-minutes"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {t('subjects.storyViewer.minutesUnit').replace(
                  '{min}',
                  String(timerMinutesToday),
                )}
              </span>
              <span className="text-xs text-foreground-soft numeric-tabular">
                {t('subjects.workspace.metric.timerTimeSub')
                  .replace('{today}', String(timerMinutesToday))
                  .replace('{total}', String(totalTimerMinutes))}
              </span>
            </CardContent>
          </Card>

          {/* Metric 4: Manually Logged Study Time */}
          <Card>
            <CardContent className="flex flex-col gap-1.5 p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <Clock aria-hidden="true" className="size-4 text-warning" />
                {t('subjects.workspace.metric.manualTime')}
              </span>
              <span
                data-testid="workspace-manual-minutes"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {t('subjects.storyViewer.minutesUnit').replace(
                  '{min}',
                  String(manualMinutesToday),
                )}
              </span>
              <span className="text-xs text-foreground-soft numeric-tabular">
                {t('subjects.workspace.metric.manualTimeSub')
                  .replace('{today}', String(manualMinutesToday))
                  .replace('{total}', String(totalManualMinutes))}
              </span>
            </CardContent>
          </Card>
        </div>

        {/* Study Planner Recommendations for this Subject (Part F.16) */}
        {plannerInsight ? (
          <Card
            data-testid="subject-workspace-planner-recommendations"
            className="border-primary/30 bg-surface/90"
          >
            <CardContent className="flex flex-col gap-3.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                    <Sparkles aria-hidden="true" className="size-3.5" />
                    {t('planner.workspace.cardTitle')}
                  </h3>
                  <p className="text-xs text-foreground-soft">
                    {t('planner.workspace.cardSubtitle')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="xs"
                    variant={plannerInsight.isIncludedInNextPlan ? 'secondary' : 'outline'}
                    data-testid="workspace-toggle-planner-inclusion"
                    onClick={() =>
                      void toggleSubjectInNextPlan(
                        subject.id,
                        !plannerInsight.isIncludedInNextPlan,
                      )
                    }
                  >
                    {plannerInsight.isIncludedInNextPlan
                      ? t('planner.workspace.includedBadge')
                      : t('planner.workspace.excludedBadge')}
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    data-testid="workspace-open-planner-button"
                    leadingIcon={<Sparkles className="size-3.5" />}
                    onClick={() =>
                      navigate(
                        `${ROUTES.planner}?subjectId=${encodeURIComponent(
                          subject.id,
                        )}`,
                      )
                    }
                  >
                    {t('planner.workspace.planSubjectCta')}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {/* Recommended Next Topic */}
                <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3 text-xs">
                  <span className="text-foreground-subtle">
                    {t('planner.workspace.nextTopicLabel')}
                  </span>
                  <span
                    data-testid="workspace-recommended-next-topic"
                    className="font-heading font-bold text-foreground"
                  >
                    {plannerInsight.recommendedNextTopic
                      ? `${plannerInsight.recommendedNextTopic.name} (${plannerInsight.recommendedNextTopic.estimatedMinutes}m)`
                      : t('planner.workspace.generalStudyFallback')}
                  </span>
                </div>

                {/* Suggested Session Duration */}
                <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3 text-xs">
                  <span className="text-foreground-subtle">
                    {t('planner.workspace.suggestedDurationLabel')}
                  </span>
                  <span
                    data-testid="workspace-suggested-duration"
                    className="font-heading font-bold text-foreground numeric-tabular"
                  >
                    {formatDuration(plannerInsight.suggestedSessionMinutes * 60_000)}
                  </span>
                </div>

                {/* Target Pace Status */}
                <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3 text-xs">
                  <span className="text-foreground-subtle">
                    {t('planner.workspace.targetStatusLabel')}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {plannerInsight.isBehindDailyTarget ? (
                      <Badge
                        variant="warning"
                        data-testid="workspace-behind-daily-badge"
                      >
                        {t('planner.workspace.behindDailyBadge').replace(
                          '{min}',
                          String(plannerInsight.dailyDeficitMinutes),
                        )}
                      </Badge>
                    ) : (
                      <Badge
                        variant="success"
                        data-testid="workspace-on-track-badge"
                      >
                        {t('planner.workspace.onTrackBadge')}
                      </Badge>
                    )}
                    {plannerInsight.isBehindWeeklyTarget ? (
                      <Badge
                        variant="outline"
                        data-testid="workspace-behind-weekly-badge"
                      >
                        {t('planner.workspace.behindWeeklyBadge').replace(
                          '{min}',
                          String(plannerInsight.weeklyDeficitMinutes),
                        )}
                      </Badge>
                    ) : null}
                  </div>
                </div>
              </div>

              {plannerInsight.revisionTopics.length > 0 ? (
                <div
                  data-testid="workspace-revision-topics-callout"
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-warning/30 bg-warning/5 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-warning">
                    {t('planner.workspace.revisionNeededLabel').replace(
                      '{count}',
                      String(plannerInsight.revisionTopics.length),
                    )}
                    :
                  </span>
                  <span className="text-foreground-soft">
                    {plannerInsight.revisionTopics
                      .map((rt) => `${rt.name} (${rt.estimatedMinutes}m)`)
                      .join(' · ')}
                  </span>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {/* Upcoming Scheduled Study Sessions for this Subject (Part F.14) */}
        <Card data-testid="subject-workspace-upcoming-timetable">
          <CardContent className="flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  {t('timetable.workspace.sectionTitle')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('timetable.workspace.sectionSubtitle')}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  data-testid="workspace-schedule-subject-button"
                  leadingIcon={<Plus className="size-3.5" />}
                  onClick={() =>
                    navigate(
                      `${ROUTES.timetable}?subjectId=${encodeURIComponent(
                        subject.id,
                      )}&action=create`,
                    )
                  }
                >
                  {t('timetable.workspace.scheduleSubjectCta')}
                </Button>
                <Link
                  to={`${ROUTES.timetable}?subjectId=${encodeURIComponent(subject.id)}`}
                  data-testid="workspace-view-subject-timetable-link"
                  className={buttonVariants({ variant: 'ghost', size: 'xs' })}
                >
                  {t('timetable.workspace.viewSubjectTimetable')}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </div>

            {upcomingSubjectOccurrences.length === 0 ? (
              <p className="text-xs text-foreground-soft py-2">
                {t('timetable.workspace.noUpcoming')}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {upcomingSubjectOccurrences.slice(0, 6).map((occ, idx) => {
                  const isNext = idx === 0;
                  return (
                    <button
                      key={occ.id}
                      type="button"
                      data-testid={`workspace-upcoming-session-${occ.id}`}
                      onClick={() =>
                        navigate(
                          `${ROUTES.timetableDay}?subjectId=${encodeURIComponent(
                            subject.id,
                          )}&date=${encodeURIComponent(occ.date)}`,
                        )
                      }
                      className={cn(
                        'flex flex-col gap-1.5 rounded-xl border p-3 text-left transition-colors hover:border-border-strong',
                        isNext
                          ? 'border-primary/50 bg-primary/5'
                          : 'border-border bg-background/50',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-heading text-xs font-bold text-foreground">
                          {occ.title && occ.title !== subject.name
                            ? occ.title
                            : occ.topicTitle ||
                              t(
                                `timetable.sessionType.${occ.sessionType}` as Parameters<
                                  typeof t
                                >[0],
                              )}
                        </span>
                        {isNext ? (
                          <Badge variant="primary" className="text-[10px]">
                            {t('timetable.workspace.nextSession')}
                          </Badge>
                        ) : occ.isRecurring ? (
                          <Repeat className="size-3 text-primary" />
                        ) : null}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-foreground-soft numeric-tabular">
                        <span>
                          {occ.date} · {occ.startTime} – {occ.endTime}
                        </span>
                        <span className="font-semibold text-foreground">
                          {formatDuration(occ.plannedMinutes * 60_000)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Subject Sessions */}
        {recentSessions.length > 0 ? (
          <Card data-testid="subject-workspace-recent-sessions">
            <CardContent className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  {t('subjects.workspace.recentSessionsTitle')}
                </h3>
                <Link
                  to={ROUTES.focusHistory}
                  className={buttonVariants({ variant: 'ghost', size: 'xs' })}
                >
                  {t('focus.action.openHistory')}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {recentSessions.map((session) => {
                  const mins = Math.max(1, Math.round(session.activeMs / 60_000));
                  return (
                    <div
                      key={session.id}
                      className="flex items-center justify-between rounded-lg border border-border bg-background/50 px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-foreground">
                        <CheckCircle2 aria-hidden="true" className="size-3.5 text-success" />
                        <span>{session.localDate}</span>
                        <Badge variant="outline">
                          {session.recordingMethod === 'timer'
                            ? t('subjects.workspace.sessionSource.timer')
                            : t('subjects.workspace.sessionSource.manual')}
                        </Badge>
                      </span>
                      <span className="font-semibold text-foreground numeric-tabular">
                        {t('subjects.storyViewer.minutesUnit').replace(
                          '{min}',
                          String(mins),
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ) : null}

        {/* Subject Goals & Active Missions (Prompt 14 Integration) */}
        <Card data-testid="subject-workspace-goals-missions">
          <CardContent className="flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  {t('consistency.workspace.sectionTitle')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('consistency.workspace.sectionSubtitle')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => navigate(ROUTES.goals)}
                >
                  {t('consistency.workspace.manageSubjectGoals')}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => navigate(ROUTES.missions)}
                >
                  {t('consistency.dashboard.viewAllMissions')}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {evaluatedGoals
                .filter(
                  (eg) =>
                    eg.goal.subjectId === subject.id &&
                    eg.goal.status === 'active',
                )
                .map((eg) => (
                  <div
                    key={eg.goal.id}
                    className="flex flex-col gap-1.5 rounded-xl border border-border bg-background/50 p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">
                        {eg.goal.title}
                      </span>
                      <span className="font-mono text-foreground-soft">
                        {eg.completionPercentage}%
                      </span>
                    </div>
                    <ProgressBar
                      label={eg.goal.title}
                      value={eg.completionPercentage}
                      max={100}
                      size="sm"
                      tone={eg.isCompleted ? 'success' : 'primary'}
                    />
                  </div>
                ))}

              {[...dailyMissions, ...weeklyMissions]
                .filter(
                  (m) =>
                    m.subjectId === subject.id && m.status !== 'dismissed',
                )
                .map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col gap-1.5 rounded-xl border border-border bg-background/50 p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">
                        {Object.entries(m.params).reduce(
                          (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
                          t(m.titleKey as TranslationKey),
                        )}
                      </span>
                      <Badge
                        variant={
                          m.status === 'completed' ? 'success' : 'primary'
                        }
                      >
                        {m.progressPercentage}%
                      </Badge>
                    </div>
                    <ProgressBar
                      label={m.id}
                      value={m.progressPercentage}
                      max={100}
                      size="sm"
                      tone={m.status === 'completed' ? 'success' : 'secondary'}
                    />
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        {/* Subject Practice Arena Integration (Prompt 16) */}
        <SubjectWorkspacePracticeSection subject={subject} />

        {/* Subject Mistake Notebook & Spaced Revision Integration (Prompt 17) */}
        <SubjectWorkspaceRevisionSection subject={subject} />
      </section>

      {/* 3. Topic & Syllabus Management Workspace */}
      <TopicListSection
        subjectId={subject.id}
        subjectName={subject.name}
        topics={topics}
        topicProgress={topicProgress}
        onAddTopic={handleOpenAddTopic}
        onEditTopic={handleOpenEditTopic}
      />

      {/* Modals */}
      <SubjectFormDialog
        open={editSubjectOpen}
        onOpenChange={setEditSubjectOpen}
        editingSubject={subject}
      />

      <TopicFormDialog
        open={topicDialogOpen}
        onOpenChange={setTopicDialogOpen}
        subjectId={subject.id}
        editingTopic={editingTopic}
      />
    </PageContainer>
  );
}
