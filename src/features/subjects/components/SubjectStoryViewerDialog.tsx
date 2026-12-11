import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { resolveEducationalContentLanguage } from '@/services/questionBank/approvedCurriculum';
import {
  getCanonicalSubjectKeyForDailyStory,
  getDailyQuestionAnswerDistribution,
  getLocalTodayDateKey,
  getStoryStatus,
  type DailyAnswerDistribution,
} from '@/services/subjects/dailySubjectStoryService';
import { useDailyStoryStore } from '@/store/useDailyStoryStore';
import type { SubjectWithMetrics } from '@/types/domain';

interface SubjectStoryViewerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stories: SubjectWithMetrics[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export function SubjectStoryViewerDialog({
  open,
  onOpenChange,
  stories,
  activeIndex,
  onSelectIndex,
}: SubjectStoryViewerDialogProps) {
  const { t, language: interfaceLanguage } = useTranslation();
  const touchStartXRef = useRef<number | null>(null);

  const safeIndex = Math.max(0, Math.min(stories.length - 1, activeIndex));
  const currentStoryItem = stories[safeIndex] ?? null;

  const storiesBySubjectKey = useDailyStoryStore((s) => s.storiesBySubjectKey);
  const questionsByStoryId = useDailyStoryStore((s) => s.questionsByStoryId);
  const hasBankBySubjectKey = useDailyStoryStore((s) => s.hasBankBySubjectKey);
  const loadingBySubjectKey = useDailyStoryStore((s) => s.loadingBySubjectKey);
  const submittingBySubjectKey = useDailyStoryStore(
    (s) => s.submittingBySubjectKey,
  );
  const addedToRevisionBySubjectKey = useDailyStoryStore(
    (s) => s.addedToRevisionBySubjectKey,
  );
  const loadStoryForSubject = useDailyStoryStore((s) => s.loadStoryForSubject);
  const submitAnswer = useDailyStoryStore((s) => s.submitAnswer);

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < stories.length - 1;

  const subject = currentStoryItem?.subject ?? null;
  const canonicalKey = subject
    ? getCanonicalSubjectKeyForDailyStory(subject)
    : '';
  const storyRecord = canonicalKey
    ? storiesBySubjectKey[canonicalKey]
    : undefined;
  const questionRecord = storyRecord
    ? questionsByStoryId[storyRecord.id]
    : undefined;
  const hasBank = canonicalKey
    ? hasBankBySubjectKey[canonicalKey] ?? true
    : false;
  const isLoading = canonicalKey
    ? Boolean(loadingBySubjectKey[canonicalKey])
    : false;
  const isSubmitting = canonicalKey
    ? Boolean(submittingBySubjectKey[canonicalKey])
    : false;
  const addedToRevision = canonicalKey
    ? Boolean(addedToRevisionBySubjectKey[canonicalKey])
    : false;

  useEffect(() => {
    if (!open || !subject) return;
    void loadStoryForSubject(subject);
  }, [open, subject, loadStoryForSubject]);

  useEffect(() => {
    setSelectedOptionId(storyRecord?.selectedOptionId ?? null);
  }, [canonicalKey, storyRecord?.id, storyRecord?.selectedOptionId]);

  useEffect(() => {
    if (!open || stories.length === 0) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft' && safeIndex > 0) {
        event.preventDefault();
        onSelectIndex(safeIndex - 1);
      } else if (event.key === 'ArrowRight' && safeIndex < stories.length - 1) {
        event.preventDefault();
        onSelectIndex(safeIndex + 1);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, stories.length, safeIndex, onSelectIndex]);

  const [distribution, setDistribution] = useState<{
    story: typeof storyRecord;
    result: DailyAnswerDistribution | null;
  } | null>(null);
  const answerDistribution = distribution?.story === storyRecord ? distribution?.result : null;

  useEffect(() => {
    if (!open || !questionRecord || !storyRecord?.answeredAt) return;
    let cancelled = false;
    let loading = false;
    const optionIds = questionRecord.options.map((option) => option.id);

    async function refresh() {
      if (loading) return;
      loading = true;
      try {
        const result = await getDailyQuestionAnswerDistribution(storyRecord!, optionIds);
        if (!cancelled) setDistribution({ story: storyRecord, result });
      } catch {
        // Keep the last confirmed counts if the connection drops.
      } finally {
        loading = false;
      }
    }

    void refresh();
    // The story answer is queued for cloud sync, and other students can vote later.
    const interval = window.setInterval(() => void refresh(), 5_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [open, questionRecord, storyRecord]);

  const dateTag = useMemo(() => {
    const rawKey = storyRecord?.dateKey || getLocalTodayDateKey();
    const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rawKey);
    if (!parts) return t('subjects.storyViewer.qotdLabel');
    const d = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
    const formatted = d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    });
    return `${t('subjects.storyViewer.qotdLabel')} · ${formatted}`;
  }, [storyRecord?.dateKey, t]);

  if (!currentStoryItem || !subject) {
    return null;
  }

  const colorMeta =
    SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ?? SUBJECT_COLORS[0];
  const eduLang = resolveEducationalContentLanguage(interfaceLanguage);
  const storyStatus = getStoryStatus(storyRecord, hasBank);
  const isAnswered = Boolean(storyRecord?.answeredAt);

  const difficultyRaw = questionRecord?.difficulty ?? subject.difficulty ?? 'medium';
  const difficultyLabel =
    difficultyRaw.charAt(0).toUpperCase() + difficultyRaw.slice(1);

  function handleTouchStart(e: React.TouchEvent) {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (deltaX > 45 && hasPrev) {
      onSelectIndex(safeIndex - 1);
    } else if (deltaX < -45 && hasNext) {
      onSelectIndex(safeIndex + 1);
    }
  }

  async function handleOptionClick(optId: string) {
    if (!subject || isAnswered || isSubmitting) return;
    setSelectedOptionId(optId);
    await submitAnswer({
      subject,
      selectedOptionId: optId,
      uiLanguage: interfaceLanguage,
    });
  }

  const questionText = questionRecord
    ? eduLang === 'hi' && questionRecord.statementHi?.trim()
      ? questionRecord.statementHi
      : questionRecord.statement
    : '';

  const explanationText = questionRecord
    ? eduLang === 'hi' && questionRecord.explanationHi?.trim()
      ? questionRecord.explanationHi
      : questionRecord.explanation
    : '';

  const correctOptionId =
    storyRecord?.correctOptionId ??
    (questionRecord?.answer.kind === 'single_choice'
      ? questionRecord.answer.correctOptionId
      : null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="subject-story-viewer"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex max-h-[90vh] max-w-xl flex-col overflow-hidden p-0"
      >
        {/* Top Story Segmented Progress Indicator */}
        <div
          aria-label={t('subjects.storyViewer.progressLabel')}
          className="flex items-center gap-1.5 bg-surface-elevated px-5 pt-4"
        >
          {stories.map((item, idx) => {
            const itemKey = getCanonicalSubjectKeyForDailyStory(item.subject);
            const itemRecord = storiesBySubjectKey[itemKey];
            const itemHasBank = hasBankBySubjectKey[itemKey] ?? true;
            const itemStatus = getStoryStatus(itemRecord, itemHasBank);
            const isCurrent = idx === safeIndex;

            return (
              <button
                key={item.subject.id}
                type="button"
                aria-label={item.subject.name}
                onClick={() => onSelectIndex(idx)}
                className="group relative h-1.5 flex-1 overflow-hidden rounded-full bg-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <span
                  className={cn(
                    'block h-full w-full rounded-full transition-all duration-300',
                    isCurrent && 'bg-primary',
                    !isCurrent &&
                      itemStatus === 'answered_correct' &&
                      'bg-success/75',
                    !isCurrent &&
                      itemStatus === 'answered_incorrect' &&
                      'bg-danger/75',
                    !isCurrent &&
                      (itemStatus === 'new_available' ||
                        itemStatus === 'no_bank') &&
                      (idx < safeIndex ? 'bg-primary/40' : 'w-0 bg-transparent'),
                  )}
                />
              </button>
            );
          })}
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5 sm:p-6 [scrollbar-width:thin] [scrollbar-color:rgba(156,163,175,0.4)_transparent]">
          {/* Minimalist Story Header: Subject Name (Difficulty) + Dynamic Date Tag */}
          <DialogHeader className="space-y-0 text-left">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'flex size-11 shrink-0 items-center justify-center rounded-2xl border shadow-xs',
                  colorMeta.badgeClass,
                )}
              >
                <OnboardingIcon iconKey={subject.iconKey} className="size-5" />
              </span>
              <div className="flex flex-col">
                <DialogTitle className="font-heading text-lg font-bold text-foreground">
                  {subject.name} ({difficultyLabel})
                </DialogTitle>
                <DialogDescription className="text-xs text-foreground-soft">
                  {dateTag}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Daily Question Content */}
          {isLoading ? (
            <div
              data-testid="daily-story-loading"
              className="flex flex-col gap-3 rounded-xl border border-border bg-surface-elevated/60 p-5 text-sm text-foreground-soft"
            >
              <span>{t('subjects.storyViewer.loadingQuestion')}</span>
            </div>
          ) : storyStatus === 'no_bank' || !questionRecord ? (
            <div
              data-testid="daily-story-no-bank"
              className="flex flex-col gap-2.5 rounded-xl border border-dashed border-border bg-surface-elevated/40 p-5"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <BookOpenCheck
                  aria-hidden="true"
                  className="size-4 text-foreground-subtle"
                />
                <span>{t('subjects.storyViewer.noBankTitle')}</span>
              </div>
              <p className="text-sm leading-relaxed text-foreground-soft">
                {t('subjects.storyViewer.noBankDescription').replace(
                  '{subject}',
                  subject.name,
                )}
              </p>
            </div>
          ) : (
            <div
              data-testid="daily-story-question-card"
              className="flex flex-col gap-4"
            >
              {/* Question Statement */}
              <div className="rounded-xl border border-border bg-surface-elevated/60 p-4">
                <p
                  data-testid="daily-story-question-statement"
                  className="text-sm font-medium leading-relaxed text-foreground sm:text-base"
                >
                  {questionText}
                </p>
                {questionRecord.latexExpression ? (
                  <p className="mt-2 font-mono text-xs text-foreground-soft">
                    {questionRecord.latexExpression}
                  </p>
                ) : null}
              </div>

              {/* Answer Options: Click Immediately Submits */}
              <div
                role="radiogroup"
                aria-label={t('subjects.storyViewer.qotdLabel')}
                className="flex flex-col gap-2"
              >
                {questionRecord.options.map((opt, idx) => {
                  const optText =
                    eduLang === 'hi' && opt.textHi?.trim()
                      ? opt.textHi
                      : opt.text;
                  const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
                  const isSelected = selectedOptionId === opt.id;
                  const isCorrectOpt = isAnswered && correctOptionId === opt.id;
                  const isWrongSelected =
                    isAnswered &&
                    storyRecord?.selectedOptionId === opt.id &&
                    !storyRecord?.isCorrect;
                  const percentage =
                    isAnswered && answerDistribution?.hasResponses
                      ? answerDistribution.percentages[opt.id] ?? 0
                      : null;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isAnswered || isSubmitting}
                      data-testid={`daily-story-option-${opt.id}`}
                      onClick={() => void handleOptionClick(opt.id)}
                      className={cn(
                        'relative flex min-h-11 w-full items-center justify-between gap-3 overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                        !isAnswered &&
                          !isSelected &&
                          'border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-elevated/60',
                        !isAnswered &&
                          isSelected &&
                          'border-primary bg-primary/10 text-foreground',
                        isCorrectOpt &&
                          'border-success bg-success/10 text-foreground',
                        isWrongSelected &&
                          'border-danger bg-danger/10 text-foreground',
                        isAnswered &&
                          !isCorrectOpt &&
                          !isWrongSelected &&
                          'border-border bg-surface/60 text-foreground-soft opacity-85',
                      )}
                    >
                      {/* Hamilton percentage distribution bar behind option text */}
                      {percentage !== null && (
                        <div
                          aria-hidden="true"
                          className={cn(
                            'pointer-events-none absolute inset-y-0 left-0 transition-all duration-500',
                            isCorrectOpt
                              ? 'bg-success/15'
                              : isWrongSelected
                                ? 'bg-danger/15'
                                : 'bg-primary/10',
                          )}
                          style={{ width: `${percentage}%` }}
                        />
                      )}

                      <span className="relative z-10 flex items-center gap-2.5">
                        <span
                          className={cn(
                            'flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold',
                            isCorrectOpt
                              ? 'border-success bg-success text-background'
                              : isWrongSelected
                                ? 'border-danger bg-danger text-background'
                                : isSelected
                                  ? 'border-primary bg-primary text-background'
                                  : 'border-border bg-surface-elevated text-foreground-soft',
                          )}
                        >
                          {letter}
                        </span>
                        <span className="whitespace-normal leading-relaxed">
                          {optText}
                        </span>
                      </span>

                      <div className="relative z-10 flex items-center gap-2 shrink-0">
                        {percentage !== null && (
                          <span className="text-xs font-semibold tabular-nums text-foreground-soft">
                            {percentage}%
                          </span>
                        )}
                        {isCorrectOpt ? (
                          <CheckCircle2
                            aria-hidden="true"
                            className="size-4 text-success shrink-0"
                          />
                        ) : isWrongSelected ? (
                          <XCircle
                            aria-hidden="true"
                            className="size-4 text-danger shrink-0"
                          />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Answer distribution caption */}
              {isAnswered && (
                <p className="text-right text-xs text-foreground-subtle tabular-nums">
                  {answerDistribution?.hasResponses
                    ? `Answer distribution · ${answerDistribution.totalResponses} ${answerDistribution.totalResponses === 1 ? 'response' : 'responses'}`
                    : t('subjects.storyViewer.waitingForResponses')}
                </p>
              )}

              {/* Post-submission Result & XP Message + Explanation */}
              {isAnswered && (
                <div
                  data-testid="daily-story-evaluation-result"
                  className="flex flex-col gap-3"
                >
                  <div
                    className={cn(
                      'flex flex-col gap-1 rounded-xl border p-3.5 text-sm',
                      storyRecord?.isCorrect
                        ? 'border-success/40 bg-success/10 text-foreground'
                        : 'border-danger/40 bg-danger/10 text-foreground',
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-semibold">
                        {storyRecord?.isCorrect ? (
                          <>
                            <CheckCircle2
                              aria-hidden="true"
                              className="size-4 text-success"
                            />
                            <span>
                              {t('subjects.storyViewer.correctVerdict')} · +
                              {storyRecord?.xpAwarded ?? 15} XP earned today
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle
                              aria-hidden="true"
                              className="size-4 text-danger"
                            />
                            <span>
                              {t('subjects.storyViewer.incorrectVerdict')} · +
                              {storyRecord?.xpAwarded ?? 10} XP earned today
                            </span>
                          </>
                        )}
                      </span>
                    </div>

                    {!storyRecord?.isCorrect || addedToRevision ? (
                      <p className="flex items-center gap-1.5 text-xs text-foreground-soft">
                        <RotateCcw
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-danger"
                        />
                        <span>
                          {t('subjects.storyViewer.addedToRevisionNotice')}
                        </span>
                      </p>
                    ) : null}
                  </div>

                  {explanationText ? (
                    <div className="rounded-xl border border-border bg-surface-elevated/50 p-3.5">
                      <h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                        {t('subjects.storyViewer.explanationHeading')}
                      </h4>
                      <p
                        data-testid="daily-story-explanation"
                        className="text-xs leading-relaxed text-foreground-soft sm:text-sm"
                      >
                        {explanationText}
                      </p>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}

          {/* Minimalist Navigation Footer (Chevrons + Counter, No Open Workspace) */}
          <div className="flex items-center justify-between border-t border-border pt-3">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={!hasPrev}
                aria-label={t('subjects.storyViewer.previous')}
                onClick={() => onSelectIndex(safeIndex - 1)}
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={!hasNext}
                aria-label={t('subjects.storyViewer.next')}
                onClick={() => onSelectIndex(safeIndex + 1)}
              >
                <ChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </div>

            <span className="text-xs text-foreground-subtle tabular-nums">
              {safeIndex + 1} / {stories.length}
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
