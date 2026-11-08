import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lock,
  LogIn,
  LogOut,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { notify } from '@/components/ui/notify';
import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import {
  createStudentBackup,
  downloadBackupFile,
} from '@/services/backup/backupEngine';

export function AccountPrivacyAndDeletionCard() {
  const { t } = useTranslation();
  const {
    workspaceMode,
    user,
    isAuthenticated,
    signOut,
    requestAccountDeletion,
  } = useAuth();

  const [showDeletePanel, setShowDeletePanel] = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [exportBeforeDelete, setExportBeforeDelete] = useState(true);
  const [isSubmittingDelete, setIsSubmittingDelete] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState<string | null>(null);
  const [isExportingPrivacySnapshot, setIsExportingPrivacySnapshot] =
    useState(false);

  const modeLabel =
    workspaceMode === 'cloud_authenticated'
      ? t('auth.account.modeCloudAuthenticated')
      : workspaceMode === 'cloud_offline'
        ? t('auth.account.modeCloudOffline')
        : workspaceMode === 'session_expired'
          ? t('auth.account.modeSessionExpired')
          : t('auth.account.modeLocalOnly');

  const handleExportPrivacySnapshot = async () => {
    setIsExportingPrivacySnapshot(true);
    try {
      const snapshot = await createStudentBackup();
      downloadBackupFile(snapshot);
      notify.success('Full student data snapshot exported.');
    } finally {
      setIsExportingPrivacySnapshot(false);
    }
  };

  const handleDeletionRequest = async () => {
    if (isSubmittingDelete) return;
    setIsSubmittingDelete(true);
    setDeleteFeedback(null);
    try {
      const result = await requestAccountDeletion({
        confirmationPhrase: confirmPhrase,
        exportLocalBackupFirst: exportBeforeDelete,
      });
      setDeleteFeedback(result.message);
      if (result.status === 'deleted') {
        notify.success(result.message);
        setConfirmPhrase('');
        setShowDeletePanel(false);
      } else {
        notify.info(result.message);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not process deletion request.';
      setDeleteFeedback(msg);
      notify.error(msg);
    } finally {
      setIsSubmittingDelete(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('auth.account.privacyTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('auth.account.privacyDesc')}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <Lock className="size-3 text-sky-500" />
          {modeLabel}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Identity & Ownership Status
          </p>
          {isAuthenticated && user ? (
            <div className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
              <p>
                <span className="font-semibold">Email:</span> {user.email}
              </p>
              <p>
                <span className="font-semibold">Verified:</span>{' '}
                {user.emailVerified ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3" /> Verified
                  </span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400">
                    Pending Email Verification
                  </span>
                )}
              </p>
              <p>
                <span className="font-semibold">Provider:</span>{' '}
                {user.provider.toUpperCase()}
              </p>
              <div className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void signOut()}
                  className="gap-1.5 text-xs"
                >
                  <LogOut className="size-3.5" />
                  Sign Out (Keep Local Data Safe)
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-2 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <p>
                You are currently working in a Local-Only Student Workspace. All
                study sessions, timetable blocks, and quiz records remain stored
                privately on this device.
              </p>
              <Link
                to={ROUTES.login}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
              >
                <LogIn className="size-3.5" />
                Sign In / Connect Cloud Account
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Data Portability & Account Controls
          </p>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
            Download a complete portable JSON archive of your study history at
            any time, or manage permanent cloud account removal.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isExportingPrivacySnapshot}
              onClick={() => void handleExportPrivacySnapshot()}
              className="gap-1.5 text-xs"
            >
              <Download className="size-3.5" />
              {isExportingPrivacySnapshot
                ? 'Exporting...'
                : 'Export Privacy Data (.json)'}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowDeletePanel((prev) => !prev)}
              className="gap-1.5 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="size-3.5" />
              {t('auth.account.deleteButton')}
            </Button>
          </div>
        </div>
      </div>

      {showDeletePanel && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/50 p-4 dark:border-rose-900/60 dark:bg-rose-950/20">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <div className="flex-1">
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                {t('auth.account.deleteTitle')}
              </h3>
              <p className="mt-1 text-xs text-rose-800/90 dark:text-rose-300/90">
                {t('auth.account.deleteWarning')}
              </p>

              <label className="mt-3 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={exportBeforeDelete}
                  onChange={(e) => setExportBeforeDelete(e.target.checked)}
                  className="h-3.5 w-3.5 rounded-xs accent-sky-600"
                />
                <span>
                  Automatically export a local JSON backup before submitting deletion request
                </span>
              </label>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={confirmPhrase}
                  onChange={(e) => setConfirmPhrase(e.target.value)}
                  placeholder="DELETE MY ACCOUNT"
                  aria-label={t('auth.account.deleteConfirmLabel')}
                  className="w-full rounded-xl border border-rose-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-rose-500 focus:outline-hidden sm:max-w-xs dark:border-rose-800 dark:bg-slate-900 dark:text-white"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    isSubmittingDelete ||
                    confirmPhrase.trim() !== 'DELETE MY ACCOUNT'
                  }
                  onClick={() => void handleDeletionRequest()}
                  className="border-rose-300 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:text-rose-300"
                >
                  {isSubmittingDelete
                    ? 'Submitting...'
                    : 'Confirm Deletion Request'}
                </Button>
              </div>

              {deleteFeedback && (
                <p
                  role="status"
                  className="mt-2.5 rounded-lg bg-white/90 p-2.5 text-xs font-medium text-slate-700 dark:bg-slate-900/90 dark:text-slate-200"
                >
                  {deleteFeedback}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
