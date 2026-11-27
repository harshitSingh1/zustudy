import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

export interface PWAInstallGuideModalProps {
  open: boolean;
  isIOS: boolean;
  onClose: () => void;
}

export function PWAInstallGuideModal({
  open,
  isIOS,
  onClose,
}: PWAInstallGuideModalProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-guide-title"
      data-testid="pwa-install-guide-modal"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-2xl border border-border/80 bg-card p-6 text-foreground shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('pwa.dismiss') || 'Close'}
          className="absolute top-4 right-4 rounded-lg p-1 text-foreground-subtle hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Smartphone className="size-5" />
          </div>
          <div className="min-w-0 pr-5">
            <h3
              id="pwa-install-guide-title"
              className="font-heading text-base font-bold text-foreground"
            >
              {isIOS
                ? t('pwa.installOnIosTitle') || 'Install ZUSTUDY on iPhone / iPad'
                : t('pwa.installMobileTitle') || 'Install ZUSTUDY App'}
            </h3>
            <p className="text-xs text-foreground-subtle">
              {isIOS
                ? t('pwa.installOnIosSubtitle') || 'Run full-screen without address bars'
                : t('pwa.installMobileSubtitle') ||
                  'Add ZUSTUDY to your home screen for quick full-screen access'}
            </p>
          </div>
        </div>

        {isIOS ? (
          <ol className="mt-5 space-y-3 text-xs leading-relaxed text-foreground">
            <li className="flex items-start gap-2.5">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[11px] font-bold text-primary">
                1
              </span>
              <span>
                {t('pwa.iosStep1') || 'Tap the '}
                <strong>{t('pwa.iosShare') || 'Share'}</strong>
                <Share className="mx-1 inline size-3.5 align-middle text-primary" />
                {t('pwa.iosStep1End') || ' button in Safari toolbar.'}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[11px] font-bold text-primary">
                2
              </span>
              <span>
                {t('pwa.iosStep2') || 'Scroll down and tap '}
                <strong>{t('pwa.iosAddToHome') || 'Add to Home Screen'}</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[11px] font-bold text-primary">
                3
              </span>
              <span>
                {t('pwa.iosStep3') || 'Tap '}
                <strong>{t('pwa.iosAdd') || 'Add'}</strong>
                {t('pwa.iosStep3End') || ' at top right to launch anytime offline!'}
              </span>
            </li>
          </ol>
        ) : (
          <ol className="mt-5 space-y-3 text-xs leading-relaxed text-foreground">
            <li className="flex items-start gap-2.5">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[11px] font-bold text-primary">
                1
              </span>
              <span>
                {t('pwa.mobileStep1') || 'Open your browser menu ('}
                <strong>{t('pwa.mobileMenuLabel') || '⋮ or Share'}</strong>
                {t('pwa.mobileStep1End') || ') at the top or bottom.'}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[11px] font-bold text-primary">
                2
              </span>
              <span>
                {t('pwa.mobileStep2') || 'Tap '}
                <strong>
                  {t('pwa.mobileInstallOption') || 'Install app / Add to Home screen'}
                </strong>
                .
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[11px] font-bold text-primary">
                3
              </span>
              <span>
                {t('pwa.mobileStep3') || 'Confirm '}
                <strong>{t('pwa.mobileConfirmInstall') || 'Install'}</strong>
                {t('pwa.mobileStep3End') ||
                  ' to launch ZUSTUDY anytime like a native app!'}
              </span>
            </li>
          </ol>
        )}

        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={onClose}
          className="mt-6 w-full"
        >
          {t('common.done') || 'Got it'}
        </Button>
      </div>
    </div>,
    document.body,
  );
}

export interface PWAInstallButtonProps {
  variant?: 'primary' | 'outline' | 'ghost' | 'compact';
  alwaysShowOnMobile?: boolean;
  className?: string;
}

export function PWAInstallButton({
  variant = 'outline',
  alwaysShowOnMobile = false,
  className,
}: PWAInstallButtonProps) {
  const { t } = useTranslation();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // If already running in standalone installed PWA mode, never show install UI
  if (isInstalled) {
    return null;
  }

  const isNativeOrIOS = isInstallable || isIOS;
  if (!isNativeOrIOS && !alwaysShowOnMobile) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  const label = isIOS
    ? t('pwa.installOnIos') || 'Install on iOS'
    : t('pwa.installApp') || 'Install App';

  // When only shown via mobile fallback (before beforeinstallprompt fires), restrict to mobile/tablet screens
  const mobileOnlyClass = !isNativeOrIOS && alwaysShowOnMobile ? 'lg:hidden' : '';

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          data-testid="pwa-install-button"
          onClick={handleAction}
          title={label}
          aria-label={label}
          className={cn(
            'inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-card/60 text-foreground transition-all hover:border-primary/40 hover:bg-primary/10 hover:text-primary sm:size-9',
            mobileOnlyClass,
            className,
          )}
        >
          <Download className="size-4" />
        </button>
      ) : (
        <Button
          type="button"
          data-testid="pwa-install-button"
          variant={variant === 'primary' ? 'primary' : 'outline'}
          size="sm"
          onClick={handleAction}
          className={cn('gap-2 font-medium', mobileOnlyClass, className)}
        >
          <Download className="size-4" />
          <span>{label}</span>
        </Button>
      )}

      <PWAInstallGuideModal
        open={showGuideModal}
        isIOS={isIOS}
        onClose={() => setShowGuideModal(false)}
      />
    </>
  );
}
