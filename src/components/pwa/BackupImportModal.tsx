import { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileUp, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import {
  parseAndValidateBackup,
  restoreStudentBackup,
  type BackupPreviewSummary,
  type StudentBackupData,
} from '@/services/backup/backupEngine';
import { Button } from '@/components/ui/button';

export interface BackupImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function BackupImportModal({
  isOpen,
  onClose,
  onSuccess,
}: BackupImportModalProps) {
  const { t } = useTranslation();
  const [fileData, setFileData] = useState<StudentBackupData | null>(null);
  const [preview, setPreview] = useState<BackupPreviewSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setFileData(null);
    setPreview(null);
    setIsSuccess(false);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const result = parseAndValidateBackup(content);
      if (result.success && result.data && result.preview) {
        setFileData(result.data);
        setPreview(result.preview);
      } else {
        setError(result.error || 'Failed to parse backup file.');
      }
    };
    reader.onerror = () => {
      setError('Could not read the selected file.');
    };
    reader.readAsText(file);
  };

  const handleRestore = async () => {
    if (!fileData) return;
    setIsRestoring(true);
    setError(null);

    const result = await restoreStudentBackup(fileData);
    setIsRestoring(false);

    if (result.success) {
      setIsSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
        if (typeof window !== 'undefined') {
          window.location.reload();
        }
      }, 1200);
    } else {
      setError(result.error || 'Failed to restore backup.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-backup-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-border/80 bg-card p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 rounded-lg p-1 text-foreground-subtle hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <FileUp className="size-5" />
          </div>
          <div>
            <h3 id="import-backup-title" className="font-heading text-base font-bold text-foreground">
              {t('pwa.importBackupTitle') || 'Restore Student Data Backup'}
            </h3>
            <p className="text-xs text-foreground-subtle">
              {t('pwa.importBackupDesc') || 'Select a valid ZUSTUDY JSON backup file'}
            </p>
          </div>
        </div>

        {/* File Input */}
        <div className="mt-5">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border/80 bg-muted/30 p-6 text-center hover:border-primary/50 transition">
            <FileUp className="size-8 text-foreground-subtle" />
            <span className="mt-2 text-xs font-semibold text-foreground">
              {t('pwa.chooseBackupFile') || 'Click to select .json backup file'}
            </span>
            <span className="text-[11px] text-foreground-subtle">
              zustudy-backup-*.json
            </span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-xs text-destructive">
            <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {preview && (
          <div className="mt-4 rounded-xl border border-border/80 bg-muted/40 p-4">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
              {t('pwa.backupPreview') || 'Backup Contents Preview'}
            </h4>
            <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
              <div className="flex justify-between rounded bg-card/60 px-2 py-1">
                <span className="text-foreground-subtle">Exported:</span>
                <span className="font-mono">{new Date(preview.exportedAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between rounded bg-card/60 px-2 py-1">
                <span className="text-foreground-subtle">Subjects:</span>
                <span className="font-bold">{preview.subjectsCount}</span>
              </div>
              <div className="flex justify-between rounded bg-card/60 px-2 py-1">
                <span className="text-foreground-subtle">Study Sessions:</span>
                <span className="font-bold">{preview.studySessionsCount}</span>
              </div>
              <div className="flex justify-between rounded bg-card/60 px-2 py-1">
                <span className="text-foreground-subtle">Timetable Blocks:</span>
                <span className="font-bold">{preview.timetableBlocksCount}</span>
              </div>
              <div className="flex justify-between rounded bg-card/60 px-2 py-1">
                <span className="text-foreground-subtle">Practice Attempts:</span>
                <span className="font-bold">{preview.quizAttemptsCount}</span>
              </div>
              <div className="flex justify-between rounded bg-card/60 px-2 py-1">
                <span className="text-foreground-subtle">Goals & XP:</span>
                <span className="font-bold">{preview.goalsCount} goals, {preview.xpTransactionsCount} tx</span>
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-500/10 p-2.5 text-[11px] text-amber-500">
              <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
              <span>
                {t('pwa.restoreWarning') ||
                  'Restoring this backup will replace current local student data with the backup records.'}
              </span>
            </div>
          </div>
        )}

        {isSuccess && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-500/15 p-3 text-xs font-semibold text-emerald-500">
            <CheckCircle2 className="size-4" />
            <span>{t('pwa.restoreSuccess') || 'Data restored successfully! Refreshing app...'}</span>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            {t('common.cancel') || 'Cancel'}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!fileData || isRestoring || isSuccess}
            onClick={handleRestore}
          >
            {isRestoring
              ? t('pwa.restoring') || 'Restoring...'
              : t('pwa.confirmRestore') || 'Restore Backup'}
          </Button>
        </div>
      </div>
    </div>
  );
}
