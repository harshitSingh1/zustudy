import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { QuestionBankHeaderNav } from '@/features/question-bank/components/QuestionBankHeaderNav';
import { QuestionPreviewCard } from '@/features/question-bank/components/QuestionPreviewCard';
import { useTranslation } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { detectQuestionDuplicate } from '@/services/questionBank/duplicateDetector';
import { normalizeTagList } from '@/services/questionBank/questionNormalizer';
import {
  convertQuestionToFourOptionMcq,
  isStandardFourOptionMcq,
  validateQuestionRecord,
} from '@/services/questionBank/questionValidation';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import type {
  Language,
  QuestionDifficulty,
  QuestionLicenseType,
  QuestionOption,
  QuestionRecord,
  QuestionStatus,
  QuestionType,
  StructuredQuestionAnswer,
} from '@/types/domain';

const DEFAULT_OPTIONS: QuestionOption[] = [
  { id: 'opt_a', text: 'Option A', textHi: 'विकल्प A' },
  { id: 'opt_b', text: 'Option B', textHi: 'विकल्प B' },
  { id: 'opt_c', text: 'Option C', textHi: 'विकल्प C' },
  { id: 'opt_d', text: 'Option D', textHi: 'विकल्प D' },
];

export function QuestionEditorPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { questionId } = useParams<{ questionId?: string }>();
  const isEditing = Boolean(questionId);

  const {
    isHydrated,
    loadQuestionBank,
    questions,
    taxonomy,
    saveQuestion,
    duplicateQuestion,
  } = useQuestionBankStore();

  useEffect(() => {
    if (!isHydrated) {
      void loadQuestionBank();
    }
  }, [isHydrated, loadQuestionBank]);

  const existingQuestion = useMemo(
    () =>
      questionId ? questions.find((q) => q.id === questionId) ?? null : null,
    [questionId, questions],
  );

  const [type, setType] = useState<QuestionType>('single_choice');
  const [language, setLanguage] = useState<Language>('en');
  const [statement, setStatement] = useState('');
  const [statementHi, setStatementHi] = useState('');
  const [latexExpression, setLatexExpression] = useState('');
  const [options, setOptions] = useState<QuestionOption[]>(DEFAULT_OPTIONS);
  const [singleCorrectId, setSingleCorrectId] = useState('opt_a');
  const [multiCorrectIds, setMultiCorrectIds] = useState<string[]>(['opt_a']);
  const [trueFalseAnswer, setTrueFalseAnswer] = useState<boolean>(true);
  const [numericalValue, setNumericalValue] = useState<string>('0');
  const [numericalTolerance, setNumericalTolerance] = useState<string>('0');
  const [numericalUnit, setNumericalUnit] = useState<string>('');
  const [fillBlankAccepted, setFillBlankAccepted] = useState<string>('');
  const [shortAnswerGuide, setShortAnswerGuide] = useState<string>('');

  const [explanation, setExplanation] = useState('');
  const [explanationHi, setExplanationHi] = useState('');
  const [solutionSteps, setSolutionSteps] = useState('');

  const [subjectId, setSubjectId] = useState(
    taxonomy.subjects[0]?.id ?? 'tax_subj_mathematics',
  );
  const [topicId, setTopicId] = useState(
    taxonomy.topics[0]?.id ?? 'tax_topic_math_percentage',
  );
  const [subtopicId, setSubtopicId] = useState<string>('');
  const [examCategoryIds, setExamCategoryIds] = useState<string[]>([
    taxonomy.exams[0]?.id ?? 'tax_exam_ssc',
  ]);
  const [examName, setExamName] = useState('');
  const [examYear, setExamYear] = useState<string>('');

  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('medium');
  const [marks, setMarks] = useState<string>('2');
  const [negativeMarks, setNegativeMarks] = useState<string>('0.5');
  const [estimatedSeconds, setEstimatedSeconds] = useState<string>('60');
  const [tagsInput, setTagsInput] = useState<string>('');

  const [sourceName, setSourceName] = useState('ZUSTUDY Original Authoring');
  const [sourceUrl, setSourceUrl] = useState('');
  const [licenseType, setLicenseType] =
    useState<QuestionLicenseType>('original_zustudy');
  const [licenseNotes, setLicenseNotes] = useState('');
  const [redistributable, setRedistributable] = useState(true);

  const [isDirty, setIsDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  // Hydrate form when editing an existing question
  useEffect(() => {
    if (!existingQuestion) return;
    setType(existingQuestion.type);
    setLanguage(existingQuestion.language);
    setStatement(existingQuestion.statement);
    setStatementHi(existingQuestion.statementHi ?? '');
    setLatexExpression(existingQuestion.latexExpression ?? '');
    setOptions(
      existingQuestion.options.length > 0
        ? existingQuestion.options
        : DEFAULT_OPTIONS,
    );

    const ans = existingQuestion.answer;
    if (ans.kind === 'single_choice') {
      setSingleCorrectId(ans.correctOptionId);
    } else if (ans.kind === 'multiple_select') {
      setMultiCorrectIds(ans.correctOptionIds);
    } else if (ans.kind === 'true_false') {
      setTrueFalseAnswer(ans.correctBoolean);
    } else if (ans.kind === 'numerical') {
      setNumericalValue(String(ans.value));
      setNumericalTolerance(String(ans.tolerance ?? 0));
      setNumericalUnit(ans.unit ?? '');
    } else if (ans.kind === 'fill_blank') {
      setFillBlankAccepted(ans.acceptedAnswers.join(' | '));
    } else if (ans.kind === 'short_answer') {
      setShortAnswerGuide(ans.expectedAnswerGuide);
    }

    setExplanation(existingQuestion.explanation);
    setExplanationHi(existingQuestion.explanationHi ?? '');
    setSolutionSteps(existingQuestion.solutionSteps ?? '');
    setSubjectId(existingQuestion.subjectId);
    setTopicId(existingQuestion.topicId);
    setSubtopicId(existingQuestion.subtopicId ?? '');
    setExamCategoryIds(existingQuestion.examCategoryIds);
    setExamName(existingQuestion.examName ?? '');
    setExamYear(
      existingQuestion.examYear ? String(existingQuestion.examYear) : '',
    );
    setDifficulty(existingQuestion.difficulty);
    setMarks(String(existingQuestion.marks));
    setNegativeMarks(String(existingQuestion.negativeMarks));
    setEstimatedSeconds(String(existingQuestion.estimatedSeconds));
    setTagsInput(existingQuestion.tags.join(', '));
    setSourceName(existingQuestion.source.sourceName);
    setSourceUrl(existingQuestion.source.sourceUrl ?? '');
    setLicenseType(existingQuestion.source.licenseType);
    setLicenseNotes(existingQuestion.source.licenseNotes ?? '');
    setRedistributable(existingQuestion.source.redistributable);
    setIsDirty(false);
  }, [existingQuestion]);

  const subjectTopics = useMemo(
    () =>
      taxonomy.topics.filter(
        (top) => top.subjectId === subjectId && top.parentTopicId === null,
      ),
    [taxonomy.topics, subjectId],
  );

  const subtopicsForTopic = useMemo(
    () =>
      taxonomy.topics.filter(
        (top) => top.subjectId === subjectId && top.parentTopicId === topicId,
      ),
    [taxonomy.topics, subjectId, topicId],
  );

  const selectedTopicRecord = useMemo(
    () => taxonomy.topics.find((top) => top.id === (subtopicId || topicId)),
    [taxonomy.topics, topicId, subtopicId],
  );

  // Keep topicId aligned when subjectId changes
  useEffect(() => {
    if (
      subjectTopics.length > 0 &&
      !subjectTopics.some((tItem) => tItem.id === topicId)
    ) {
      setTopicId(subjectTopics[0].id);
      setSubtopicId('');
    }
  }, [subjectTopics, topicId]);

  const structuredAnswer: StructuredQuestionAnswer = useMemo(() => {
    switch (type) {
      case 'single_choice':
        return { kind: 'single_choice', correctOptionId: singleCorrectId };
      case 'multiple_select':
        return { kind: 'multiple_select', correctOptionIds: multiCorrectIds };
      case 'true_false':
        return { kind: 'true_false', correctBoolean: trueFalseAnswer };
      case 'numerical':
        return {
          kind: 'numerical',
          value: Number(numericalValue),
          tolerance:
            numericalTolerance.trim() !== '' ? Number(numericalTolerance) : 0,
          unit: numericalUnit.trim() || undefined,
        };
      case 'fill_blank':
        return {
          kind: 'fill_blank',
          acceptedAnswers: fillBlankAccepted
            .split(/[|,;]+/)
            .map((a) => a.trim())
            .filter(Boolean),
          caseSensitive: false,
        };
      case 'short_answer':
        return {
          kind: 'short_answer',
          expectedAnswerGuide: shortAnswerGuide.trim(),
          requiresManualReview: true,
        };
    }
  }, [
    type,
    singleCorrectId,
    multiCorrectIds,
    trueFalseAnswer,
    numericalValue,
    numericalTolerance,
    numericalUnit,
    fillBlankAccepted,
    shortAnswerGuide,
  ]);

  const candidateQuestion: QuestionRecord = useMemo(() => {
    const nowIso = new Date().toISOString();
    return {
      id: existingQuestion?.id ?? 'q_draft_preview',
      type,
      statement,
      statementHi: statementHi.trim() || undefined,
      language,
      options:
        type === 'single_choice' || type === 'multiple_select' ? options : [],
      answer: structuredAnswer,
      explanation,
      explanationHi: explanationHi.trim() || undefined,
      solutionSteps: solutionSteps.trim() || undefined,
      latexExpression: latexExpression.trim() || undefined,
      subjectId,
      topicId,
      topicCode: selectedTopicRecord?.topicCode,
      subtopicId: subtopicId || null,
      examCategoryIds,
      examName: examName.trim() || undefined,
      examYear:
        examYear.trim() !== '' && !Number.isNaN(Number(examYear))
          ? Number(examYear)
          : null,
      difficulty,
      marks: Number(marks) || 0,
      negativeMarks: Number(negativeMarks) || 0,
      estimatedSeconds: Number(estimatedSeconds) || 0,
      tags: normalizeTagList(tagsInput),
      source: {
        sourceType: existingQuestion?.source.sourceType ?? 'original',
        sourceName: sourceName.trim(),
        sourceUrl: sourceUrl.trim() || undefined,
        licenseType,
        licenseNotes: licenseNotes.trim() || undefined,
        isSampleData: licenseType === 'internal_sample',
        redistributable,
      },
      review: existingQuestion?.review ?? {},
      status: existingQuestion?.status ?? 'draft',
      version: existingQuestion?.version ?? 1,
      versionHistory: existingQuestion?.versionHistory ?? [],
      authorName: existingQuestion?.authorName ?? 'ZUSTUDY Admin',
      createdAt: existingQuestion?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };
  }, [
    existingQuestion,
    type,
    statement,
    statementHi,
    language,
    options,
    structuredAnswer,
    explanation,
    explanationHi,
    solutionSteps,
    latexExpression,
    subjectId,
    topicId,
    selectedTopicRecord,
    subtopicId,
    examCategoryIds,
    examName,
    examYear,
    difficulty,
    marks,
    negativeMarks,
    estimatedSeconds,
    tagsInput,
    sourceName,
    sourceUrl,
    licenseType,
    licenseNotes,
    redistributable,
  ]);

  const validation = useMemo(
    () => validateQuestionRecord(candidateQuestion, taxonomy),
    [candidateQuestion, taxonomy],
  );

  const duplicateCheck = useMemo(
    () =>
      detectQuestionDuplicate(
        candidateQuestion,
        questions,
        existingQuestion?.id,
      ),
    [candidateQuestion, questions, existingQuestion?.id],
  );

  const handleAddOption = () => {
    const nextLetter = String.fromCharCode(97 + options.length);
    const newId = `opt_${nextLetter}_${Date.now().toString(36).slice(-2)}`;
    setOptions((prev) => [
      ...prev,
      { id: options.length < 26 ? `opt_${nextLetter}` : newId, text: '' },
    ]);
    setIsDirty(true);
  };

  const handleRemoveOption = (optId: string) => {
    if (options.length <= 2) return;
    const next = options.filter((o) => o.id !== optId);
    setOptions(next);
    if (singleCorrectId === optId && next[0]) {
      setSingleCorrectId(next[0].id);
    }
    setMultiCorrectIds((prev) => prev.filter((id) => id !== optId));
    setIsDirty(true);
  };

  const handleMoveOption = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= options.length) return;
    const copy = [...options];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    setOptions(copy);
    setIsDirty(true);
  };

  const handleConvertToStandardMcq = () => {
    const converted = convertQuestionToFourOptionMcq(candidateQuestion);
    setType('single_choice');
    setOptions(converted.options);
    if (converted.answer.kind === 'single_choice') {
      setSingleCorrectId(converted.answer.correctOptionId);
    }
    setIsDirty(true);
    setFeedback({
      tone: 'success',
      message:
        'Converted to standardized 4-option (A, B, C, D) single-correct-answer MCQ. Review options before saving.',
    });
  };

  const handleSaveWithStatus = async (targetStatus: QuestionStatus) => {
    setFeedback(null);
    if (!validation.isValid) {
      setFeedback({
        tone: 'error',
        message: validation.errors[0] || t('errors.validation'),
      });
      return;
    }
    if (targetStatus === 'published') {
      if (!validation.canPublish) {
        setFeedback({
          tone: 'error',
          message:
            'Question cannot be published until all required fields and taxonomy references are valid.',
        });
        return;
      }
      if (!isStandardFourOptionMcq(candidateQuestion)) {
        setFeedback({
          tone: 'error',
          message:
            'Student practice requires a standardized 4-option (A, B, C, D) single-correct-answer MCQ before publishing.',
        });
        return;
      }
    }

    try {
      const saved = await saveQuestion({
        id: existingQuestion?.id,
        type,
        statement,
        statementHi: statementHi.trim() || undefined,
        language,
        options:
          type === 'single_choice' || type === 'multiple_select' ? options : [],
        answer: structuredAnswer,
        explanation,
        explanationHi: explanationHi.trim() || undefined,
        solutionSteps,
        latexExpression,
        subjectId,
        topicId,
        topicCode: selectedTopicRecord?.topicCode,
        subtopicId: subtopicId || null,
        examCategoryIds,
        examName,
        examYear:
          examYear.trim() !== '' && !Number.isNaN(Number(examYear))
            ? Number(examYear)
            : null,
        difficulty,
        marks: Number(marks),
        negativeMarks: Number(negativeMarks),
        estimatedSeconds: Number(estimatedSeconds),
        tags: normalizeTagList(tagsInput),
        source: {
          sourceType: existingQuestion?.source.sourceType ?? 'original',
          sourceName,
          sourceUrl,
          licenseType,
          licenseNotes,
          isSampleData: licenseType === 'internal_sample',
          redistributable,
        },
        status: targetStatus,
      });

      setIsDirty(false);
      setFeedback({
        tone: 'success',
        message: `Question "${saved.id}" saved with status "${saved.status}".`,
      });
      if (!isEditing) {
        navigate(`/app/admin/questions/${saved.id}`, { replace: true });
      }
    } catch (err) {
      setFeedback({
        tone: 'error',
        message:
          err instanceof Error ? err.message : 'Could not save question.',
      });
    }
  };

  const handleDuplicateCurrent = async () => {
    if (!existingQuestion) return;
    const copy = await duplicateQuestion(existingQuestion.id);
    navigate(`/app/admin/questions/${copy.id}`);
  };

  return (
    <PageContainer className="space-y-6 pb-12">
      <QuestionBankHeaderNav />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            {isEditing
              ? `${t('questionBank.editor.editTitle')} (${existingQuestion?.id ?? questionId})`
              : t('questionBank.editor.createTitle')}
          </h2>
          {existingQuestion && (
            <p className="text-xs text-foreground-muted">
              Status: {t(`questionBank.status.${existingQuestion.status}`)} ·
              Version v{existingQuestion.version} · Last updated{' '}
              {existingQuestion.updatedAt.slice(0, 10)}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {existingQuestion && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => void handleDuplicateCurrent()}
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              {t('questionBank.browser.duplicate')}
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void handleSaveWithStatus('draft')}
          >
            <Save className="mr-1.5 h-3.5 w-3.5" />
            {t('questionBank.editor.saveDraft')}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void handleSaveWithStatus('pending_review')}
          >
            <Send className="mr-1.5 h-3.5 w-3.5" />
            {t('questionBank.editor.submitReview')}
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => void handleSaveWithStatus('published')}
          >
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
            {t('questionBank.editor.publishNow')}
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          role="alert"
          className={
            feedback.tone === 'success'
              ? 'rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-foreground'
              : 'rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm font-medium text-danger'
          }
        >
          {feedback.message}
        </div>
      )}

      {duplicateCheck.matchType !== 'none' && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-xs text-foreground"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 text-warning shrink-0" />
          <div>
            <span className="font-semibold">Duplicate Warning: </span>
            <span>{duplicateCheck.reason}</span>
          </div>
        </div>
      )}

      {!isStandardFourOptionMcq(candidateQuestion) && (
        <div
          role="region"
          aria-label="4-Option MCQ Standardization"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-foreground"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <div>
              <p className="font-bold text-foreground">
                4-Option Single-Correct MCQ Standard Required for Student
                Practice
              </p>
              <p className="text-foreground-soft">
                All student-facing competitive exam questions must use 4 options
                (A, B, C, D) with 1 correct option. Convert this question to
                standard 4-option MCQ format with one click.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleConvertToStandardMcq}
          >
            Convert to 4-Option MCQ
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Structured Form Sections */}
        <div className="space-y-5 lg:col-span-7">
          {/* Section 1: Question Content & Type */}
          <Card className="space-y-4 p-5">
            <h3 className="text-sm font-bold text-foreground">
              {t('questionBank.editor.sectionContent')}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="qe-type"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.typeLabel')}
                </label>
                <select
                  id="qe-type"
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value as QuestionType);
                    setIsDirty(true);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  {(
                    [
                      'single_choice',
                      'multiple_select',
                      'true_false',
                      'numerical',
                      'fill_blank',
                      'short_answer',
                    ] as const
                  ).map((qType) => (
                    <option key={qType} value={qType}>
                      {t(`questionBank.type.${qType}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="qe-language"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.languageLabel')}
                </label>
                <select
                  id="qe-language"
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value as Language);
                    setIsDirty(true);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="en">English (en)</option>
                  <option value="hi">Hindi / हिंदी (hi)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="qe-statement"
                className="block text-xs font-semibold text-foreground"
              >
                {t('questionBank.editor.statementLabel')}
              </label>
              <textarea
                id="qe-statement"
                rows={3}
                value={statement}
                onChange={(e) => {
                  setStatement(e.target.value);
                  setIsDirty(true);
                }}
                placeholder={t('questionBank.editor.statementPlaceholder')}
                className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="qe-statement-hi"
                className="block text-xs font-semibold text-foreground"
              >
                Hindi Question Statement (प्रश्न कथन - हिंदी)
              </label>
              <textarea
                id="qe-statement-hi"
                rows={3}
                value={statementHi}
                onChange={(e) => {
                  setStatementHi(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="हिंदी में प्रश्न कथन दर्ज करें..."
                className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="qe-latex"
                className="block text-xs font-semibold text-foreground"
              >
                {t('questionBank.editor.latexLabel')}
              </label>
              <Input
                id="qe-latex"
                value={latexExpression}
                onChange={(e) => {
                  setLatexExpression(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="e.g. \frac{a+b}{c} = 12"
              />
            </div>
          </Card>

          {/* Section 2 & 3: Dynamic Options & Correct Answer */}
          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">
                {type === 'single_choice' || type === 'multiple_select'
                  ? `${t('questionBank.editor.sectionOptions')} & ${t('questionBank.editor.sectionAnswer')}`
                  : t('questionBank.editor.sectionAnswer')}
              </h3>
              {(type === 'single_choice' || type === 'multiple_select') && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleAddOption}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  {t('questionBank.editor.addOption')}
                </Button>
              )}
            </div>

            {(type === 'single_choice' || type === 'multiple_select') && (
              <div className="space-y-2.5">
                {options.map((opt, idx) => {
                  const isCorrect =
                    type === 'single_choice'
                      ? singleCorrectId === opt.id
                      : multiCorrectIds.includes(opt.id);

                  return (
                    <div
                      key={opt.id}
                      className="flex items-center gap-2 rounded-lg border border-border bg-background-Elevated p-2.5"
                    >
                      {type === 'single_choice' ? (
                        <input
                          type="radio"
                          name="single-correct-option"
                          aria-label={`Mark ${opt.id} as correct`}
                          checked={isCorrect}
                          onChange={() => {
                            setSingleCorrectId(opt.id);
                            setIsDirty(true);
                          }}
                        />
                      ) : (
                        <input
                          type="checkbox"
                          aria-label={`Mark ${opt.id} as correct`}
                          checked={isCorrect}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setMultiCorrectIds((prev) => [...prev, opt.id]);
                            } else {
                              setMultiCorrectIds((prev) =>
                                prev.filter((id) => id !== opt.id),
                              );
                            }
                            setIsDirty(true);
                          }}
                        />
                      )}

                      <span className="font-mono text-xs font-semibold text-foreground-muted shrink-0">
                        {opt.id}
                      </span>

                      <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                        <Input
                          aria-label={`Option text for ${opt.id}`}
                          placeholder="English option text"
                          value={opt.text}
                          onChange={(e) => {
                            const next = [...options];
                            next[idx] = { ...opt, text: e.target.value };
                            setOptions(next);
                            setIsDirty(true);
                          }}
                        />
                        <Input
                          aria-label={`Hindi option text for ${opt.id}`}
                          placeholder="Hindi option text (हिंदी विकल्प)"
                          value={opt.textHi ?? ''}
                          onChange={(e) => {
                            const next = [...options];
                            next[idx] = { ...opt, textHi: e.target.value };
                            setOptions(next);
                            setIsDirty(true);
                          }}
                        />
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label={`Move ${opt.id} up`}
                          disabled={idx === 0}
                          onClick={() => handleMoveOption(idx, 'up')}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label={`Move ${opt.id} down`}
                          disabled={idx === options.length - 1}
                          onClick={() => handleMoveOption(idx, 'down')}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove ${opt.id}`}
                          disabled={options.length <= 2}
                          onClick={() => handleRemoveOption(opt.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-danger" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {type === 'true_false' && (
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                  <input
                    type="radio"
                    name="tf-answer"
                    checked={trueFalseAnswer === true}
                    onChange={() => {
                      setTrueFalseAnswer(true);
                      setIsDirty(true);
                    }}
                  />
                  <span>True (सत्य)</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                  <input
                    type="radio"
                    name="tf-answer"
                    checked={trueFalseAnswer === false}
                    onChange={() => {
                      setTrueFalseAnswer(false);
                      setIsDirty(true);
                    }}
                  />
                  <span>False (असत्य)</span>
                </label>
              </div>
            )}

            {type === 'numerical' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label
                    htmlFor="qe-num-value"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Expected Numeric Value
                  </label>
                  <Input
                    id="qe-num-value"
                    type="number"
                    step="any"
                    value={numericalValue}
                    onChange={(e) => {
                      setNumericalValue(e.target.value);
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="qe-num-tol"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Acceptable Tolerance (±)
                  </label>
                  <Input
                    id="qe-num-tol"
                    type="number"
                    step="any"
                    min="0"
                    value={numericalTolerance}
                    onChange={(e) => {
                      setNumericalTolerance(e.target.value);
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="qe-num-unit"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Unit (Optional)
                  </label>
                  <Input
                    id="qe-num-unit"
                    value={numericalUnit}
                    onChange={(e) => {
                      setNumericalUnit(e.target.value);
                      setIsDirty(true);
                    }}
                    placeholder="e.g. km/h, seconds"
                  />
                </div>
              </div>
            )}

            {type === 'fill_blank' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="qe-fill-blank"
                  className="block text-xs font-semibold text-foreground"
                >
                  Accepted Answer(s) (separate alternatives with |)
                </label>
                <Input
                  id="qe-fill-blank"
                  value={fillBlankAccepted}
                  onChange={(e) => {
                    setFillBlankAccepted(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="e.g. Cancer | Tropic of Cancer"
                />
              </div>
            )}

            {type === 'short_answer' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="qe-short-guide"
                  className="block text-xs font-semibold text-foreground"
                >
                  Expected Answer Guide & Key Evaluation Points
                </label>
                <textarea
                  id="qe-short-guide"
                  rows={3}
                  value={shortAnswerGuide}
                  onChange={(e) => {
                    setShortAnswerGuide(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Provide the model answer and key points for manual review..."
                  className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-foreground"
                />
              </div>
            )}
          </Card>

          {/* Section 4: Explanation & Solution */}
          <Card className="space-y-4 p-5">
            <h3 className="text-sm font-bold text-foreground">
              {t('questionBank.editor.sectionExplanation')}
            </h3>
            <div className="space-y-1.5">
              <label
                htmlFor="qe-explanation"
                className="block text-xs font-semibold text-foreground"
              >
                {t('questionBank.editor.explanationLabel')}
              </label>
              <textarea
                id="qe-explanation"
                rows={3}
                value={explanation}
                onChange={(e) => {
                  setExplanation(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Explain why the correct answer is right..."
                className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="qe-explanation-hi"
                className="block text-xs font-semibold text-foreground"
              >
                Hindi Explanation (व्याख्या - हिंदी)
              </label>
              <textarea
                id="qe-explanation-hi"
                rows={3}
                value={explanationHi}
                onChange={(e) => {
                  setExplanationHi(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="सही उत्तर की हिंदी में व्याख्या दर्ज करें..."
                className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="qe-solution-steps"
                className="block text-xs font-semibold text-foreground"
              >
                {t('questionBank.editor.solutionStepsLabel')}
              </label>
              <textarea
                id="qe-solution-steps"
                rows={2}
                value={solutionSteps}
                onChange={(e) => {
                  setSolutionSteps(e.target.value);
                  setIsDirty(true);
                }}
                className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-foreground"
              />
            </div>
          </Card>

          {/* Section 5 & 6: Classification, Taxonomy & Exam Metadata */}
          <Card className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-foreground">
                {t('questionBank.editor.sectionTaxonomy')} &{' '}
                {t('questionBank.editor.sectionExam')}
              </h3>
              {selectedTopicRecord?.topicCode && (
                <span className="rounded border border-primary/40 bg-primary/10 px-2.5 py-0.5 font-mono text-xs font-bold text-primary">
                  Topic Code: {selectedTopicRecord.topicCode}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label
                  htmlFor="qe-subject"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.subjectLabel')}
                </label>
                <select
                  id="qe-subject"
                  value={subjectId}
                  onChange={(e) => {
                    setSubjectId(e.target.value);
                    setIsDirty(true);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  {taxonomy.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subjectCode ? `[${s.subjectCode}] ` : ''}
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="qe-topic"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.topicLabel')}
                </label>
                <select
                  id="qe-topic"
                  value={topicId}
                  onChange={(e) => {
                    setTopicId(e.target.value);
                    setSubtopicId('');
                    setIsDirty(true);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  {subjectTopics.map((top) => (
                    <option key={top.id} value={top.id}>
                      [{top.topicCode}] {top.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="qe-subtopic"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.subtopicLabel')}
                </label>
                <select
                  id="qe-subtopic"
                  value={subtopicId}
                  onChange={(e) => {
                    setSubtopicId(e.target.value);
                    setIsDirty(true);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="">None</option>
                  {subtopicsForTopic.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      [{sub.topicCode}] {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-foreground">
                {t('questionBank.editor.examsLabel')}
              </span>
              <div className="flex flex-wrap gap-2">
                {taxonomy.exams.map((ex) => {
                  const checked = examCategoryIds.includes(ex.id);
                  return (
                    <label
                      key={ex.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background-Elevated px-2.5 py-1.5 text-xs text-foreground"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setExamCategoryIds((prev) => [...prev, ex.id]);
                          } else {
                            setExamCategoryIds((prev) =>
                              prev.filter((id) => id !== ex.id),
                            );
                          }
                          setIsDirty(true);
                        }}
                      />
                      <span>{ex.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="qe-exam-name"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.examNameLabel')}
                </label>
                <Input
                  id="qe-exam-name"
                  value={examName}
                  onChange={(e) => {
                    setExamName(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="e.g. SSC CGL Tier-1 Practice"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="qe-exam-year"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.examYearLabel')}
                </label>
                <Input
                  id="qe-exam-year"
                  type="number"
                  value={examYear}
                  onChange={(e) => {
                    setExamYear(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="2026"
                />
              </div>
            </div>
          </Card>

          {/* Section 7 & 8: Scoring, Difficulty, Source & Licensing */}
          <Card className="space-y-4 p-5">
            <h3 className="text-sm font-bold text-foreground">
              {t('questionBank.editor.sectionScoring')} &{' '}
              {t('questionBank.editor.sectionSource')}
            </h3>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <label
                  htmlFor="qe-difficulty"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.difficultyLabel')}
                </label>
                <select
                  id="qe-difficulty"
                  value={difficulty}
                  onChange={(e) => {
                    setDifficulty(e.target.value as QuestionDifficulty);
                    setIsDirty(true);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  {(['easy', 'medium', 'hard'] as const).map((diff) => (
                    <option key={diff} value={diff}>
                      {t(`questionBank.difficulty.${diff}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="qe-marks"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.marksLabel')}
                </label>
                <Input
                  id="qe-marks"
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={marks}
                  onChange={(e) => {
                    setMarks(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="qe-neg-marks"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.negativeMarksLabel')}
                </label>
                <Input
                  id="qe-neg-marks"
                  type="number"
                  step="0.25"
                  min="0"
                  value={negativeMarks}
                  onChange={(e) => {
                    setNegativeMarks(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="qe-est-seconds"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.estimatedSecondsLabel')}
                </label>
                <Input
                  id="qe-est-seconds"
                  type="number"
                  min="5"
                  max="3600"
                  value={estimatedSeconds}
                  onChange={(e) => {
                    setEstimatedSeconds(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="qe-tags"
                className="block text-xs font-semibold text-foreground"
              >
                {t('questionBank.editor.tagsLabel')}
              </label>
              <Input
                id="qe-tags"
                value={tagsInput}
                onChange={(e) => {
                  setTagsInput(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="percentage, arithmetic, tier-1"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="qe-source-name"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.sourceNameLabel')}
                </label>
                <Input
                  id="qe-source-name"
                  value={sourceName}
                  onChange={(e) => {
                    setSourceName(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="qe-license"
                  className="block text-xs font-semibold text-foreground"
                >
                  {t('questionBank.editor.licenseTypeLabel')}
                </label>
                <select
                  id="qe-license"
                  value={licenseType}
                  onChange={(e) => {
                    setLicenseType(e.target.value as QuestionLicenseType);
                    setIsDirty(true);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="original_zustudy">
                    Original ZUSTUDY Content
                  </option>
                  <option value="internal_sample">
                    Illustrative Sample Content
                  </option>
                  <option value="public_domain">Public Domain</option>
                  <option value="cc_by">Creative Commons (CC-BY)</option>
                  <option value="cc_by_sa">Creative Commons (CC-BY-SA)</option>
                  <option value="licensed_partner">
                    Authorized Partner Feed
                  </option>
                </select>
              </div>
            </div>
          </Card>

          {/* Cancel / Unsaved Changes Bar */}
          <div className="flex items-center justify-between">
            {confirmDiscard ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-warning">
                  Discard unsaved changes?
                </span>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => navigate(ROUTES.adminQuestionBank)}
                >
                  Discard & Exit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDiscard(false)}
                >
                  Keep Editing
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (isDirty) {
                    setConfirmDiscard(true);
                  } else {
                    navigate(ROUTES.adminQuestionBank);
                  }
                }}
              >
                {t('questionBank.editor.cancel')}
              </Button>
            )}
          </div>
        </div>

        {/* Right Column: Live Preview, Validation Summary & Version History */}
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-foreground">
              {t('questionBank.editor.livePreview')}
            </h3>
            <QuestionPreviewCard
              question={candidateQuestion}
              taxonomy={taxonomy}
              showExplanation
            />
          </div>

          <Card className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
                Validation Readiness
              </h4>
              <span
                className={
                  validation.isValid
                    ? 'text-xs font-semibold text-success'
                    : 'text-xs font-semibold text-danger'
                }
              >
                {validation.isValid ? 'Ready to Save / Publish' : 'Needs Fixes'}
              </span>
            </div>

            {validation.errors.length > 0 && (
              <ul className="space-y-1 text-xs text-danger">
                {validation.errors.map((err, i) => (
                  <li key={i}>• {err}</li>
                ))}
              </ul>
            )}

            {validation.warnings.length > 0 && (
              <ul className="space-y-1 text-xs text-warning">
                {validation.warnings.map((warn, i) => (
                  <li key={i}>• {warn}</li>
                ))}
              </ul>
            )}

            {validation.isValid && validation.warnings.length === 0 && (
              <p className="text-xs text-foreground-muted">
                All required fields, option IDs, answer references, and taxonomy
                classifications are valid.
              </p>
            )}
          </Card>

          {existingQuestion && existingQuestion.versionHistory.length > 0 && (
            <Card className="space-y-3 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
                Version History (v{existingQuestion.version})
              </h4>
              <div className="space-y-2 text-xs">
                {[...existingQuestion.versionHistory]
                  .reverse()
                  .map((entry) => (
                    <div
                      key={`${entry.version}-${entry.timestamp}`}
                      className="border-b border-border pb-2 last:border-none last:pb-0"
                    >
                      <div className="font-semibold text-foreground">
                        v{entry.version} · {entry.status} · {entry.actor}
                      </div>
                      <div className="text-foreground-soft">
                        {entry.summary}
                      </div>
                      <div className="numeric-tabular text-foreground-muted">
                        {entry.timestamp.slice(0, 19).replace('T', ' ')}
                      </div>
                    </div>
                  ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
