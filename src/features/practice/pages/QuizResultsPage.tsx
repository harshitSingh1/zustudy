import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  HelpCircle,
  History,
  Play,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { notify } from '@/components/ui/notify';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { buildQuizDetailedResultReport } from '@/services/practice/quizResultBuilder';
import { useEngagementContextStore } from '@/store/useEngagementContextStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { UpgradePrompt } from '@/components/membership/UpgradePrompt';

type BreakdownTab = 'subject' | 'topic' | 'difficulty' | 'type';
type ReviewFilter = 'all' | 'correct' | 'incorrect' | 'unanswered';

export function QuizResultsPage() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { attemptId, subjectId } = useParams<{
    attemptId: string;
    subjectId?: string;
  }>();
  const isSubjectsFlow =
    location.pathname.startsWith('/app/subjects') && Boolean(subjectId);
  const sessionBaseUrl = isSubjectsFlow
    ? `/app/subjects/${encodeURIComponent(subjectId!)}/practice/session`
    : `${ROUTES.league}/session`;
  const historyUrl = '/app/revision?tab=knockout';
  const backUrl = isSubjectsFlow
    ? `/app/subjects/${encodeURIComponent(subjectId!)}/practice`
    : ROUTES.practice;
  const backLabel = isSubjectsFlow
    ? t('practice.discovery.backToSubject')
    : t('practice.results.backToArena');

  const attempts = usePracticeStore((s) => s.attempts);
  const loadAttemptById = usePracticeStore((s) => s.loadAttemptById);
  const startPracticeSession = usePracticeStore((s) => s.startPracticeSession);
  const startRetryIncorrectSession = usePracticeStore(
    (s) => s.startRetryIncorrectSession,
  );
  const subjectDiscovery = usePracticeStore((s) => s.subjectDiscovery);

  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const studentSubjects = useMemo(
    () => subjectsWithMetrics.map((m) => m.subject),
    [subjectsWithMetrics],
  );
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);

  const [isLoading, setIsLoading] = useState(true);
  const [breakdownTab, setBreakdownTab] = useState<BreakdownTab>('subject');
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);
  const processFinalizedAttempt = useRevisionStore(
    (s) => s.processFinalizedAttempt,
  );
  const manuallyAddQuestionToNotebook = useRevisionStore(
    (s) => s.manuallyAddQuestionToNotebook,
  );
  const toggleSaveQuestion = useRevisionStore((s) => s.toggleSaveQuestion);
  const updatePersonalNote = useRevisionStore((s) => s.updatePersonalNote);

  useEffect(() => {
    let mounted = true;
    async function init() {
      setIsLoading(true);
      if (attemptId) {
        const loaded = await loadAttemptById(attemptId);
        if (loaded) {
          await processFinalizedAttempt(loaded);
        }
      }
      await hydrateRevision();
      await loadSubjects();
      if (mounted) {
        setIsLoading(false);
      }
    }
    void init();
    return () => {
      mounted = false;
    };
  }, [
    attemptId,
    loadAttemptById,
    loadSubjects,
    hydrateRevision,
    processFinalizedAttempt,
  ]);

  const currentAttempt = useMemo(
    () => attempts.find((a) => a.id === attemptId) ?? null,
    [attempts, attemptId],
  );

  const report = useMemo(() => {
    if (!currentAttempt) return null;
    return buildQuizDetailedResultReport(currentAttempt);
  }, [currentAttempt]);

  const linkedWorkspaceSubjectId = useMemo(() => {
    if (!report || report.bySubject.length === 0) return null;
    const primaryTaxSubjId = report.bySubject[0].id;
    const taxSubj = subjectDiscovery.find(
      (s) => s.subjectId === primaryTaxSubjId,
    );
    if (!taxSubj) return null;
    const matchedStudentSubj = studentSubjects.find(
      (ws) =>
        taxSubj.mappedStudentSubjectKeys.includes(
          ws.subjectKey.toLowerCase(),
        ) || ws.name.toLowerCase() === taxSubj.name.toLowerCase(),
    );
    return matchedStudentSubj?.id ?? null;
  }, [report, subjectDiscovery, studentSubjects]);

  const setEngagementContext = useEngagementContextStore(
    (s) => s.setEngagementContext,
  );
  const clearEngagementContext = useEngagementContextStore(
    (s) => s.clearEngagementContext,
  );

  useEffect(() => {
    setEngagementContext({
      route: location.pathname,
      sourceType: 'practice',
      subjectId: subjectId ?? linkedWorkspaceSubjectId,
      taxonomySubjectId: report?.bySubject[0]?.id ?? null,
      topicId: report?.byTopic[0]?.id ?? null,
      questionId: null,
      isLoading: isLoading && !report,
      isPostSubmitSummary: true,
    });
  }, [
    location.pathname,
    subjectId,
    linkedWorkspaceSubjectId,
    report,
    isLoading,
    setEngagementContext,
  ]);

  useEffect(() => {
    return () => {
      clearEngagementContext(location.pathname);
    };
  }, [clearEngagementContext, location.pathname]);

  if (isLoading && !report) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </PageContainer>
    );
  }

  if (!report || !currentAttempt) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <EmptyState
          icon={<HelpCircle className="size-6" />}
          title={t('errors.notFound')}
          description={
            isSubjectsFlow
              ? t('practice.discovery.backToSubject')
              : t('practice.discovery.backToArena')
          }
          primaryAction={
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(backUrl)}
            >
              {isSubjectsFlow
                ? t('practice.discovery.backToSubject')
                : t('practice.discovery.backToArena')}
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const { scoreSummary, reviewItems, incorrectQuestionIds } = report;

  const activeBuckets =
    breakdownTab === 'subject'
      ? report.bySubject
      : breakdownTab === 'topic'
        ? report.byTopic
        : breakdownTab === 'difficulty'
          ? report.byDifficulty
          : report.byQuestionType;

  const filteredReviewItems = reviewItems.filter((item) => {
    if (reviewFilter === 'correct')
      return item.evaluation.status === 'correct';
    if (reviewFilter === 'incorrect')
      return item.evaluation.status === 'incorrect';
    if (reviewFilter === 'unanswered')
      return item.evaluation.status === 'unanswered';
    return true;
  });

  async function handlePracticeAgain() {
    if (!currentAttempt) return;
    try {
      const next = await startPracticeSession({
        ...currentAttempt.config,
      });
      navigate(`${sessionBaseUrl}/${next.id}`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : t('errors.validation'),
      );
    }
  }

  async function handleRetryIncorrect() {
    if (!currentAttempt) return;
    try {
      const retryAttempt = await startRetryIncorrectSession(
        currentAttempt.id,
        false,
      );
      navigate(`${sessionBaseUrl}/${retryAttempt.id}`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : t('errors.validation'),
      );
    }
  }

  async function handlePracticeTopic() {
    if (!report || report.byTopic.length === 0) return;
    const topTopic = report.byTopic[0];
    const topSubject = report.bySubject[0];
    try {
      const next = await startPracticeSession({
        mode: 'topic_practice',
        title: `Topic Practice: ${topTopic.label}`,
        subjectIds: topSubject ? [topSubject.id] : [],
        topicId: topTopic.id,
        difficulty: 'mixed',
        requestedQuestionCount: 5,
        timingMode: 'untimed',
        feedbackMode: 'immediate',
      });
      navigate(`${sessionBaseUrl}/${next.id}`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : t('errors.validation'),
      );
    }
  }

  return (
    <PageContainer
      data-testid="quiz-results-page"
      className="flex flex-col gap-8"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={backUrl}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          <ArrowLeft className="size-4" />
          {backLabel}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={historyUrl}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <History className="size-4" />
            {t('practice.results.viewHistory')}
          </Link>
          {linkedWorkspaceSubjectId ? (
            <Link
              to={`/app/subjects/${linkedWorkspaceSubjectId}`}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              <BookOpen className="size-4" />
              {t('practice.discovery.openWorkspace')}
            </Link>
          ) : null}
        </div>
      </div>

      {/* Post-Quiz Pro Upgrade Prompt (Shown only for Free users after quiz completion) */}
      <UpgradePrompt
        featureKey="full_topic_question_bank"
        title={t('membership.prompt.topicBank.title')}
        description={t('membership.prompt.topicBank.description')}
      />

      {/* 9.A Result Overview Card */}
      <Card
        data-testid="quiz-results-overview-card"
        className="border-primary/30 bg-gradient-to-br from-surface via-surface to-primary/5"
      >
        <CardContent className="flex flex-col gap-6 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    currentAttempt.status === 'expired' ? 'warning' : 'success'
                  }
                >
                  {currentAttempt.status === 'expired'
                    ? t('practice.results.expiredBadge')
                    : t('practice.results.completedBadge')}
                </Badge>
                {scoreSummary.isProvisionalScore ? (
                  <Badge
                    variant="warning"
                    data-testid="results-provisional-badge"
                  >
                    {t('practice.results.provisionalBadge')}
                  </Badge>
                ) : null}
              </div>

              <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
                {currentAttempt.config.title}
              </h1>
              <p className="text-xs text-foreground-soft">
                {t('practice.results.title')} ·{' '}
                {currentAttempt.submittedAt?.slice(0, 10) ||
                  currentAttempt.startedAt.slice(0, 10)}
              </p>
            </div>

            {/* 9.D Next Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                data-testid="results-practice-again-button"
                leadingIcon={<Play className="size-4" />}
                onClick={() => void handlePracticeAgain()}
              >
                {t('practice.results.practiceAgain')}
              </Button>

              {incorrectQuestionIds.length > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  data-testid="results-retry-incorrect-button"
                  leadingIcon={<RotateCcw className="size-4" />}
                  onClick={() => void handleRetryIncorrect()}
                >
                  {t('practice.results.retryIncorrect').replace(
                    '{count}',
                    String(incorrectQuestionIds.length),
                  )}
                </Button>
              ) : null}

              {report.byTopic.length > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  data-testid="results-practice-topic-button"
                  leadingIcon={<Target className="size-4" />}
                  onClick={() => void handlePracticeTopic()}
                >
                  {t('practice.results.practiceTopic')}
                </Button>
              ) : null}

              <Button
                type="button"
                size="sm"
                variant="outline"
                data-testid="results-open-mistake-notebook-button"
                leadingIcon={<BookOpen className="size-4" />}
                onClick={() => navigate(ROUTES.revisionNotebook)}
              >
                Open Mistake Notebook
              </Button>
            </div>
          </div>

          {/* Primary Score & Accuracy Readouts (Clearly Distinguishing Accuracy vs Marks Percentage) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="flex flex-col gap-1 rounded-xl border border-primary/30 bg-background/80 p-3.5">
              <span className="text-xs font-medium text-foreground-subtle">
                {t('practice.results.netScore')}
              </span>
              <span
                data-testid="results-net-score"
                className="font-heading text-2xl font-extrabold text-primary numeric-tabular"
              >
                {scoreSummary.netScore} / {scoreSummary.totalPossibleMarks}
              </span>
              <span className="text-[11px] text-foreground-soft numeric-tabular">
                {t('practice.results.scorePercentage')}:{' '}
                {scoreSummary.scorePercentage}%
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/80 p-3.5">
              <span className="text-xs font-medium text-foreground-subtle">
                {t('practice.results.accuracy')}
              </span>
              <span
                data-testid="results-accuracy-percentage"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {scoreSummary.accuracyPercentage}%
              </span>
              <span className="text-[11px] text-foreground-soft numeric-tabular">
                {scoreSummary.correctCount} /{' '}
                {scoreSummary.correctCount + scoreSummary.incorrectCount}{' '}
                auto-graded
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/80 p-3.5">
              <span className="text-xs font-medium text-foreground-subtle">
                {t('practice.results.attempted')}
              </span>
              <span
                data-testid="results-attempted-count"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {scoreSummary.attemptedCount} / {scoreSummary.totalQuestions}
              </span>
              <span className="text-[11px] text-foreground-soft numeric-tabular">
                {scoreSummary.unansweredCount} {t('practice.results.unanswered')}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/80 p-3.5">
              <span className="text-xs font-medium text-foreground-subtle">
                {t('practice.results.correct')} / {t('practice.results.incorrect')}
              </span>
              <span
                data-testid="results-correct-incorrect"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                <span className="text-success">{scoreSummary.correctCount}</span>{' '}
                /{' '}
                <span className="text-warning">
                  {scoreSummary.incorrectCount}
                </span>
              </span>
              {scoreSummary.pendingManualReviewCount > 0 ? (
                <span className="text-[11px] text-primary numeric-tabular">
                  {scoreSummary.pendingManualReviewCount}{' '}
                  {t('practice.results.pendingManual')}
                </span>
              ) : (
                <span className="text-[11px] text-foreground-soft">
                  All auto-evaluated
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/80 p-3.5">
              <span className="text-xs font-medium text-foreground-subtle">
                {t('practice.results.marksEarned')}
              </span>
              <span
                data-testid="results-marks-breakdown"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                +{scoreSummary.marksEarned} / -{scoreSummary.negativeMarksDeducted}
              </span>
              <span className="text-[11px] text-foreground-soft">
                {t('practice.results.negativeDeducted')}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/80 p-3.5">
              <span className="text-xs font-medium text-foreground-subtle">
                {t('practice.results.timeTaken')}
              </span>
              <span
                data-testid="results-time-taken"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {formatDuration(Math.max(1000, scoreSummary.totalTimeTakenMs))}
              </span>
              <span className="text-[11px] text-foreground-soft numeric-tabular">
                {t('practice.results.avgTimePerQuestion')}:{' '}
                {Math.round(scoreSummary.averageTimePerAttemptedMs / 1000)}s
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 9.B Performance Breakdown Section */}
      <section
        aria-label={t('practice.results.breakdownTitle')}
        data-testid="quiz-results-breakdown-section"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading title={t('practice.results.breakdownTitle')} />
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'subject', label: t('practice.results.bySubjectTab') },
                { key: 'topic', label: t('practice.results.byTopicTab') },
                {
                  key: 'difficulty',
                  label: t('practice.results.byDifficultyTab'),
                },
                { key: 'type', label: t('practice.results.byTypeTab') },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                data-testid={`breakdown-tab-${tab.key}`}
                onClick={() => setBreakdownTab(tab.key)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                  breakdownTab === tab.key
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground-soft',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {activeBuckets.map((bucket) => (
            <Card key={bucket.id}>
              <CardContent className="flex flex-col gap-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading text-sm font-bold text-foreground">
                    {language === 'hi' && bucket.labelHi
                      ? bucket.labelHi
                      : bucket.label}
                  </span>
                  <Badge variant="primary">
                    {bucket.netMarks} / {bucket.maxMarks} marks
                  </Badge>
                </div>

                <ProgressBar
                  label={bucket.label}
                  value={bucket.accuracyPercentage}
                  max={100}
                  size="sm"
                  tone={bucket.accuracyPercentage >= 70 ? 'success' : 'primary'}
                  valueText={`${bucket.accuracyPercentage}% accuracy`}
                />

                <div className="flex flex-wrap items-center justify-between text-xs text-foreground-soft numeric-tabular">
                  <span>
                    Correct: {bucket.correctCount} · Incorrect:{' '}
                    {bucket.incorrectCount} · Unanswered:{' '}
                    {bucket.unansweredCount}
                  </span>
                  {bucket.timeSpentMs > 0 ? (
                    <span>{Math.round(bucket.timeSpentMs / 1000)}s</span>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 9.C Question-by-Question Review */}
      <section
        aria-label={t('practice.results.questionReviewTitle')}
        data-testid="quiz-results-question-review-section"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading title={t('practice.results.questionReviewTitle')} />
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                {
                  key: 'all',
                  label: t('practice.results.filterAll').replace(
                    '{count}',
                    String(reviewItems.length),
                  ),
                },
                {
                  key: 'correct',
                  label: t('practice.results.filterCorrect').replace(
                    '{count}',
                    String(scoreSummary.correctCount),
                  ),
                },
                {
                  key: 'incorrect',
                  label: t('practice.results.filterIncorrect').replace(
                    '{count}',
                    String(scoreSummary.incorrectCount),
                  ),
                },
                {
                  key: 'unanswered',
                  label: t('practice.results.filterUnanswered').replace(
                    '{count}',
                    String(scoreSummary.unansweredCount),
                  ),
                },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                data-testid={`review-filter-${f.key}`}
                onClick={() => setReviewFilter(f.key)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                  reviewFilter === f.key
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground-soft',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {filteredReviewItems.map((item) => {
            const { snapshot, evaluation, itemState } = item;
            const statusTone =
              evaluation.status === 'correct'
                ? 'success'
                : evaluation.status === 'pending_manual_review'
                  ? 'primary'
                  : evaluation.status === 'incorrect'
                    ? 'warning'
                    : 'outline';

            return (
              <Card
                key={snapshot.questionId}
                data-testid={`review-question-card-${snapshot.questionId}`}
              >
                <CardContent className="flex flex-col gap-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">Q{item.index + 1}</Badge>
                      <Badge variant={statusTone}>
                        {evaluation.status === 'correct'
                          ? t('practice.results.correct')
                          : evaluation.status === 'incorrect'
                            ? t('practice.results.incorrect')
                            : evaluation.status === 'pending_manual_review'
                              ? t('practice.results.pendingManual')
                              : t('practice.results.unanswered')}
                      </Badge>
                      <Badge variant="outline">
                        {language === 'hi' && snapshot.subjectNameHi
                          ? snapshot.subjectNameHi
                          : snapshot.subjectName}
                      </Badge>
                      <Badge variant="outline">
                        {language === 'hi' && snapshot.topicNameHi
                          ? snapshot.topicNameHi
                          : snapshot.topicName}
                      </Badge>
                      <Badge variant="outline">
                        {snapshot.difficulty.toUpperCase()}
                      </Badge>
                      {itemState.markedForReview ? (
                        <Badge variant="secondary">
                          <Bookmark className="mr-1 size-3" />
                          {t('practice.session.unmarkReview')}
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2 text-xs numeric-tabular">
                      <Badge variant="outline">
                        {evaluation.requiresManualReview
                          ? 'Provisional (0 / ' + evaluation.maxMarks + ')'
                          : `${evaluation.netMarks >= 0 ? '+' : ''}${evaluation.netMarks} / ${evaluation.maxMarks} marks`}
                      </Badge>
                      {itemState.timeSpentMs > 0 ? (
                        <span className="flex items-center gap-1 text-foreground-subtle">
                          <Clock className="size-3.5" />
                          {Math.max(1, Math.round(itemState.timeSpentMs / 1000))}s
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Statement */}
                  <div
                    lang={language === 'hi' ? 'hi' : 'en'}
                    className="whitespace-pre-wrap text-sm font-semibold leading-relaxed text-foreground sm:text-base"
                  >
                    {language === 'hi' && snapshot.statementHi
                      ? snapshot.statementHi
                      : snapshot.statement}
                  </div>

                  {snapshot.latexExpression ? (
                    <div className="rounded-xl border border-border bg-background/80 px-3 py-2 font-mono text-xs text-foreground">
                      {snapshot.latexExpression}
                    </div>
                  ) : null}

                  {/* Student Answer vs Correct Answer */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-border bg-background/60 p-3 text-xs">
                      <span className="block text-[10px] font-semibold uppercase text-foreground-subtle">
                        {t('practice.feedback.yourAnswer')}
                      </span>
                      <p className="mt-1 font-semibold text-foreground">
                        {item.formattedStudentAnswer}
                      </p>
                    </div>

                    <div className="rounded-xl border border-success/30 bg-success/5 p-3 text-xs">
                      <span className="block text-[10px] font-semibold uppercase text-success">
                        {t('practice.feedback.correctAnswer')}
                      </span>
                      <p className="mt-1 font-semibold text-foreground">
                        {item.formattedCorrectAnswer}
                      </p>
                    </div>
                  </div>

                  {/* Option-specific breakdown for objective questions */}
                  {snapshot.options.length > 0 ? (
                    <div className="flex flex-col gap-1.5 text-xs">
                      {snapshot.options.map((opt, oIdx) => {
                        const isCorrectOpt =
                          (snapshot.answerSnapshot.kind === 'single_choice' &&
                            snapshot.answerSnapshot.correctOptionId ===
                              opt.id) ||
                          (snapshot.answerSnapshot.kind === 'multiple_select' &&
                            snapshot.answerSnapshot.correctOptionIds.includes(
                              opt.id,
                            ));
                        const isStudentSelected =
                          (itemState.response?.kind === 'single_choice' &&
                            itemState.response.selectedOptionId === opt.id) ||
                          (itemState.response?.kind === 'multiple_select' &&
                            itemState.response.selectedOptionIds.includes(
                              opt.id,
                            ));

                        return (
                          <div
                            key={opt.id}
                            className={cn(
                              'flex flex-col gap-1 rounded-lg border px-3 py-2',
                              isCorrectOpt
                                ? 'border-success/40 bg-success/10'
                                : isStudentSelected
                                  ? 'border-warning/40 bg-warning/10'
                                  : 'border-border bg-background/40',
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-foreground">
                                {String.fromCharCode(65 + oIdx)}.{' '}
                                {language === 'hi' && opt.textHi
                                  ? opt.textHi
                                  : opt.text}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {isCorrectOpt ? (
                                  <CheckCircle2 className="size-3.5 text-success" />
                                ) : null}
                                {isStudentSelected && !isCorrectOpt ? (
                                  <XCircle className="size-3.5 text-warning" />
                                ) : null}
                              </div>
                            </div>
                            {opt.explanation ? (
                              <span className="text-[11px] text-foreground-soft">
                                {language === 'hi' && opt.explanationHi
                                  ? opt.explanationHi
                                  : opt.explanation}
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ) : null}

                  {/* Explanation & Solution Steps */}
                  <div className="rounded-xl border border-border bg-surface p-3.5 text-xs">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-primary">
                      {t('practice.feedback.explanation')}
                    </span>
                    <p
                      lang={language === 'hi' ? 'hi' : 'en'}
                      className="mt-1 whitespace-pre-wrap leading-relaxed text-foreground"
                    >
                      {language === 'hi' && snapshot.explanationHi
                        ? snapshot.explanationHi
                        : snapshot.explanation}
                    </p>
                    {snapshot.solutionSteps ? (
                      <div className="mt-2.5 border-t border-border pt-2.5">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground-subtle">
                          {t('practice.feedback.solutionSteps')}
                        </span>
                        <p className="mt-1 whitespace-pre-wrap font-mono text-[11px] text-foreground-soft">
                          {language === 'hi' && snapshot.solutionStepsHi
                            ? snapshot.solutionStepsHi
                            : snapshot.solutionSteps}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  {/* Mistake Notebook & Saved Questions Action Strip */}
                  {(() => {
                    const nbEntry = notebookEntries.find(
                      (e) =>
                        !e.archivedAt &&
                        e.sourceQuestionId === snapshot.questionId,
                    );
                    const schedEntry = schedules.find(
                      (s) => s.sourceQuestionId === snapshot.questionId,
                    );
                    const isSaved = savedQuestions.some(
                      (s) =>
                        !s.archivedAt &&
                        s.sourceQuestionId === snapshot.questionId,
                    );
                    const noteVal =
                      noteDrafts[snapshot.questionId] ??
                      nbEntry?.personalNote ??
                      '';

                    return (
                      <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/60 p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {nbEntry ? (
                              <Badge
                                variant="secondary"
                                data-testid={`results-in-notebook-badge-${snapshot.questionId}`}
                              >
                                In Mistake Notebook ({nbEntry.mistakeCount}x)
                                {schedEntry
                                  ? ` · Due ${schedEntry.dueDate}`
                                  : ''}
                              </Badge>
                            ) : (
                              <span className="text-foreground-subtle">
                                Not in Mistake Notebook
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {!nbEntry ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                data-testid={`results-add-notebook-btn-${snapshot.questionId}`}
                                onClick={() =>
                                  void manuallyAddQuestionToNotebook({
                                    snapshot,
                                    sourceAttemptId: currentAttempt.id,
                                    attemptTitle: currentAttempt.config.title,
                                    response: itemState.response,
                                    evaluationStatus: evaluation.status,
                                  })
                                }
                              >
                                <BookOpen className="mr-1 size-3.5" />
                                Add to Mistake Notebook
                              </Button>
                            ) : (
                              <Link
                                to={`/app/revision/question/${nbEntry.id}`}
                                className={cn(
                                  buttonVariants({
                                    variant: 'outline',
                                    size: 'sm',
                                  }),
                                )}
                              >
                                View in Notebook
                              </Link>
                            )}

                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              data-testid={`results-save-question-btn-${snapshot.questionId}`}
                              onClick={() =>
                                void toggleSaveQuestion({
                                  snapshot,
                                  sourceAttemptId: currentAttempt.id,
                                })
                              }
                            >
                              <Bookmark
                                className={cn(
                                  'mr-1 size-3.5',
                                  isSaved && 'fill-primary text-primary',
                                )}
                              />
                              {isSaved ? 'Saved' : 'Save Question'}
                            </Button>
                          </div>
                        </div>

                        {nbEntry || isSaved ? (
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              type="text"
                              data-testid={`results-note-input-${snapshot.questionId}`}
                              value={noteVal}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({
                                  ...prev,
                                  [snapshot.questionId]: e.target.value,
                                }))
                              }
                              placeholder="Add a personal revision note for this question..."
                              className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              data-testid={`results-save-note-btn-${snapshot.questionId}`}
                              onClick={() =>
                                void updatePersonalNote(
                                  snapshot.questionId,
                                  noteVal,
                                )
                              }
                            >
                              Save Note
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </PageContainer>
  );
}
