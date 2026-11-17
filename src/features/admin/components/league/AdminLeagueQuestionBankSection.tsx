import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Globe,
  History,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import {
  getLeagueBankDisplayName,
  leagueQuestionBankService,
} from '@/services/league/leagueQuestionBankService';
import type { QuestionDifficulty } from '@/types/domain';
import type {
  LeagueCorrectOptionLetter,
  LeagueImportFormat,
  LeagueImportPreview,
  LeagueQuestionBankId,
  LeagueQuestionPublicationStatus,
} from '@/types/league';

interface AdminLeagueQuestionBankSectionProps {
  adminId: string;
  adminEmail: string;
  onBankMutated?: () => void;
}

const BANK_IDS: readonly LeagueQuestionBankId[] = [
  'knockout_1v1',
  'weekly_league',
  'biweekly_league',
];

function triggerFileDownload(
  content: string | Uint8Array,
  fileName: string,
  mimeType: string,
) {
  const blobPart: BlobPart =
    content instanceof Uint8Array
      ? new Uint8Array(content).buffer
      : content;
  const blob = new Blob([blobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function AdminLeagueQuestionBankSection({
  adminId,
  adminEmail,
  onBankMutated,
}: AdminLeagueQuestionBankSectionProps) {
  const [selectedBank, setSelectedBank] =
    useState<LeagueQuestionBankId>('knockout_1v1');
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<
    QuestionDifficulty | 'all'
  >('all');
  const [statusFilter, setStatusFilter] = useState<
    LeagueQuestionPublicationStatus | 'all'
  >('all');
  const [langFilter, setLangFilter] = useState<'all' | 'bilingual_complete'>(
    'all',
  );
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);

  // Bulk Upload state
  const [importPreview, setImportPreview] =
    useState<LeagueImportPreview | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Manual Creation state
  const [manualOpen, setManualOpen] = useState(false);
  const [manualQuestionId, setManualQuestionId] = useState('');
  const [manualCategory, setManualCategory] = useState('Speed Maths');
  const [manualDifficulty, setManualDifficulty] =
    useState<QuestionDifficulty>('easy');
  const [manualStatus, setManualStatus] =
    useState<LeagueQuestionPublicationStatus>('published');
  const [manualScheduledAt, setManualScheduledAt] = useState('');
  const [manualQEn, setManualQEn] = useState('');
  const [manualQHi, setManualQHi] = useState('');
  const [manualOptAEn, setManualOptAEn] = useState('');
  const [manualOptAHi, setManualOptAHi] = useState('');
  const [manualOptBEn, setManualOptBEn] = useState('');
  const [manualOptBHi, setManualOptBHi] = useState('');
  const [manualOptCEn, setManualOptCEn] = useState('');
  const [manualOptCHi, setManualOptCHi] = useState('');
  const [manualOptDEn, setManualOptDEn] = useState('');
  const [manualOptDHi, setManualOptDHi] = useState('');
  const [manualCorrect, setManualCorrect] =
    useState<LeagueCorrectOptionLetter>('A');
  const [manualExpEn, setManualExpEn] = useState('');
  const [manualExpHi, setManualExpHi] = useState('');
  const [isCreatingManual, setIsCreatingManual] = useState(false);

  const bankSummaries = useMemo(
    () => BANK_IDS.map((id) => leagueQuestionBankService.getBankSummary(id)),
    [revision],
  );

  const activeSummary =
    bankSummaries.find((b) => b.bankId === selectedBank) ?? bankSummaries[0]!;

  const filteredQuestions = useMemo(
    () =>
      leagueQuestionBankService.getBankQuestions({
        bankId: selectedBank,
        search,
        difficulty: difficultyFilter,
        status: statusFilter,
        languageAvailability: langFilter,
      }),
    [selectedBank, search, difficultyFilter, statusFilter, langFilter, revision],
  );

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedQuestions = filteredQuestions.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const uploadHistory = useMemo(
    () => leagueQuestionBankService.getUploadHistory(selectedBank),
    [selectedBank, revision],
  );

  const handleDownloadTemplate = (format: LeagueImportFormat) => {
    if (format === 'json') {
      triggerFileDownload(
        leagueQuestionBankService.generateSampleJson(selectedBank),
        `${selectedBank}_template.json`,
        'application/json',
      );
      return;
    }
    if (format === 'csv') {
      triggerFileDownload(
        leagueQuestionBankService.generateSampleCsv(selectedBank),
        `${selectedBank}_template.csv`,
        'text/csv;charset=utf-8;',
      );
      return;
    }
    const xlsxBytes = leagueQuestionBankService.generateSampleXlsxBytes(
      selectedBank,
    );
    triggerFileDownload(
      xlsxBytes,
      `${selectedBank}_template.xlsx`,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const lower = file.name.toLowerCase();
    const format: LeagueImportFormat = lower.endsWith('.xlsx')
      ? 'xlsx'
      : lower.endsWith('.csv')
        ? 'csv'
        : 'json';

    const content =
      format === 'xlsx' ? await file.arrayBuffer() : await file.text();

    const preview = leagueQuestionBankService.previewBulkImport({
      bankId: selectedBank,
      format,
      fileName: file.name,
      content,
      actorId: adminId,
    });
    setImportPreview(preview);
  };

  const handleCommitImport = async (allowPartialValidOnly: boolean) => {
    if (!importPreview || isImporting) return;
    setIsImporting(true);
    try {
      const result = await leagueQuestionBankService.commitBulkImport({
        preview: importPreview,
        allowPartialValidOnly,
        adminId,
        adminEmail,
      });
      notify.success(
        `Imported ${result.importedQuestions.length} verified bilingual questions into ${getLeagueBankDisplayName(selectedBank)}.`,
      );
      setImportPreview(null);
      setRevision((r) => r + 1);
      onBankMutated?.();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Bulk import failed validation.',
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleDownloadErrorReport = () => {
    if (!importPreview) return;
    const csv = leagueQuestionBankService.generateErrorReportCsv(importPreview);
    triggerFileDownload(
      csv,
      `${selectedBank}_import_errors.csv`,
      'text/csv;charset=utf-8;',
    );
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingManual) return;
    setIsCreatingManual(true);
    try {
      const created = await leagueQuestionBankService.createManualQuestion({
        bankId: selectedBank,
        questionId: manualQuestionId.trim(),
        category: manualCategory.trim(),
        difficulty: manualDifficulty,
        questionEn: manualQEn.trim(),
        questionHi: manualQHi.trim(),
        options: {
          A: { en: manualOptAEn.trim(), hi: manualOptAHi.trim() },
          B: { en: manualOptBEn.trim(), hi: manualOptBHi.trim() },
          C: { en: manualOptCEn.trim(), hi: manualOptCHi.trim() },
          D: { en: manualOptDEn.trim(), hi: manualOptDHi.trim() },
        },
        correctOption: manualCorrect,
        explanationEn: manualExpEn.trim(),
        explanationHi: manualExpHi.trim(),
        status: manualStatus,
        scheduledAt: manualScheduledAt
          ? new Date(manualScheduledAt).toISOString()
          : null,
        adminId,
        adminEmail,
      });
      notify.success(`Added question ${created.questionId} to bank.`);
      setManualQuestionId('');
      setManualQEn('');
      setManualQHi('');
      setManualOptAEn('');
      setManualOptAHi('');
      setManualOptBEn('');
      setManualOptBHi('');
      setManualOptCEn('');
      setManualOptCHi('');
      setManualOptDEn('');
      setManualOptDHi('');
      setManualExpEn('');
      setManualExpHi('');
      setManualOpen(false);
      setRevision((r) => r + 1);
      onBankMutated?.();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Invalid question fields.',
      );
    } finally {
      setIsCreatingManual(false);
    }
  };

  const handleToggleStatus = async (
    questionId: string,
    nextStatus: LeagueQuestionPublicationStatus,
  ) => {
    try {
      await leagueQuestionBankService.updateQuestionStatus({
        bankId: selectedBank,
        questionId,
        status: nextStatus,
        adminId,
        adminEmail,
      });
      setRevision((r) => r + 1);
      onBankMutated?.();
      notify.info(`${questionId} marked as ${nextStatus}.`);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  return (
    <Card
      className="border border-border bg-surface p-5 space-y-5"
      data-testid="admin-league-question-management"
    >
      {/* Header & Isolated Bank Warning */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div>
          <h2 className="text-lg font-black tracking-tight text-text-primary">
            League Question Management
          </h2>
          <p className="text-xs text-text-secondary">
            Three strictly independent bilingual question banks (1v1 Speed Maths
            Knockout, Weekly League, Biweekly League). Completely isolated from
            Subject MCQs & topic practice pools.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="xs"
            onClick={() => handleDownloadTemplate('json')}
            data-testid="admin-download-template-json"
          >
            <Download className="h-3.5 w-3.5 mr-1" />
            JSON Template
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={() => handleDownloadTemplate('csv')}
            data-testid="admin-download-template-csv"
          >
            <Download className="h-3.5 w-3.5 mr-1" />
            CSV Template
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={() => handleDownloadTemplate('xlsx')}
            data-testid="admin-download-template-xlsx"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
            XLSX Template
          </Button>
        </div>
      </div>

      {/* Independent Bank Selector */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {bankSummaries.map((bank) => {
          const isSelected = bank.bankId === selectedBank;
          return (
            <button
              key={bank.bankId}
              type="button"
              onClick={() => {
                setSelectedBank(bank.bankId);
                setPage(1);
                setImportPreview(null);
              }}
              className={`rounded-xl border-2 p-3.5 text-left transition-all ${
                isSelected
                  ? 'border-primary bg-primary/10'
                  : 'border-border bg-surface-muted/30 hover:border-primary/40'
              }`}
              data-testid={`admin-bank-tab-${bank.bankId}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-text-primary">
                  {bank.bankName}
                </span>
                <Badge variant={isSelected ? 'primary' : 'default'}>
                  {bank.totalCount} Qs
                </Badge>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-text-secondary font-medium">
                <span>Published: {bank.publishedCount}</span>
                <span>•</span>
                <span>Scheduled: {bank.scheduledCount}</span>
                <span>•</span>
                <span>EN+HI: {bank.bilingualCompleteCount}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bank Controls: Filters + Bulk Upload + Manual Create */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/30 p-3.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-text-muted" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, category, EN or HI text..."
              className="pl-8 h-9 text-xs"
              data-testid="admin-bank-search-input"
            />
          </div>

          <select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value as QuestionDifficulty | 'all');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-text-primary"
            data-testid="admin-bank-difficulty-select"
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(
                e.target.value as LeagueQuestionPublicationStatus | 'all',
              );
              setPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-text-primary"
            data-testid="admin-bank-status-select"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="scheduled">Scheduled</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

          <select
            value={langFilter}
            onChange={(e) => {
              setLangFilter(e.target.value as 'all' | 'bilingual_complete');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-text-primary"
          >
            <option value="all">All Languages</option>
            <option value="bilingual_complete">EN + HI Verified</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/15">
            <Upload className="h-3.5 w-3.5" />
            Bulk Upload (JSON / CSV / XLSX)
            <input
              type="file"
              accept=".json,.csv,.xlsx"
              className="hidden"
              onChange={(e) => void handleFileUpload(e)}
              data-testid="admin-bank-file-input"
            />
          </label>

          <Button
            size="sm"
            variant={manualOpen ? 'secondary' : 'primary'}
            onClick={() => setManualOpen((o) => !o)}
            className="gap-1.5"
            data-testid="admin-toggle-manual-question-btn"
          >
            {manualOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {manualOpen ? 'Close Form' : 'Add Single Question'}
          </Button>
        </div>
      </div>

      {/* Bulk Upload Validation Preview */}
      {importPreview && (
        <div
          className="rounded-xl border-2 border-indigo-500/40 bg-indigo-500/5 p-4 space-y-4"
          data-testid="admin-bulk-upload-preview"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-text-primary">
                Upload Validation Preview: {importPreview.fileName} (
                {importPreview.format.toUpperCase()})
              </h3>
              <p className="text-xs text-text-secondary">
                Target Bank: <strong>{getLeagueBankDisplayName(importPreview.bankId)}</strong> • Checksum: <span className="font-mono">{importPreview.fileChecksum}</span>
              </p>
            </div>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setImportPreview(null)}
            >
              Dismiss Preview
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8 text-center text-xs">
            <div className="rounded-lg border border-border bg-surface p-2">
              <span className="block text-[10px] text-text-muted">Total</span>
              <strong className="font-mono text-sm">{importPreview.totalRecords}</strong>
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2">
              <span className="block text-[10px] text-emerald-700 dark:text-emerald-300">Valid</span>
              <strong className="font-mono text-sm text-emerald-700 dark:text-emerald-300">{importPreview.validRecords}</strong>
            </div>
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2">
              <span className="block text-[10px] text-rose-700 dark:text-rose-300">Invalid</span>
              <strong className="font-mono text-sm text-rose-700 dark:text-rose-300">{importPreview.invalidRecords}</strong>
            </div>
            <div className="rounded-lg border border-border bg-surface p-2">
              <span className="block text-[10px] text-text-muted">Duplicates</span>
              <strong className="font-mono text-sm">{importPreview.duplicateRecords}</strong>
            </div>
            <div className="rounded-lg border border-border bg-surface p-2">
              <span className="block text-[10px] text-text-muted">Missing Lang</span>
              <strong className="font-mono text-sm">{importPreview.missingTranslations}</strong>
            </div>
            <div className="rounded-lg border border-border bg-surface p-2">
              <span className="block text-[10px] text-text-muted">Bad Answer</span>
              <strong className="font-mono text-sm">{importPreview.invalidCorrectAnswers}</strong>
            </div>
            <div className="rounded-lg border border-border bg-surface p-2">
              <span className="block text-[10px] text-text-muted">No Explain</span>
              <strong className="font-mono text-sm">{importPreview.missingExplanations}</strong>
            </div>
            <div className="rounded-lg border border-border bg-surface p-2">
              <span className="block text-[10px] text-text-muted">E / M / H</span>
              <strong className="font-mono text-xs">
                {importPreview.difficultyDistribution.easy}/
                {importPreview.difficultyDistribution.medium}/
                {importPreview.difficultyDistribution.hard}
              </strong>
            </div>
          </div>

          {(importPreview.fatalErrors.length > 0 || importPreview.isDuplicateBatch) && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
              {importPreview.isDuplicateBatch
                ? 'Duplicate upload batch detected (matching file checksum already imported into this bank).'
                : importPreview.fatalErrors.join(' ')}
            </div>
          )}

          {importPreview.errors.length > 0 && (
            <div className="max-h-40 overflow-y-auto rounded-lg border border-border bg-surface text-xs divide-y divide-border">
              {importPreview.errors.slice(0, 12).map((err, idx) => (
                <div key={`${err.rowNumber}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-1.5">
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                    Row {err.rowNumber} ({err.questionId})
                  </span>
                  <span className="text-text-secondary truncate flex-1">{err.message}</span>
                  <Badge variant="danger">{err.errorType}</Badge>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {importPreview.errors.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadErrorReport}
                data-testid="admin-download-error-report-btn"
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                Download Error Report CSV ({importPreview.errors.length})
              </Button>
            )}
            {importPreview.invalidRecords > 0 && importPreview.validRecords > 0 && !importPreview.isDuplicateBatch && (
              <Button
                variant="outline"
                size="sm"
                disabled={isImporting}
                onClick={() => void handleCommitImport(true)}
                data-testid="admin-commit-valid-only-btn"
              >
                Import {importPreview.validRecords} Valid Only
              </Button>
            )}
            <Button
              size="sm"
              disabled={
                isImporting ||
                importPreview.isDuplicateBatch ||
                importPreview.fatalErrors.length > 0 ||
                importPreview.invalidRecords > 0 ||
                importPreview.validRecords === 0
              }
              onClick={() => void handleCommitImport(false)}
              data-testid="admin-commit-bulk-import-btn"
            >
              <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
              Import All Validated ({importPreview.validRecords})
            </Button>
          </div>
        </div>
      )}

      {/* Manual Single Question Creator */}
      {manualOpen && (
        <form
          onSubmit={handleManualSubmit}
          className="rounded-xl border border-primary/40 bg-primary/5 p-4 space-y-3"
          data-testid="admin-manual-question-form"
        >
          <h3 className="text-sm font-black text-text-primary">
            Add Bilingual Question to {getLeagueBankDisplayName(selectedBank)}
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            <Input
              required
              placeholder="Question ID (e.g. KO-SM-101)"
              value={manualQuestionId}
              onChange={(e) => setManualQuestionId(e.target.value)}
              className="text-xs"
            />
            <Input
              required
              placeholder="Category (e.g. Percentages)"
              value={manualCategory}
              onChange={(e) => setManualCategory(e.target.value)}
              className="text-xs"
            />
            <select
              value={manualDifficulty}
              onChange={(e) =>
                setManualDifficulty(e.target.value as QuestionDifficulty)
              }
              className="h-10 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <select
              value={manualStatus}
              onChange={(e) =>
                setManualStatus(e.target.value as LeagueQuestionPublicationStatus)
              }
              className="h-10 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold"
            >
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
            </select>
            <Input
              type="datetime-local"
              value={manualScheduledAt}
              onChange={(e) => setManualScheduledAt(e.target.value)}
              className="text-xs"
              title="Optional Scheduled Date"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              required
              placeholder="Question (English)"
              value={manualQEn}
              onChange={(e) => setManualQEn(e.target.value)}
              className="text-xs"
            />
            <Input
              required
              placeholder="प्रश्न (हिन्दी)"
              value={manualQHi}
              onChange={(e) => setManualQHi(e.target.value)}
              className="text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Input
                required
                placeholder="Option A (EN)"
                value={manualOptAEn}
                onChange={(e) => setManualOptAEn(e.target.value)}
                className="text-xs"
              />
              <Input
                required
                placeholder="विकल्प A (HI)"
                value={manualOptAHi}
                onChange={(e) => setManualOptAHi(e.target.value)}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Input
                required
                placeholder="Option B (EN)"
                value={manualOptBEn}
                onChange={(e) => setManualOptBEn(e.target.value)}
                className="text-xs"
              />
              <Input
                required
                placeholder="विकल्प B (HI)"
                value={manualOptBHi}
                onChange={(e) => setManualOptBHi(e.target.value)}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Input
                required
                placeholder="Option C (EN)"
                value={manualOptCEn}
                onChange={(e) => setManualOptCEn(e.target.value)}
                className="text-xs"
              />
              <Input
                required
                placeholder="विकल्प C (HI)"
                value={manualOptCHi}
                onChange={(e) => setManualOptCHi(e.target.value)}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Input
                required
                placeholder="Option D (EN)"
                value={manualOptDEn}
                onChange={(e) => setManualOptDEn(e.target.value)}
                className="text-xs"
              />
              <Input
                required
                placeholder="विकल्प D (HI)"
                value={manualOptDHi}
                onChange={(e) => setManualOptDHi(e.target.value)}
                className="text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5 items-center">
            <select
              value={manualCorrect}
              onChange={(e) =>
                setManualCorrect(e.target.value as LeagueCorrectOptionLetter)
              }
              className="h-10 rounded-lg border border-border bg-surface px-2.5 text-xs font-bold"
            >
              <option value="A">Correct: A</option>
              <option value="B">Correct: B</option>
              <option value="C">Correct: C</option>
              <option value="D">Correct: D</option>
            </select>
            <Input
              required
              placeholder="Explanation (EN)"
              value={manualExpEn}
              onChange={(e) => setManualExpEn(e.target.value)}
              className="text-xs sm:col-span-2"
            />
            <Input
              required
              placeholder="व्याख्या (हिन्दी)"
              value={manualExpHi}
              onChange={(e) => setManualExpHi(e.target.value)}
              className="text-xs sm:col-span-2"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={isCreatingManual}>
              Save Question to Bank
            </Button>
          </div>
        </form>
      )}

      {/* Question Bank List Table */}
      <div className="overflow-x-auto rounded-xl border border-border">
        <table
          className="w-full text-left text-xs"
          data-testid="admin-bank-questions-table"
        >
          <thead className="border-b border-border bg-surface-muted/60 text-[11px] font-bold uppercase text-text-muted">
            <tr>
              <th className="px-3.5 py-2.5">ID</th>
              <th className="px-3.5 py-2.5">Bilingual Question</th>
              <th className="px-3.5 py-2.5">Category</th>
              <th className="px-3.5 py-2.5">Difficulty</th>
              <th className="px-3.5 py-2.5">Languages</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {pagedQuestions.map((q) => {
              const bilingualOk =
                Boolean(q.question.en) &&
                Boolean(q.question.hi) &&
                Boolean(q.explanation.en) &&
                Boolean(q.explanation.hi);
              return (
                <tr key={q.id} className="hover:bg-surface-muted/30">
                  <td className="px-3.5 py-2.5 font-mono font-bold text-text-primary whitespace-nowrap">
                    {q.questionId}
                  </td>
                  <td className="px-3.5 py-2.5 max-w-md">
                    <p className="font-semibold text-text-primary truncate">
                      {q.question.en}
                    </p>
                    <p className="text-[11px] text-text-secondary truncate">
                      {q.question.hi}
                    </p>
                  </td>
                  <td className="px-3.5 py-2.5 text-text-secondary whitespace-nowrap">
                    {q.category}
                  </td>
                  <td className="px-3.5 py-2.5 capitalize">{q.difficulty}</td>
                  <td className="px-3.5 py-2.5">
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      <Globe className="h-3 w-3" />
                      {bilingualOk ? 'EN + HI' : 'Incomplete'}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <Badge
                      variant={
                        q.status === 'published'
                          ? 'success'
                          : q.status === 'scheduled'
                            ? 'warning'
                            : 'default'
                      }
                    >
                      {q.status}
                    </Badge>
                  </td>
                  <td className="px-3.5 py-2.5 text-right whitespace-nowrap space-x-1">
                    {q.status !== 'published' && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() =>
                          void handleToggleStatus(q.questionId, 'published')
                        }
                      >
                        Publish
                      </Button>
                    )}
                    {q.status !== 'archived' && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() =>
                          void handleToggleStatus(q.questionId, 'archived')
                        }
                      >
                        Archive
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
            {pagedQuestions.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-6 text-center text-xs text-text-secondary"
                >
                  No questions match current filter criteria in{' '}
                  {activeSummary.bankName}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
        <span>
          Showing {pagedQuestions.length} of {filteredQuestions.length}{' '}
          questions in {activeSummary.bankName}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="xs"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </Button>
          <span className="font-mono">
            Page {safePage} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="xs"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      </div>

      {/* Upload History */}
      <div className="space-y-2 border-t border-border pt-4">
        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-text-muted">
          <History className="h-3.5 w-3.5" />
          Upload History ({uploadHistory.length})
        </div>
        {uploadHistory.length === 0 ? (
          <p className="text-xs text-text-secondary">
            No manual bulk upload batches recorded for {activeSummary.bankName} yet
            (pre-seeded verified bank questions are active).
          </p>
        ) : (
          <div
            className="overflow-x-auto rounded-xl border border-border"
            data-testid="admin-bank-upload-history"
          >
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-muted/60 text-[10px] font-bold uppercase text-text-muted">
                <tr>
                  <th className="px-3 py-2">Batch File</th>
                  <th className="px-3 py-2">Format</th>
                  <th className="px-3 py-2">Imported / Rejected</th>
                  <th className="px-3 py-2">Validation</th>
                  <th className="px-3 py-2">Uploaded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {uploadHistory.slice(0, 8).map((b) => (
                  <tr key={b.id}>
                    <td className="px-3 py-2 font-mono font-semibold text-text-primary">
                      {b.fileName}
                    </td>
                    <td className="px-3 py-2 uppercase">{b.format}</td>
                    <td className="px-3 py-2 font-mono">
                      +{b.importedCount} / {b.rejectedCount} err
                    </td>
                    <td className="px-3 py-2">
                      <Badge
                        variant={
                          b.validationStatus === 'verified'
                            ? 'success'
                            : 'warning'
                        }
                      >
                        {b.validationStatus}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-text-secondary">
                      {b.uploadedByEmail}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
}
