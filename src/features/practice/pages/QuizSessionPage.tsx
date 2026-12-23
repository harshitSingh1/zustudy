import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Eraser,
  HelpCircle,
  LayoutGrid,
  Lightbulb,
  Pause,
  Play,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { ProgressBar } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import {
  formatCorrectAnswerText,
  formatStudentResponseText,
  getQuestionPaletteState,
  isQuestionResponseAttempted,
} from '@/services/practice/answerEvaluator';
import {
  computeQuizTimerSnapshot,
  getQuizTabId,
  quizTabCoordinator,
} from '@/services/practice/quizTimerEngine';
import { useEngagementContextStore } from '@/store/useEngagementContextStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import type {
  QuestionPaletteState,
  StudentQuestionResponseValue,
} from '@/types/domain';

function formatClockReadout(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function QuizSessionPage() {
  const { t, language } = useTranslation();
  const isHindiContent = language === 'hi';
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{
    subjectId?: string;
    attemptId?: string;
    quizId?: string;
  }>();
  const resolvedAttemptId = params.attemptId ?? params.quizId ?? '';
  const isSubjectsFlow =
    location.pathname.startsWith('/app/subjects') && Boolean(params.subjectId);
  const resultsBaseUrl = isSubjectsFlow
    ? `/app/subjects/${encodeURIComponent(params.subjectId!)}/practice/results`
    : `${ROUTES.league}/results`;
  const backUrl = isSubjectsFlow
    ? `/app/subjects/${encodeURIComponent(params.subjectId!)}/practice`
    : ROUTES.practice;
  const backLabel = isSubjectsFlow
    ? t('practice.discovery.backToSubject')
    : t('practice.discovery.backToArena');

  const activeAttempt = usePracticeStore((s) => s.activeAttempt);
  const loadAttemptById = usePracticeStore((s) => s.loadAttemptById);
  const saveAnswer = usePracticeStore((s) => s.saveAnswer);
  const clearAnswer = usePracticeStore((s) => s.clearAnswer);
  const checkImmediateAnswer = usePracticeStore((s) => s.checkImmediateAnswer);
  const toggleMarkForReview = usePracticeStore((s) => s.toggleMarkForReview);
  const revealHint = usePracticeStore((s) => s.revealHint);
  const navigateQuestion = usePracticeStore((s) => s.navigateQuestion);
  const togglePauseAttempt = usePracticeStore((s) => s.togglePauseAttempt);
  const heartbeatAttempt = usePracticeStore((s) => s.heartbeatAttempt);
  const takeOverAttemptInCurrentTab = usePracticeStore(
    (s) => s.takeOverAttemptInCurrentTab,
  );
  const submitAttempt = usePracticeStore((s) => s.submitAttempt);

  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const toggleSaveQuestion = useRevisionStore((s) => s.toggleSaveQuestion);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);

  const [isLoadingAttempt, setIsLoadingAttempt] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [navigatorOpenMobile, setNavigatorOpenMobile] = useState(false);

  const questionEnteredAtRef = useRef<number>(Date.now());
  const autoSubmittedRef = useRef<boolean>(false);

  useEffect(() => {
    let mounted = true;
    async function init() {
      setIsLoadingAttempt(true);
      autoSubmittedRef.current = false;
      const loaded = await loadAttemptById(resolvedAttemptId);
      await hydrateRevision();
      if (mounted) {
        setIsLoadingAttempt(false);
        questionEnteredAtRef.current = Date.now();
        if (
          loaded &&
          (loaded.status === 'completed' || loaded.status === 'expired')
        ) {
          navigate(`${resultsBaseUrl}/${loaded.id}`, { replace: true });
        }
      }
    }
    if (resolvedAttemptId) {
      void init();
    }
    return () => {
      mounted = false;
    };
  }, [
    resolvedAttemptId,
    resultsBaseUrl,
    loadAttemptById,
    hydrateRevision,
    navigate,
  ]);

  // Subscribe to multi-tab updates
  useEffect(() => {
    if (!resolvedAttemptId) return;
    return quizTabCoordinator.subscribe((event) => {
      if (
        event.attemptId === '*' ||
        event.attemptId === resolvedAttemptId
      ) {
        void loadAttemptById(resolvedAttemptId);
      }
    });
  }, [resolvedAttemptId, loadAttemptById]);

  // Timestamp-based display refresh & visibilitychange/focus listeners
  useEffect(() => {
    if (!activeAttempt) return;
    if (
      activeAttempt.status === 'completed' ||
      activeAttempt.status === 'expired'
    ) {
      return;
    }

    const tick = () => setNowMs(Date.now());
    const interval = window.setInterval(tick, 250);
    const heartbeat = window.setInterval(() => {
      void heartbeatAttempt(activeAttempt.id);
    }, 5000);

    const handleVisibilityOrFocus = () => {
      setNowMs(Date.now());
    };
    window.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(interval);
      window.clearInterval(heartbeat);
      window.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [activeAttempt, heartbeatAttempt]);

  const timerSnapshot = useMemo(() => {
    if (!activeAttempt) return null;
    return computeQuizTimerSnapshot(activeAttempt.timer, nowMs);
  }, [activeAttempt, nowMs]);

  // Automatic submission when countdown reaches zero
  useEffect(() => {
    if (
      !activeAttempt ||
      !timerSnapshot ||
      autoSubmittedRef.current ||
      activeAttempt.status === 'completed' ||
      activeAttempt.status === 'expired'
    ) {
      return;
    }

    if (
      timerSnapshot.timingMode === 'timed' &&
      timerSnapshot.isExpired
    ) {
      autoSubmittedRef.current = true;
      const elapsedDelta = Math.max(
        0,
        Date.now() - questionEnteredAtRef.current,
      );
      void submitAttempt({
        attemptId: activeAttempt.id,
        expiredByTimer: true,
        elapsedOnCurrentQuestionMs: elapsedDelta,
      }).then((finalized) => {
        notify.warning(t('practice.session.timeExpiredToast'));
        if (finalized) {
          navigate(`${resultsBaseUrl}/${finalized.id}`, { replace: true });
        }
      });
    }
  }, [
    activeAttempt,
    timerSnapshot,
    submitAttempt,
    navigate,
    resultsBaseUrl,
    t,
  ]);

  const setEngagementContext = useEngagementContextStore(
    (s) => s.setEngagementContext,
  );
  const clearEngagementContext = useEngagementContextStore(
    (s) => s.clearEngagementContext,
  );

  useEffect(() => {
    const total = activeAttempt?.questionSnapshots.length ?? 0;
    const idx =
      total > 0
        ? Math.min(Math.max(0, activeAttempt!.currentQuestionIndex), total - 1)
        : 0;
    const snap = total > 0 ? activeAttempt!.questionSnapshots[idx] : null;
    const completedOrPaused =
      !activeAttempt ||
      activeAttempt.status === 'completed' ||
      activeAttempt.status === 'expired' ||
      activeAttempt.status === 'paused';

    setEngagementContext({
      route: location.pathname,
      sourceType: 'practice',
      subjectId: params.subjectId ?? null,
      taxonomySubjectId:
        snap?.subjectId ?? activeAttempt?.config.subjectIds?.[0] ?? null,
      topicId: snap?.topicId ?? activeAttempt?.config.topicId ?? null,
      questionId: snap?.questionId ?? null,
      isLoading: isLoadingAttempt && !activeAttempt,
      isPostSubmitSummary: completedOrPaused,
    });
  }, [
    location.pathname,
    params.subjectId,
    activeAttempt,
    isLoadingAttempt,
    setEngagementContext,
  ]);

  useEffect(() => {
    return () => {
      clearEngagementContext(location.pathname);
    };
  }, [clearEngagementContext, location.pathname]);

  if (isLoadingAttempt && !activeAttempt) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </PageContainer>
    );
  }

  if (!activeAttempt || activeAttempt.id !== resolvedAttemptId) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <EmptyState
          icon={<HelpCircle className="size-6" />}
          title={t('errors.notFound')}
          description={backLabel}
          primaryAction={
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(backUrl)}
            >
              {backLabel}
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const totalQuestions = activeAttempt.questionSnapshots.length;
  const currentIndex = Math.min(
    Math.max(0, activeAttempt.currentQuestionIndex),
    totalQuestions - 1,
  );
  const currentSnapshot = activeAttempt.questionSnapshots[currentIndex];
  const currentItemState = activeAttempt.itemStates[currentSnapshot.questionId];
  const isOwnerTab =
    !activeAttempt.timer.ownerTabId ||
    activeAttempt.timer.ownerTabId === getQuizTabId();
  const isPaused = activeAttempt.status === 'paused';

  const paletteCounts = activeAttempt.questionSnapshots.reduce(
    (acc, snap) => {
      const st = getQuestionPaletteState(
        activeAttempt.itemStates[snap.questionId],
      );
      acc[st] += 1;
      if (
        isQuestionResponseAttempted(
          activeAttempt.itemStates[snap.questionId]?.response,
        )
      ) {
        acc.totalAnswered += 1;
      }
      if (activeAttempt.itemStates[snap.questionId]?.markedForReview) {
        acc.totalReview += 1;
      }
      return acc;
    },
    {
      not_visited: 0,
      visited_unanswered: 0,
      answered: 0,
      marked_for_review: 0,
      answered_marked_for_review: 0,
      totalAnswered: 0,
      totalReview: 0,
    },
  );

  const unansweredCount = totalQuestions - paletteCounts.totalAnswered;
  const progressPct = Math.round(
    (paletteCounts.totalAnswered / Math.max(1, totalQuestions)) * 100,
  );

  function consumeQuestionElapsedDelta(): number {
    const now = Date.now();
    const delta = Math.max(0, now - questionEnteredAtRef.current);
    questionEnteredAtRef.current = now;
    return isPaused ? 0 : delta;
  }

  async function handleSelectResponse(nextResponse: StudentQuestionResponseValue) {
    if (!activeAttempt || !isOwnerTab || isPaused) return;
    const delta = consumeQuestionElapsedDelta();
    await saveAnswer({
      attemptId: activeAttempt.id,
      questionId: currentSnapshot.questionId,
      response: nextResponse,
      elapsedOnQuestionMs: delta,
    });
  }

  async function handleClearCurrentResponse() {
    if (!activeAttempt || !isOwnerTab || isPaused) return;
    const delta = consumeQuestionElapsedDelta();
    await clearAnswer({
      attemptId: activeAttempt.id,
      questionId: currentSnapshot.questionId,
      elapsedOnQuestionMs: delta,
    });
  }

  async function handleGoToQuestion(targetIdx: number) {
    if (!activeAttempt || !isOwnerTab || isPaused) return;
    const delta = consumeQuestionElapsedDelta();
    await navigateQuestion({
      attemptId: activeAttempt.id,
      nextIndex: targetIdx,
      elapsedOnCurrentQuestionMs: delta,
    });
    setNavigatorOpenMobile(false);
  }

  async function handleFinalSubmit() {
    if (!activeAttempt) return;
    const delta = consumeQuestionElapsedDelta();
    const submitted = await submitAttempt({
      attemptId: activeAttempt.id,
      expiredByTimer: false,
      elapsedOnCurrentQuestionMs: delta,
    });
    setSubmitModalOpen(false);
    if (submitted) {
      navigate(`${resultsBaseUrl}/${submitted.id}`, { replace: true });
    }
  }

  const showImmediateFeedbackCard =
    activeAttempt.config.feedbackMode === 'immediate' &&
    Boolean(currentItemState?.immediateChecked && currentItemState?.evaluation);

  return (
    <PageContainer
      data-testid="quiz-session-page"
      className="flex flex-col gap-5"
    >
      {/* Multi-Tab Ownership Warning */}
      {!isOwnerTab ? (
        <Card
          data-testid="quiz-other-tab-banner"
          className="border-warning/40 bg-warning/10"
        >
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-foreground">
              <ShieldAlert className="size-4 text-warning" />
              <span>{t('practice.session.otherTabBanner')}</span>
            </div>
            <Button
              type="button"
              size="xs"
              data-testid="quiz-take-over-button"
              onClick={() =>
                void takeOverAttemptInCurrentTab(activeAttempt.id)
              }
            >
              {t('practice.session.takeOverBtn')}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* Clock Anomaly Notice */}
      {timerSnapshot?.hasClockAnomaly ? (
        <div
          data-testid="quiz-clock-anomaly-banner"
          className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-4 py-2.5 text-xs text-warning"
        >
          <AlertTriangle className="size-4 shrink-0" />
          <span>{timerSnapshot.clockAnomalyNote}</span>
        </div>
      ) : null}

      {/* 5.A Quiz Header */}
      <Card data-testid="quiz-session-header">
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
                  {activeAttempt.config.title}
                </h1>
                <Badge variant="primary">
                  {t('practice.session.questionCounter')
                    .replace('{current}', String(currentIndex + 1))
                    .replace('{total}', String(totalQuestions))}
                </Badge>
              </div>
              <span className="text-xs text-foreground-soft">
                {isHindiContent && currentSnapshot.topicNameHi
                  ? currentSnapshot.topicNameHi
                  : currentSnapshot.topicName}
                {currentSnapshot.subtopicName
                  ? ` · ${currentSnapshot.subtopicName}`
                  : ''}
              </span>
            </div>

            {/* Timer & Session Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              {timerSnapshot?.timingMode === 'timed' &&
              timerSnapshot.remainingMs !== null ? (
                <div
                  data-testid="quiz-countdown-timer"
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-extrabold numeric-tabular',
                    timerSnapshot.remainingMs <= 60_000
                      ? 'border-warning/50 bg-warning/10 text-warning'
                      : 'border-primary/30 bg-primary/10 text-primary',
                  )}
                >
                  <Clock className="size-4" />
                  <span>
                    {t('practice.session.timeRemaining')}:{' '}
                    {formatClockReadout(timerSnapshot.remainingMs)}
                  </span>
                </div>
              ) : (
                <div
                  data-testid="quiz-elapsed-timer"
                  className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-1.5 font-mono text-xs font-semibold text-foreground-soft numeric-tabular"
                >
                  <Clock className="size-3.5 text-primary" />
                  <span>
                    {t('practice.session.elapsedTime')}:{' '}
                    {formatClockReadout(timerSnapshot?.elapsedActiveMs ?? 0)}
                  </span>
                </div>
              )}

              {activeAttempt.timer.pausePolicy === 'allowed' ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  data-testid="quiz-pause-resume-button"
                  leadingIcon={
                    isPaused ? (
                      <Play className="size-3.5" />
                    ) : (
                      <Pause className="size-3.5" />
                    )
                  }
                  onClick={() =>
                    void togglePauseAttempt({
                      attemptId: activeAttempt.id,
                      paused: !isPaused,
                    })
                  }
                >
                  {isPaused
                    ? t('practice.session.resumeBtn')
                    : t('practice.session.pauseBtn')}
                </Button>
              ) : null}

              <Button
                type="button"
                size="sm"
                variant="ghost"
                data-testid="quiz-exit-button"
                onClick={() => navigate(backUrl)}
              >
                {t('practice.session.exitAndSaveBtn')}
              </Button>

              <Button
                type="button"
                size="sm"
                variant="primary"
                data-testid="quiz-open-submit-dialog-button"
                leadingIcon={<Send className="size-3.5" />}
                onClick={() => setSubmitModalOpen(true)}
              >
                {t('practice.session.submitQuizBtn')}
              </Button>
            </div>
          </div>

          <ProgressBar
            label={t('practice.session.questionCounter')
              .replace('{current}', String(paletteCounts.totalAnswered))
              .replace('{total}', String(totalQuestions))}
            value={progressPct}
            max={100}
            size="sm"
            tone="primary"
            valueText={`${paletteCounts.totalAnswered}/${totalQuestions} answered`}
          />
        </CardContent>
      </Card>

      {/* Main Layout: Question Card + Question Navigator Sidebar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left 8 Columns: Question Display & Controls */}
        <div className="flex flex-col gap-4 lg:col-span-8">
          {isPaused ? (
            <Card data-testid="quiz-paused-overlay">
              <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
                <Pause className="size-10 text-primary" />
                <p className="max-w-md font-heading text-base font-bold text-foreground">
                  {t('practice.session.pausedBanner')}
                </p>
                <Button
                  type="button"
                  size="default"
                  leadingIcon={<Play className="size-4" />}
                  onClick={() =>
                    void togglePauseAttempt({
                      attemptId: activeAttempt.id,
                      paused: false,
                    })
                  }
                >
                  {t('practice.session.resumeBtn')}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card data-testid="quiz-question-card">
              <CardContent className="flex flex-col gap-5 p-5 sm:p-6">
                {/* Question Metadata Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">
                      Q{currentIndex + 1} ·{' '}
                      {currentSnapshot.type.replace(/_/g, ' ')}
                    </Badge>
                    <Badge
                      variant={
                        currentSnapshot.difficulty === 'hard'
                          ? 'warning'
                          : currentSnapshot.difficulty === 'medium'
                            ? 'default'
                            : 'success'
                      }
                    >
                      {currentSnapshot.difficulty.toUpperCase()}
                    </Badge>
                    <Badge variant="outline">
                      {isHindiContent ? 'हिंदी' : 'English'}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <Badge variant="success">
                      {t('practice.session.marksBadge').replace(
                        '{marks}',
                        String(currentSnapshot.marks),
                      )}
                    </Badge>
                    <Badge variant="outline">
                      {currentSnapshot.negativeMarks > 0
                        ? t('practice.session.negativeMarksBadge').replace(
                            '{neg}',
                            String(currentSnapshot.negativeMarks),
                          )
                        : t('practice.session.noNegativeBadge')}
                    </Badge>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      data-testid="quiz-save-bookmark-button"
                      onClick={() =>
                        void toggleSaveQuestion({
                          snapshot: currentSnapshot,
                          sourceAttemptId: activeAttempt.id,
                        })
                      }
                      className="h-7 px-2 text-xs"
                    >
                      <Bookmark
                        className={cn(
                          'mr-1 size-3.5',
                          savedQuestions.some(
                            (s) =>
                              !s.archivedAt &&
                              s.sourceQuestionId === currentSnapshot.questionId,
                          ) && 'fill-primary text-primary',
                        )}
                      />
                      {savedQuestions.some(
                        (s) =>
                          !s.archivedAt &&
                          s.sourceQuestionId === currentSnapshot.questionId,
                      )
                        ? 'Saved'
                        : 'Save'}
                    </Button>
                  </div>
                </div>

                {/* Question Statement (Controlled by Website Language Selector: en -> EN, hi -> HI, hinglish -> EN) */}
                <div
                  lang={isHindiContent ? 'hi' : 'en'}
                  data-testid="quiz-question-statement"
                  className="whitespace-pre-wrap text-base font-semibold leading-relaxed text-foreground sm:text-lg"
                >
                  {isHindiContent && currentSnapshot.statementHi
                    ? currentSnapshot.statementHi
                    : currentSnapshot.statement}
                </div>

                {/* Optional Mathematical / LaTeX Expression */}
                {currentSnapshot.latexExpression ? (
                  <div
                    data-testid="quiz-question-latex"
                    className="overflow-x-auto rounded-xl border border-border bg-background/80 px-4 py-3 font-mono text-sm text-foreground"
                  >
                    {currentSnapshot.latexExpression}
                  </div>
                ) : null}

                {/* Optional Question Media */}
                {currentSnapshot.mediaUrl ? (
                  <div className="overflow-hidden rounded-xl border border-border bg-background p-2">
                    <img
                      src={currentSnapshot.mediaUrl}
                      alt={
                        currentSnapshot.mediaAlt ||
                        `Diagram for question ${currentIndex + 1}`
                      }
                      className="max-h-72 w-auto rounded-lg object-contain"
                    />
                  </div>
                ) : null}

                {/* Type-Specific Answer Input */}
                <div className="flex flex-col gap-3 pt-1">
                  {/* 1. Single Choice */}
                  {currentSnapshot.type === 'single_choice' ? (
                    <div
                      role="radiogroup"
                      aria-label="Single choice options"
                      className="flex flex-col gap-2.5"
                    >
                      {currentSnapshot.options.map((opt, oIdx) => {
                        const selectedId =
                          currentItemState?.response?.kind === 'single_choice'
                            ? currentItemState.response.selectedOptionId
                            : null;
                        const isSelected = selectedId === opt.id;
                        const letter = String.fromCharCode(65 + oIdx);

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            disabled={!isOwnerTab}
                            data-testid={`quiz-option-${opt.id}`}
                            onClick={() =>
                              void handleSelectResponse({
                                kind: 'single_choice',
                                selectedOptionId: opt.id,
                              })
                            }
                            className={cn(
                              'flex items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-all',
                              isSelected
                                ? 'border-primary bg-primary/10 font-semibold text-foreground shadow-sm'
                                : 'border-border bg-background text-foreground hover:border-border-strong',
                            )}
                          >
                            <span
                              className={cn(
                                'flex size-6 shrink-0 items-center justify-center rounded-lg border text-xs font-bold',
                                isSelected
                                  ? 'border-primary bg-primary text-primary-foreground'
                                  : 'border-border bg-surface text-foreground-soft',
                              )}
                            >
                              {letter}
                            </span>
                            <span
                              lang={isHindiContent ? 'hi' : 'en'}
                              className="pt-0.5 leading-relaxed"
                            >
                              {isHindiContent && opt.textHi
                                ? opt.textHi
                                : opt.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  {/* 2. Multiple Select */}
                  {currentSnapshot.type === 'multiple_select' ? (
                    <div className="flex flex-col gap-2.5">
                      <p className="text-xs font-medium text-foreground-soft">
                        {t('practice.session.multipleSelectHint')}
                      </p>
                      {currentSnapshot.options.map((opt, oIdx) => {
                        const selectedIds =
                          currentItemState?.response?.kind === 'multiple_select'
                            ? currentItemState.response.selectedOptionIds
                            : [];
                        const isSelected = selectedIds.includes(opt.id);
                        const letter = String.fromCharCode(65 + oIdx);

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="checkbox"
                            aria-checked={isSelected}
                            disabled={!isOwnerTab}
                            data-testid={`quiz-option-${opt.id}`}
                            onClick={() => {
                              const nextIds = isSelected
                                ? selectedIds.filter((id) => id !== opt.id)
                                : [...selectedIds, opt.id];
                              void handleSelectResponse({
                                kind: 'multiple_select',
                                selectedOptionIds: nextIds,
                              });
                            }}
                            className={cn(
                              'flex items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-all',
                              isSelected
                                ? 'border-primary bg-primary/10 font-semibold text-foreground shadow-sm'
                                : 'border-border bg-background text-foreground hover:border-border-strong',
                            )}
                          >
                            <span
                              className={cn(
                                'flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold',
                                isSelected
                                  ? 'border-primary bg-primary text-primary-foreground'
                                  : 'border-border bg-surface text-foreground-soft',
                              )}
                            >
                              {letter}
                            </span>
                            <span
                              lang={currentSnapshot.language}
                              className="pt-0.5 leading-relaxed"
                            >
                              {opt.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  {/* 3. True / False */}
                  {currentSnapshot.type === 'true_false' ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {[
                        { value: true, label: 'True / सही' },
                        { value: false, label: 'False / गलत' },
                      ].map((choice) => {
                        const selectedBool =
                          currentItemState?.response?.kind === 'true_false'
                            ? currentItemState.response.selectedBoolean
                            : null;
                        const isSelected = selectedBool === choice.value;

                        return (
                          <button
                            key={String(choice.value)}
                            type="button"
                            disabled={!isOwnerTab}
                            data-testid={`quiz-tf-${String(choice.value)}`}
                            onClick={() =>
                              void handleSelectResponse({
                                kind: 'true_false',
                                selectedBoolean: choice.value,
                              })
                            }
                            className={cn(
                              'flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-bold transition-all',
                              isSelected
                                ? 'border-primary bg-primary/15 text-primary shadow-sm'
                                : 'border-border bg-background text-foreground hover:border-border-strong',
                            )}
                          >
                            {choice.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  {/* 4. Numerical */}
                  {currentSnapshot.type === 'numerical' ? (
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          type="number"
                          step="any"
                          disabled={!isOwnerTab}
                          data-testid="quiz-numerical-input"
                          placeholder={t(
                            'practice.session.numericalPlaceholder',
                          )}
                          value={
                            currentItemState?.response?.kind === 'numerical'
                              ? currentItemState.response.rawInput
                              : ''
                          }
                          onChange={(e) => {
                            const raw = e.target.value;
                            const parsed =
                              raw.trim() === '' ? null : Number(raw);
                            void handleSelectResponse({
                              kind: 'numerical',
                              rawInput: raw,
                              numericValue:
                                parsed !== null && Number.isFinite(parsed)
                                  ? parsed
                                  : null,
                            });
                          }}
                          className="max-w-xs font-mono text-base numeric-tabular"
                        />
                        {currentSnapshot.answerSnapshot.kind === 'numerical' &&
                        currentSnapshot.answerSnapshot.unit ? (
                          <Badge variant="outline">
                            Unit: {currentSnapshot.answerSnapshot.unit}
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {/* 5. Fill in the Blank */}
                  {currentSnapshot.type === 'fill_blank' ? (
                    <div className="flex flex-col gap-2">
                      <Input
                        type="text"
                        disabled={!isOwnerTab}
                        data-testid="quiz-fill-blank-input"
                        placeholder={t('practice.session.fillBlankPlaceholder')}
                        value={
                          currentItemState?.response?.kind === 'fill_blank'
                            ? currentItemState.response.textValue
                            : ''
                        }
                        onChange={(e) =>
                          void handleSelectResponse({
                            kind: 'fill_blank',
                            textValue: e.target.value,
                          })
                        }
                        className="max-w-md text-sm"
                      />
                    </div>
                  ) : null}

                  {/* 6. Short Answer */}
                  {currentSnapshot.type === 'short_answer' ? (
                    <div className="flex flex-col gap-2">
                      <Textarea
                        rows={4}
                        disabled={!isOwnerTab}
                        data-testid="quiz-short-answer-input"
                        placeholder={t(
                          'practice.session.shortAnswerPlaceholder',
                        )}
                        value={
                          currentItemState?.response?.kind === 'short_answer'
                            ? currentItemState.response.textValue
                            : ''
                        }
                        onChange={(e) =>
                          void handleSelectResponse({
                            kind: 'short_answer',
                            textValue: e.target.value,
                          })
                        }
                      />
                      <p className="text-xs text-foreground-subtle">
                        {t('practice.session.shortAnswerNotice')}
                      </p>
                    </div>
                  ) : null}
                </div>

                {/* Optional Hint Section (Hidden until requested; never reveals correct answer) */}
                {currentSnapshot.hintText ? (
                  <div className="pt-1">
                    {currentItemState?.hintRevealed ? (
                      <div
                        data-testid="quiz-revealed-hint"
                        className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs text-foreground"
                      >
                        <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
                        <div>
                          <span className="font-bold text-primary">
                            {t('practice.session.hintTitle')}:{' '}
                          </span>
                          <span>{currentSnapshot.hintText}</span>
                        </div>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        data-testid="quiz-show-hint-button"
                        leadingIcon={<Lightbulb className="size-3.5" />}
                        onClick={() =>
                          void revealHint({
                            attemptId: activeAttempt.id,
                            questionId: currentSnapshot.questionId,
                          })
                        }
                      >
                        {t('practice.session.showHintBtn')}
                      </Button>
                    )}
                  </div>
                ) : null}

                {/* Immediate Feedback Card (when feedbackMode === 'immediate' and checked) */}
                {showImmediateFeedbackCard && currentItemState?.evaluation ? (
                  <div
                    data-testid="quiz-immediate-feedback-card"
                    className={cn(
                      'flex flex-col gap-3 rounded-2xl border p-4 text-xs',
                      currentItemState.evaluation.status === 'correct'
                        ? 'border-success/40 bg-success/10'
                        : currentItemState.evaluation.status ===
                            'pending_manual_review'
                          ? 'border-primary/40 bg-primary/10'
                          : 'border-warning/40 bg-warning/10',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-heading text-sm font-extrabold text-foreground">
                        {currentItemState.evaluation.status === 'correct' ? (
                          <CheckCircle2 className="size-4 text-success" />
                        ) : currentItemState.evaluation.status ===
                          'pending_manual_review' ? (
                          <HelpCircle className="size-4 text-primary" />
                        ) : (
                          <XCircle className="size-4 text-warning" />
                        )}
                        {currentItemState.evaluation.status === 'correct'
                          ? t('practice.feedback.correctTitle')
                          : currentItemState.evaluation.status ===
                              'pending_manual_review'
                            ? t('practice.feedback.manualReviewTitle')
                            : currentItemState.evaluation.status === 'incorrect'
                              ? t('practice.feedback.incorrectTitle')
                              : t('practice.feedback.unansweredTitle')}
                      </span>

                      <Badge variant="outline">
                        {currentItemState.evaluation.requiresManualReview
                          ? 'Provisional / Manual Rubric'
                          : `${currentItemState.evaluation.netMarks >= 0 ? '+' : ''}${currentItemState.evaluation.netMarks} marks`}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="rounded-lg border border-border bg-background/80 p-2.5">
                        <span className="block text-[10px] font-semibold uppercase text-foreground-subtle">
                          {t('practice.feedback.yourAnswer')}
                        </span>
                        <span className="font-semibold text-foreground">
                          {formatStudentResponseText(
                            currentSnapshot,
                            currentItemState.response,
                          )}
                        </span>
                      </div>
                      <div className="rounded-lg border border-border bg-background/80 p-2.5">
                        <span className="block text-[10px] font-semibold uppercase text-foreground-subtle">
                          {t('practice.feedback.correctAnswer')}
                        </span>
                        <span className="font-semibold text-foreground">
                          {formatCorrectAnswerText(currentSnapshot)}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-lg border border-border bg-background/80 p-3">
                      <span className="block text-[10px] font-semibold uppercase text-foreground-subtle">
                        {t('practice.feedback.explanation')}
                      </span>
                      <p
                        lang={isHindiContent ? 'hi' : 'en'}
                        className="mt-1 whitespace-pre-wrap text-foreground"
                      >
                        {isHindiContent && currentSnapshot.explanationHi
                          ? currentSnapshot.explanationHi
                          : currentSnapshot.explanation}
                      </p>
                      {currentSnapshot.solutionSteps ? (
                        <div className="mt-2 border-t border-border pt-2">
                          <span className="block text-[10px] font-semibold uppercase text-foreground-subtle">
                            {t('practice.feedback.solutionSteps')}
                          </span>
                          <p className="mt-1 whitespace-pre-wrap font-mono text-[11px] text-foreground-soft">
                            {isHindiContent && currentSnapshot.solutionStepsHi
                              ? currentSnapshot.solutionStepsHi
                              : currentSnapshot.solutionSteps}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {/* 5.E Question Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={currentIndex === 0 || !isOwnerTab}
                      data-testid="quiz-prev-button"
                      leadingIcon={<ArrowLeft className="size-4" />}
                      onClick={() => void handleGoToQuestion(currentIndex - 1)}
                    >
                      {t('practice.session.previousQuestion')}
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant={
                        currentItemState?.markedForReview
                          ? 'secondary'
                          : 'outline'
                      }
                      disabled={!isOwnerTab}
                      data-testid="quiz-mark-review-button"
                      leadingIcon={<Bookmark className="size-3.5" />}
                      onClick={() =>
                        void toggleMarkForReview({
                          attemptId: activeAttempt.id,
                          questionId: currentSnapshot.questionId,
                        })
                      }
                    >
                      {currentItemState?.markedForReview
                        ? t('practice.session.unmarkReview')
                        : t('practice.session.markForReview')}
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={
                        !isOwnerTab ||
                        !isQuestionResponseAttempted(currentItemState?.response)
                      }
                      data-testid="quiz-clear-response-button"
                      leadingIcon={<Eraser className="size-3.5" />}
                      onClick={() => void handleClearCurrentResponse()}
                    >
                      {t('practice.session.clearResponse')}
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeAttempt.config.feedbackMode === 'immediate' ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={
                          !isOwnerTab ||
                          !isQuestionResponseAttempted(
                            currentItemState?.response,
                          )
                        }
                        data-testid="quiz-check-immediate-button"
                        leadingIcon={<CheckCircle2 className="size-3.5" />}
                        onClick={() =>
                          void checkImmediateAnswer({
                            attemptId: activeAttempt.id,
                            questionId: currentSnapshot.questionId,
                          })
                        }
                      >
                        {t('practice.session.checkAnswerBtn')}
                      </Button>
                    ) : null}

                    {currentIndex < totalQuestions - 1 ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={!isOwnerTab}
                        data-testid="quiz-next-button"
                        trailingIcon={<ArrowRight className="size-4" />}
                        onClick={() =>
                          void handleGoToQuestion(currentIndex + 1)
                        }
                      >
                        {t('practice.session.saveAndNext')}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        data-testid="quiz-last-question-submit-button"
                        leadingIcon={<Send className="size-3.5" />}
                        onClick={() => setSubmitModalOpen(true)}
                      >
                        {t('practice.session.submitQuizBtn')}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right 4 Columns: Accessible Question Navigator Palette */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="lg:hidden">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leadingIcon={<LayoutGrid className="size-4" />}
              onClick={() => setNavigatorOpenMobile((prev) => !prev)}
              className="w-full"
            >
              {t('practice.session.navigatorTitle')} (
              {paletteCounts.totalAnswered}/{totalQuestions})
            </Button>
          </div>

          <Card
            data-testid="quiz-question-navigator"
            className={cn(
              'flex-col',
              navigatorOpenMobile ? 'flex' : 'hidden lg:flex',
            )}
          >
            <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-sm font-bold text-foreground">
                  {t('practice.session.navigatorTitle')}
                </h2>
                <Badge variant="outline">
                  {unansweredCount} {t('practice.results.unanswered')}
                </Badge>
              </div>

              {/* Palette Buttons */}
              <div className="grid grid-cols-5 gap-2">
                {activeAttempt.questionSnapshots.map((snap, idx) => {
                  const pState = getQuestionPaletteState(
                    activeAttempt.itemStates[snap.questionId],
                  );
                  const isCurrent = idx === currentIndex;
                  const stateLabel = t(
                    `practice.session.palette.${pState}` as Parameters<
                      typeof t
                    >[0],
                  );

                  return (
                    <button
                      key={snap.questionId}
                      type="button"
                      aria-label={`Question ${idx + 1}: ${stateLabel}`}
                      aria-current={isCurrent ? 'step' : undefined}
                      data-testid={`navigator-q-${idx + 1}`}
                      data-palette-state={pState}
                      onClick={() => void handleGoToQuestion(idx)}
                      className={cn(
                        'relative flex h-10 items-center justify-center rounded-xl border text-xs font-extrabold numeric-tabular transition-all',
                        getPaletteButtonClass(pState),
                        isCurrent && 'ring-2 ring-primary ring-offset-2',
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Accessible Legend with Counts */}
              <div className="grid grid-cols-1 gap-1.5 border-t border-border pt-3 text-xs">
                {(
                  [
                    'answered',
                    'visited_unanswered',
                    'marked_for_review',
                    'answered_marked_for_review',
                    'not_visited',
                  ] as QuestionPaletteState[]
                ).map((st) => (
                  <div
                    key={st}
                    className="flex items-center justify-between text-foreground-soft"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          'inline-block size-3 rounded-sm border',
                          getPaletteButtonClass(st),
                        )}
                      />
                      <span>
                        {t(
                          `practice.session.palette.${st}` as Parameters<
                            typeof t
                          >[0],
                        )}
                      </span>
                    </span>
                    <span className="font-mono font-bold text-foreground numeric-tabular">
                      {paletteCounts[st]}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-border pt-3">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  className="w-full"
                  data-testid="navigator-submit-quiz-button"
                  leadingIcon={<Send className="size-3.5" />}
                  onClick={() => setSubmitModalOpen(true)}
                >
                  {t('practice.session.submitQuizBtn')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Submit Confirmation Dialog */}
      <Dialog open={submitModalOpen} onOpenChange={setSubmitModalOpen}>
        <DialogContent size="md" data-testid="quiz-submit-confirm-modal">
          <DialogHeader>
            <DialogTitle>{t('practice.session.submitConfirmTitle')}</DialogTitle>
            <DialogDescription>
              {t('practice.session.submitConfirmDesc')
                .replace('{answered}', String(paletteCounts.totalAnswered))
                .replace('{total}', String(totalQuestions))
                .replace('{unanswered}', String(unansweredCount))
                .replace('{review}', String(paletteCounts.totalReview))}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl border border-border bg-background p-3">
                <span className="block text-foreground-subtle">
                  {t('practice.results.attempted')}
                </span>
                <span className="font-heading text-lg font-extrabold text-success numeric-tabular">
                  {paletteCounts.totalAnswered}
                </span>
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <span className="block text-foreground-subtle">
                  {t('practice.results.unanswered')}
                </span>
                <span className="font-heading text-lg font-extrabold text-warning numeric-tabular">
                  {unansweredCount}
                </span>
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <span className="block text-foreground-subtle">
                  {t('practice.session.markForReview')}
                </span>
                <span className="font-heading text-lg font-extrabold text-primary numeric-tabular">
                  {paletteCounts.totalReview}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSubmitModalOpen(false)}
              >
                {t('practice.session.keepPracticing')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="primary"
                data-testid="confirm-submit-quiz-button"
                onClick={() => void handleFinalSubmit()}
              >
                {t('practice.session.confirmSubmitNow')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}

function getPaletteButtonClass(state: QuestionPaletteState): string {
  switch (state) {
    case 'answered':
      return 'border-success/50 bg-success/15 text-success';
    case 'answered_marked_for_review':
      return 'border-primary bg-primary/20 text-primary';
    case 'marked_for_review':
      return 'border-secondary bg-secondary/20 text-secondary';
    case 'visited_unanswered':
      return 'border-warning/50 bg-warning/15 text-warning';
    case 'not_visited':
    default:
      return 'border-border bg-background text-foreground-subtle';
  }
}
