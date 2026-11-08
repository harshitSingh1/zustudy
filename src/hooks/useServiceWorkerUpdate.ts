import { useEffect, useState } from 'react';
import { useFocusStore } from '@/store/useFocusStore';

export function useServiceWorkerUpdate() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [updateFunction, setUpdateFunction] = useState<(() => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        const updateSW = registerSW({
          onNeedRefresh() {
            setNeedRefresh(true);
          },
          onOfflineReady() {
            setOfflineReady(true);
          },
        });
        setUpdateFunction(() => async () => {
          await updateSW(true);
        });
      })
      .catch(() => {
        // Fallback for environments without virtual:pwa-register (e.g. tests)
      });
  }, []);

  const triggerUpdate = async (): Promise<boolean> => {
    // Critical safety rule: Do NOT interrupt active focus timer
    const isFocusActive = Boolean(
      useFocusStore.getState().activeTimer?.status === 'running',
    );
    if (isFocusActive) {
      return false;
    }

    if (updateFunction) {
      await updateFunction();
      return true;
    } else {
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
      return true;
    }
  };

  const dismissUpdate = () => {
    setNeedRefresh(false);
  };

  return {
    needRefresh,
    offlineReady,
    triggerUpdate,
    dismissUpdate,
    setNeedRefreshForTesting: setNeedRefresh,
  };
}
