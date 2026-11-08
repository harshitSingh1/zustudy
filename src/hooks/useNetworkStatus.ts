import { useEffect, useState } from 'react';

export interface NetworkConnectionInfo {
  isOnline: boolean;
  effectiveType: string | null;
  saveData: boolean;
  downlink: number | null;
  isConstrained: boolean;
}

export function useNetworkStatus(): NetworkConnectionInfo {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });

  const [connectionInfo, setConnectionInfo] = useState<{
    effectiveType: string | null;
    saveData: boolean;
    downlink: number | null;
  }>(() => {
    if (typeof navigator !== 'undefined' && 'connection' in navigator) {
      const conn = (navigator as unknown as { connection?: { effectiveType?: string; saveData?: boolean; downlink?: number } }).connection;
      return {
        effectiveType: conn?.effectiveType ?? null,
        saveData: Boolean(conn?.saveData),
        downlink: conn?.downlink ?? null,
      };
    }
    return { effectiveType: null, saveData: false, downlink: null };
  });

  useEffect(() => {
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;

    const handleOnline = () => {
      // Debounce reconnection to avoid rapid toggling on unstable connections
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      reconnectTimeout = setTimeout(() => {
        setIsOnline(true);
      }, 500);
    };

    const handleOffline = () => {
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const updateConnection = () => {
      if (typeof navigator !== 'undefined' && 'connection' in navigator) {
        const conn = (navigator as unknown as { connection?: { effectiveType?: string; saveData?: boolean; downlink?: number } }).connection;
        setConnectionInfo({
          effectiveType: conn?.effectiveType ?? null,
          saveData: Boolean(conn?.saveData),
          downlink: conn?.downlink ?? null,
        });
      }
    };

    if (typeof navigator !== 'undefined' && 'connection' in navigator) {
      const conn = (navigator as unknown as { connection?: EventTarget }).connection;
      conn?.addEventListener?.('change', updateConnection);
    }

    return () => {
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (typeof navigator !== 'undefined' && 'connection' in navigator) {
        const conn = (navigator as unknown as { connection?: EventTarget }).connection;
        conn?.removeEventListener?.('change', updateConnection);
      }
    };
  }, []);

  const isConstrained =
    connectionInfo.saveData ||
    connectionInfo.effectiveType === '2g' ||
    connectionInfo.effectiveType === 'slow-2g' ||
    (connectionInfo.downlink !== null && connectionInfo.downlink < 1.0);

  return {
    isOnline,
    effectiveType: connectionInfo.effectiveType,
    saveData: connectionInfo.saveData,
    downlink: connectionInfo.downlink,
    isConstrained,
  };
}
