import { useState } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useServiceWorkerUpdate } from '@/hooks/useServiceWorkerUpdate';
import { Button } from '@/components/ui/button';

export function PWAUpdatePrompt() {
  const { t } = useTranslation();
  const { needRefresh, triggerUpdate, dismissUpdate } = useServiceWorkerUpdate();
  const [updating, setUpdating] = useState(false);
  const [sessionBlocked, setSessionBlocked] = useState(false);

  if (!needRefresh) {
    return null;
  }

  const handleUpdate = async () => {
    setUpdating(true);
    setSessionBlocked(false);
    const success = await triggerUpdate();
    if (!success) {
      setSessionBlocked(true);
      setUpdating(false);
    }
  };

  return (
    <div
      role="alert"
      aria-live="polite"
      data-testid="pwa-update-prompt"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          dismissUpdate();
        }
      }}
      className="fixed bottom-20 left-4 right-4 z-50 flex max-w-sm flex-col gap-2.5 rounded-2xl border border-primary/40 bg-card/95 p-4 shadow-2xl backdrop-blur-md transition-all sm:left-auto sm:right-4 lg:bottom-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <RefreshCw className="size-4" />
          </div>
          <div>
            <h4
              data-testid="pwa-update-title"
              className="font-heading text-xs font-bold text-foreground"
            >
              {t('pwa.updateAvailableTitle') || 'A new version is available'}
            </h4>
            <p
              data-testid="pwa-update-desc"
              className="text-[11px] text-foreground-subtle leading-snug"
            >
              {t('pwa.updateAvailableDesc') ||
                'Update ZUSTUDY to enjoy the latest improvements.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismissUpdate}
          data-testid="pwa-update-dismiss"
          aria-label={t('pwa.dismiss') || 'Dismiss'}
          className="rounded p-1 text-foreground-subtle hover:bg-muted hover:text-foreground transition-colors"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {sessionBlocked && (
        <div
          data-testid="pwa-update-blocked-notice"
          className="flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-500"
        >
          <AlertCircle className="size-3.5 shrink-0" />
          <span>
            {t('pwa.updateDeferredFocus') ||
              'Update postponed to protect your active focus session.'}
          </span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={dismissUpdate}
          data-testid="pwa-update-later"
          className="h-7 text-xs"
        >
          {t('pwa.updateLater') || 'Later'}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={updating}
          onClick={handleUpdate}
          data-testid="pwa-update-now"
          className="h-7 gap-1.5 text-xs font-medium"
        >
          <RefreshCw className={`size-3 ${updating ? 'animate-spin' : ''}`} />
          {t('pwa.updateNow') || 'Update now'}
        </Button>
      </div>
    </div>
  );
}
