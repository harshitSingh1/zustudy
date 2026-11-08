import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Edit3,
  Plus,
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
  const [topicParentId, setTopicParentId] = useState<string>('');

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
      await upsertTopic({
        id: editingTopicId ?? undefined,
        subjectId: selectedSubjectId,
        parentTopicId: topicParentId || null,
        name: topicName,
        nameHi: topicNameHi || undefined,
      });
      setEditingTopicId(null);
      setTopicName('');
      setTopicNameHi('');
      setTopicParentId('');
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

        {/* Column 2: Hierarchical Topics & Subtopics for Selected Subject */}
        <Card className="space-y-4 p-5 lg:col-span-7">
          <h3 className="text-sm font-bold text-foreground">
            2. Hierarchical Topics & Subtopics (
            {taxonomy.subjects.find((s) => s.id === selectedSubjectId)?.name})
          </h3>

          <form onSubmit={(e) => void handleSaveTopic(e)} className="space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
            <div className="flex items-center gap-2">
              <Button type="submit" size="sm" variant="primary">
                <Plus className="mr-1 h-3.5 w-3.5" />
                {editingTopicId ? 'Update Topic' : 'Add Topic / Subtopic'}
              </Button>
              {editingTopicId && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditingTopicId(null);
                    setTopicName('');
                    setTopicNameHi('');
                    setTopicParentId('');
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>

          <div className="divide-y divide-border text-xs">
            {parentTopicsForSelectedSubject.map((top) => {
              const subtopics = taxonomy.topics.filter(
                (st) => st.parentTopicId === top.id,
              );
              const qCount = countQuestionsForTopic(top.id);
              return (
                <div key={top.id} className="py-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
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
                        · {qCount} questions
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
                          setEditingTopicId(top.id);
                          setTopicName(top.name);
                          setTopicNameHi(top.nameHi ?? '');
                          setTopicParentId('');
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
                              onClick={() => {
                                setEditingTopicId(sub.id);
                                setTopicName(sub.name);
                                setTopicNameHi(sub.nameHi ?? '');
                                setTopicParentId(top.id);
                              }}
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
