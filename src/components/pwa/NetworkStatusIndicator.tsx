import { useEffect, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useSyncStore } from '@/store/useSyncStore';
import { cn } from '@/lib/utils/cn';

export function NetworkStatusIndicator() {
  const { t } = useTranslation();
  const { isOnline, isConstrained } = useNetworkStatus();
  const pendingCount = useSyncStore((s) => s.pendingCount);
  const [showReconnected, setShowReconnected] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
      setShowReconnected(false);
    } else if (wasOffline) {
      setShowReconnected(true);
      const timer = setTimeout(() => {
        setShowReconnected(false);
        setWasOffline(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  // Don't render anything when stably online with no pending items and unconstrained
  if (isOnline && !showReconnected && pendingCount === 0 && !isConstrained) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] left-3 right-3 z-50 flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md transition-all duration-300 sm:left-4 sm:right-auto sm:max-w-md lg:bottom-4',
        !isOnline &&
          'border border-amber-500/30 bg-amber-50/95 text-amber-900 shadow-amber-500/10 dark:bg-amber-950/90 dark:text-amber-200 dark:shadow-amber-950/40',
        isOnline &&
          showReconnected &&
          'border border-emerald-500/30 bg-emerald-50/95 text-emerald-900 shadow-emerald-500/10 dark:bg-emerald-950/90 dark:text-emerald-200 dark:shadow-emerald-950/40',
        isOnline &&
          !showReconnected &&
          pendingCount > 0 &&
          'border border-primary/30 bg-surface/95 text-foreground shadow-card',
        isOnline &&
          !showReconnected &&
          pendingCount === 0 &&
          isConstrained &&
          'border border-blue-500/30 bg-blue-50/95 text-blue-900 shadow-blue-500/10 dark:bg-blue-950/90 dark:text-blue-200 dark:shadow-blue-950/40',
      )}
    >
      {!isOnline ? (
        <>
          <span className="flex size-2 rounded-full bg-amber-400 animate-pulse" />
          <WifiOff className="size-3.5 text-amber-400" />
          <span>
            {t('pwa.offlineBanner') ||
              "You're offline. Your saved study data is fully available."}
          </span>
        </>
      ) : showReconnected ? (
        <>
          <span className="flex size-2 rounded-full bg-emerald-400" />
          <Wifi className="size-3.5 text-emerald-400" />
          <span>
            {t('pwa.backOnlineBanner') ||
              'Back online. Your local study data is safe on this device.'}
          </span>
        </>
      ) : pendingCount > 0 ? (
        <>
          <span className="flex size-2 rounded-full bg-primary animate-pulse" />
          <span>
            {t('pwa.savedLocallyNotice') ||
              `${pendingCount} change${pendingCount > 1 ? 's' : ''} saved locally`}
          </span>
        </>
      ) : (
        <>
          <span className="flex size-2 rounded-full bg-blue-400" />
          <span>
            {t('pwa.dataSaverHint') || 'Low-data connection detected.'}
          </span>
        </>
      )}
    </div>
  );
}
