import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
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
import { DOCUMENTED_CSV_HEADERS } from '@/services/questionBank/importParser';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import type {
  QuestionImportFormat,
  QuestionImportMode,
} from '@/types/domain';

const SAMPLE_CSV_TEMPLATE = `${DOCUMENTED_CSV_HEADERS.join(',')}
q_csv_demo_01,single_choice,"If 25% of a number is 75, what is 40% of that number?",en,mathematics,percentage,,tax_exam_ssc,2026,easy,100,120,140,150,opt_b,"Let the number be x. 0.25x = 75 => x = 300. 40% of 300 = 120.",2,0.5,45,percentage|arithmetic,ZUSTUDY CSV Sample,,original_zustudy,,draft
q_csv_demo_02,numerical,"A car travels 150 km in 3 hours. What is its average speed in km/h?",en,mathematics,time-speed-and-distance,,tax_exam_railway,2026,easy,,,,,50,"Average speed = Total Distance / Total Time = 150 / 3 = 50 km/h.",2,0,40,speed|numerical,ZUSTUDY CSV Sample,,original_zustudy,,draft`;

const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  {
    schemaVersion: 1,
    source: 'ZUSTUDY Sample JSON Import',
    questions: [
      {
        id: 'q_json_demo_01',
        type: 'single_choice',
        statement:
          'Which protocol translates domain names like zustudy.app into IP addresses?',
        language: 'en',
        subject: 'computer-awareness',
        topic: 'networking-and-security',
        examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
        difficulty: 'easy',
        options: [
          { id: 'opt_a', text: 'FTP' },
          { id: 'opt_b', text: 'DNS' },
          { id: 'opt_c', text: 'SMTP' },
          { id: 'opt_d', text: 'SNMP' },
        ],
        answer: {
          kind: 'single_choice',
          correctOptionId: 'opt_b',
        },
        explanation:
          'Domain Name System (DNS) resolves human-readable domain names to numerical IP addresses.',
        marks: 2,
        negativeMarks: 0.5,
        estimatedSeconds: 30,
        tags: ['dns', 'networking'],
        source: {
          sourceName: 'ZUSTUDY JSON Sample',
          licenseType: 'original_zustudy',
        },
      },
    ],
  },
  null,
  2,
);

export function QuestionImportPage() {
  const { t } = useTranslation();

  const {
    isHydrated,
    loadQuestionBank,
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
  const [fileName, setFileName] = useState<string>('manual_input.csv');
  const [rawContent, setRawContent] = useState<string>('');
  const [exportOutput, setExportOutput] = useState<{
    format: 'csv' | 'json';
    content: string;
  } | null>(null);

  useEffect(() => {
    if (!isHydrated) {
      void loadQuestionBank();
    }
  }, [isHydrated, loadQuestionBank]);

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
    setFileName('sample_import.csv');
    setRawContent(SAMPLE_CSV_TEMPLATE);
    clearImportPreview();
  };

  const handleLoadSampleJson = () => {
    setFormat('json');
    setFileName('sample_import.json');
    setRawContent(SAMPLE_JSON_TEMPLATE);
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

  const triggerDownload = (content: string, downloadName: string, mime: string) => {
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

  const handleExportCsv = () => {
    const csv = exportFilteredCsv();
    setExportOutput({ format: 'csv', content: csv });
    triggerDownload(csv, 'zustudy_questions_export.csv', 'text/csv;charset=utf-8');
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
          <Button size="sm" variant="outline" onClick={handleExportCsv}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            {t('questionBank.import.exportCsvButton')} ({filteredQuestions.length})
          </Button>
          <Button size="sm" variant="outline" onClick={handleExportJson}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            {t('questionBank.import.exportJsonButton')} ({filteredQuestions.length})
          </Button>
        </div>
      </div>

      {/* Export Preview Drawer when triggered */}
      {exportOutput && (
        <Card className="space-y-2 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-foreground">
              Exported {exportOutput.format.toUpperCase()} Output (Round-Trip
              Compatible)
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
            rows={6}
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
                Batch {lastExecutedBatch.id} ({lastExecutedBatch.status.toUpperCase()})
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
              <span>Skip invalid rows (uncheck to abort entire batch on error)</span>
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
                ? 'Paste CSV rows starting with header row...'
                : 'Paste JSON question object, array, or versioned envelope...'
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
                Review detected records, duplicates, and row-level diagnostics
                before writing to the question repository.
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
                {activeImportPreview.rows.map((row) => (
                  <div
                    key={row.rowNumber}
                    className="rounded-lg border border-border bg-surface p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-semibold text-foreground">
                        Row #{row.rowNumber} · {row.rawId || 'Auto-ID'} ·{' '}
                        {row.subjectLabel} / {row.topicLabel} ·{' '}
                        {row.questionTypeLabel}
                      </div>
                      <span className="font-mono font-bold uppercase text-primary">
                        Action: {row.plannedAction}
                      </span>
                    </div>

                    <p className="text-foreground-soft">
                      {row.statementPreview}
                    </p>

                    {row.beforeAfterDiff && (
                      <div className="rounded border border-border bg-background-Elevated p-2 text-xs space-y-1">
                        <div className="font-semibold text-foreground">
                          Update Diff (v{row.beforeAfterDiff.previousVersion} → v
                          {row.beforeAfterDiff.nextVersion}): Changed fields:{' '}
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
                ))}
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
