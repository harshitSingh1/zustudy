import { useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { useServiceWorkerUpdate } from '@/hooks/useServiceWorkerUpdate';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Service worker update manager & installed-app bottom update prompt.
 * - Regular website tabs silently receive automatic updates without prompting.
 * - Installed standalone PWA users see a sleek bottom "Update available" popup
 *   with an "Update now" button whenever a newer version is ready.
 */
export function PWAUpdatePrompt() {
  const { t } = useTranslation();
  const { isInstalled } = usePWAInstall();
  const { needRefresh, isActivating, triggerUpdate, dismissUpdate } =
    useServiceWorkerUpdate();
  const [deferredForFocus, setDeferredForFocus] = useState(false);

  if (!isInstalled || !needRefresh) {
    return null;
  }

  const handleUpdateClick = async () => {
    setDeferredForFocus(false);
    const activated = await triggerUpdate();
    if (!activated) {
      setDeferredForFocus(true);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="pwa-update-prompt"
      className="animate-fade-in fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-50 mx-auto max-w-md lg:inset-x-auto lg:right-5 lg:bottom-5 lg:mx-0 lg:w-[400px]"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-primary/35 bg-card/98 p-3.5 shadow-floating backdrop-blur-md">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
          <RefreshCw
            className={`size-4.5 ${isActivating ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-xs font-bold text-foreground sm:text-sm">
            {t('pwa.updateAvailableTitle')}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-foreground-subtle sm:text-xs">
            {deferredForFocus
              ? t('pwa.updateDeferredFocus')
              : t('pwa.updateAvailableDesc')}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="primary"
            size="xs"
            disabled={isActivating}
            data-testid="pwa-update-now-btn"
            onClick={() => void handleUpdateClick()}
            className="h-8 gap-1.5 px-3 text-xs font-semibold whitespace-nowrap"
          >
            <RefreshCw
              className={`size-3.5 ${isActivating ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{t('pwa.updateNow')}</span>
          </Button>

          <button
            type="button"
            data-testid="pwa-update-dismiss-btn"
            onClick={dismissUpdate}
            aria-label={t('pwa.dismiss')}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-foreground-subtle transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
