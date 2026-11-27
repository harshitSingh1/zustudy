import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { PWAInstallGuideModal } from '@/components/pwa/PWAInstallButton';
import { Button } from '@/components/ui/button';

export const MOBILE_INSTALL_POPUP_AUTO_HIDE_MS = 4000;

/**
 * Mobile-only PWA install popup.
 * Displays whenever a user opens the website on mobile and the app is not installed,
 * includes a close (X) button, and auto-dismisses after 4 seconds.
 */
export function MobileInstallPopup() {
  const { t } = useTranslation();
  const { isInstallable, isInstalled, isIOS, isMobileViewport, install } = usePWAInstall();
  const [visible, setVisible] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const shownForVisitRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const clearAutoHideTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (shownForVisitRef.current) return;
    if (isInstalled || !isMobileViewport) return;

    shownForVisitRef.current = true;
    setVisible(true);
  }, [isInstalled, isMobileViewport]);

  useEffect(() => {
    if (!visible) {
      clearAutoHideTimer();
      return;
    }

    timerRef.current = window.setTimeout(() => {
      setVisible(false);
      timerRef.current = null;
    }, MOBILE_INSTALL_POPUP_AUTO_HIDE_MS);

    return () => {
      clearAutoHideTimer();
    };
  }, [visible]);

  useEffect(() => {
    if (isInstalled && visible) {
      clearAutoHideTimer();
      setVisible(false);
    }
  }, [isInstalled, visible]);

  const handleClose = () => {
    clearAutoHideTimer();
    setVisible(false);
  };

  const handleInstallClick = async () => {
    clearAutoHideTimer();
    setVisible(false);

    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      {visible && !isInstalled && isMobileViewport && (
        <div
          role="dialog"
          aria-live="polite"
          aria-label={t('pwa.mobilePopupTitle') || 'Install ZUSTUDY App'}
          data-testid="mobile-install-popup"
          className="animate-fade-in fixed inset-x-3 top-[calc(3.85rem+env(safe-area-inset-top,0px))] z-50 mx-auto max-w-md md:hidden"
        >
          <div className="flex items-center gap-2.5 rounded-2xl border border-primary/35 bg-card/98 p-3 shadow-floating backdrop-blur-md">
            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <img
                src="/pwa-192x192.png"
                alt=""
                aria-hidden="true"
                className="size-8 rounded-lg object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate font-heading text-xs font-bold text-foreground">
                {t('pwa.mobilePopupTitle') || 'Install ZUSTUDY App'}
              </p>
              <p className="truncate text-[11px] text-foreground-subtle">
                {t('pwa.mobilePopupDesc') || 'Faster full-screen study & offline access.'}
              </p>
            </div>

            <Button
              type="button"
              variant="primary"
              size="xs"
              data-testid="mobile-install-popup-install"
              onClick={handleInstallClick}
              className="h-8 shrink-0 gap-1 px-2.5 text-xs font-semibold"
            >
              <Download className="size-3.5" />
              <span>{t('pwa.installCta') || 'Install'}</span>
            </Button>

            <button
              type="button"
              data-testid="mobile-install-popup-close"
              onClick={handleClose}
              aria-label={t('pwa.dismiss') || 'Dismiss'}
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-foreground-subtle transition-colors hover:bg-surface-hover hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      <PWAInstallGuideModal
        open={showGuideModal}
        isIOS={isIOS}
        onClose={() => setShowGuideModal(false)}
      />
    </>
  );
}
