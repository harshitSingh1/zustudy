import { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Eye,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  evaluateQuestionResponse,
  formatCorrectAnswerText,
  formatStudentResponseText,
} from '@/services/practice/answerEvaluator';
import { useRevisionStore } from '@/store/useRevisionStore';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils/cn';
import type {
  EnrichedNotebookItem,
  RevisionReviewOutcome,
  StudentQuestionResponseValue,
} from '@/types/domain';

interface SessionReviewedRecord {
  item: EnrichedNotebookItem;
  outcome: RevisionReviewOutcome;
  newDueDate: string;
  newIntervalDays: number;
  newStatus: string;
}

interface RevisionRecallSessionViewProps {
  items: EnrichedNotebookItem[];
  sessionTitle?: string;
  onFinishSession: () => void;
}

export function RevisionRecallSessionView({
  items,
  sessionTitle = 'Due Revision Recall Session',
  onFinishSession,
}: RevisionRecallSessionViewProps) {
  const { t } = useTranslation();
  const recordRevisionReviewOutcome = useRevisionStore(
    (s) => s.recordRevisionReviewOutcome,
  );
  const toggleSaveQuestion = useRevisionStore((s) => s.toggleSaveQuestion);

  // Snapshot the queue order when the session begins so recording an outcome
  // doesn't unexpectedly shift the active index mid-question
  const [sessionQueue] = useState<EnrichedNotebookItem[]>(() => [...items]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [trialResponse, setTrialResponse] =
    useState<StudentQuestionResponseValue | null>(null);
  const [reflectionNote, setReflectionNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewedRecords, setReviewedRecords] = useState<
    SessionReviewedRecord[]
  >([]);
  const [sessionCompleted, setSessionCompleted] = useState(false);

  const currentItem = sessionQueue[currentIndex];

  if (!currentItem || sessionCompleted) {
    const easyCount = reviewedRecords.filter(
      (r) => r.outcome === 'remembered_easily',
    ).length;
    const difficultCount = reviewedRecords.filter(
      (r) => r.outcome === 'remembered_with_difficulty',
    ).length;
    const forgotCount = reviewedRecords.filter(
      (r) => r.outcome === 'did_not_remember',
    ).length;
    const masteredNowCount = reviewedRecords.filter(
      (r) => r.newStatus === 'mastered',
    ).length;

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
              Revision Recall Session Complete
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              You reviewed {reviewedRecords.length} question
              {reviewedRecords.length === 1 ? '' : 's'}. Spaced-repetition
              schedules have been updated.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Remembered Easily
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-900 dark:text-emerald-100">
              {easyCount}
            </div>
          </div>

          <div className="rounded-xl border border-amber-200/70 bg-amber-50/50 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="text-xs font-medium text-amber-700 dark:text-amber-300">
              With Difficulty
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-amber-900 dark:text-amber-100">
              {difficultCount}
            </div>
          </div>

          <div className="rounded-xl border border-rose-200/70 bg-rose-50/50 p-3 dark:border-rose-900/50 dark:bg-rose-950/30">
            <div className="text-xs font-medium text-rose-700 dark:text-rose-300">
              Didn&apos;t Remember
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-rose-900 dark:text-rose-100">
              {forgotCount}
            </div>
          </div>

          <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/50 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/30">
            <div className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
              Newly Mastered
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-indigo-900 dark:text-indigo-100">
              {masteredNowCount}
            </div>
          </div>
        </div>

        {reviewedRecords.length > 0 ? (
          <div className="mt-5 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Updated Schedule Summary
            </h3>
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {reviewedRecords.map((rec) => (
                <div
                  key={rec.item.entry.id}
                  className="flex flex-col justify-between gap-2 p-3 text-sm sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {rec.item.entry.questionSnapshot.statement}
                    </div>
                    <div className="text-xs text-slate-500">
                      {rec.item.entry.questionSnapshot.subjectName} •{' '}
                      {rec.item.entry.questionSnapshot.topicName}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {rec.newStatus === 'mastered'
                        ? 'Mastered'
                        : `Next due: ${rec.newDueDate} (${rec.newIntervalDays}d)`}
                    </span>
                  </div>
                </div>
              ))}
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
            Back to Revision Queue
          </Button>
        </div>
      </div>
    );
  }

  const snap = currentItem.entry.questionSnapshot;
  const trialEval = trialResponse
    ? evaluateQuestionResponse(snap, trialResponse)
    : null;

  const handleSelectOutcome = async (outcome: RevisionReviewOutcome) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const { updatedSchedule } = await recordRevisionReviewOutcome({
        sourceQuestionId: currentItem.entry.sourceQuestionId,
        outcome,
        reflectionNote: reflectionNote.trim() || undefined,
      });

      setReviewedRecords((prev) => [
        ...prev,
        {
          item: currentItem,
          outcome,
          newDueDate: updatedSchedule?.dueDate ?? currentItem.schedule.dueDate,
          newIntervalDays:
            updatedSchedule?.intervalDays ?? currentItem.schedule.intervalDays,
          newStatus: updatedSchedule?.status ?? currentItem.schedule.status,
        },
      ]);

      if (currentIndex + 1 >= sessionQueue.length) {
        setSessionCompleted(true);
      } else {
        setCurrentIndex((idx) => idx + 1);
        setAnswerRevealed(false);
        setTrialResponse(null);
        setReflectionNote('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      data-testid="revision-active-recall-session"
      className="space-y-4 rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-xs dark:border-indigo-900/60 dark:bg-slate-900"
    >
      {/* Top Progress Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {sessionTitle}
          </span>
          <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Question {currentIndex + 1} of {sessionQueue.length} •{' '}
            {snap.subjectName} – {snap.topicName}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Current Interval: {currentItem.schedule.intervalDays}d • Mistaken{' '}
            {currentItem.entry.mistakeCount}x
          </span>
          <Button
            type="button"
            variant="ghost"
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
                currentItem.entry.isBookmarked &&
                  'fill-indigo-600 text-indigo-600',
              )}
            />
            {currentItem.entry.isBookmarked ? 'Saved' : 'Save'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onFinishSession}
          >
            Exit Session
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
          <span className="capitalize">{snap.difficulty}</span>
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
          {snap.statement}
        </p>
      </div>

      {/* Interactive Recall Input across all 6 question types */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Test your recall before revealing the solution (optional):
        </div>

        {snap.type === 'single_choice' ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {snap.options.map((opt, idx) => {
              const selected =
                trialResponse?.kind === 'single_choice' &&
                trialResponse.selectedOptionId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setTrialResponse({
                      kind: 'single_choice',
                      selectedOptionId: opt.id,
                    })
                  }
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
                  <span>{opt.text}</span>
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
                  <span>{opt.text}</span>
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
                  {val ? 'True' : 'False'}
                </button>
              );
            })}
          </div>
        ) : null}

        {snap.type === 'numerical' ? (
          <input
            type="number"
            step="any"
            placeholder="Type your numerical recall answer..."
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
            placeholder="Type your recall answer..."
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

      {/* Reveal Button or Revealed Answer + Outcome Selector */}
      {!answerRevealed ? (
        <div className="pt-2">
          <Button
            type="button"
            variant="primary"
            data-testid="revision-reveal-answer-btn"
            onClick={() => setAnswerRevealed(true)}
            className="w-full sm:w-auto"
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
          {trialEval && trialEval.isAttempted ? (
            <div
              className={cn(
                'flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium',
                trialEval.status === 'correct'
                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                  : trialEval.status === 'pending_manual_review'
                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'bg-rose-500/15 text-rose-800 dark:text-rose-300',
              )}
            >
              <span>
                Your current recall attempt:{' '}
                <strong>
                  {formatStudentResponseText(snap, trialResponse)}
                </strong>{' '}
                (
                {trialEval.status === 'correct'
                  ? 'Correct'
                  : trialEval.status === 'pending_manual_review'
                    ? 'Self-evaluate with rubric below'
                    : 'Incorrect'}
                )
              </span>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-rose-200/70 bg-rose-50/60 p-3 dark:border-rose-900/50 dark:bg-rose-950/30">
              <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                Your Previous Mistaken Answer
              </div>
              <div className="mt-1 text-sm font-medium text-rose-950 dark:text-rose-100">
                {currentItem.entry.formattedLastSubmittedAnswer || 'Unanswered'}
              </div>
            </div>

            <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Correct Answer / Expected Guide
              </div>
              <div
                data-testid="revision-correct-answer-text"
                className="mt-1 text-sm font-semibold text-emerald-950 dark:text-emerald-100"
              >
                {formatCorrectAnswerText(snap)}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Concept Explanation & Solution Steps
            </div>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {snap.explanation}
            </p>
            {snap.solutionSteps ? (
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {snap.solutionSteps}
              </p>
            ) : null}
          </div>

          {currentItem.entry.personalNote ? (
            <div className="rounded-lg border border-indigo-200/60 bg-indigo-50/40 p-2.5 text-xs text-indigo-900 dark:border-indigo-900/40 dark:bg-indigo-950/30 dark:text-indigo-200">
              <strong>Your Personal Note:</strong>{' '}
              {currentItem.entry.personalNote}
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Add a quick revision takeaway note (optional):
            </label>
            <input
              type="text"
              value={reflectionNote}
              onChange={(e) => setReflectionNote(e.target.value)}
              placeholder="e.g., Watch out for sign convention in mirror formula..."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          {/* 3 Spaced-Repetition Outcome Buttons */}
          <div className="space-y-2 pt-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              How well did you recall this concept?
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                disabled={isSubmitting}
                data-testid="outcome-did-not-remember-btn"
                onClick={() => void handleSelectOutcome('did_not_remember')}
                className="flex flex-col items-start rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-left transition-colors hover:bg-rose-100/80 dark:border-rose-900/60 dark:bg-rose-950/40 dark:hover:bg-rose-950/70"
              >
                <div className="flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300">
                  <XCircle className="h-4 w-4" />
                  <span>{t('revision.outcome.didNotRemember')}</span>
                </div>
                <span className="mt-1 text-xs text-rose-600/90 dark:text-rose-400">
                  {t('revision.outcome.didNotRememberDesc')} (1d)
                </span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                data-testid="outcome-remembered-with-difficulty-btn"
                onClick={() =>
                  void handleSelectOutcome('remembered_with_difficulty')
                }
                className="flex flex-col items-start rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-left transition-colors hover:bg-amber-100/80 dark:border-amber-900/60 dark:bg-amber-950/40 dark:hover:bg-amber-950/70"
              >
                <div className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300">
                  <RotateCcw className="h-4 w-4" />
                  <span>{t('revision.outcome.rememberedWithDifficulty')}</span>
                </div>
                <span className="mt-1 text-xs text-amber-700/90 dark:text-amber-400">
                  {t('revision.outcome.rememberedWithDifficultyDesc')}
                </span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                data-testid="outcome-remembered-easily-btn"
                onClick={() => void handleSelectOutcome('remembered_easily')}
                className="flex flex-col items-start rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-left transition-colors hover:bg-emerald-100/80 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70"
              >
                <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-4 w-4" />
                  <span>{t('revision.outcome.rememberedEasily')}</span>
                </div>
                <span className="mt-1 text-xs text-emerald-700/90 dark:text-emerald-400">
                  {t('revision.outcome.rememberedEasilyDesc')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
