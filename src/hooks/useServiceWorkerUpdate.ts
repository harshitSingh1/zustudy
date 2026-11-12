import { useCallback, useEffect, useState } from 'react';
import {
  swUpdateManager,
  type SWUpdateLifecycleStatus,
  type SWUpdateSnapshot,
} from '@/services/pwa/swUpdateManager';

export interface UseServiceWorkerUpdateResult {
  needRefresh: boolean;
  offlineReady: boolean;
  status: SWUpdateLifecycleStatus;
  isActivating: boolean;
  pendingVersionId: string | null;
  activatedVersionId: string | null;
  dismissedVersionId: string | null;
  triggerUpdate: () => Promise<boolean>;
  dismissUpdate: () => void;
  setNeedRefreshForTesting: (value: boolean, versionId?: string) => void;
}

export function useServiceWorkerUpdate(): UseServiceWorkerUpdateResult {
  const [snapshot, setSnapshot] = useState<SWUpdateSnapshot>(() =>
    swUpdateManager.getSnapshot(),
  );

  useEffect(() => {
    swUpdateManager.initialize();
    const unsubscribe = swUpdateManager.subscribe(setSnapshot);
    return unsubscribe;
  }, []);

  const triggerUpdate = useCallback(async (): Promise<boolean> => {
    return swUpdateManager.triggerUpdate();
  }, []);

  const dismissUpdate = useCallback((): void => {
    swUpdateManager.dismissUpdate();
  }, []);

  const setNeedRefreshForTesting = useCallback(
    (value: boolean, versionId?: string): void => {
      swUpdateManager.setNeedRefreshForTesting(value, versionId);
    },
    [],
  );

  return {
    needRefresh: snapshot.needRefresh,
    offlineReady: snapshot.offlineReady,
    status: snapshot.status,
    isActivating: snapshot.isActivating,
    pendingVersionId: snapshot.pendingVersionId,
    activatedVersionId: snapshot.activatedVersionId,
    dismissedVersionId: snapshot.dismissedVersionId,
    triggerUpdate,
    dismissUpdate,
    setNeedRefreshForTesting,
  };
}
