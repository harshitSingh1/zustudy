import { hasUsableAnswer } from '@/services/league/knockoutReview';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Eye,
  Send,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  evaluateQuestionResponse,
  formatCorrectAnswerText,
  formatStudentResponseText,
  isQuestionResponseAttempted,
} from '@/services/practice/answerEvaluator';
import { useEngagementContextStore } from '@/store/useEngagementContextStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils/cn';
import type {
  EnrichedNotebookItem,
  QuizQuestionSnapshot,
  StudentQuestionResponseValue,
} from '@/types/domain';

interface SessionReviewedRecord {
  item: EnrichedNotebookItem;
  isSolvedAndRemoved: boolean;
  submittedAnswerText: string;
}

interface RevisionRecallSessionViewProps {
  items: EnrichedNotebookItem[];
  sessionTitle?: string;
  onFinishSession: () => void;
}

function getLocalizedStatement(snap: QuizQuestionSnapshot, lang: string): string {
  return lang === 'hi' && snap.statementHi ? snap.statementHi : snap.statement;
}

function getLocalizedExplanation(snap: QuizQuestionSnapshot, lang: string): string {
  return lang === 'hi' && snap.explanationHi
    ? snap.explanationHi
    : snap.explanation;
}

function getLocalizedSolutionSteps(
  snap: QuizQuestionSnapshot,
  lang: string,
): string | undefined {
  return lang === 'hi' && snap.solutionStepsHi
    ? snap.solutionStepsHi
    : snap.solutionSteps;
}

function getLocalizedSubjectName(snap: QuizQuestionSnapshot, lang: string): string {
  return lang === 'hi' && snap.subjectNameHi
    ? snap.subjectNameHi
    : snap.subjectName;
}

function getLocalizedTopicName(snap: QuizQuestionSnapshot, lang: string): string {
  return lang === 'hi' && snap.topicNameHi ? snap.topicNameHi : snap.topicName;
}

export function RevisionRecallSessionView({
  items,
  sessionTitle,
  onFinishSession,
}: RevisionRecallSessionViewProps) {
  const { t, language } = useTranslation();
  const markMastered = useRevisionStore((s) => s.markMastered);
  const recordRevisionReviewOutcome = useRevisionStore(
    (s) => s.recordRevisionReviewOutcome,
  );
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const toggleSaveQuestion = useRevisionStore((s) => s.toggleSaveQuestion);

  // Snapshot the queue order when the session begins so resolving an item
  // doesn't shift the active index mid-question
  const [sessionQueue] = useState<EnrichedNotebookItem[]>(() => [...items]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerEvaluated, setAnswerEvaluated] = useState(false);
  const [wasRevealedWithoutAttempt, setWasRevealedWithoutAttempt] =
    useState(false);
  const [currentSolvedStatus, setCurrentSolvedStatus] = useState(false);
  const [trialResponse, setTrialResponse] =
    useState<StudentQuestionResponseValue | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewedRecords, setReviewedRecords] = useState<
    SessionReviewedRecord[]
  >([]);
  const [sessionCompleted, setSessionCompleted] = useState(false);

  const currentItem = sessionQueue[currentIndex];
  const resolvedTitle = sessionTitle || t('revision.session.defaultTitle');

  const setEngagementContext = useEngagementContextStore(
    (s) => s.setEngagementContext,
  );
  const clearEngagementContext = useEngagementContextStore(
    (s) => s.clearEngagementContext,
  );

  useEffect(() => {
    const snap = currentItem?.entry.questionSnapshot;
    const isCompleted = !currentItem || sessionCompleted;
    setEngagementContext({
      route: '/app/revision',
      sourceType: 'revision',
      subjectId: currentItem?.entry.studentSubjectId ?? null,
      taxonomySubjectId:
        snap?.subjectId ?? currentItem?.entry.globalSubjectId ?? null,
      topicId: snap?.topicId ?? currentItem?.entry.topicId ?? null,
      questionId: currentItem?.entry.sourceQuestionId ?? null,
      isLoading: false,
      isPostSubmitSummary: isCompleted,
    });
  }, [currentItem, sessionCompleted, setEngagementContext]);

  useEffect(() => {
    return () => {
      clearEngagementContext('/app/revision');
    };
  }, [clearEngagementContext]);

  if (!currentItem || sessionCompleted) {
    const solvedCount = reviewedRecords.filter(
      (r) => r.isSolvedAndRemoved,
    ).length;
    const needsPracticeCount = reviewedRecords.length - solvedCount;

    return (
      <div
        data-testid="revision-session-summary"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {t('revision.due.completeTitle')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t('revision.due.completeDesc', {
                count: reviewedRecords.length,
              })}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {t('revision.session.solvedRemovedStat')}
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-900 dark:text-emerald-100">
              {solvedCount}
            </div>
          </div>

          <div className="rounded-xl border border-rose-200/70 bg-rose-50/50 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/30">
            <div className="text-xs font-medium text-rose-700 dark:text-rose-300">
              {t('revision.session.needsPracticeStat')}
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-rose-900 dark:text-rose-100">
              {needsPracticeCount}
            </div>
          </div>

          <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/50 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/30">
            <div className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
              {t('revision.session.totalReviewedStat')}
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-indigo-900 dark:text-indigo-100">
              {reviewedRecords.length}
            </div>
          </div>
        </div>

        {reviewedRecords.length > 0 ? (
          <div className="mt-5 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {t('revision.session.summaryUpdatedTitle')}
            </h3>
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {reviewedRecords.map((rec) => {
                const recSnap = rec.item.entry.questionSnapshot;
                return (
                  <div
                    key={rec.item.entry.id}
                    className="flex flex-col justify-between gap-2 p-3 text-sm sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {getLocalizedStatement(recSnap, language)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {getLocalizedSubjectName(recSnap, language)} •{' '}
                        {getLocalizedTopicName(recSnap, language)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={cn(
                          'rounded-md px-2.5 py-1 font-semibold',
                          rec.isSolvedAndRemoved
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                        )}
                      >
                        {rec.isSolvedAndRemoved
                          ? t('revision.session.removedBadge')
                          : t('revision.session.keptBadge')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex justify-end">
          <Button
            type="button"
            variant="primary"
            data-testid="revision-session-finish-btn"
            onClick={onFinishSession}
          >
            {t('revision.due.backToCentre')}
          </Button>
        </div>
      </div>
    );
  }

  const snap = currentItem.entry.questionSnapshot;
  const isSaved = savedQuestions.some(
    (s) => s.sourceQuestionId === snap.questionId && !s.archivedAt,
  );
  const hasAttempted = isQuestionResponseAttempted(trialResponse);
  const answerReady = hasUsableAnswer(snap);
  const trialEval = trialResponse && answerReady
    ? evaluateQuestionResponse(snap, trialResponse)
    : null;

  const evaluateAndRecord = async (revealOnly: boolean) => {
    if (isSubmitting || answerEvaluated || !answerReady) return;
    setIsSubmitting(true);
    try {
      const attempted = !revealOnly && isQuestionResponseAttempted(trialResponse);
      const evaluation = attempted
        ? evaluateQuestionResponse(snap, trialResponse)
        : null;
      const isCorrect = Boolean(evaluation?.isCorrect);

      if (isCorrect) {
        // User answered correctly: remove from Mistake Notebook / Revision!
        await markMastered(currentItem.entry.sourceQuestionId);
      } else {
        // Keep in Mistake Notebook for future revision
        await recordRevisionReviewOutcome({
          sourceQuestionId: currentItem.entry.sourceQuestionId,
          outcome: 'did_not_remember',
        });
      }

      setCurrentSolvedStatus(isCorrect);
      setWasRevealedWithoutAttempt(!attempted);
      setAnswerEvaluated(true);
      setReviewedRecords((prev) => [
        ...prev,
        {
          item: currentItem,
          isSolvedAndRemoved: isCorrect,
          submittedAnswerText: formatStudentResponseText(
            snap,
            trialResponse,
            language,
          ),
        },
      ]);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdvanceNext = () => {
    if (currentIndex + 1 >= sessionQueue.length) {
      setSessionCompleted(true);
    } else {
      setCurrentIndex((idx) => idx + 1);
      setAnswerEvaluated(false);
      setWasRevealedWithoutAttempt(false);
      setCurrentSolvedStatus(false);
      setTrialResponse(null);
    }
  };

  if (!answerReady) return <div className="rounded-xl border border-border bg-surface p-5 space-y-3"><p role="status">{language==='hi'?'इस प्रश्न का सही उत्तर अभी उपलब्ध नहीं है।':'The verified answer is not available yet. Reopen Knockout history to reload it.'}</p><Button onClick={handleAdvanceNext}>{language==='hi'?'आगे बढ़ें':'Skip question'}</Button><Button variant="outline" onClick={onFinishSession}>{t('revision.due.exitSession')}</Button></div>;
  const solutionStepsText = getLocalizedSolutionSteps(snap, language);
  const difficultyLabel =
    snap.difficulty === 'easy'
      ? t('revision.filter.easy')
      : snap.difficulty === 'hard'
        ? t('revision.filter.hard')
        : t('revision.filter.medium');

  return (
    <div
      data-testid="revision-active-recall-session"
      className="space-y-4 rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-xs dark:border-indigo-900/60 dark:bg-slate-900"
    >
      {/* Top Progress Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {resolvedTitle}
          </span>
          <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {t('revision.due.questionOf', {
              current: currentIndex + 1,
              total: sessionQueue.length,
            })}{' '}
            • {getLocalizedSubjectName(snap, language)} –{' '}
            {getLocalizedTopicName(snap, language)}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {t('revision.mistakes.timesMistaken', {
              count: currentItem.entry.mistakeCount,
            })}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              void toggleSaveQuestion({
                snapshot: snap,
                sourceAttemptId: currentItem.entry.sourceAttemptId,
              })
            }
          >
            <Bookmark
              className={cn(
                'mr-1 h-4 w-4',
                isSaved && 'fill-purple-600 text-purple-600',
              )}
            />
            {isSaved ? t('revision.action.saved') : t('revision.action.save')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onFinishSession}
          >
            {t('revision.due.exitSession')}
          </Button>
        </div>
      </div>

      {/* Question Stem */}
      <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold uppercase text-indigo-600 dark:text-indigo-400">
            {snap.type.replace(/_/g, ' ')}
          </span>
          <span>•</span>
          <span className="capitalize">{difficultyLabel}</span>
          {snap.subtopicName ? (
            <>
              <span>•</span>
              <span>{snap.subtopicName}</span>
            </>
          ) : null}
        </div>
        <p
          data-testid="revision-recall-question-stem"
          className="mt-2 text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100"
        >
          {getLocalizedStatement(snap, language)}
        </p>
      </div>

      {/* Interactive Recall Input across all 6 question types */}
      <div className="space-y-2.5">
        <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {t('revision.session.promptInstruction')}
        </div>

        {snap.type === 'single_choice' ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {snap.options.map((opt, idx) => {
              const selected =
                trialResponse?.kind === 'single_choice' &&
                trialResponse.selectedOptionId === opt.id;
              const isCorrectOpt =
                answerEvaluated &&
                snap.answerSnapshot.kind === 'single_choice' &&
                snap.answerSnapshot.correctOptionId === opt.id;
              const isWrongSelected =
                answerEvaluated && selected && !isCorrectOpt;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={answerEvaluated}
                  onClick={() =>
                    setTrialResponse({
                      kind: 'single_choice',
                      selectedOptionId: opt.id,
                    })
                  }
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border p-3 text-left text-sm transition-colors',
                    isCorrectOpt
                      ? 'border-emerald-500 bg-emerald-50/80 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100'
                      : isWrongSelected
                        ? 'border-rose-500 bg-rose-50/80 text-rose-950 dark:border-rose-500 dark:bg-rose-950/40 dark:text-rose-100'
                        : selected
                          ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-indigo-100'
                          : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60',
                  )}
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-300 text-xs font-semibold dark:border-slate-700">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>
                    {language === 'hi' && opt.textHi ? opt.textHi : opt.text}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {snap.type === 'multiple_select' ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {snap.options.map((opt, idx) => {
              const currentIds =
                trialResponse?.kind === 'multiple_select'
                  ? trialResponse.selectedOptionIds
                  : [];
              const selected = currentIds.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={answerEvaluated}
                  onClick={() => {
                    const nextIds = selected
                      ? currentIds.filter((id) => id !== opt.id)
                      : [...currentIds, opt.id];
                    setTrialResponse({
                      kind: 'multiple_select',
                      selectedOptionIds: nextIds,
                    });
                  }}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border p-3 text-left text-sm transition-colors',
                    selected
                      ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-indigo-100'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60',
                  )}
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-300 text-xs font-semibold dark:border-slate-700">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>
                    {language === 'hi' && opt.textHi ? opt.textHi : opt.text}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {snap.type === 'true_false' ? (
          <div className="flex gap-3">
            {[true, false].map((val) => {
              const selected =
                trialResponse?.kind === 'true_false' &&
                trialResponse.selectedBoolean === val;
              return (
                <button
                  key={String(val)}
                  type="button"
                  disabled={answerEvaluated}
                  onClick={() =>
                    setTrialResponse({
                      kind: 'true_false',
                      selectedBoolean: val,
                    })
                  }
                  className={cn(
                    'rounded-xl border px-5 py-2.5 text-sm font-medium transition-colors',
                    selected
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-indigo-100'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900',
                  )}
                >
                  {val
                    ? t('revision.session.trueLabel')
                    : t('revision.session.falseLabel')}
                </button>
              );
            })}
          </div>
        ) : null}

        {snap.type === 'numerical' ? (
          <input
            type="number"
            step="any"
            disabled={answerEvaluated}
            placeholder={t('revision.session.numericalPlaceholder')}
            value={
              trialResponse?.kind === 'numerical' ? trialResponse.rawInput : ''
            }
            onChange={(e) => {
              const raw = e.target.value;
              const num = raw.trim() === '' ? null : Number(raw);
              setTrialResponse({
                kind: 'numerical',
                rawInput: raw,
                numericValue:
                  num !== null && Number.isFinite(num) ? num : null,
              });
            }}
            className="w-full max-w-xs rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        ) : null}

        {snap.type === 'fill_blank' || snap.type === 'short_answer' ? (
          <input
            type="text"
            disabled={answerEvaluated}
            placeholder={t('revision.session.textPlaceholder')}
            value={
              trialResponse?.kind === 'fill_blank' ||
              trialResponse?.kind === 'short_answer'
                ? trialResponse.textValue
                : ''
            }
            onChange={(e) =>
              setTrialResponse({
                kind: snap.type === 'fill_blank' ? 'fill_blank' : 'short_answer',
                textValue: e.target.value,
              })
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        ) : null}
      </div>

      {/* Submit Answer / Reveal Solution Actions or Evaluated Result Panel */}
      {!answerEvaluated ? (
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <Button
            type="button"
            variant="primary"
            data-testid="revision-submit-answer-btn"
            disabled={!hasAttempted || isSubmitting}
            onClick={() => void evaluateAndRecord(false)}
            className="bg-indigo-600 font-bold text-white hover:bg-indigo-700"
          >
            <Send className="mr-2 h-4 w-4" />
            {t('revision.action.submitAnswer')}
          </Button>

          <Button
            type="button"
            variant="outline"
            data-testid="revision-reveal-answer-btn"
            disabled={isSubmitting}
            onClick={() => void evaluateAndRecord(!hasAttempted)}
          >
            <Eye className="mr-2 h-4 w-4" />
            {t('revision.action.revealAnswer')}
          </Button>
        </div>
      ) : (
        <div
          data-testid="revision-revealed-solution-panel"
          className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
        >
          {/* Result Banner: Correct (Removed from Revision) vs Incorrect (Kept in Notebook) */}
          <div
            className={cn(
              'flex items-start gap-2.5 rounded-xl border p-3.5 text-xs font-semibold sm:text-sm',
              currentSolvedStatus
                ? 'border-emerald-300 bg-emerald-500/15 text-emerald-900 dark:border-emerald-800 dark:text-emerald-200'
                : 'border-rose-300 bg-rose-500/15 text-rose-900 dark:border-rose-800 dark:text-rose-200',
            )}
          >
            {currentSolvedStatus ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <div className="space-y-1">
              <div>
                {currentSolvedStatus
                  ? t('revision.session.correctRemovedBanner')
                  : wasRevealedWithoutAttempt
                    ? t('revision.session.revealedKeepBanner')
                    : t('revision.session.incorrectKeepBanner')}
              </div>
              {trialEval && trialEval.isAttempted ? (
                <div className="text-xs font-normal opacity-90">
                  {t('revision.session.yourAttempt')}{' '}
                  <strong>
                    {formatStudentResponseText(snap, trialResponse, language)}
                  </strong>
                </div>
              ) : null}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-rose-200/70 bg-rose-50/60 p-3 dark:border-rose-900/50 dark:bg-rose-950/30">
              <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                {t('revision.session.previousMistake')}
              </div>
              <div className="mt-1 text-sm font-medium text-rose-950 dark:text-rose-100">
                {currentItem.entry.formattedLastSubmittedAnswer ||
                  t('revision.mistakes.unanswered')}
              </div>
            </div>

            <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {t('revision.session.correctSolution')}
              </div>
              <div
                data-testid="revision-correct-answer-text"
                className="mt-1 text-sm font-semibold text-emerald-950 dark:text-emerald-100"
              >
                {formatCorrectAnswerText(snap, language)}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {t('revision.session.explanationHeader')}
            </div>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {getLocalizedExplanation(snap, language)}
            </p>
            {solutionStepsText ? (
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {solutionStepsText}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="button"
              variant="primary"
              data-testid="outcome-remembered-easily-btn"
              onClick={handleAdvanceNext}
              className="gap-1.5 bg-indigo-600 font-bold text-white hover:bg-indigo-700"
            >
              <span>
                {currentIndex + 1 >= sessionQueue.length
                  ? t('revision.action.finishSession')
                  : t('revision.action.nextQuestion')}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
