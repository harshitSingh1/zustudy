import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { QuestionBankHeaderNav } from '@/features/question-bank/components/QuestionBankHeaderNav';
import { QuestionPreviewCard } from '@/features/question-bank/components/QuestionPreviewCard';
import { useTranslation } from '@/i18n';
import { validateQuestionRecord } from '@/services/questionBank/questionValidation';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import type { QuestionStatus } from '@/types/domain';

export function QuestionReviewQueuePage() {
  const { t } = useTranslation();

  const {
    isHydrated,
    loadQuestionBank,
    questions,
    taxonomy,
    transitionQuestionStatus,
  } = useQuestionBankStore();

  const [queueFilter, setQueueFilter] = useState<QuestionStatus | 'all'>(
    'pending_review',
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionMessage, setActionMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isHydrated) {
      void loadQuestionBank();
    }
  }, [isHydrated, loadQuestionBank]);

  const queueItems = useMemo(() => {
    return questions.filter((q) =>
      queueFilter === 'all' ? q.status !== 'archived' : q.status === queueFilter,
    );
  }, [questions, queueFilter]);

  const selectedQuestion = useMemo(() => {
    if (selectedId) {
      const found = queueItems.find((q) => q.id === selectedId);
      if (found) return found;
    }
    return queueItems[0] ?? null;
  }, [queueItems, selectedId]);

  useEffect(() => {
    if (selectedQuestion) {
      setReviewerNotes(selectedQuestion.review.reviewerNotes ?? '');
      setRejectionReason(selectedQuestion.review.rejectionReason ?? '');
    }
  }, [selectedQuestion]);

  const selectedValidation = useMemo(
    () =>
      selectedQuestion
        ? validateQuestionRecord(selectedQuestion, taxonomy)
        : null,
    [selectedQuestion, taxonomy],
  );

  const handleTransition = async (nextStatus: QuestionStatus) => {
    if (!selectedQuestion) return;
    setActionMessage(null);
    try {
      await transitionQuestionStatus({
        questionId: selectedQuestion.id,
        nextStatus,
        reviewerNotes,
        rejectionReason: nextStatus === 'rejected' ? rejectionReason : undefined,
      });
      setActionMessage({
        tone: 'success',
        text: `Question "${selectedQuestion.id}" moved to "${nextStatus}".`,
      });
    } catch (err) {
      setActionMessage({
        tone: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to transition question status.',
      });
    }
  };

  return (
    <PageContainer className="space-y-6 pb-12">
      <QuestionBankHeaderNav />

      <div>
        <h2 className="text-lg font-bold text-foreground">
          {t('questionBank.review.title')}
        </h2>
        <p className="text-xs text-foreground-muted">
          {t('questionBank.review.subtitle')}
        </p>
      </div>

      {/* Queue Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            'pending_review',
            'draft',
            'approved',
            'rejected',
            'published',
            'all',
          ] as const
        ).map((st) => {
          const count =
            st === 'all'
              ? questions.filter((q) => q.status !== 'archived').length
              : questions.filter((q) => q.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setQueueFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                queueFilter === st
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-surface border border-border text-foreground-soft hover:text-foreground'
              }`}
            >
              {st === 'all'
                ? `All Active (${count})`
                : `${t(`questionBank.status.${st}`)} (${count})`}
            </button>
          );
        })}
      </div>

      {actionMessage && (
        <div
          role="alert"
          className={
            actionMessage.tone === 'success'
              ? 'rounded-lg border border-success/40 bg-success/10 px-4 py-2.5 text-xs font-medium text-foreground'
              : 'rounded-lg border border-danger/40 bg-danger/10 px-4 py-2.5 text-xs font-medium text-danger'
          }
        >
          {actionMessage.text}
        </div>
      )}

      {queueItems.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-foreground-muted">
            No questions are currently in the &ldquo;{queueFilter}&rdquo; queue.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Queue List */}
          <div className="space-y-2.5 lg:col-span-5">
            {queueItems.map((q) => {
              const isSelected = selectedQuestion?.id === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedId(q.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-surface hover:bg-surface-hover'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-foreground-muted">
                    <span className="font-mono">{q.id}</span>
                    <span className="font-semibold text-primary">
                      {t(`questionBank.status.${q.status}`)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm font-medium text-foreground">
                    {q.statement}
                  </p>
                  <div className="mt-1.5 text-xs text-foreground-muted">
                    {t(`questionBank.type.${q.type}`)} ·{' '}
                    {t(`questionBank.difficulty.${q.difficulty}`)} · v{q.version}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Inspection & Decision Panel */}
          {selectedQuestion && (
            <div className="space-y-4 lg:col-span-7">
              <QuestionPreviewCard
                question={selectedQuestion}
                taxonomy={taxonomy}
                showExplanation
              />

              {/* Validation & Decision Controls */}
              <Card className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground">
                    Review & Publication Decision ({selectedQuestion.id})
                  </h3>
                  <Link
                    to={`/app/admin/questions/${selectedQuestion.id}`}
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'sm',
                    })}
                  >
                    <Edit3 className="mr-1.5 h-3.5 w-3.5" />
                    {t('questionBank.browser.edit')}
                  </Link>
                </div>

                {selectedValidation && !selectedValidation.canPublish && (
                  <div className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs text-danger space-y-1">
                    <div className="font-bold">
                      Cannot publish until the following issues are resolved:
                    </div>
                    {selectedValidation.errors.map((err, i) => (
                      <div key={i}>• {err}</div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="rev-notes"
                      className="block text-xs font-semibold text-foreground"
                    >
                      Reviewer Notes
                    </label>
                    <Input
                      id="rev-notes"
                      value={reviewerNotes}
                      onChange={(e) => setReviewerNotes(e.target.value)}
                      placeholder="Accuracy verified, solution clear..."
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="rev-reject-reason"
                      className="block text-xs font-semibold text-foreground"
                    >
                      Rejection Reason (Required if rejecting)
                    </label>
                    <Input
                      id="rev-reject-reason"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Specify correction needed..."
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {selectedQuestion.status === 'draft' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleTransition('pending_review')}
                    >
                      <Send className="mr-1.5 h-3.5 w-3.5" />
                      {t('questionBank.editor.submitReview')}
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleTransition('approved')}
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    {t('questionBank.review.approve')}
                  </Button>

                  <Button
                    size="sm"
                    variant="primary"
                    disabled={!selectedValidation?.canPublish}
                    onClick={() => void handleTransition('published')}
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    {t('questionBank.review.publish')}
                  </Button>

                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => void handleTransition('rejected')}
                  >
                    <XCircle className="mr-1.5 h-3.5 w-3.5" />
                    {t('questionBank.review.reject')}
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleTransition('draft')}
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    {t('questionBank.review.returnToDraft')}
                  </Button>
                </div>

                {/* Audit & Version History */}
                <div className="border-t border-border pt-3 space-y-1.5 text-xs">
                  <div className="font-semibold text-foreground">
                    Publication & Version Audit Log
                  </div>
                  {selectedQuestion.versionHistory.map((v) => (
                    <div
                      key={`${v.version}-${v.timestamp}`}
                      className="text-foreground-muted"
                    >
                      v{v.version} · {v.status} · {v.actor} · {v.summary} (
                      {v.timestamp.slice(0, 10)})
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}
