import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

export interface PWAInstallButtonProps {
  variant?: 'primary' | 'outline' | 'ghost' | 'compact';
  className?: string;
}

export function PWAInstallButton({
  variant = 'outline',
  className,
}: PWAInstallButtonProps) {
  const { t } = useTranslation();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);

  // If already running in standalone installed PWA mode, don't show
  if (isInstalled) {
    return null;
  }

  // Not installable on this browser and not iOS
  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSModal(true);
    }
  };

  const label = isIOS
    ? t('pwa.installOnIos') || 'Install on iOS'
    : t('pwa.installApp') || 'Install App';

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleAction}
          title={label}
          aria-label={label}
          className={cn(
            'inline-flex items-center justify-center size-9 rounded-xl border border-border/60 bg-card/60 text-foreground transition-all hover:border-primary/40 hover:bg-primary/10 hover:text-primary',
            className,
          )}
        >
          <Download className="size-4" />
        </button>
      ) : (
        <Button
          type="button"
          variant={variant === 'primary' ? 'primary' : 'outline'}
          size="sm"
          onClick={handleAction}
          className={cn('gap-2 font-medium', className)}
        >
          <Download className="size-4" />
          <span>{label}</span>
        </Button>
      )}

      {showIOSModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-sm rounded-2xl border border-border/80 bg-card p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              aria-label="Close"
              className="absolute top-4 right-4 rounded-lg p-1 text-foreground-subtle hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Smartphone className="size-5" />
              </div>
              <div>
                <h3 id="ios-install-title" className="font-heading text-base font-bold text-foreground">
                  {t('pwa.installOnIosTitle') || 'Install ZUSTUDY on iPhone / iPad'}
                </h3>
                <p className="text-xs text-foreground-subtle">
                  {t('pwa.installOnIosSubtitle') || 'Run full-screen without address bars'}
                </p>
              </div>
            </div>

            <ol className="mt-5 space-y-3 text-xs text-foreground leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[11px] font-bold text-primary">
                  1
                </span>
                <span>
                  {t('pwa.iosStep1') || 'Tap the '}
                  <strong>{t('pwa.iosShare') || 'Share'}</strong>
                  <Share className="mx-1 inline size-3.5 align-middle text-primary" />
                  {t('pwa.iosStep1End') || 'button in Safari toolbar.'}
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

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setShowIOSModal(false)}
              className="mt-6 w-full"
            >
              {t('common.done') || 'Got it'}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
