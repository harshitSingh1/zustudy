import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  CalendarClock,
  CheckCircle2,
  Download,
  Lock,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Upload,
  Users,
  XCircle,
} from 'lucide-react';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { AdminHeaderNav } from '@/features/admin/components/AdminHeaderNav';
import { AdminLeagueQuestionBankSection } from '@/features/admin/components/league/AdminLeagueQuestionBankSection';
import { AdminDynamicKnockoutSection } from '@/features/admin/components/league/AdminDynamicKnockoutSection';
import { AdminTierCalibrationSection } from '@/features/admin/components/league/AdminTierCalibrationSection';
import { ROUTES } from '@/lib/constants/routes';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { commerceRepository } from '@/services/commerce/commerceRepository';
import { mergeLeagueLeaderboardWithCompetitors } from '@/services/league/leaguePracticeCompetitors';
import {
  getLeagueBankDisplayName,
  leagueQuestionBankService,
} from '@/services/league/leagueQuestionBankService';
import {
  buildLeagueSeasonLeaderboard,
  computeNextLeagueSeasonNumber,
  getEarliestAllowedStartMs,
  toLocalDateTimeInputValue,
} from '@/services/league/zustudyLeagueEngine';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useCommerceStore } from '@/store/useCommerceStore';
import { useLeagueStore } from '@/store/useLeagueStore';
import type {
  LeagueImportFormat,
  LeagueImportPreview,
  ZustudyLeagueType,
} from '@/types/league';

export function AdminLeaguePage() {
  const adminEmail =
    useAdminStore((s) => s.adminEmail) || 'admin@zustudy.com';
  const adminId = useAdminStore((s) => s.adminUserId) || 'admin_default';

  const isHydrated = useLeagueStore((s) => s.isHydrated);
  const hydrateLeagueHub = useLeagueStore((s) => s.hydrateLeagueHub);
  const seasons = useLeagueStore((s) => s.seasons);
  const seasonAvailability = useLeagueStore((s) => s.seasonAvailability);
  const participations = useLeagueStore((s) => s.participations);

  const refreshSeasonsAndRotation = useLeagueStore(
    (s) => s.refreshSeasonsAndRotation,
  );
  const adminCreateSeason = useLeagueStore((s) => s.adminCreateSeason);
  const adminArchiveSeason = useLeagueStore((s) => s.adminArchiveSeason);
  const adminRegenerateSeasonQuestions = useLeagueStore(
    (s) => s.adminRegenerateSeasonQuestions,
  );

  const [workspace,setWorkspace]=useState<'seasons'|'content'|'knockout'>('seasons');
  const [newCompType, setNewCompType] = useState<ZustudyLeagueType>('weekly');
  const [newTitle, setNewTitle] = useState('');
  const [newStartsAt, setNewStartsAt] = useState(() =>
    toLocalDateTimeInputValue(new Date()),
  );
  const [newEndsAt, setNewEndsAt] = useState(() =>
    toLocalDateTimeInputValue(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
  );
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('');

  // Scheduled rotation form
  const [schedType, setSchedType] = useState<ZustudyLeagueType>('weekly');
  const [schedTitle, setSchedTitle] = useState('');
  const [schedAt, setSchedAt] = useState(() =>
    toLocalDateTimeInputValue(new Date()),
  );
  const [schedRevision, setSchedRevision] = useState(0);
  const [schedUploadPreview, setSchedUploadPreview] =
    useState<LeagueImportPreview | null>(null);
  const schedFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isHydrated) {
      void hydrateLeagueHub();
    } else {
      void refreshSeasonsAndRotation();
    }
    void leagueQuestionBankService.fetchRemoteScheduledBatches().then(() => {
      setSchedRevision((r) => r + 1);
      void refreshSeasonsAndRotation();
    });
  }, [isHydrated, hydrateLeagueHub, refreshSeasonsAndRotation]);

  useEffect(() => {
    if (!selectedSeasonId && seasons.length > 0) {
      setSelectedSeasonId(seasons[0]!.id);
    }
  }, [seasons, selectedSeasonId]);

  const scheduledBatches = leagueQuestionBankService.getScheduledBatches();

  const schedBankId =
    schedType === 'weekly' ? 'weekly_league' : 'biweekly_league';
  const schedBankValidCount = leagueQuestionBankService
    .getBankQuestions({ bankId: schedBankId })
    .filter((q) => q.status !== 'archived' && q.status !== 'draft').length;

  const schedEarliestStartMs = getEarliestAllowedStartMs({
    type: schedType,
    seasons,
    scheduledBatches,
  });
  const schedMinInput = schedEarliestStartMs
    ? toLocalDateTimeInputValue(schedEarliestStartMs)
    : undefined;

  const createEarliestStartMs = getEarliestAllowedStartMs({
    type: newCompType,
    seasons,
    scheduledBatches,
  });
  const createMinInput = createEarliestStartMs
    ? toLocalDateTimeInputValue(createEarliestStartMs)
    : undefined;

  useEffect(() => {
    if (!schedEarliestStartMs) return;
    const currentMs = Date.parse(schedAt);
    if (!Number.isFinite(currentMs) || currentMs < schedEarliestStartMs) {
      setSchedAt(toLocalDateTimeInputValue(schedEarliestStartMs));
    }
  }, [schedEarliestStartMs, schedType, schedAt]);

  useEffect(() => {
    if (!createEarliestStartMs) return;
    const currentStartMs = Date.parse(newStartsAt);
    if (!Number.isFinite(currentStartMs) || currentStartMs < createEarliestStartMs) {
      const durationDays = newCompType === 'weekly' ? 7 : 14;
      setNewStartsAt(toLocalDateTimeInputValue(createEarliestStartMs));
      setNewEndsAt(
        toLocalDateTimeInputValue(
          createEarliestStartMs + durationDays * 24 * 60 * 60 * 1000,
        ),
      );
    }
  }, [createEarliestStartMs, newCompType, newStartsAt]);

  const handleCreateSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const startDate = new Date(newStartsAt);
      const endDate = new Date(newEndsAt);
      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime())
      ) {
        throw new Error('Please choose valid season start and end timestamps.');
      }
      if (endDate.getTime() <= startDate.getTime()) {
        throw new Error('Season end time must be after start time.');
      }
      if (endDate.getTime() <= Date.now()) {
        throw new Error(
          'Season deadline has already passed. Choose an end time in the future.',
        );
      }

      const nextSeasonNumber = computeNextLeagueSeasonNumber({
        type: newCompType,
        seasons,
        scheduledBatches,
      });

      const created = await adminCreateSeason({
        type: newCompType,
        seasonNumber: nextSeasonNumber,
        title:
          newTitle.trim() ||
          (newCompType === 'weekly'
            ? `Weekly League - Season ${nextSeasonNumber}`
            : `Biweekly League - Season ${nextSeasonNumber}`),
        startAt: startDate.toISOString(),
        endAt: endDate.toISOString(),
        adminId,
        adminEmail,
      });
      await refreshSeasonsAndRotation();
      setSelectedSeasonId(created.id);
      setNewTitle('');
      notify.success(
        created.status === 'active'
          ? `Published and activated ${created.title} (Season #${created.seasonNumber}) with 40 verified published MCQs.`
          : `Scheduled ${created.title} (Season #${created.seasonNumber}) for ${startDate.toLocaleString()}.`,
      );
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to create league season.',
      );
    }
  };

  const selectedSeason =
    seasons.find((s) => s.id === selectedSeasonId) ?? seasons[0] ?? null;

  const selectedSeasonParticipations = selectedSeason
    ? participations.filter((p) => p.seasonId === selectedSeason.id)
    : [];

  const selectedSeasonRealLeaderboard = selectedSeason
    ? buildLeagueSeasonLeaderboard({
        seasonId: selectedSeason.id,
        participations,
      }).entries
    : [];

  const selectedSeasonLeaderboard = mergeLeagueLeaderboardWithCompetitors({
    season: selectedSeason,
    realEntries: selectedSeasonRealLeaderboard,
  });

  const isSelectedSeasonEnded = Boolean(
    selectedSeason &&
      (selectedSeason.status === 'completed' ||
        Date.now() >= Date.parse(selectedSeason.endAt)),
  );

  const handleScheduleQuestionFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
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
      bankId: schedBankId,
      format,
      fileName: file.name,
      content,
      actorId: adminId,
      allowExistingBankQuestions: true,
    });
    setSchedUploadPreview(preview);

    if (preview.fatalErrors.length > 0 || preview.validRecords === 0) {
      notify.error(
        `Uploaded "${file.name}" has ${preview.validRecords} valid questions and ${preview.invalidRecords + preview.fatalErrors.length} error(s). Review the error list below.`,
      );
    } else if (preview.validRecords >= 40) {
      notify.success(
        `Validated "${file.name}": ${preview.validRecords} valid questions ready (40 will be used for this scheduled batch${preview.invalidRecords > 0 ? `, ${preview.invalidRecords} invalid skipped` : ''}).`,
      );
    } else {
      notify.info(
        `Validated "${file.name}": ${preview.validRecords} valid questions from file + ${40 - preview.validRecords} remaining will be taken from ${getLeagueBankDisplayName(schedBankId)}.`,
      );
    }
  };

  const handleDownloadScheduleErrorReport = () => {
    if (!schedUploadPreview) return;
    const csv =
      leagueQuestionBankService.generateErrorReportCsv(schedUploadPreview);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${schedBankId}_schedule_upload_errors.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleScheduleBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const startDate = new Date(schedAt);
      if (Number.isNaN(startDate.getTime())) {
        throw new Error('Please choose a valid activation date and time.');
      }
      const durationDays = schedType === 'weekly' ? 7 : 14;
      const endDate = new Date(
        startDate.getTime() + durationDays * 24 * 60 * 60 * 1000,
      );
      const nextNum = computeNextLeagueSeasonNumber({
        type: schedType,
        seasons,
        scheduledBatches,
      });
      const { questionIds, uploadedUsedCount, bankFillCount } =
        await leagueQuestionBankService.resolveScheduleBatchQuestionIds({
          seasonType: schedType,
          uploadPreview: schedUploadPreview,
          adminId,
          adminEmail,
        });
      const batch = await leagueQuestionBankService.createScheduledLeagueBatch({
        seasonType: schedType,
        seasonNumber: nextNum,
        title:
          schedTitle.trim() ||
          `${schedType === 'weekly' ? 'Weekly' : 'Biweekly'} League - Season ${nextNum}`,
        scheduledAt: startDate.toISOString(),
        seasonStartAt: startDate.toISOString(),
        seasonEndAt: endDate.toISOString(),
        questionIds,
        existingSeasons: seasons,
        adminId,
        adminEmail,
      });
      setSchedTitle('');
      setSchedUploadPreview(null);
      await refreshSeasonsAndRotation();
      setSchedRevision((r) => r + 1);
      const sourceSummary =
        uploadedUsedCount === 40
          ? '40 MCQs from uploaded file'
          : uploadedUsedCount > 0
            ? `${uploadedUsedCount} uploaded MCQs + ${bankFillCount} from Question Bank`
            : '40 MCQs from Question Bank';
      const activatedImmediately =
        startDate.getTime() <= Date.now() && endDate.getTime() > Date.now();
      notify.success(
        activatedImmediately
          ? `Published and activated ${batch.title} immediately (${sourceSummary}).`
          : `Scheduled ${batch.title} for ${startDate.toLocaleString()} (${sourceSummary}).`,
      );
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to schedule batch.',
      );
    }
  };

  const handleCancelScheduledBatch = async (batchId: string, title: string) => {
    try {
      await leagueQuestionBankService.cancelScheduledBatch({
        batchId,
        adminId,
        adminEmail,
      });
      setSchedRevision((r) => r + 1);
      await refreshSeasonsAndRotation();
      notify.info(`Cancelled scheduled batch "${title}".`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to cancel scheduled batch.',
      );
    }
  };

  return (
    <div className="space-y-6 pb-12" data-testid="admin-league-page">
      <AdminHeaderNav />

      {/* Explicit Admin Warnings when Weekly/Biweekly lacks fresh upcoming content */}
      {seasonAvailability.adminWarnings.length > 0 && (
        <Card
          className="border-2 border-amber-500/50 bg-amber-500/10 p-4"
          data-testid="admin-rotation-warnings-banner"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <p className="font-black text-amber-800 dark:text-amber-300">
                Season Rotation Content Warning
              </p>
              {seasonAvailability.adminWarnings.map((warn, i) => (
                <p key={i} className="text-text-secondary">
                  {warn}
                </p>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* Top Summary Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4 border border-border bg-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-text-muted">
              Active Seasons
            </span>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-black text-text-primary">
            {seasons.filter((s) => s.status === 'active').length}
          </p>
          <p className="text-[11px] text-text-secondary">
            Weekly (7d) & Biweekly (14d)
          </p>
        </Card>

        <Card className="p-4 border border-border bg-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-text-muted">
              Total Participations
            </span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-mono text-2xl font-black text-text-primary">
            {participations.length}
          </p>
          <p className="text-[11px] text-text-secondary">
            {
              participations.filter((p) => p.attemptStatus === 'submitted')
                .length
            }{' '}
            submitted entries
          </p>
        </Card>

        <Card className="p-4 border border-border bg-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-text-muted">
              Season Question Set
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-black text-text-primary">
            40 MCQs
          </p>
          <p className="text-[11px] text-text-secondary">
            Balanced Easy / Medium / Hard
          </p>
        </Card>

      </div>

      <nav aria-label="Competition workspace" className="flex flex-wrap gap-2">{(['seasons','content','knockout'] as const).map(tab=><Button key={tab} variant={workspace===tab?'primary':'outline'} onClick={()=>setWorkspace(tab)}>{tab==='seasons'?'Seasons & results':tab==='content'?'Question banks & scheduling':'Knockout configuration'}</Button>)}</nav>
      {workspace==='content'&&<>
      {/* Weekly and biweekly question management */}
      <AdminLeagueQuestionBankSection
        adminId={adminId}
        adminEmail={adminEmail}
        onBankMutated={() => {
          setSchedRevision((r) => r + 1);
          void refreshSeasonsAndRotation();
        }}
      />

      {/* Scheduled Content Rotation Manager */}
      <Card
        className="border border-border bg-surface p-5 space-y-4"
        data-testid="admin-scheduled-rotation-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-primary" />
            <div>
              <h2 className="text-base font-black text-text-primary">
                Scheduled Season Content Rotation
              </h2>
              <p className="text-xs text-text-secondary">
                Upload questions to inspect errors and control the batch set
                (takes 40 if ≥40 valid uploaded, or tops up remaining from the
                Question Bank if &lt;40).
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="xs"
            onClick={() => {
              void leagueQuestionBankService
                .fetchRemoteScheduledBatches()
                .then(() => {
                  void refreshSeasonsAndRotation();
                  setSchedRevision((r) => r + 1);
                  notify.info('Checked scheduled season rotation queue.');
                });
            }}
            data-testid="admin-run-rotation-check-btn"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Check Due Batches
          </Button>
        </div>

        {schedEarliestStartMs && (
          <p
            className="text-[11px] font-semibold text-amber-700 dark:text-amber-300"
            data-testid="admin-schedule-earliest-hint"
          >
            Earliest non-overlapping start for{' '}
            {schedType === 'weekly' ? 'Weekly' : 'Biweekly'} League:{' '}
            {new Date(schedEarliestStartMs).toLocaleString()}
          </p>
        )}

        <form
          onSubmit={(e) => void handleScheduleBatch(e)}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-text-secondary mb-1">
                Season Bank
              </label>
              <select
                value={schedType}
                onChange={(e) => {
                  setSchedType(e.target.value as ZustudyLeagueType);
                  setSchedUploadPreview(null);
                }}
                className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-xs font-semibold"
                data-testid="admin-schedule-type-select"
              >
                <option value="weekly">Weekly League (7 Days)</option>
                <option value="biweekly">Biweekly League (14 Days)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-text-secondary mb-1">
                Batch Title
              </label>
              <Input
                value={schedTitle}
                onChange={(e) => setSchedTitle(e.target.value)}
                placeholder="e.g. Weekly League - Season 2"
                className="text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-text-secondary mb-1">
                Activation Date & Time
              </label>
              <Input
                type="datetime-local"
                value={schedAt}
                min={schedMinInput}
                onChange={(e) => setSchedAt(e.target.value)}
                className="text-xs"
                data-testid="admin-schedule-datetime-input"
              />
            </div>
          </div>

          <div
            className="rounded-xl border border-border bg-surface-muted/30 p-3.5 space-y-3"
            data-testid="admin-schedule-question-source-panel"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-text-primary">
                  Question Source Control ({getLeagueBankDisplayName(schedBankId)})
                </p>
                {!schedUploadPreview ? (
                  <p className="text-text-secondary">
                    No file uploaded — all <strong>40 MCQs</strong> will be
                    selected from {getLeagueBankDisplayName(schedBankId)} (
                    {schedBankValidCount} valid questions available). Upload a
                    JSON, CSV, or XLSX file to inspect errors and use your own
                    questions first.
                  </p>
                ) : schedUploadPreview.validRecords >= 40 ? (
                  <p className="text-emerald-700 dark:text-emerald-300 font-semibold">
                    Uploaded file has{' '}
                    <strong>{schedUploadPreview.validRecords}</strong> valid
                    questions (≥40): <strong>40 MCQs</strong> will be selected
                    directly from your uploaded file (0 needed from Question
                    Bank).
                  </p>
                ) : schedUploadPreview.validRecords > 0 ? (
                  <p className="text-amber-700 dark:text-amber-300 font-semibold">
                    Uploaded file has{' '}
                    <strong>{schedUploadPreview.validRecords}</strong> valid
                    questions (&lt;40): all{' '}
                    <strong>{schedUploadPreview.validRecords}</strong> uploaded
                    MCQs will be used +{' '}
                    <strong>{40 - schedUploadPreview.validRecords}</strong>{' '}
                    remaining MCQs will be taken from{' '}
                    {getLeagueBankDisplayName(schedBankId)}.
                  </p>
                ) : (
                  <p className="text-rose-600 dark:text-rose-400 font-semibold">
                    Uploaded file has <strong>0 valid questions</strong>. Fix
                    the errors below or clear the upload to pull 40 MCQs from
                    the Question Bank.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={schedFileInputRef}
                  type="file"
                  accept=".json,.csv,.xlsx"
                  onChange={(e) => void handleScheduleQuestionFileUpload(e)}
                  className="hidden"
                  data-testid="admin-schedule-upload-input"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => schedFileInputRef.current?.click()}
                  data-testid="admin-schedule-upload-questions-btn"
                >
                  <Upload className="h-3.5 w-3.5 mr-1.5" />
                  Upload Questions
                </Button>
                {schedUploadPreview && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setSchedUploadPreview(null)}
                    data-testid="admin-schedule-clear-upload-btn"
                  >
                    <XCircle className="h-3.5 w-3.5 mr-1" />
                    Clear Upload
                  </Button>
                )}
                <Button
                  type="submit"
                  size="sm"
                  disabled={
                    Boolean(schedUploadPreview) &&
                    schedUploadPreview!.validRecords === 0
                  }
                  data-testid="admin-schedule-batch-btn"
                >
                  Schedule 40-MCQ Batch
                </Button>
              </div>
            </div>

            {schedUploadPreview && (
              <div
                className="rounded-xl border border-border bg-surface p-3 space-y-2.5 text-xs"
                data-testid="admin-schedule-upload-preview"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-text-primary">
                      {schedUploadPreview.fileName}
                    </span>
                    <Badge variant="default">
                      {schedUploadPreview.totalRecords} Total Rows
                    </Badge>
                    <Badge
                      variant={
                        schedUploadPreview.validRecords > 0
                          ? 'success'
                          : 'warning'
                      }
                    >
                      <CheckCircle2 className="h-3 w-3 mr-1 inline" />
                      {schedUploadPreview.validRecords} Correct / Valid
                    </Badge>
                    <Badge
                      variant={
                        schedUploadPreview.invalidRecords > 0 ||
                        schedUploadPreview.fatalErrors.length > 0
                          ? 'warning'
                          : 'success'
                      }
                    >
                      {schedUploadPreview.invalidRecords +
                        schedUploadPreview.fatalErrors.length}{' '}
                      Errors
                    </Badge>
                  </div>
                  {(schedUploadPreview.errors.length > 0 ||
                    schedUploadPreview.fatalErrors.length > 0) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={handleDownloadScheduleErrorReport}
                      data-testid="admin-schedule-download-error-csv-btn"
                    >
                      <Download className="h-3.5 w-3.5 mr-1" />
                      Download Error CSV
                    </Button>
                  )}
                </div>

                {schedUploadPreview.fatalErrors.length > 0 && (
                  <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-700 dark:text-rose-300 space-y-1">
                    {schedUploadPreview.fatalErrors.map((err, idx) => (
                      <p key={idx} className="font-semibold">
                        {err}
                      </p>
                    ))}
                  </div>
                )}

                {schedUploadPreview.errors.length > 0 && (
                  <div
                    className="max-h-44 overflow-y-auto divide-y divide-border rounded-lg border border-amber-500/40 bg-amber-500/5"
                    data-testid="admin-schedule-upload-errors-list"
                  >
                    {schedUploadPreview.errors.slice(0, 40).map((err, idx) => (
                      <div
                        key={`${err.rowNumber}-${err.questionId}-${idx}`}
                        className="flex flex-wrap items-start justify-between gap-2 px-3 py-1.5 text-[11px]"
                      >
                        <div>
                          <span className="font-mono font-bold text-amber-800 dark:text-amber-300">
                            Row #{err.rowNumber} ({err.questionId})
                          </span>
                          <span className="ml-2 text-text-secondary">
                            {err.message}
                          </span>
                        </div>
                        <Badge variant="warning">{err.errorType}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </form>

        {scheduledBatches.length > 0 && (
          <div className="divide-y divide-border rounded-xl border border-border text-xs">
            {scheduledBatches.slice(0, 8).map((b) => (
              <div
                key={`${b.id}-${schedRevision}`}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
              >
                <div>
                  <span className="font-bold text-text-primary">{b.title}</span>
                  <span className="ml-2 font-mono text-[11px] text-text-muted">
                    ({b.questionIds.length} MCQs •{' '}
                    {new Date(b.seasonStartAt).toLocaleString()} –{' '}
                    {new Date(b.seasonEndAt).toLocaleString()})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      b.status === 'activated'
                        ? 'success'
                        : b.status === 'cancelled'
                          ? 'default'
                          : 'warning'
                    }
                  >
                    {b.status}
                  </Badge>
                  {b.status === 'scheduled' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() =>
                        void handleCancelScheduledBatch(b.id, b.title)
                      }
                      data-testid={`admin-cancel-scheduled-batch-${b.id}`}
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      </>}
      {workspace==='seasons'&&<>
      {/* Create / Schedule New League Season */}
      <Card
        className="border border-border bg-surface p-5 space-y-4"
        data-testid="admin-create-season-card"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-text-primary">
              Create & Schedule League Season
            </h2>
            <p className="text-xs text-text-secondary">
              Automatically generates a balanced 40-question published MCQ set
              and locks it once participation begins.
            </p>
          </div>
        </div>

        {createEarliestStartMs && (
          <p
            className="text-[11px] font-semibold text-amber-700 dark:text-amber-300"
            data-testid="admin-create-earliest-hint"
          >
            Earliest non-overlapping start for{' '}
            {newCompType === 'weekly' ? 'Weekly' : 'Biweekly'} League:{' '}
            {new Date(createEarliestStartMs).toLocaleString()}
          </p>
        )}

        <form
          onSubmit={handleCreateSeason}
          className="grid grid-cols-1 gap-4 sm:grid-cols-5 sm:items-end"
        >
          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">
              Competition Type
            </label>
            <select
              value={newCompType}
              onChange={(e) => {
                const nextType = e.target.value as ZustudyLeagueType;
                setNewCompType(nextType);
                const days = nextType === 'weekly' ? 7 : 14;
                const baseStartMs =
                  getEarliestAllowedStartMs({
                    type: nextType,
                    seasons,
                    scheduledBatches,
                  }) ?? Date.now();
                setNewStartsAt(toLocalDateTimeInputValue(baseStartMs));
                setNewEndsAt(
                  toLocalDateTimeInputValue(
                    baseStartMs + days * 24 * 60 * 60 * 1000,
                  ),
                );
              }}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-text-primary"
              data-testid="admin-season-type-select"
            >
              <option value="weekly">Weekly League (7 Days • 40 MCQs)</option>
              <option value="biweekly">
                Biweekly League (14 Days • 40 MCQs)
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">
              Season Title
            </label>
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={
                newCompType === 'weekly' ? 'Weekly League' : 'Biweekly League'
              }
              data-testid="admin-season-title-input"
              className="text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">
              Start Time
            </label>
            <Input
              type="datetime-local"
              value={newStartsAt}
              min={createMinInput}
              onChange={(e) => {
                const nextStart = e.target.value;
                setNewStartsAt(nextStart);
                const parsedStart = Date.parse(nextStart);
                if (Number.isFinite(parsedStart)) {
                  const days = newCompType === 'weekly' ? 7 : 14;
                  setNewEndsAt(
                    toLocalDateTimeInputValue(
                      parsedStart + days * 24 * 60 * 60 * 1000,
                    ),
                  );
                }
              }}
              className="text-xs"
              data-testid="admin-season-start-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">
              End Time
            </label>
            <Input
              type="datetime-local"
              value={newEndsAt}
              min={newStartsAt}
              onChange={(e) => setNewEndsAt(e.target.value)}
              className="text-xs"
              data-testid="admin-season-end-input"
            />
          </div>

          <Button
            type="submit"
            className="gap-1.5 font-bold"
            data-testid="admin-create-season-btn"
          >
            <PlusCircle className="h-4 w-4" />
            Create 40-MCQ Season
          </Button>
        </form>
      </Card>

      {/* Seasons Table & Inspection */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Seasons List */}
        <Card className="border border-border bg-surface p-5 space-y-4 lg:col-span-7">
          <h3 className="text-sm font-black uppercase tracking-wider text-text-primary">
            Configured League Seasons ({seasons.length})
          </h3>

          <div className="divide-y divide-border">
            {seasons.map((season) => {
              const seasonParts = participations.filter(
                (p) => p.seasonId === season.id,
              );
              const isSelected = selectedSeason?.id === season.id;

              return (
                <div
                  key={season.id}
                  className={`flex flex-wrap items-center justify-between gap-3 py-3 px-2 rounded-lg transition-colors ${
                    isSelected ? 'bg-primary/10' : 'hover:bg-surface-muted/40'
                  }`}
                  data-testid={`admin-season-row-${season.id}`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSeasonId(season.id)}
                    className="text-left space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-text-primary">
                        {season.title}
                      </span>
                      <Badge
                        variant={
                          season.status === 'archived'
                            ? 'default'
                            : season.status === 'active'
                              ? 'success'
                              : 'warning'
                        }
                      >
                        {season.status}
                      </Badge>
                      {season.isLocked && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                          <Lock className="h-3 w-3" />
                          Question Set Locked
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-xs text-text-secondary">
                      Season #{season.seasonNumber} •{' '}
                      {season.questionSnapshots.length}/40 Verified MCQs •{' '}
                      {seasonParts.length} participants
                    </p>
                  </button>

                  <div className="flex items-center gap-2">
                    {!season.isLocked && season.status !== 'archived' && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          void adminRegenerateSeasonQuestions({
                            seasonId: season.id,
                            adminId,
                            adminEmail,
                          });
                          notify.info(
                            `Regenerated 40-question set for ${season.title}.`,
                          );
                        }}
                        data-testid={`admin-regenerate-season-btn-${season.id}`}
                      >
                        <RefreshCw className="h-3.5 w-3.5 mr-1" />
                        Regenerate Set
                      </Button>
                    )}
                    {season.status !== 'archived' && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          void adminArchiveSeason({
                            seasonId: season.id,
                            adminId,
                            adminEmail,
                          });
                          notify.info(`Archived ${season.title}.`);
                        }}
                        data-testid={`admin-archive-season-btn-${season.id}`}
                      >
                        <Archive className="h-3.5 w-3.5 mr-1" />
                        Archive
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Right: Selected Season Verification & Standings */}
        <Card className="border border-border bg-surface p-5 space-y-4 lg:col-span-5">
          {selectedSeason ? (
            <>
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-black text-text-primary">
                    {selectedSeason.title} (#{selectedSeason.seasonNumber})
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {new Date(selectedSeason.startAt).toLocaleDateString()} –{' '}
                    {new Date(selectedSeason.endAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="primary">
                  {selectedSeason.questionSnapshots.length} Published MCQs
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-border bg-surface-muted/40 p-2.5">
                  <span className="block text-[10px] uppercase text-text-muted">
                    Easy MCQs
                  </span>
                  <strong className="font-mono text-sm text-text-primary">
                    {selectedSeason.difficultyDistribution.easy}
                  </strong>
                </div>
                <div className="rounded-xl border border-border bg-surface-muted/40 p-2.5">
                  <span className="block text-[10px] uppercase text-text-muted">
                    Medium MCQs
                  </span>
                  <strong className="font-mono text-sm text-text-primary">
                    {selectedSeason.difficultyDistribution.medium}
                  </strong>
                </div>
                <div className="rounded-xl border border-border bg-surface-muted/40 p-2.5">
                  <span className="block text-[10px] uppercase text-text-muted">
                    Hard MCQs
                  </span>
                  <strong className="font-mono text-sm text-text-primary">
                    {selectedSeason.difficultyDistribution.hard}
                  </strong>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Season Standings ({selectedSeasonLeaderboard.length} Submitted
                  / {selectedSeasonParticipations.length} Started)
                </h4>
                {selectedSeasonLeaderboard.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-text-secondary">
                    No submitted attempts for this season yet.
                  </p>
                ) : (
                  <div className="max-h-48 overflow-y-auto divide-y divide-border rounded-xl border border-border text-xs">
                    {selectedSeasonLeaderboard.map((entry) => (
                      <div
                        key={entry.userId}
                        className="flex items-center justify-between px-3 py-2"
                      >
                        <span className="font-mono font-bold text-text-primary">
                          #{entry.rank} {entry.studentId}
                        </span>
                        <span className="font-mono font-black text-primary">
                          {entry.score} pts
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <Link
                    to={ROUTES.adminCommerce}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                  >
                    <ZCoinIcon size={14} />
                    <span>Configure League Z-Coin Pools</span>
                  </Link>
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={
                      selectedSeasonLeaderboard.length === 0 ||
                      !isSelectedSeasonEnded
                    }
                    title={
                      isSelectedSeasonEnded
                        ? 'Award rank Z-Coins to eligible verified-email accounts'
                        : 'Rewards can only be finalized after the league season ends'
                    }
                    data-testid="admin-finalize-league-coins-btn"
                    onClick={async () => {
                      const verifiedUserIds = new Set<string>();
                      const currentAuthUser = useAuthStore.getState().user;
                      if (currentAuthUser?.emailVerified) {
                        verifiedUserIds.add(currentAuthUser.id);
                      }
                      for (const student of useAdminStore.getState().students) {
                        if (student.registrationStatus === 'verified') {
                          verifiedUserIds.add(student.id);
                        }
                      }
                      if (isSupabaseConfigured()) {
                        const client = getSupabaseClient();
                        if (client) {
                          const { data } = await client.rpc(
                            'get_admin_verified_user_ids' as never,
                          );
                          if (Array.isArray(data)) {
                            for (const row of data as Array<{ user_id?: string }>) {
                              if (row.user_id) verifiedUserIds.add(row.user_id);
                            }
                          }
                        }
                      }

                      const res =
                        await commerceRepository.finalizeLeagueSeasonRankCoins({
                          seasonId: selectedSeason.id,
                          leagueType: selectedSeason.type,
                          seasonEndAt: selectedSeason.endAt,
                          requireVerifiedEmail: true,
                          rankedEntries: selectedSeasonLeaderboard.map((e) => ({
                            userId: e.userId,
                            rank: e.rank,
                            isGenerated: e.isGenerated,
                            emailVerified:
                              !e.isGenerated && verifiedUserIds.has(e.userId),
                          })),
                        });
                      if (res.deferredUntilSeasonEnd) {
                        notify.info(
                          'Rewards can only be distributed after the league season ends.',
                        );
                        return;
                      }
                      await useCommerceStore.getState().hydrateCommerce();
                      notify.success(
                        `Finalized ${selectedSeason.title}: credited ${res.totalCoinsAwarded} Z-Coins across ${res.awardedCount} verified-email ranks.`,
                      );
                    }}
                  >
                    {isSelectedSeasonEnded
                      ? 'Finalize Season & Award Rank Z-Coins'
                      : 'Rewards Unlock After League Ends'}
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </Card>
      </div>

      </>}
      {workspace==='knockout'&&<><AdminDynamicKnockoutSection/><AdminTierCalibrationSection adminId={adminId} adminEmail={adminEmail}/></>}
    </div>
  );
}
