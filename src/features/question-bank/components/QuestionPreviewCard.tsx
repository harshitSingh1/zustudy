import { CheckCircle2, HelpCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils/cn';
import type {
  QuestionRecord,
  QuestionTaxonomySnapshot,
} from '@/types/domain';

interface QuestionPreviewCardProps {
  question: Pick<
    QuestionRecord,
    | 'id'
    | 'type'
    | 'statement'
    | 'statementHi'
    | 'language'
    | 'options'
    | 'answer'
    | 'explanation'
    | 'explanationHi'
    | 'solutionSteps'
    | 'solutionStepsHi'
    | 'latexExpression'
    | 'mediaUrl'
    | 'mediaAlt'
    | 'subjectId'
    | 'topicId'
    | 'topicCode'
    | 'subtopicId'
    | 'examCategoryIds'
    | 'examCodes'
    | 'examName'
    | 'examYear'
    | 'difficulty'
    | 'marks'
    | 'negativeMarks'
    | 'estimatedSeconds'
    | 'tags'
    | 'status'
    | 'source'
  >;
  taxonomy?: QuestionTaxonomySnapshot;
  showExplanation?: boolean;
  className?: string;
}

export function QuestionPreviewCard({
  question,
  taxonomy,
  showExplanation = true,
  className,
}: QuestionPreviewCardProps) {
  const { t } = useTranslation();

  const subjectRecord = taxonomy?.subjects.find(
    (s) => s.id === question.subjectId,
  );
  const topicRecord = taxonomy?.topics.find(
    (top) => top.id === question.topicId,
  );
  const subtopicRecord = question.subtopicId
    ? taxonomy?.topics.find((top) => top.id === question.subtopicId)
    : undefined;

  const subjectName = subjectRecord?.name ?? question.subjectId;
  const topicName = topicRecord?.name ?? question.topicId;
  const resolvedTopicCode =
    question.topicCode ?? subtopicRecord?.topicCode ?? topicRecord?.topicCode;
  const subtopicName = subtopicRecord?.name;

  const isCorrectOption = (optId: string): boolean => {
    if (question.answer.kind === 'single_choice') {
      return question.answer.correctOptionId === optId;
    }
    if (question.answer.kind === 'multiple_select') {
      return question.answer.correctOptionIds.includes(optId);
    }
    return false;
  };

  return (
    <Card className={cn('space-y-4 p-5', className)}>
      {/* Admin Metadata line */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-foreground-muted">
        <span className="font-semibold text-foreground">{subjectName}</span>
        <span aria-hidden="true">·</span>
        <span>{topicName}</span>
        {subtopicName && (
          <>
            <span aria-hidden="true">/</span>
            <span>{subtopicName}</span>
          </>
        )}
        {resolvedTopicCode && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-primary">
              {resolvedTopicCode}
            </span>
          </>
        )}
        <span aria-hidden="true">·</span>
        <span>{t(`questionBank.type.${question.type}`)}</span>
        <span aria-hidden="true">·</span>
        <span className="capitalize">
          {t(`questionBank.difficulty.${question.difficulty}`)}
        </span>
        <span aria-hidden="true">·</span>
        <span className="numeric-tabular">
          +{question.marks} / -{question.negativeMarks} marks
        </span>
        <span aria-hidden="true">·</span>
        <span className="uppercase">
          {question.statementHi ? 'EN + HI' : question.language}
        </span>
      </div>

      {/* Question Statement (English & Hindi) */}
      <div className="space-y-2">
        <p className="whitespace-pre-line text-base font-medium leading-relaxed text-foreground">
          {question.statement || '(Question statement preview)'}
        </p>

        {question.statementHi && (
          <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-foreground-soft border-l-2 border-primary/40 pl-3">
            {question.statementHi}
          </p>
        )}

        {question.latexExpression && (
          <div className="rounded-lg border border-border bg-background-Elevated px-3 py-2 font-mono text-xs text-foreground">
            {question.latexExpression}
          </div>
        )}
      </div>

      {/* Answer Options or Structured Non-MCQ Answer */}
      {(question.type === 'single_choice' ||
        question.type === 'multiple_select') && (
        <div className="space-y-2">
          {question.options.map((opt, idx) => {
            const correct = isCorrectOption(opt.id);
            return (
              <div
                key={opt.id || idx}
                className={cn(
                  'flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors',
                  correct
                    ? 'border-success/50 bg-success/10 text-foreground font-medium'
                    : 'border-border bg-surface text-foreground-soft',
                )}
              >
                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-foreground-muted">
                    [{opt.id}]
                  </span>
                  <div className="space-y-0.5">
                    <div>{opt.text}</div>
                    {opt.textHi && opt.textHi !== opt.text && (
                      <div className="text-xs text-foreground-muted">
                        {opt.textHi}
                      </div>
                    )}
                  </div>
                </div>
                {correct && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-success shrink-0">
                    <CheckCircle2 className="h-4 w-4" />
                    Correct
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {question.type === 'true_false' &&
        question.answer.kind === 'true_false' && (
          <div className="rounded-lg border border-success/40 bg-success/10 px-3.5 py-2.5 text-sm">
            <span className="font-semibold text-foreground">
              Correct Answer:{' '}
            </span>
            <span className="font-bold text-success">
              {question.answer.correctBoolean ? 'True (सत्य)' : 'False (असत्य)'}
            </span>
          </div>
        )}

      {question.type === 'numerical' &&
        question.answer.kind === 'numerical' && (
          <div className="rounded-lg border border-success/40 bg-success/10 px-3.5 py-2.5 text-sm numeric-tabular">
            <span className="font-semibold text-foreground">
              Expected Numeric Value:{' '}
            </span>
            <span className="font-bold text-success">
              {Number.isFinite(question.answer.value)
                ? question.answer.value
                : '–'}
              {question.answer.tolerance
                ? ` (±${question.answer.tolerance})`
                : ''}
              {question.answer.unit ? ` ${question.answer.unit}` : ''}
            </span>
          </div>
        )}

      {question.type === 'fill_blank' &&
        question.answer.kind === 'fill_blank' && (
          <div className="rounded-lg border border-success/40 bg-success/10 px-3.5 py-2.5 text-sm">
            <span className="font-semibold text-foreground">
              Accepted Answer(s):{' '}
            </span>
            <span className="font-bold text-success">
              {question.answer.acceptedAnswers.join(' | ') || '–'}
            </span>
          </div>
        )}

      {question.type === 'short_answer' &&
        question.answer.kind === 'short_answer' && (
          <div className="space-y-1.5 rounded-lg border border-border bg-background-Elevated px-3.5 py-2.5 text-sm">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <HelpCircle className="h-4 w-4 text-primary" />
              <span>Expected Answer Guide (Manual Review Required)</span>
            </div>
            <p className="text-foreground-soft">
              {question.answer.expectedAnswerGuide || '–'}
            </p>
          </div>
        )}

      {/* Explanation */}
      {showExplanation && (question.explanation || question.explanationHi) && (
        <div className="space-y-1.5 border-t border-border pt-3 text-sm">
          <div className="font-semibold text-foreground">
            {t('questionBank.editor.explanationLabel')}:
          </div>
          {question.explanation && (
            <p className="whitespace-pre-line text-foreground-soft">
              {question.explanation}
            </p>
          )}
          {question.explanationHi && (
            <p className="whitespace-pre-line text-xs text-foreground-muted border-l-2 border-primary/40 pl-2.5">
              {question.explanationHi}
            </p>
          )}
          {question.solutionSteps && (
            <p className="whitespace-pre-line text-xs text-foreground-muted">
              {question.solutionSteps}
            </p>
          )}
        </div>
      )}

      {/* Provenance & Tags footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-foreground-muted">
        <div>
          <span>Source: {question.source.sourceName}</span>
          <span aria-hidden="true"> · </span>
          <span>License: {question.source.licenseType}</span>
          {question.examCodes && question.examCodes.length > 0 && (
            <>
              <span aria-hidden="true"> · </span>
              <span>Exams: {question.examCodes.join(', ')}</span>
            </>
          )}
          {question.source.isSampleData && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="font-semibold text-primary">
                Illustrative Sample Content
              </span>
            </>
          )}
        </div>
        {question.tags.length > 0 && (
          <div>Tags: {question.tags.join(', ')}</div>
        )}
      </div>
    </Card>
  );
}
