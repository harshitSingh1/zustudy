import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Play,
  Upload,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { QuestionBankHeaderNav } from '@/features/question-bank/components/QuestionBankHeaderNav';
import { useTranslation } from '@/i18n';
import {
  generateBilingualCsvTemplate,
  generateBilingualJsonTemplate,
} from '@/services/questionBank/exportService';
import { TOPIC_CATALOGUE_AND_UPLOAD_GUIDE_MARKDOWN } from '@/services/questionBank/topicCatalogueGuideMarkdown';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import type {
  QuestionImportFormat,
  QuestionImportMode,
} from '@/types/domain';

export function QuestionImportPage() {
  const { t } = useTranslation();

  const {
    isHydrated,
    loadQuestionBank,
    taxonomy,
    filteredQuestions,
    importBatches,
    activeImportPreview,
    lastExecutedBatch,
    generateImportPreview,
    executeCurrentImportPreview,
    clearImportPreview,
    exportFilteredCsv,
    exportFilteredJson,
  } = useQuestionBankStore();

  const [format, setFormat] = useState<QuestionImportFormat>('csv');
  const [mode, setMode] = useState<QuestionImportMode>('import_as_draft');
  const [forceDraft, setForceDraft] = useState<boolean>(true);
  const [skipInvalidRows, setSkipInvalidRows] = useState<boolean>(true);
  const [fileName, setFileName] = useState<string>('bilingual_mcq_import.csv');
  const [rawContent, setRawContent] = useState<string>('');
  const [exportOutput, setExportOutput] = useState<{
    format: 'csv' | 'json' | 'guide';
    content: string;
  } | null>(null);

  // Subject -> Chapter -> Topic Reference Selector for Topic Code lookup
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    'tax_subj_reasoning',
  );
  const [selectedChapter, setSelectedChapter] = useState<string>('all');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    'tax_topic_reas_analogy',
  );
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  useEffect(() => {
    if (!isHydrated) {
      void loadQuestionBank();
    }
  }, [isHydrated, loadQuestionBank]);

  const activeSubjects = useMemo(
    () => taxonomy.subjects.filter((s) => !s.isArchived),
    [taxonomy.subjects],
  );

  const topicsForSubject = useMemo(
    () =>
      taxonomy.topics
        .filter(
          (top) =>
            top.subjectId === selectedSubjectId &&
            top.parentTopicId === null &&
            !top.isArchived,
        )
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [taxonomy.topics, selectedSubjectId],
  );

  const chaptersForSubject = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const top of topicsForSubject) {
      const ch = top.chapterName?.trim() || 'General';
      if (!seen.has(ch)) {
        seen.add(ch);
        list.push(ch);
      }
    }
    return list;
  }, [topicsForSubject]);

  const filteredTopicsForSelector = useMemo(
    () =>
      selectedChapter === 'all'
        ? topicsForSubject
        : topicsForSubject.filter(
            (top) => (top.chapterName?.trim() || 'General') === selectedChapter,
          ),
    [topicsForSubject, selectedChapter],
  );

  useEffect(() => {
    if (
      filteredTopicsForSelector.length > 0 &&
      !filteredTopicsForSelector.some((top) => top.id === selectedTopicId)
    ) {
      setSelectedTopicId(filteredTopicsForSelector[0].id);
    }
  }, [filteredTopicsForSelector, selectedTopicId]);

  const selectedSubjectRecord = useMemo(
    () => taxonomy.subjects.find((s) => s.id === selectedSubjectId),
    [taxonomy.subjects, selectedSubjectId],
  );

  const selectedTopicRecord = useMemo(
    () => taxonomy.topics.find((top) => top.id === selectedTopicId),
    [taxonomy.topics, selectedTopicId],
  );

  const activeTopicCode = selectedTopicRecord?.topicCode ?? 'VR-VER-001';

  const handleCopyTopicCode = async () => {
    try {
      await navigator.clipboard.writeText(activeTopicCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (file.name.toLowerCase().endsWith('.json')) {
      setFormat('json');
    } else if (file.name.toLowerCase().endsWith('.csv')) {
      setFormat('csv');
    }
    const text = await file.text();
    setRawContent(text);
    clearImportPreview();
  };

  const handleLoadSampleCsv = () => {
    setFormat('csv');
    setFileName(`sample_${activeTopicCode.toLowerCase()}.csv`);
    setRawContent(generateBilingualCsvTemplate(activeTopicCode));
    clearImportPreview();
  };

  const handleLoadSampleJson = () => {
    setFormat('json');
    setFileName(`sample_${activeTopicCode.toLowerCase()}.json`);
    setRawContent(generateBilingualJsonTemplate(activeTopicCode));
    clearImportPreview();
  };

  const handlePreview = () => {
    generateImportPreview({
      fileName,
      format,
      content: rawContent,
      mode,
      forceDraft: mode === 'import_as_draft' ? true : forceDraft,
      skipInvalidRows,
    });
  };

  const handleExecuteImport = async () => {
    await executeCurrentImportPreview();
  };

  const triggerDownload = (
    content: string,
    downloadName: string,
    mime: string,
  ) => {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Fallback: exportOutput state is already displayed on screen
    }
  };

  const handleDownloadCsvTemplate = () => {
    const csv = generateBilingualCsvTemplate(activeTopicCode);
    setExportOutput({ format: 'csv', content: csv });
    triggerDownload(
      csv,
      `zustudy_bilingual_mcq_template_${activeTopicCode}.csv`,
      'text/csv;charset=utf-8',
    );
  };

  const handleDownloadJsonTemplate = () => {
    const json = generateBilingualJsonTemplate(activeTopicCode);
    setExportOutput({ format: 'json', content: json });
    triggerDownload(
      json,
      `zustudy_bilingual_mcq_template_${activeTopicCode}.json`,
      'application/json;charset=utf-8',
    );
  };

  const handleDownloadTopicCatalogueGuide = () => {
    setExportOutput({
      format: 'guide',
      content: TOPIC_CATALOGUE_AND_UPLOAD_GUIDE_MARKDOWN,
    });
    triggerDownload(
      TOPIC_CATALOGUE_AND_UPLOAD_GUIDE_MARKDOWN,
      'TOPIC_CATALOGUE_AND_QUESTION_UPLOAD_GUIDE.md',
      'text/markdown;charset=utf-8',
    );
  };

  const handleExportCsv = () => {
    const csv = exportFilteredCsv();
    setExportOutput({ format: 'csv', content: csv });
    triggerDownload(
      csv,
      'zustudy_questions_export.csv',
      'text/csv;charset=utf-8',
    );
  };

  const handleExportJson = () => {
    const json = exportFilteredJson();
    setExportOutput({ format: 'json', content: json });
    triggerDownload(
      json,
      'zustudy_questions_export.json',
      'application/json;charset=utf-8',
    );
  };

  return (
    <PageContainer className="space-y-6 pb-12">
      <QuestionBankHeaderNav />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            {t('questionBank.import.title')}
          </h2>
          <p className="text-xs text-foreground-muted">
            {t('questionBank.import.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleDownloadTopicCatalogueGuide}
          >
            <BookOpen className="mr-1.5 h-3.5 w-3.5" />
            Topic Catalogue & Upload Guide (.md)
          </Button>
          <Button size="sm" variant="outline" onClick={handleExportCsv}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            {t('questionBank.import.exportCsvButton')} (
            {filteredQuestions.length})
          </Button>
          <Button size="sm" variant="outline" onClick={handleExportJson}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            {t('questionBank.import.exportJsonButton')} (
            {filteredQuestions.length})
          </Button>
        </div>
      </div>

      {/* Topic Code Reference Selector & Template Generator */}
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Topic Code Reference Selector (Subject → Chapter → Topic)
            </h3>
            <p className="text-xs text-foreground-muted">
              Select a Subject, Chapter, and Topic to inspect its permanent{' '}
              <code className="font-mono text-primary">topic_code</code> and
              download pre-filled Bilingual 4-Option MCQ templates.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleDownloadCsvTemplate}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Bilingual CSV Template ({activeTopicCode})
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleDownloadJsonTemplate}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Bilingual JSON Template ({activeTopicCode})
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="space-y-1">
            <label
              htmlFor="imp-ref-subject"
              className="block text-xs font-semibold text-foreground"
            >
              1. Subject
            </label>
            <select
              id="imp-ref-subject"
              value={selectedSubjectId}
              onChange={(e) => {
                setSelectedSubjectId(e.target.value);
                setSelectedChapter('all');
              }}
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
            >
              {activeSubjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.subjectCode ? `[${subj.subjectCode}] ` : ''}
                  {subj.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="imp-ref-chapter"
              className="block text-xs font-semibold text-foreground"
            >
              2. Chapter
            </label>
            <select
              id="imp-ref-chapter"
              value={selectedChapter}
              onChange={(e) => setSelectedChapter(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
            >
              <option value="all">
                All Chapters ({chaptersForSubject.length})
              </option>
              {chaptersForSubject.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="imp-ref-topic"
              className="block text-xs font-semibold text-foreground"
            >
              3. Topic
            </label>
            <select
              id="imp-ref-topic"
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
            >
              {filteredTopicsForSelector.map((top) => (
                <option key={top.id} value={top.id}>
                  [{top.topicCode}] {top.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <span className="block text-xs font-semibold text-foreground">
              Permanent Topic Code
            </span>
            <div className="flex h-10 items-center justify-between rounded-lg border border-primary/40 bg-primary/10 px-3">
              <div className="min-w-0">
                <span
                  data-testid="selected-topic-code"
                  className="font-mono text-sm font-bold text-primary"
                >
                  {activeTopicCode}
                </span>
                {selectedSubjectRecord?.subjectCode && (
                  <span className="ml-2 text-[11px] text-foreground-muted">
                    ({selectedSubjectRecord.subjectCode})
                  </span>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void handleCopyTopicCode()}
                aria-label="Copy topic code"
              >
                {copiedCode ? (
                  <Check className="h-3.5 w-3.5 text-success" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>
        </div>

        {selectedTopicRecord && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background-Elevated px-3.5 py-2 text-xs text-foreground-soft">
            <div>
              <span className="font-semibold text-foreground">
                {selectedTopicRecord.name}
              </span>
              {selectedTopicRecord.nameHi && (
                <span className="ml-1.5 text-foreground-muted">
                  ({selectedTopicRecord.nameHi})
                </span>
              )}
              {selectedTopicRecord.chapterName && (
                <span className="ml-2 text-foreground-muted">
                  · Chapter: {selectedTopicRecord.chapterName}
                </span>
              )}
            </div>
            {selectedTopicRecord.applicableExamStreams &&
              selectedTopicRecord.applicableExamStreams.length > 0 && (
                <div className="font-mono text-[11px] text-foreground-muted">
                  Exam Streams:{' '}
                  {selectedTopicRecord.applicableExamStreams.join(' | ')}
                </div>
              )}
          </div>
        )}
      </Card>

      {/* Export / Guide Preview Drawer when triggered */}
      {exportOutput && (
        <Card className="space-y-2 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-foreground">
              {exportOutput.format === 'guide'
                ? 'Topic Catalogue & Question Upload Guide (TOPIC_CATALOGUE_AND_QUESTION_UPLOAD_GUIDE.md)'
                : `Exported ${exportOutput.format.toUpperCase()} Output (Round-Trip Compatible)`}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setExportOutput(null)}
            >
              {t('ui.close')}
            </Button>
          </div>
          <textarea
            readOnly
            aria-label="Exported question bank data"
            rows={8}
            value={exportOutput.content}
            className="w-full rounded-lg border border-border bg-background-Elevated p-3 font-mono text-xs text-foreground"
          />
        </Card>
      )}

      {/* Last Executed Batch Banner */}
      {lastExecutedBatch && (
        <Card className="border-success/40 bg-success/10 p-4">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 text-success shrink-0" />
            <div className="space-y-1 text-xs">
              <div className="font-bold text-foreground">
                Batch {lastExecutedBatch.id} (
                {lastExecutedBatch.status.toUpperCase()})
              </div>
              <p className="text-foreground-soft">
                {lastExecutedBatch.summaryNotes}
              </p>
              {lastExecutedBatch.errorSummary.length > 0 && (
                <ul className="mt-1 space-y-0.5 text-danger">
                  {lastExecutedBatch.errorSummary.map((err, i) => (
                    <li key={i}>• {err}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Step 1: Input & Configuration */}
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFormat('csv');
                clearImportPreview();
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                format === 'csv'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-background-Elevated text-foreground-soft'
              }`}
            >
              <FileSpreadsheet className="mr-1.5 inline h-3.5 w-3.5" />
              {t('questionBank.import.formatCsv')}
            </button>
            <button
              type="button"
              onClick={() => {
                setFormat('json');
                clearImportPreview();
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                format === 'json'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-background-Elevated text-foreground-soft'
              }`}
            >
              <FileText className="mr-1.5 inline h-3.5 w-3.5" />
              {t('questionBank.import.formatJson')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleLoadSampleCsv}
            >
              {t('questionBank.import.loadSampleCsv')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleLoadSampleJson}
            >
              {t('questionBank.import.loadSampleJson')}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1">
            <label
              htmlFor="imp-file-input"
              className="block text-xs font-semibold text-foreground"
            >
              Select CSV or JSON File
            </label>
            <label
              htmlFor="imp-file-input"
              className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border bg-background-Elevated px-3 text-xs text-foreground-soft hover:border-primary"
            >
              <Upload className="h-4 w-4 text-primary" />
              <span className="truncate">{fileName || 'Choose file...'}</span>
              <input
                id="imp-file-input"
                type="file"
                accept=".csv,.json,text/csv,application/json"
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
            </label>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="imp-mode-select"
              className="block text-xs font-semibold text-foreground"
            >
              Import Mode
            </label>
            <select
              id="imp-mode-select"
              value={mode}
              onChange={(e) => {
                setMode(e.target.value as QuestionImportMode);
                clearImportPreview();
              }}
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
            >
              <option value="import_as_draft">
                {t('questionBank.import.mode.import_as_draft')}
              </option>
              <option value="add_new">
                {t('questionBank.import.mode.add_new')}
              </option>
              <option value="skip_duplicates">
                {t('questionBank.import.mode.skip_duplicates')}
              </option>
              <option value="update_existing">
                {t('questionBank.import.mode.update_existing')}
              </option>
            </select>
          </div>

          <div className="flex flex-col justify-center gap-1.5 text-xs">
            <label className="inline-flex items-center gap-2 text-foreground">
              <input
                type="checkbox"
                checked={mode === 'import_as_draft' ? true : forceDraft}
                disabled={mode === 'import_as_draft'}
                onChange={(e) => {
                  setForceDraft(e.target.checked);
                  clearImportPreview();
                }}
              />
              <span>Save all imported records as Draft (Safe Default)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-foreground">
              <input
                type="checkbox"
                checked={skipInvalidRows}
                onChange={(e) => {
                  setSkipInvalidRows(e.target.checked);
                  clearImportPreview();
                }}
              />
              <span>
                Skip invalid rows (uncheck to abort entire batch on error)
              </span>
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="imp-raw-textarea"
            className="block text-xs font-semibold text-foreground"
          >
            {format.toUpperCase()} Content Editor / Inspector
          </label>
          <textarea
            id="imp-raw-textarea"
            rows={8}
            value={rawContent}
            onChange={(e) => {
              setRawContent(e.target.value);
              clearImportPreview();
            }}
            placeholder={
              format === 'csv'
                ? 'Paste 19-column bilingual CSV rows starting with header row...'
                : 'Paste bilingual JSON question array or envelope...'
            }
            className="w-full rounded-lg border border-border bg-surface p-3 font-mono text-xs text-foreground"
          />
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handlePreview}
          >
            {t('questionBank.import.previewButton')}
          </Button>
        </div>
      </Card>

      {/* Step 2: Import Preview & Row Diagnostics */}
      {activeImportPreview && (
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Import Validation Preview ({activeImportPreview.fileName})
              </h3>
              <p className="text-xs text-foreground-muted">
                Review detected records, topic codes, bilingual text, and
                row-level diagnostics before writing to the question repository.
              </p>
            </div>

            {activeImportPreview.fatalParseErrors.length === 0 &&
              (activeImportPreview.insertCount > 0 ||
                activeImportPreview.updateCount > 0) && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => void handleExecuteImport()}
                >
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  {t('questionBank.import.executeButton')} (
                  {activeImportPreview.insertCount +
                    activeImportPreview.updateCount}{' '}
                  records)
                </Button>
              )}
          </div>

          {activeImportPreview.fatalParseErrors.length > 0 ? (
            <div
              role="alert"
              className="rounded-lg border border-danger/40 bg-danger/10 p-4 text-xs text-danger space-y-1"
            >
              <div className="font-bold">Fatal File Format Error:</div>
              {activeImportPreview.fatalParseErrors.map((err, i) => (
                <div key={i}>• {err}</div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 text-center">
                <div className="rounded-lg border border-border bg-background-Elevated p-2.5">
                  <div className="text-xs text-foreground-muted">Detected</div>
                  <div className="text-lg font-bold numeric-tabular text-foreground">
                    {activeImportPreview.totalRows}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-background-Elevated p-2.5">
                  <div className="text-xs text-foreground-muted">Valid</div>
                  <div className="text-lg font-bold numeric-tabular text-success">
                    {activeImportPreview.validCount}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-background-Elevated p-2.5">
                  <div className="text-xs text-foreground-muted">Invalid</div>
                  <div className="text-lg font-bold numeric-tabular text-danger">
                    {activeImportPreview.invalidCount}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-background-Elevated p-2.5">
                  <div className="text-xs text-foreground-muted">
                    Exact Duplicates
                  </div>
                  <div className="text-lg font-bold numeric-tabular text-warning">
                    {activeImportPreview.exactDuplicateCount}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-background-Elevated p-2.5">
                  <div className="text-xs text-foreground-muted">
                    Possible Duplicates
                  </div>
                  <div className="text-lg font-bold numeric-tabular text-warning">
                    {activeImportPreview.possibleDuplicateCount}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-background-Elevated p-2.5">
                  <div className="text-xs text-foreground-muted">
                    Missing Taxonomy
                  </div>
                  <div className="text-lg font-bold numeric-tabular text-danger">
                    {activeImportPreview.missingTaxonomyCount}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-background-Elevated p-2.5">
                  <div className="text-xs text-foreground-muted">
                    Manual Review
                  </div>
                  <div className="text-lg font-bold numeric-tabular text-primary">
                    {activeImportPreview.needsManualReviewCount}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {activeImportPreview.rows.map((row) => {
                  const norm = row.parsedQuestion;
                  return (
                    <div
                      key={row.rowNumber}
                      className="rounded-lg border border-border bg-surface p-3.5 text-xs space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold text-foreground">
                          Row #{row.rowNumber} · {row.rawId || 'Auto-ID'} ·{' '}
                          {norm?.topicCode && (
                            <span className="mr-1 font-mono text-primary">
                              [{norm.topicCode}]
                            </span>
                          )}
                          {row.subjectLabel} / {row.topicLabel} ·{' '}
                          {row.questionTypeLabel}
                        </div>
                        <span className="font-mono font-bold uppercase text-primary">
                          Action: {row.plannedAction}
                        </span>
                      </div>

                      <p className="text-foreground-soft">
                        <span className="font-semibold text-foreground">
                          EN:{' '}
                        </span>
                        {row.statementPreview}
                      </p>

                      {norm?.statementHi && (
                        <p className="text-foreground-muted">
                          <span className="font-semibold text-foreground">
                            HI:{' '}
                          </span>
                          {norm.statementHi}
                        </p>
                      )}

                      {row.beforeAfterDiff && (
                        <div className="rounded border border-border bg-background-Elevated p-2 text-xs space-y-1">
                          <div className="font-semibold text-foreground">
                            Update Diff (v{row.beforeAfterDiff.previousVersion}{' '}
                            → v{row.beforeAfterDiff.nextVersion}): Changed
                            fields:{' '}
                            {row.beforeAfterDiff.changedFields.join(', ') ||
                              'metadata'}
                          </div>
                          <div className="text-foreground-muted">
                            Before: {row.beforeAfterDiff.previousStatement}
                          </div>
                          <div className="text-foreground">
                            After: {row.beforeAfterDiff.nextStatement}
                          </div>
                        </div>
                      )}

                      {row.errors.length > 0 && (
                        <ul className="space-y-0.5 text-danger">
                          {row.errors.map((err, i) => (
                            <li key={i} className="flex items-center gap-1">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              <span>{err}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {row.warnings.length > 0 && (
                        <ul className="space-y-0.5 text-warning">
                          {row.warnings.map((warn, i) => (
                            <li key={i}>• {warn}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>
      )}

      {/* Import History */}
      <Card className="space-y-3 p-5">
        <h3 className="text-base font-bold text-foreground">
          {t('questionBank.breakdown.recentImports')}
        </h3>
        {importBatches.length === 0 ? (
          <p className="text-xs text-foreground-muted">
            {t('questionBank.breakdown.noImportsYet')}
          </p>
        ) : (
          <div className="divide-y divide-border text-xs">
            {importBatches.map((batch) => (
              <div
                key={batch.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
              >
                <div>
                  <span className="font-semibold text-foreground">
                    {batch.fileName}
                  </span>{' '}
                  · <span className="uppercase">{batch.format}</span> · Mode:{' '}
                  {batch.mode} · Status: {batch.status}
                  <div className="text-foreground-muted">
                    {batch.summaryNotes}
                  </div>
                </div>
                <span className="numeric-tabular text-foreground-muted">
                  {batch.createdAt.slice(0, 19).replace('T', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </PageContainer>
  );
}
