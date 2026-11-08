import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Database,
  Download,
  HardDrive,
  Info,
  RefreshCw,
  Server,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  checkSupabaseHealth,
  type BackendHealthCheckResult,
} from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useSyncStore } from '@/store/useSyncStore';
import {
  clearAppCache,
  getStorageUsageSummary,
  type StorageUsageSummary,
} from '@/services/storage/storageManager';
import {
  createStudentBackup,
  downloadBackupFile,
} from '@/services/backup/backupEngine';
import { scanLocalStudentData } from '@/services/migration/localDataScanner';
import {
  buildMigrationPlanPreview,
  type MigrationPlanPreview,
} from '@/services/migration/migrationPlanner';
import {
  executeLocalToCloudMigration,
  readAnyMigrationCheckpoint,
  type MigrationExecutionResult,
} from '@/services/migration/migrationExecutor';
import { BackupImportModal } from '@/components/pwa/BackupImportModal';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';

export function PWAOfflineSettingsCard() {
  const { t } = useTranslation();
  const { isOnline } = useNetworkStatus();
  const { isInstalled } = usePWAInstall();
  const { user: authUser, isAuthenticated } = useAuth();
  const dataSaver = usePreferenceStore((s) => s.preference.dataSaver ?? false);
  const setDataSaver = usePreferenceStore((s) => s.setDataSaver);

  const pendingCount = useSyncStore((s) => s.pendingCount);
  const failedCount = useSyncStore((s) => s.failedCount);
  const lastError = useSyncStore((s) => s.lastError);
  const clearOutbox = useSyncStore((s) => s.clearOutbox);
  const refreshSyncStatus = useSyncStore((s) => s.refreshSyncStatus);

  const [storageInfo, setStorageInfo] = useState<StorageUsageSummary | null>(
    null,
  );
  const [isExporting, setIsExporting] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [cacheClearedSuccess, setCacheClearedSuccess] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const [healthResult, setHealthResult] =
    useState<BackendHealthCheckResult | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [migrationPreview, setMigrationPreview] =
    useState<MigrationPlanPreview | null>(null);
  const [isScanningMigration, setIsScanningMigration] = useState(false);
  const [isExecutingMigration, setIsExecutingMigration] = useState(false);
  const [migrationResult, setMigrationResult] =
    useState<MigrationExecutionResult | null>(null);

  useEffect(() => {
    void refreshSyncStatus();
    void getStorageUsageSummary().then(setStorageInfo);
    void checkSupabaseHealth().then(setHealthResult);
  }, [refreshSyncStatus]);

  const effectiveAuthUserId =
    authUser?.id ?? healthResult?.authenticatedUserId ?? null;

  const handleTestConnection = async () => {
    setIsCheckingHealth(true);
    try {
      const res = await checkSupabaseHealth();
      setHealthResult(res);
      await refreshSyncStatus();
    } finally {
      setIsCheckingHealth(false);
    }
  };

  const handleScanMigration = async () => {
    setIsScanningMigration(true);
    setMigrationResult(null);
    try {
      const scan = await scanLocalStudentData();
      const priorCheckpoint = readAnyMigrationCheckpoint();
      const preview = buildMigrationPlanPreview(
        scan,
        effectiveAuthUserId,
        priorCheckpoint?.userId ?? null,
      );
      setMigrationPreview(preview);
    } finally {
      setIsScanningMigration(false);
    }
  };

  const handleExecuteMigration = async (confirmCrossAccount = false) => {
    if (isExecutingMigration) return;
    setIsExecutingMigration(true);
    try {
      const result = await executeLocalToCloudMigration({
        authenticatedUserId: effectiveAuthUserId,
        confirmCrossAccountTransfer: confirmCrossAccount,
      });
      setMigrationResult(result);
      await refreshSyncStatus();
    } finally {
      setIsExecutingMigration(false);
    }
  };

  const handleExportBackup = async () => {
    setIsExporting(true);
    try {
      const backup = await createStudentBackup();
      downloadBackupFile(backup);
    } catch {
      // ignore
    } finally {
      setIsExporting(false);
    }
  };

  const handleClearCache = async () => {
    setIsClearingCache(true);
    const success = await clearAppCache();
    setIsClearingCache(false);
    if (success) {
      setCacheClearedSuccess(true);
      void getStorageUsageSummary().then(setStorageInfo);
      setTimeout(() => setCacheClearedSuccess(false), 3000);
    }
  };

  const backendBadgeLabel =
    healthResult?.status === 'connected'
      ? isAuthenticated
        ? 'Connected & Authenticated'
        : 'Connected (Sign-In Required for Cloud Sync)'
      : healthResult?.status === 'not_configured' || !healthResult
        ? 'Local Only (Supabase Not Configured)'
        : 'Configured (Not Connected)';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
            <HardDrive className="size-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('pwa.settingsTitle') ||
                'PWA, Offline Storage & Data Protection'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('pwa.settingsSubtitle') ||
                'Install app, manage local persistence, data saver, and export backups.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="size-2 rounded-full bg-emerald-500" />
              {t('pwa.installedBadge') || 'Installed (Standalone)'}
            </span>
          ) : (
            <PWAInstallButton variant="primary" />
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
        {/* Offline Readiness & Storage */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Database className="h-4 w-4 text-sky-500" />
              <span>{t('pwa.offlineReadiness') || 'Offline Readiness'}</span>
            </div>
            <span
              className={`inline-flex items-center gap-1 text-xs font-bold ${
                isOnline
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="size-3.5" />
                  {t('pwa.online') || 'Online'}
                </>
              ) : (
                <>
                  <WifiOff className="size-3.5" />
                  {t('pwa.offline') || 'Offline Mode'}
                </>
              )}
            </span>
          </div>

          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t('pwa.offlineDesc') ||
              'Dashboard, Timetable, Focus Timer, Practice Quizzes, and Mistake Notebook work 100% offline using local-first storage.'}
          </p>

          <div className="mt-4 space-y-1.5 rounded-lg bg-white/80 p-3 text-xs dark:bg-slate-900/80">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Local Storage:</span>
              <span className="font-mono font-semibold">
                {storageInfo?.localStorageFormatted || 'Calculating...'}
              </span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Cache Storage:</span>
              <span className="font-mono font-semibold">
                {storageInfo?.cacheStorageFormatted || 'N/A'}
              </span>
            </div>
            {storageInfo?.percentUsed !== null && (
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Storage Quota:</span>
                <span className="font-mono font-semibold">
                  {storageInfo?.percentUsed}% used
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Low-Bandwidth Data Saver */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Zap className="h-4 w-4 text-amber-500" />
              <span>{t('pwa.dataSaverTitle') || 'Data Saver Mode'}</span>
            </div>
            <Switch
              checked={dataSaver}
              onCheckedChange={(checked) => void setDataSaver(checked)}
              aria-label={t('pwa.dataSaverTitle') || 'Data Saver Mode'}
            />
          </div>

          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t('pwa.dataSaverDesc') ||
              'Reduces decorative animations, avoids prefetching nonessential assets, and optimizes network requests for unstable 4G and mobile data.'}
          </p>

          <div className="mt-4 flex items-center gap-2 rounded-lg bg-sky-500/10 p-2.5 text-[11px] text-sky-700 dark:text-sky-300">
            <Info className="size-3.5 shrink-0" />
            <span>
              {dataSaver
                ? t('pwa.dataSaverActive') || 'Data Saver is currently active.'
                : t('pwa.dataSaverInactive') ||
                  'Full animations and high-resolution assets enabled.'}
            </span>
          </div>
        </div>
      </div>

      {/* Local Data Protection (Backup & Restore) */}
      <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('pwa.backupSectionTitle') ||
                'Student Data Protection & Backup'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('pwa.backupSectionDesc') ||
                'Export an encrypted snapshot of all your study sessions, flashcards, timetable, and achievements.'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isExporting}
              onClick={handleExportBackup}
              className="gap-1.5 text-xs font-semibold"
            >
              <Download className="size-3.5" />
              {isExporting
                ? t('pwa.exporting') || 'Exporting...'
                : t('pwa.exportBackup') || 'Export Backup (.json)'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowImportModal(true)}
              className="gap-1.5 text-xs font-semibold"
            >
              <Upload className="size-3.5" />
              {t('pwa.restoreBackup') || 'Restore Backup'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isClearingCache}
              onClick={handleClearCache}
              className="gap-1.5 text-xs text-slate-600 dark:text-slate-400 hover:text-destructive"
              title="Clears temporary application cache without touching student data"
            >
              <Trash2 className="size-3.5" />
              {isClearingCache
                ? t('pwa.clearing') || 'Clearing...'
                : t('pwa.clearCache') || 'Clear App Cache'}
            </Button>
          </div>
        </div>

        {cacheClearedSuccess && (
          <p className="mt-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {t('pwa.cacheClearedSuccess') ||
              'Application cache cleared successfully. All study data remains safe.'}
          </p>
        )}
      </div>

      {/* Supabase Backend Health, Synchronization & Migration Readiness */}
      <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-2.5">
            {healthResult?.status === 'connected' ? (
              <Cloud className="mt-0.5 size-4 text-emerald-500 shrink-0" />
            ) : (
              <CloudOff className="mt-0.5 size-4 text-slate-400 shrink-0" />
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t('pwa.syncTitle') || 'Supabase Backend & Synchronization'}
                </span>
                <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                  {backendBadgeLabel}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {healthResult?.status === 'connected'
                  ? isAuthenticated
                    ? `Signed in as ${authUser?.email ?? 'Authenticated Student'}. Private records are isolated by auth.uid() Row Level Security.`
                    : 'Supabase PostgreSQL backend is reachable. Sign in with your ZUSTUDY account before uploading private study records.'
                  : 'Your data is stored safely on this device. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect a live Supabase instance.'}
              </p>
              <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                {pendingCount > 0
                  ? `${pendingCount} local mutation${pendingCount > 1 ? 's' : ''} queued in outbox (${failedCount} failed).`
                  : 'Outbox clean. 0 pending sync mutations.'}
              </p>
              {lastError && (
                <p className="mt-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  Last notice: {lastError}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isCheckingHealth}
              onClick={handleTestConnection}
              className="gap-1.5 text-xs"
            >
              <Server className="size-3.5" />
              {isCheckingHealth ? 'Checking...' : 'Test Connection'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isScanningMigration}
              onClick={handleScanMigration}
              className="gap-1.5 text-xs"
            >
              <CheckCircle2 className="size-3.5" />
              {isScanningMigration ? 'Scanning...' : 'Migration Preview'}
            </Button>
            {pendingCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void clearOutbox()}
                className="gap-1.5 text-xs text-slate-500 hover:text-foreground"
              >
                <RefreshCw className="size-3" />
                {t('pwa.clearOutbox') || 'Reset Outbox'}
              </Button>
            )}
          </div>
        </div>

        {migrationPreview && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white/90 p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/90">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-slate-900 dark:text-white">
                Local-to-Cloud Migration Inventory (
                {migrationPreview.totalReadyRecords} records,{' '}
                {migrationPreview.estimatedSizeFormatted})
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                  migrationPreview.ownershipConflict.detected
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : migrationPreview.requiresAuthentication
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {migrationPreview.ownershipConflict.detected
                  ? 'Ownership Conflict Detected'
                  : migrationPreview.requiresAuthentication
                    ? 'Sign-In Required to Upload'
                    : 'Ready to Migrate'}
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {migrationPreview.steps.map((step) => (
                <div
                  key={step.stepKey}
                  className="flex items-center justify-between rounded bg-slate-100/80 px-2 py-1 dark:bg-slate-800/80"
                >
                  <span className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                    {step.stepKey}
                  </span>
                  <span className="ml-1 font-mono text-[11px] font-bold text-slate-900 dark:text-white">
                    {step.readyCount}
                  </span>
                </div>
              ))}
            </div>

            {migrationPreview.warnings.length > 0 && (
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                {migrationPreview.warnings[0]}
              </p>
            )}

            {migrationPreview.isReadyToExecute && (
              <div className="mt-3 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={isExecutingMigration}
                  onClick={() => void handleExecuteMigration(false)}
                  className="gap-1.5 text-xs"
                >
                  <Cloud className="size-3.5" />
                  {isExecutingMigration
                    ? 'Migrating to Cloud...'
                    : 'Migrate Local Data to Cloud Account'}
                </Button>
              </div>
            )}

            {migrationPreview.ownershipConflict.detected && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 dark:border-rose-900 dark:bg-rose-950/30">
                <div className="flex items-center gap-2 text-[11px] text-rose-800 dark:text-rose-200">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>
                    Automatic upload blocked to prevent mixing accounts. Export a
                    backup before confirming any cross-account transfer.
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isExecutingMigration}
                  onClick={() => void handleExecuteMigration(true)}
                  className="shrink-0 text-[11px]"
                >
                  Confirm Transfer to Current Account
                </Button>
              </div>
            )}

            {migrationResult && (
              <p
                role="status"
                className="mt-2.5 rounded-lg bg-slate-100 p-2 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {migrationResult.success
                  ? `Migration complete: ${migrationResult.migratedCount} uploaded, ${migrationResult.skippedAlreadyMigratedCount} already synced. 100% of local data preserved.`
                  : `Migration paused (${migrationResult.status}): ${migrationResult.errorMessage ?? 'Check connection.'}`}
              </p>
            )}
          </div>
        )}
      </div>

      <BackupImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSuccess={() => void getStorageUsageSummary().then(setStorageInfo)}
      />
    </div>
  );
}
