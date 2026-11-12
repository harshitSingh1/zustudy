import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { QuestionBankHeaderNav } from '@/features/question-bank/components/QuestionBankHeaderNav';
import { useTranslation } from '@/i18n';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import type { CompetitiveExamCategoryKey } from '@/types/domain';
import type {
  TaxonomyTopicRecord,
  TopicContentPublishStatus,
  TopicLearningContent,
} from '@/types/questionTaxonomy';

export function QuestionTaxonomyPage() {
  const { t } = useTranslation();

  const {
    isHydrated,
    loadQuestionBank,
    questions,
    taxonomy,
    upsertSubject,
    toggleSubjectActive,
    archiveSubject,
    deleteSubject,
    reorderSubject,
    upsertTopic,
    toggleTopicActive,
    archiveTopic,
    deleteTopic,
    reorderTopic,
    upsertExam,
    toggleExamActive,
    archiveExam,
    deleteExam,
  } = useQuestionBankStore();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    taxonomy.subjects[0]?.id ?? 'tax_subj_mathematics',
  );
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  // Subject form state
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [subjectNameHi, setSubjectNameHi] = useState('');
  const [subjectMappedKeys, setSubjectMappedKeys] = useState('');

  // Topic/Subtopic form state
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [topicName, setTopicName] = useState('');
  const [topicNameHi, setTopicNameHi] = useState('');
  const [topicChapterName, setTopicChapterName] = useState('');
  const [topicParentId, setTopicParentId] = useState<string>('');
  const [showLearningEditor, setShowLearningEditor] = useState(false);
  const [contentStatus, setContentStatus] =
    useState<TopicContentPublishStatus>('published');
  const [contentIntro, setContentIntro] = useState('');
  const [contentConceptsText, setContentConceptsText] = useState('');
  const [contentFormulasText, setContentFormulasText] = useState('');
  const [contentShortcutsText, setContentShortcutsText] = useState('');
  const [contentMistakesText, setContentMistakesText] = useState('');
  const [contentImportantPointsText, setContentImportantPointsText] =
    useState('');

  // Exam form state
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examName, setExamName] = useState('');
  const [examCategory, setExamCategory] =
    useState<CompetitiveExamCategoryKey>('ssc');

  useEffect(() => {
    if (!isHydrated) {
      void loadQuestionBank();
    }
  }, [isHydrated, loadQuestionBank]);

  const parentTopicsForSelectedSubject = useMemo(
    () =>
      taxonomy.topics.filter(
        (top) =>
          top.subjectId === selectedSubjectId && top.parentTopicId === null,
      ),
    [taxonomy.topics, selectedSubjectId],
  );

  const countQuestionsForSubject = (subjId: string) =>
    questions.filter((q) => q.subjectId === subjId).length;

  const countQuestionsForTopic = (topId: string) =>
    questions.filter((q) => q.topicId === topId || q.subtopicId === topId)
      .length;

  const countQuestionsForExam = (exId: string) =>
    questions.filter((q) => q.examCategoryIds.includes(exId)).length;

  const populateTopicEditor = (top: TaxonomyTopicRecord) => {
    setEditingTopicId(top.id);
    setTopicName(top.name);
    setTopicNameHi(top.nameHi ?? '');
    setTopicChapterName(top.chapterName ?? '');
    setTopicParentId(top.parentTopicId ?? '');
    const lc = top.learningContent;
    if (lc) {
      setContentStatus(lc.status ?? 'published');
      setContentIntro(lc.introduction ?? '');
      setContentConceptsText((lc.coreConcepts ?? []).join('\n'));
      setContentFormulasText(
        (lc.formulas ?? [])
          .map((f) => `${f.title} | ${f.expression} | ${f.note ?? ''}`)
          .join('\n'),
      );
      setContentShortcutsText(
        (lc.shortcuts ?? [])
          .map((s) => `${s.title} | ${s.rule}`)
          .join('\n'),
      );
      setContentMistakesText((lc.commonMistakes ?? []).join('\n'));
      setContentImportantPointsText((lc.importantPoints ?? []).join('\n'));
    } else {
      setContentStatus('published');
      setContentIntro('');
      setContentConceptsText('');
      setContentFormulasText('');
      setContentShortcutsText('');
      setContentMistakesText('');
      setContentImportantPointsText('');
    }
  };

  const resetTopicEditor = () => {
    setEditingTopicId(null);
    setTopicName('');
    setTopicNameHi('');
    setTopicChapterName('');
    setTopicParentId('');
    setShowLearningEditor(false);
    setContentStatus('published');
    setContentIntro('');
    setContentConceptsText('');
    setContentFormulasText('');
    setContentShortcutsText('');
    setContentMistakesText('');
    setContentImportantPointsText('');
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await upsertSubject({
        id: editingSubjectId ?? undefined,
        name: subjectName,
        nameHi: subjectNameHi || undefined,
        mappedStudentSubjectKeys: subjectMappedKeys
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setEditingSubjectId(null);
      setSubjectName('');
      setSubjectNameHi('');
      setSubjectMappedKeys('');
      setFeedback({ tone: 'success', message: 'Taxonomy subject saved.' });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not save subject.',
      });
    }
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const existingTopic = editingTopicId
        ? taxonomy.topics.find((item) => item.id === editingTopicId)
        : undefined;

      let learningContent: TopicLearningContent | undefined =
        existingTopic?.learningContent;

      if (
        showLearningEditor ||
        contentIntro.trim() ||
        contentConceptsText.trim() ||
        contentFormulasText.trim() ||
        contentShortcutsText.trim()
      ) {
        const coreConcepts = contentConceptsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);
        const formulas = contentFormulasText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line, index) => {
            const [titlePart, exprPart, notePart] = line
              .split('|')
              .map((part) => part.trim());
            return {
              id: `f_${index + 1}`,
              title: titlePart || `Formula ${index + 1}`,
              expression: exprPart || titlePart || '',
              note: notePart || undefined,
            };
          });
        const shortcuts = contentShortcutsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line, index) => {
            const [titlePart, rulePart] = line
              .split('|')
              .map((part) => part.trim());
            return {
              id: `s_${index + 1}`,
              title: titlePart || `Shortcut ${index + 1}`,
              rule: rulePart || titlePart || '',
              tag: 'trick' as const,
            };
          });
        const commonMistakes = contentMistakesText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);
        const importantPoints = contentImportantPointsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);

        learningContent = {
          status: contentStatus,
          introduction:
            contentIntro.trim() ||
            existingTopic?.learningContent?.introduction ||
            `Core competitive exam concepts and quick tricks for ${topicName.trim()}.`,
          coreConcepts:
            coreConcepts.length > 0
              ? coreConcepts
              : existingTopic?.learningContent?.coreConcepts ?? [],
          formulas:
            formulas.length > 0
              ? formulas
              : existingTopic?.learningContent?.formulas ?? [],
          shortcuts:
            shortcuts.length > 0
              ? shortcuts
              : existingTopic?.learningContent?.shortcuts ?? [],
          commonMistakes:
            commonMistakes.length > 0
              ? commonMistakes
              : existingTopic?.learningContent?.commonMistakes ?? [],
          importantPoints:
            importantPoints.length > 0
              ? importantPoints
              : existingTopic?.learningContent?.importantPoints ?? [],
          solvedExamples:
            existingTopic?.learningContent?.solvedExamples ?? [],
          updatedAt: new Date().toISOString(),
        };
      }

      await upsertTopic({
        id: editingTopicId ?? undefined,
        subjectId: selectedSubjectId,
        parentTopicId: topicParentId || null,
        name: topicName,
        nameHi: topicNameHi || undefined,
        chapterName: topicChapterName.trim() || undefined,
        learningContent,
      });
      resetTopicEditor();
      setFeedback({ tone: 'success', message: 'Taxonomy topic saved.' });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not save topic.',
      });
    }
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await upsertExam({
        id: editingExamId ?? undefined,
        name: examName,
        category: examCategory,
      });
      setEditingExamId(null);
      setExamName('');
      setFeedback({ tone: 'success', message: 'Taxonomy exam saved.' });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not save exam.',
      });
    }
  };

  const handleSafeDeleteSubject = async (subjId: string) => {
    setFeedback(null);
    try {
      await deleteSubject(subjId);
      setFeedback({ tone: 'success', message: 'Subject deleted.' });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message:
          err instanceof Error ? err.message : 'Cannot delete referenced subject.',
      });
    }
  };

  const handleSafeDeleteTopic = async (topId: string) => {
    setFeedback(null);
    try {
      await deleteTopic(topId);
      setFeedback({ tone: 'success', message: 'Topic deleted.' });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message:
          err instanceof Error ? err.message : 'Cannot delete referenced topic.',
      });
    }
  };

  const handleSafeDeleteExam = async (exId: string) => {
    setFeedback(null);
    try {
      await deleteExam(exId);
      setFeedback({ tone: 'success', message: 'Exam deleted.' });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message:
          err instanceof Error ? err.message : 'Cannot delete referenced exam.',
      });
    }
  };

  return (
    <PageContainer className="space-y-6 pb-12">
      <QuestionBankHeaderNav />

      <div>
        <h2 className="text-lg font-bold text-foreground">
          {t('questionBank.taxonomy.title')}
        </h2>
        <p className="text-xs text-foreground-muted">
          {t('questionBank.taxonomy.subtitle')}
        </p>
      </div>

      {feedback && (
        <div
          role="alert"
          className={
            feedback.tone === 'success'
              ? 'rounded-lg border border-success/40 bg-success/10 px-4 py-2.5 text-xs font-medium text-foreground'
              : 'rounded-lg border border-danger/40 bg-danger/10 px-4 py-2.5 text-xs font-medium text-danger'
          }
        >
          {feedback.message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Column 1: Subjects Taxonomy */}
        <Card className="space-y-4 p-5 lg:col-span-5">
          <h3 className="text-sm font-bold text-foreground">
            1. Global Subjects ({taxonomy.subjects.length})
          </h3>

          <form onSubmit={(e) => void handleSaveSubject(e)} className="space-y-2.5">
            <Input
              aria-label="Subject Name"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="New or edited subject name (e.g. Reasoning)"
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                aria-label="Subject Hindi Name"
                value={subjectNameHi}
                onChange={(e) => setSubjectNameHi(e.target.value)}
                placeholder="Hindi name (optional)"
              />
              <Input
                aria-label="Student Subject Key Mapping"
                value={subjectMappedKeys}
                onChange={(e) => setSubjectMappedKeys(e.target.value)}
                placeholder="Mapped keys (e.g. math, quant)"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button type="submit" size="sm" variant="primary">
                <Plus className="mr-1 h-3.5 w-3.5" />
                {editingSubjectId ? 'Update Subject' : 'Add Subject'}
              </Button>
              {editingSubjectId && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditingSubjectId(null);
                    setSubjectName('');
                    setSubjectNameHi('');
                    setSubjectMappedKeys('');
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>

          <div className="divide-y divide-border">
            {taxonomy.subjects.map((subj, idx) => {
              const qCount = countQuestionsForSubject(subj.id);
              const isSelected = selectedSubjectId === subj.id;
              return (
                <div
                  key={subj.id}
                  className={`flex items-center justify-between gap-2 py-2.5 text-xs ${
                    isSelected ? 'font-semibold text-primary' : 'text-foreground'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectId(subj.id)}
                    className="text-left hover:underline min-w-0"
                  >
                    <div className="truncate">
                      {subj.name} {subj.isArchived ? '(Archived)' : ''}
                    </div>
                    <div className="text-foreground-muted font-normal numeric-tabular">
                      {qCount} questions · keys:{' '}
                      {subj.mappedStudentSubjectKeys.join(', ') || 'none'}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={idx === 0}
                      onClick={() => void reorderSubject(subj.id, 'up')}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={idx === taxonomy.subjects.length - 1}
                      onClick={() => void reorderSubject(subj.id, 'down')}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingSubjectId(subj.id);
                        setSubjectName(subj.name);
                        setSubjectNameHi(subj.nameHi ?? '');
                        setSubjectMappedKeys(
                          subj.mappedStudentSubjectKeys.join(', '),
                        );
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        void toggleSubjectActive(subj.id, !subj.isActive)
                      }
                    >
                      {subj.isActive ? 'Active' : 'Inactive'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        void archiveSubject(subj.id, !subj.isArchived)
                      }
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label={`Delete subject ${subj.name}`}
                      onClick={() => void handleSafeDeleteSubject(subj.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Column 2: Hierarchical Topics, Chapters & Learning Content for Selected Subject */}
        <Card className="space-y-4 p-5 lg:col-span-7">
          <h3 className="text-sm font-bold text-foreground">
            2. Hierarchical Topics & Subtopics (
            {taxonomy.subjects.find((s) => s.id === selectedSubjectId)?.name})
          </h3>

          <form onSubmit={(e) => void handleSaveTopic(e)} className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                aria-label="Topic Name"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="Topic or subtopic name"
              />
              <Input
                aria-label="Topic Hindi Name"
                value={topicNameHi}
                onChange={(e) => setTopicNameHi(e.target.value)}
                placeholder="Hindi name (optional)"
              />
              <Input
                aria-label="Chapter Name"
                value={topicChapterName}
                onChange={(e) => setTopicChapterName(e.target.value)}
                placeholder="Chapter (e.g. Arithmetic)"
              />
              <select
                aria-label="Parent Topic (optional for subtopic)"
                value={topicParentId}
                onChange={(e) => setTopicParentId(e.target.value)}
                className="h-10 rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
              >
                <option value="">Top-Level Topic</option>
                {parentTopicsForSelectedSubject.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    Subtopic under: {pt.name}
                  </option>
                ))}
              </select>
            </div>

            {showLearningEditor && (
              <div className="space-y-2.5 rounded-xl border border-border bg-surface-elevated p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-primary" />
                    Topic Learning Content & Quick Tricks Studio
                  </span>
                  <select
                    aria-label="Learning Content Status"
                    value={contentStatus}
                    onChange={(e) =>
                      setContentStatus(
                        e.target.value as TopicContentPublishStatus,
                      )
                    }
                    className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-foreground"
                  >
                    <option value="draft">Draft</option>
                    <option value="review">In Review</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <Input
                  aria-label="Topic Introduction"
                  value={contentIntro}
                  onChange={(e) => setContentIntro(e.target.value)}
                  placeholder="Topic introduction summary for students"
                />

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <textarea
                    aria-label="Core Concepts (one per line)"
                    value={contentConceptsText}
                    onChange={(e) => setContentConceptsText(e.target.value)}
                    rows={3}
                    placeholder="Core concepts (one per line)"
                    className="w-full rounded-lg border border-border bg-surface p-2 text-xs text-foreground"
                  />
                  <textarea
                    aria-label="Formulas (Title | Expression | Note per line)"
                    value={contentFormulasText}
                    onChange={(e) => setContentFormulasText(e.target.value)}
                    rows={3}
                    placeholder="Formulas: Title | Expression | Note (one per line)"
                    className="w-full rounded-lg border border-border bg-surface p-2 text-xs text-foreground"
                  />
                  <textarea
                    aria-label="Shortcuts & Tricks (Title | Rule per line)"
                    value={contentShortcutsText}
                    onChange={(e) => setContentShortcutsText(e.target.value)}
                    rows={3}
                    placeholder="Shortcuts & Tricks: Title | Rule (one per line)"
                    className="w-full rounded-lg border border-border bg-surface p-2 text-xs text-foreground"
                  />
                  <textarea
                    aria-label="Common Mistakes (one per line)"
                    value={contentMistakesText}
                    onChange={(e) => setContentMistakesText(e.target.value)}
                    rows={3}
                    placeholder="Common exam mistakes / traps (one per line)"
                    className="w-full rounded-lg border border-border bg-surface p-2 text-xs text-foreground"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="sm" variant="primary">
                <Plus className="mr-1 h-3.5 w-3.5" />
                {editingTopicId ? 'Update Topic' : 'Add Topic / Subtopic'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowLearningEditor((prev) => !prev)}
              >
                <Sparkles className="mr-1 h-3.5 w-3.5" />
                {showLearningEditor
                  ? 'Hide Learning Content Editor'
                  : 'Edit Learn & Tricks Content'}
              </Button>
              {editingTopicId && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={resetTopicEditor}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>

          <div className="divide-y divide-border text-xs max-h-[540px] overflow-y-auto pr-1">
            {parentTopicsForSelectedSubject.map((top) => {
              const subtopics = taxonomy.topics.filter(
                (st) => st.parentTopicId === top.id,
              );
              const qCount = countQuestionsForTopic(top.id);
              const contentBadge = top.learningContent?.status ?? 'published';
              return (
                <div key={top.id} className="py-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      {top.chapterName && (
                        <span className="mr-1.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                          {top.chapterName}
                        </span>
                      )}
                      <span className="font-semibold text-foreground">
                        {top.name}
                      </span>
                      {top.nameHi && (
                        <span className="ml-1.5 text-foreground-muted">
                          ({top.nameHi})
                        </span>
                      )}
                      {top.isArchived && (
                        <span className="ml-1.5 text-warning">(Archived)</span>
                      )}
                      <span className="ml-2 numeric-tabular text-foreground-muted">
                        · {qCount} questions · {contentBadge}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => void reorderTopic(top.id, 'up')}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => void reorderTopic(top.id, 'down')}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          populateTopicEditor(top);
                          setShowLearningEditor(true);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void toggleTopicActive(top.id, !top.isActive)
                        }
                      >
                        {top.isActive ? 'Active' : 'Inactive'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void archiveTopic(top.id, !top.isArchived)
                        }
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete topic ${top.name}`}
                        onClick={() => void handleSafeDeleteTopic(top.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                      </Button>
                    </div>
                  </div>

                  {subtopics.length > 0 && (
                    <div className="ml-5 space-y-1 border-l border-border pl-3">
                      {subtopics.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between text-foreground-soft"
                        >
                          <span>
                            ↳ {sub.name} ({countQuestionsForTopic(sub.id)}{' '}
                            questions)
                          </span>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => populateTopicEditor(sub)}
                            >
                              <Edit3 className="h-3 w-3" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => void handleSafeDeleteTopic(sub.id)}
                            >
                              <Trash2 className="h-3 w-3 text-danger" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Section 3: Competitive Exams Taxonomy */}
      <Card className="space-y-4 p-5">
        <h3 className="text-sm font-bold text-foreground">
          3. Competitive Exam Categories ({taxonomy.exams.length})
        </h3>

        <form
          onSubmit={(e) => void handleSaveExam(e)}
          className="flex flex-wrap items-center gap-2.5"
        >
          <Input
            aria-label="Exam Name"
            value={examName}
            onChange={(e) => setExamName(e.target.value)}
            placeholder="Exam name (e.g. SSC CHSL, IBPS PO)"
            className="max-w-xs"
          />
          <select
            aria-label="Exam Category"
            value={examCategory}
            onChange={(e) =>
              setExamCategory(e.target.value as CompetitiveExamCategoryKey)
            }
            className="h-10 rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
          >
            <option value="ssc">SSC</option>
            <option value="banking">Banking</option>
            <option value="railway">Railway</option>
            <option value="state_govt">State Government</option>
            <option value="police">Police</option>
            <option value="defence">Defence</option>
            <option value="teaching">Teaching</option>
            <option value="civil_services">Civil Services</option>
            <option value="cuet">CUET</option>
            <option value="other">Other Competitive Exams</option>
          </select>
          <Button type="submit" size="sm" variant="primary">
            <Plus className="mr-1 h-3.5 w-3.5" />
            {editingExamId ? 'Update Exam' : 'Add Exam'}
          </Button>
        </form>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {taxonomy.exams.map((ex) => (
            <div
              key={ex.id}
              className="flex items-center justify-between rounded-lg border border-border bg-background-Elevated p-3"
            >
              <div>
                <div className="font-semibold text-foreground">{ex.name}</div>
                <div className="text-foreground-muted uppercase">
                  {ex.category} · {countQuestionsForExam(ex.id)} questions
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditingExamId(ex.id);
                    setExamName(ex.name);
                    setExamCategory(ex.category);
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => void toggleExamActive(ex.id, !ex.isActive)}
                >
                  {ex.isActive ? 'Active' : 'Inactive'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => void archiveExam(ex.id, !ex.isArchived)}
                >
                  <Archive className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label={`Delete exam ${ex.name}`}
                  onClick={() => void handleSafeDeleteExam(ex.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-danger" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
}
